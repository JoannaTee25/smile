import { Platform } from 'react-native';
import * as SQLite from 'expo-sqlite';
import type {
  Album,
  Artist,
  Playlist,
  SyncLikeRecord,
  SyncPlaylistPushRecord,
  Track,
} from '@smile/shared';
import { hasLocalTrackFile } from './download.manager';

export interface PersistedSession {
  host: string;
  port: number;
  token: string;
  laptopName: string;
}

export interface PersistedLibraryData {
  artists: Artist[];
  albums: Album[];
  tracks: Track[];
  playlists: Playlist[];
  dirtyLikes: SyncLikeRecord[];
  dirtyPlaylists: SyncPlaylistPushRecord[];
}

const KEY_SESSION = 'pairing_session';
const KEY_SINCE_CURSOR = 'sync_since_cursor';
const KEY_LAST_SYNCED_AT = 'sync_last_synced_at';

let dbInstance: SQLite.SQLiteDatabase | null = null;
let initialized = false;

function getDb(): SQLite.SQLiteDatabase | null {
  if (Platform.OS === 'web') return null;
  if (!dbInstance) {
    dbInstance = SQLite.openDatabaseSync('smile.db');
  }
  if (!initialized) {
    dbInstance.execSync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS kv_store (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS artists (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        monthly_label TEXT NOT NULL,
        image_file_name TEXT
      );
      CREATE TABLE IF NOT EXISTS albums (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        artist_id TEXT NOT NULL,
        year INTEGER NOT NULL,
        genre TEXT NOT NULL,
        cover_file_name TEXT
      );
      CREATE TABLE IF NOT EXISTS tracks (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        artist_id TEXT NOT NULL,
        album_id TEXT NOT NULL,
        track_no INTEGER NOT NULL,
        disc_no INTEGER NOT NULL,
        duration_ms INTEGER NOT NULL,
        genre TEXT NOT NULL,
        year INTEGER NOT NULL,
        added_at TEXT NOT NULL,
        liked INTEGER NOT NULL DEFAULT 0,
        downloaded INTEGER NOT NULL DEFAULT 0,
        file_size_bytes INTEGER,
        sha256 TEXT,
        cover_file_name TEXT
      );
      CREATE TABLE IF NOT EXISTS playlists (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT NOT NULL,
        track_ids_json TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        cover_file_name TEXT
      );
      CREATE TABLE IF NOT EXISTS dirty_likes (
        track_id TEXT PRIMARY KEY,
        liked INTEGER NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS dirty_playlists (
        id TEXT PRIMARY KEY,
        payload_json TEXT NOT NULL
      );
    `);
    initialized = true;
  }
  return dbInstance;
}

export function buildMediaCoverUrl(
  baseUrl: string | null | undefined,
  fileName: string | null | undefined,
  token: string | null | undefined
): string | null {
  if (!baseUrl || !fileName || !token) return null;
  return `${baseUrl}/api/media/cover/${encodeURIComponent(fileName)}?token=${encodeURIComponent(token)}`;
}

function getKv(key: string): string | null {
  const db = getDb();
  if (!db) return null;
  const row = db.getFirstSync<{ value: string }>(
    'SELECT value FROM kv_store WHERE key = ?;',
    [key]
  );
  return row?.value ?? null;
}

function setKv(key: string, value: string | null): void {
  const db = getDb();
  if (!db) return;
  if (value === null) {
    db.runSync('DELETE FROM kv_store WHERE key = ?;', [key]);
  } else {
    db.runSync(
      'INSERT INTO kv_store (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value;',
      [key, value]
    );
  }
}

export function loadPersistedSession(): PersistedSession | null {
  try {
    const raw = getKv(KEY_SESSION);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedSession>;
    if (
      typeof parsed.host !== 'string' ||
      !parsed.host ||
      typeof parsed.port !== 'number' ||
      !Number.isFinite(parsed.port) ||
      typeof parsed.token !== 'string' ||
      !parsed.token
    ) {
      return null;
    }
    return {
      host: parsed.host,
      port: parsed.port,
      token: parsed.token,
      laptopName:
        typeof parsed.laptopName === 'string' && parsed.laptopName
          ? parsed.laptopName
          : parsed.host,
    };
  } catch {
    return null;
  }
}

export function savePersistedSession(session: PersistedSession | null): void {
  try {
    setKv(KEY_SESSION, session ? JSON.stringify(session) : null);
  } catch {
    // ignore storage errors
  }
}

export function loadSyncMeta(): {
  sinceCursor: string | null;
  lastSyncedAt: string | null;
} {
  try {
    return {
      sinceCursor: getKv(KEY_SINCE_CURSOR),
      lastSyncedAt: getKv(KEY_LAST_SYNCED_AT),
    };
  } catch {
    return { sinceCursor: null, lastSyncedAt: null };
  }
}

export function saveSyncMeta(
  sinceCursor: string | null,
  lastSyncedAt: string | null
): void {
  try {
    setKv(KEY_SINCE_CURSOR, sinceCursor);
    setKv(KEY_LAST_SYNCED_AT, lastSyncedAt);
  } catch {
    // ignore storage errors
  }
}

interface ArtistRow {
  id: string;
  name: string;
  monthly_label: string;
  image_file_name: string | null;
}

interface AlbumRow {
  id: string;
  title: string;
  artist_id: string;
  year: number;
  genre: string;
  cover_file_name: string | null;
}

interface TrackRow {
  id: string;
  title: string;
  artist_id: string;
  album_id: string;
  track_no: number;
  disc_no: number;
  duration_ms: number;
  genre: string;
  year: number;
  added_at: string;
  liked: number;
  downloaded: number;
  file_size_bytes: number | null;
  sha256: string | null;
  cover_file_name: string | null;
}

interface PlaylistRow {
  id: string;
  name: string;
  description: string;
  track_ids_json: string;
  updated_at: string;
  cover_file_name: string | null;
}

interface DirtyLikeRow {
  track_id: string;
  liked: number;
  updated_at: string;
}

interface DirtyPlaylistRow {
  id: string;
  payload_json: string;
}

export function loadPersistedLibrary(): PersistedLibraryData {
  const db = getDb();
  if (!db) {
    return {
      artists: [],
      albums: [],
      tracks: [],
      playlists: [],
      dirtyLikes: [],
      dirtyPlaylists: [],
    };
  }

  try {
    const session = loadPersistedSession();
    const baseUrl = session ? `http://${session.host}:${session.port}` : null;
    const token = session?.token ?? null;

    const artistRows = db.getAllSync<ArtistRow>('SELECT * FROM artists;');
    const albumRows = db.getAllSync<AlbumRow>('SELECT * FROM albums;');
    const trackRows = db.getAllSync<TrackRow>('SELECT * FROM tracks;');
    const playlistRows = db.getAllSync<PlaylistRow>('SELECT * FROM playlists;');
    const dirtyLikeRows = db.getAllSync<DirtyLikeRow>(
      'SELECT * FROM dirty_likes;'
    );
    const dirtyPlaylistRows = db.getAllSync<DirtyPlaylistRow>(
      'SELECT * FROM dirty_playlists;'
    );

    const artists: Artist[] = artistRows.map((r) => ({
      id: r.id,
      name: r.name,
      monthlyLabel: r.monthly_label,
      imageFileName: r.image_file_name,
      imageUrl: buildMediaCoverUrl(baseUrl, r.image_file_name, token),
    }));

    const albums: Album[] = albumRows.map((r) => ({
      id: r.id,
      title: r.title,
      artistId: r.artist_id,
      year: r.year,
      genre: r.genre,
      coverFileName: r.cover_file_name,
      coverUrl: buildMediaCoverUrl(baseUrl, r.cover_file_name, token),
    }));

    const tracks: Track[] = trackRows.map((r) => {
      // Verify download flag against real file on disk.
      const existsOnDisk = hasLocalTrackFile(r.id);
      if (existsOnDisk !== Boolean(r.downloaded)) {
        db.runSync('UPDATE tracks SET downloaded = ? WHERE id = ?;', [
          existsOnDisk ? 1 : 0,
          r.id,
        ]);
      }
      return {
        id: r.id,
        title: r.title,
        artistId: r.artist_id,
        albumId: r.album_id,
        trackNo: r.track_no,
        discNo: r.disc_no,
        durationMs: r.duration_ms,
        genre: r.genre,
        year: r.year,
        addedAt: r.added_at,
        liked: Boolean(r.liked),
        downloaded: existsOnDisk,
        fileSizeBytes: r.file_size_bytes ?? undefined,
        sha256: r.sha256 ?? undefined,
        coverFileName: r.cover_file_name,
        coverUrl: buildMediaCoverUrl(baseUrl, r.cover_file_name, token),
      };
    });

    const playlists: Playlist[] = playlistRows.map((r) => {
      let trackIds: string[] = [];
      try {
        const parsed = JSON.parse(r.track_ids_json);
        if (Array.isArray(parsed)) {
          trackIds = parsed.filter((id): id is string => typeof id === 'string');
        }
      } catch {
        trackIds = [];
      }
      return {
        id: r.id,
        name: r.name,
        description: r.description,
        trackIds,
        updatedAt: r.updated_at,
        coverFileName: r.cover_file_name,
        coverUrl: buildMediaCoverUrl(baseUrl, r.cover_file_name, token),
      };
    });

    const dirtyLikes: SyncLikeRecord[] = dirtyLikeRows.map((r) => ({
      trackId: r.track_id,
      liked: Boolean(r.liked),
      updatedAt: r.updated_at,
    }));

    const dirtyPlaylists: SyncPlaylistPushRecord[] = [];
    for (const row of dirtyPlaylistRows) {
      try {
        const parsed = JSON.parse(row.payload_json) as SyncPlaylistPushRecord;
        if (parsed && typeof parsed.id === 'string') {
          dirtyPlaylists.push(parsed);
        }
      } catch {
        // skip corrupted row
      }
    }

    return { artists, albums, tracks, playlists, dirtyLikes, dirtyPlaylists };
  } catch {
    return {
      artists: [],
      albums: [],
      tracks: [],
      playlists: [],
      dirtyLikes: [],
      dirtyPlaylists: [],
    };
  }
}

export function saveLibraryState(
  artists: Artist[],
  albums: Album[],
  tracks: Track[]
): void {
  const db = getDb();
  if (!db) return;
  try {
    db.withTransactionSync(() => {
      db.runSync('DELETE FROM artists;');
      for (const a of artists) {
        db.runSync(
          'INSERT INTO artists (id, name, monthly_label, image_file_name) VALUES (?, ?, ?, ?);',
          [a.id, a.name, a.monthlyLabel, a.imageFileName ?? null]
        );
      }

      db.runSync('DELETE FROM albums;');
      for (const a of albums) {
        db.runSync(
          'INSERT INTO albums (id, title, artist_id, year, genre, cover_file_name) VALUES (?, ?, ?, ?, ?, ?);',
          [
            a.id,
            a.title,
            a.artistId,
            a.year,
            a.genre,
            a.coverFileName ?? null,
          ]
        );
      }

      db.runSync('DELETE FROM tracks;');
      for (const t of tracks) {
        db.runSync(
          `INSERT INTO tracks (
            id, title, artist_id, album_id, track_no, disc_no, duration_ms,
            genre, year, added_at, liked, downloaded, file_size_bytes, sha256, cover_file_name
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
          [
            t.id,
            t.title,
            t.artistId,
            t.albumId,
            t.trackNo,
            t.discNo ?? 1,
            t.durationMs,
            t.genre,
            t.year,
            t.addedAt,
            t.liked ? 1 : 0,
            t.downloaded ? 1 : 0,
            t.fileSizeBytes ?? null,
            t.sha256 ?? null,
            t.coverFileName ?? null,
          ]
        );
      }
    });
  } catch {
    // ignore write errors
  }
}

export function saveCustomPlaylists(playlists: Playlist[]): void {
  const db = getDb();
  if (!db) return;
  try {
    db.withTransactionSync(() => {
      db.runSync('DELETE FROM playlists;');
      for (const p of playlists) {
        if (p.id === 'pl-liked' || p.isSystem) continue;
        db.runSync(
          'INSERT INTO playlists (id, name, description, track_ids_json, updated_at, cover_file_name) VALUES (?, ?, ?, ?, ?, ?);',
          [
            p.id,
            p.name,
            p.description,
            JSON.stringify(p.trackIds),
            p.updatedAt,
            p.coverFileName ?? null,
          ]
        );
      }
    });
  } catch {
    // ignore write errors
  }
}

export function updateTrackLikedInDb(
  trackId: string,
  liked: boolean,
  dirtyRecord: SyncLikeRecord
): void {
  const db = getDb();
  if (!db) return;
  try {
    db.withTransactionSync(() => {
      db.runSync('UPDATE tracks SET liked = ? WHERE id = ?;', [
        liked ? 1 : 0,
        trackId,
      ]);
      db.runSync(
        'INSERT INTO dirty_likes (track_id, liked, updated_at) VALUES (?, ?, ?) ON CONFLICT(track_id) DO UPDATE SET liked = excluded.liked, updated_at = excluded.updated_at;',
        [dirtyRecord.trackId, dirtyRecord.liked ? 1 : 0, dirtyRecord.updatedAt]
      );
    });
  } catch {
    // ignore write errors
  }
}

export function clearDirtyLikesInDb(): void {
  const db = getDb();
  if (!db) return;
  try {
    db.runSync('DELETE FROM dirty_likes;');
  } catch {
    // ignore write errors
  }
}

export function saveDirtyPlaylistInDb(record: SyncPlaylistPushRecord): void {
  const db = getDb();
  if (!db) return;
  try {
    db.runSync(
      'INSERT INTO dirty_playlists (id, payload_json) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET payload_json = excluded.payload_json;',
      [record.id, JSON.stringify(record)]
    );
  } catch {
    // ignore write errors
  }
}

export function clearDirtyPlaylistsInDb(): void {
  const db = getDb();
  if (!db) return;
  try {
    db.runSync('DELETE FROM dirty_playlists;');
  } catch {
    // ignore write errors
  }
}

export function updateTrackDownloadedInDb(
  trackId: string,
  downloaded: boolean,
  fileSizeBytes?: number
): void {
  const db = getDb();
  if (!db) return;
  try {
    if (fileSizeBytes !== undefined) {
      db.runSync(
        'UPDATE tracks SET downloaded = ?, file_size_bytes = ? WHERE id = ?;',
        [downloaded ? 1 : 0, fileSizeBytes, trackId]
      );
    } else {
      db.runSync('UPDATE tracks SET downloaded = ? WHERE id = ?;', [
        downloaded ? 1 : 0,
        trackId,
      ]);
    }
  } catch {
    // ignore write errors
  }
}

export function clearAllDownloadsInDb(): void {
  const db = getDb();
  if (!db) return;
  try {
    db.runSync('UPDATE tracks SET downloaded = 0;');
  } catch {
    // ignore write errors
  }
}
