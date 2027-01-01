import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type {
  Album,
  Artist,
  LibrarySnapshot,
  PairedDeviceInfo,
  Playlist,
  SyncAlbumRecord,
  SyncArtistRecord,
  SyncChangesResponse,
  SyncLikeRecord,
  SyncPlaylistRecord,
  SyncPushPayload,
  SyncTrackRecord,
  Track,
  TrackMetadataPatch,
} from '@smile/shared';
import { ensureLibraryDirs } from '../user/settings.store.ts';

export interface InsertImportedTrackInput {
  id: string;
  title: string;
  artist: string;
  album?: string;
  albumArtist?: string;
  trackNo: number;
  discNo: number;
  durationMs: number;
  genre: string;
  year: number;
  fileName: string;
  fileSizeBytes: number;
  sha256: string;
  coverFileName: string | null;
}

type DbRow = Record<string, unknown>;

function coverUrlFor(fileName: string | null | undefined): string | null {
  if (!fileName) return null;
  return `smile-media://cover/${encodeURIComponent(fileName)}`;
}

export class LibraryDatabase {
  public readonly musicFolder: string;
  private readonly tracksDir: string;
  private readonly db: DatabaseSync;

  constructor(musicFolder: string) {
    const dirs = ensureLibraryDirs(musicFolder);
    this.musicFolder = dirs.root;
    this.tracksDir = dirs.tracks;

    const dbPath = path.join(this.musicFolder, 'smile.db');
    this.db = new DatabaseSync(dbPath);
    this.db.exec('PRAGMA journal_mode = WAL;');
    this.db.exec('PRAGMA foreign_keys = ON;');
    this.initSchema();
  }

  private initSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS artists (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        image_path TEXT,
        updated_at TEXT NOT NULL,
        deleted_at TEXT
      );

      CREATE TABLE IF NOT EXISTS albums (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        artist_id TEXT NOT NULL,
        cover_path TEXT,
        year INTEGER NOT NULL DEFAULT 0,
        genre TEXT NOT NULL DEFAULT '',
        manual INTEGER NOT NULL DEFAULT 1,
        updated_at TEXT NOT NULL,
        deleted_at TEXT
      );

      CREATE TABLE IF NOT EXISTS tracks (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        artist_id TEXT NOT NULL,
        album_id TEXT NOT NULL DEFAULT '',
        album_artist TEXT NOT NULL DEFAULT '',
        track_no INTEGER NOT NULL DEFAULT 1,
        disc_no INTEGER NOT NULL DEFAULT 1,
        duration_ms INTEGER NOT NULL DEFAULT 0,
        genre TEXT NOT NULL DEFAULT '',
        year INTEGER NOT NULL DEFAULT 0,
        file_path TEXT NOT NULL,
        file_size INTEGER NOT NULL DEFAULT 0,
        sha256 TEXT NOT NULL,
        cover_path TEXT,
        added_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT
      );

      CREATE UNIQUE INDEX IF NOT EXISTS idx_tracks_sha256_active
        ON tracks(sha256)
        WHERE deleted_at IS NULL;

      CREATE TABLE IF NOT EXISTS playlists (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        cover_path TEXT,
        is_system INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL,
        deleted_at TEXT
      );

      CREATE TABLE IF NOT EXISTS playlist_tracks (
        playlist_id TEXT NOT NULL,
        track_id TEXT NOT NULL,
        position INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL,
        PRIMARY KEY (playlist_id, track_id)
      );

      CREATE TABLE IF NOT EXISTS likes (
        track_id TEXT PRIMARY KEY,
        liked INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS play_history (
        id TEXT PRIMARY KEY,
        track_id TEXT NOT NULL,
        played_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS paired_devices (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        token_hash TEXT NOT NULL,
        last_synced_at TEXT
      );
    `);

    // Migrate older databases created before albums became strictly manual:
    // detach tracks from auto-created albums and soft-delete those auto-created albums.
    const albumColumns = this.db
      .prepare('PRAGMA table_info(albums)')
      .all() as DbRow[];
    const hasManualColumn = albumColumns.some(
      (col) => String(col.name) === 'manual'
    );

    if (!hasManualColumn) {
      const now = new Date().toISOString();
      this.withTransaction(() => {
        this.db.exec(
          'ALTER TABLE albums ADD COLUMN manual INTEGER NOT NULL DEFAULT 0;'
        );
        this.db
          .prepare(
            `UPDATE tracks
             SET album_id = '', album_artist = '', updated_at = ?
             WHERE album_id IN (SELECT id FROM albums WHERE manual = 0)`
          )
          .run(now);
        this.db
          .prepare(
            `UPDATE albums
             SET deleted_at = ?, updated_at = ?
             WHERE manual = 0 AND deleted_at IS NULL`
          )
          .run(now, now);
        this.cleanupOrphans(now);
      });
    }

    const existingLiked = this.db
      .prepare('SELECT id FROM playlists WHERE id = ?')
      .get('pl-liked') as DbRow | undefined;

    if (!existingLiked) {
      const now = new Date().toISOString();
      this.db
        .prepare(
          `INSERT INTO playlists (id, name, description, cover_path, is_system, updated_at, deleted_at)
           VALUES (?, ?, ?, NULL, 1, ?, NULL)`
        )
        .run(
          'pl-liked',
          'Liked Songs',
          'Every track you tapped the heart on',
          now
        );
    }
  }

  private withTransaction<T>(fn: () => T): T {
    this.db.exec('BEGIN');
    try {
      const result = fn();
      this.db.exec('COMMIT');
      return result;
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }

  findActiveTrackBySha256(sha256: string): { id: string; title: string } | null {
    const row = this.db
      .prepare(
        'SELECT id, title FROM tracks WHERE sha256 = ? AND deleted_at IS NULL LIMIT 1'
      )
      .get(sha256) as DbRow | undefined;
    if (!row) return null;
    return { id: String(row.id), title: String(row.title) };
  }

  getTrackAudioPath(trackId: string): string | null {
    const row = this.db
      .prepare(
        'SELECT file_path FROM tracks WHERE id = ? AND deleted_at IS NULL LIMIT 1'
      )
      .get(trackId) as DbRow | undefined;
    if (!row || typeof row.file_path !== 'string') return null;
    const safeName = path.basename(row.file_path);
    const fullPath = path.join(this.tracksDir, safeName);
    return fs.existsSync(fullPath) ? fullPath : null;
  }

  getRawTrackTombstone(trackId: string): { id: string; deletedAt: string | null } | null {
    const row = this.db
      .prepare('SELECT id, deleted_at FROM tracks WHERE id = ? LIMIT 1')
      .get(trackId) as DbRow | undefined;
    if (!row) return null;
    return {
      id: String(row.id),
      deletedAt: row.deleted_at ? String(row.deleted_at) : null,
    };
  }

  private findOrCreateArtist(name: string, now: string): string {
    const clean = name.trim() || 'Unknown Artist';
    const existing = this.db
      .prepare(
        'SELECT id, deleted_at FROM artists WHERE LOWER(name) = LOWER(?) LIMIT 1'
      )
      .get(clean) as DbRow | undefined;

    if (existing) {
      const id = String(existing.id);
      if (existing.deleted_at) {
        this.db
          .prepare(
            'UPDATE artists SET name = ?, deleted_at = NULL, updated_at = ? WHERE id = ?'
          )
          .run(clean, now, id);
      }
      return id;
    }

    const id = `art-${crypto.randomUUID()}`;
    this.db
      .prepare(
        `INSERT INTO artists (id, name, image_path, updated_at, deleted_at)
         VALUES (?, ?, NULL, ?, NULL)`
      )
      .run(id, clean, now);
    return id;
  }

  insertImportedTrack(input: InsertImportedTrackInput): void {
    const now = new Date().toISOString();
    this.withTransaction(() => {
      const artistId = this.findOrCreateArtist(input.artist, now);

      // Save strictly as a standalone song: never auto-create albums or playlists on upload.
      this.db
        .prepare(
          `INSERT INTO tracks (
             id, title, artist_id, album_id, album_artist,
             track_no, disc_no, duration_ms, genre, year,
             file_path, file_size, sha256, cover_path,
             added_at, updated_at, deleted_at
           ) VALUES (?, ?, ?, '', '', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`
        )
        .run(
          input.id,
          input.title.trim() || 'Untitled',
          artistId,
          input.trackNo || 1,
          input.discNo || 1,
          Math.max(0, Math.round(input.durationMs)),
          input.genre.trim() || 'Unknown',
          input.year || 0,
          input.fileName,
          input.fileSizeBytes,
          input.sha256,
          input.coverFileName ?? null,
          now,
          now
        );
    });
  }

  createAlbum(input: {
    title: string;
    artist?: string;
    year?: number;
    genre?: string;
    coverFileName?: string | null;
  }): { album: Album; snapshot: LibrarySnapshot } {
    const now = new Date().toISOString();
    const cleanTitle = input.title.trim() || 'Untitled Album';
    const artistName = input.artist?.trim() || 'Owner';
    const id = `alb-${crypto.randomUUID()}`;

    this.withTransaction(() => {
      const artistId = this.findOrCreateArtist(artistName, now);
      this.db
        .prepare(
          `INSERT INTO albums (id, title, artist_id, cover_path, year, genre, manual, updated_at, deleted_at)
           VALUES (?, ?, ?, ?, ?, ?, 1, ?, NULL)`
        )
        .run(
          id,
          cleanTitle,
          artistId,
          input.coverFileName ?? null,
          input.year && Number.isFinite(input.year) && input.year > 0
            ? Math.round(input.year)
            : 0,
          input.genre?.trim() || '',
          now
        );
    });

    const snapshot = this.getSnapshot();
    const album = snapshot.albums.find((a) => a.id === id)!;
    return { album, snapshot };
  }

  deleteAlbum(albumId: string): LibrarySnapshot {
    const now = new Date().toISOString();
    this.withTransaction(() => {
      this.db
        .prepare('UPDATE albums SET deleted_at = ?, updated_at = ? WHERE id = ?')
        .run(now, now, albumId);
      // Detach songs so deleting an album never deletes your uploaded MP3 files.
      this.db
        .prepare(
          "UPDATE tracks SET album_id = '', updated_at = ? WHERE album_id = ?"
        )
        .run(now, albumId);
      this.cleanupOrphans(now);
    });
    return this.getSnapshot();
  }

  addTracksToAlbum(albumId: string, trackIds: string[]): LibrarySnapshot {
    if (trackIds.length === 0) return this.getSnapshot();
    const activeAlbum = this.db
      .prepare(
        'SELECT id FROM albums WHERE id = ? AND deleted_at IS NULL AND manual = 1 LIMIT 1'
      )
      .get(albumId) as DbRow | undefined;
    if (!activeAlbum) return this.getSnapshot();

    const now = new Date().toISOString();
    this.withTransaction(() => {
      const stmt = this.db.prepare(
        'UPDATE tracks SET album_id = ?, updated_at = ? WHERE id = ? AND deleted_at IS NULL'
      );
      for (const trackId of trackIds) {
        stmt.run(albumId, now, trackId);
      }
      this.db
        .prepare('UPDATE albums SET updated_at = ? WHERE id = ?')
        .run(now, albumId);
    });
    return this.getSnapshot();
  }

  removeTrackFromAlbum(trackId: string): LibrarySnapshot {
    const now = new Date().toISOString();
    this.db
      .prepare("UPDATE tracks SET album_id = '', updated_at = ? WHERE id = ?")
      .run(now, trackId);
    return this.getSnapshot();
  }

  updateTracksMetadata(
    trackIds: string[],
    patch: Omit<TrackMetadataPatch, 'coverImagePath'> & {
      coverFileName?: string | null;
    }
  ): LibrarySnapshot {
    if (trackIds.length === 0) return this.getSnapshot();
    const now = new Date().toISOString();

    this.withTransaction(() => {
      for (const trackId of trackIds) {
        const row = this.db
          .prepare(
            `SELECT t.*, a.name AS artist_name
             FROM tracks t
             JOIN artists a ON a.id = t.artist_id
             WHERE t.id = ? AND t.deleted_at IS NULL
             LIMIT 1`
          )
          .get(trackId) as DbRow | undefined;

        if (!row) continue;

        const nextTitle =
          patch.title !== undefined && patch.title.trim()
            ? patch.title.trim()
            : String(row.title);
        const nextArtistName =
          patch.artist !== undefined && patch.artist.trim()
            ? patch.artist.trim()
            : String(row.artist_name);
        const nextTrackNo =
          patch.trackNo !== undefined &&
          Number.isFinite(patch.trackNo) &&
          patch.trackNo > 0
            ? Math.round(patch.trackNo)
            : Number(row.track_no);
        const nextDiscNo =
          patch.discNo !== undefined &&
          Number.isFinite(patch.discNo) &&
          patch.discNo > 0
            ? Math.round(patch.discNo)
            : Number(row.disc_no);
        const nextYear =
          patch.year !== undefined && Number.isFinite(patch.year) && patch.year > 0
            ? Math.round(patch.year)
            : Number(row.year);
        const nextGenre =
          patch.genre !== undefined && patch.genre.trim()
            ? patch.genre.trim()
            : String(row.genre);
        const nextCoverFile =
          patch.coverFileName !== undefined
            ? patch.coverFileName
            : row.cover_path
            ? String(row.cover_path)
            : null;

        const nextArtistId = this.findOrCreateArtist(nextArtistName, now);

        this.db
          .prepare(
            `UPDATE tracks
             SET title = ?, artist_id = ?, track_no = ?, disc_no = ?,
                 year = ?, genre = ?, cover_path = ?, updated_at = ?
             WHERE id = ?`
          )
          .run(
            nextTitle,
            nextArtistId,
            nextTrackNo,
            nextDiscNo,
            nextYear,
            nextGenre,
            nextCoverFile,
            now,
            trackId
          );
      }

      this.cleanupOrphans(now);
    });

    return this.getSnapshot();
  }

  deleteTracks(trackIds: string[]): LibrarySnapshot {
    if (trackIds.length === 0) return this.getSnapshot();
    const now = new Date().toISOString();
    const filesToDelete: string[] = [];

    this.withTransaction(() => {
      for (const trackId of trackIds) {
        const row = this.db
          .prepare('SELECT file_path FROM tracks WHERE id = ? AND deleted_at IS NULL')
          .get(trackId) as DbRow | undefined;
        if (!row) continue;

        filesToDelete.push(path.basename(String(row.file_path)));

        this.db
          .prepare('UPDATE tracks SET deleted_at = ?, updated_at = ? WHERE id = ?')
          .run(now, now, trackId);

        this.db
          .prepare('DELETE FROM playlist_tracks WHERE track_id = ?')
          .run(trackId);

        this.db
          .prepare(
            `INSERT INTO likes (track_id, liked, updated_at)
             VALUES (?, 0, ?)
             ON CONFLICT(track_id) DO UPDATE SET liked = 0, updated_at = excluded.updated_at`
          )
          .run(trackId, now);
      }

      this.cleanupOrphans(now);
    });

    for (const fileName of filesToDelete) {
      const fullPath = path.join(this.tracksDir, fileName);
      try {
        fs.unlinkSync(fullPath);
      } catch (err) {
        const code = (err as NodeJS.ErrnoException).code;
        if (code !== 'ENOENT') {
          console.warn('Could not unlink track file:', fullPath, err);
        }
      }
    }

    return this.getSnapshot();
  }

  private cleanupOrphans(now: string): void {
    // Never auto-delete manual albums — they persist even with 0 songs.
    this.db
      .prepare(
        `UPDATE artists
         SET deleted_at = ?, updated_at = ?
         WHERE deleted_at IS NULL
           AND id NOT IN (SELECT DISTINCT artist_id FROM tracks WHERE deleted_at IS NULL)
           AND id NOT IN (SELECT DISTINCT artist_id FROM albums WHERE deleted_at IS NULL)`
      )
      .run(now, now);
  }

  toggleLike(trackId: string): LibrarySnapshot {
    const now = new Date().toISOString();
    const row = this.db
      .prepare('SELECT liked FROM likes WHERE track_id = ?')
      .get(trackId) as DbRow | undefined;
    const nextLiked = row && Number(row.liked) === 1 ? 0 : 1;

    this.db
      .prepare(
        `INSERT INTO likes (track_id, liked, updated_at)
         VALUES (?, ?, ?)
         ON CONFLICT(track_id) DO UPDATE SET liked = excluded.liked, updated_at = excluded.updated_at`
      )
      .run(trackId, nextLiked, now);

    this.db
      .prepare('UPDATE playlists SET updated_at = ? WHERE id = ?')
      .run(now, 'pl-liked');

    return this.getSnapshot();
  }

  createPlaylist(
    name: string,
    description = 'Created on Smile Desktop'
  ): { playlist: Playlist; snapshot: LibrarySnapshot } {
    const now = new Date().toISOString();
    const cleanName = name.trim() || 'New Playlist';
    const id = `pl-${crypto.randomUUID()}`;

    this.db
      .prepare(
        `INSERT INTO playlists (id, name, description, cover_path, is_system, updated_at, deleted_at)
         VALUES (?, ?, ?, NULL, 0, ?, NULL)`
      )
      .run(id, cleanName, description, now);

    const snapshot = this.getSnapshot();
    const created = snapshot.playlists.find((p) => p.id === id) ?? {
      id,
      name: cleanName,
      description,
      trackIds: [],
      updatedAt: now,
    };
    return { playlist: created, snapshot };
  }

  deletePlaylist(playlistId: string): LibrarySnapshot {
    if (playlistId === 'pl-liked') return this.getSnapshot();
    const now = new Date().toISOString();
    this.withTransaction(() => {
      this.db
        .prepare(
          'UPDATE playlists SET deleted_at = ?, updated_at = ? WHERE id = ? AND is_system = 0'
        )
        .run(now, now, playlistId);
      this.db
        .prepare('DELETE FROM playlist_tracks WHERE playlist_id = ?')
        .run(playlistId);
    });
    return this.getSnapshot();
  }

  addTrackToPlaylist(playlistId: string, trackId: string): LibrarySnapshot {
    return this.addTracksToPlaylist(playlistId, [trackId]);
  }

  addTracksToPlaylist(playlistId: string, trackIds: string[]): LibrarySnapshot {
    if (trackIds.length === 0) return this.getSnapshot();
    if (playlistId === 'pl-liked') {
      let snap = this.getSnapshot();
      for (const trackId of trackIds) {
        const existing = this.db
          .prepare('SELECT liked FROM likes WHERE track_id = ?')
          .get(trackId) as DbRow | undefined;
        if (!existing || Number(existing.liked) !== 1) {
          snap = this.toggleLike(trackId);
        }
      }
      return snap;
    }

    const now = new Date().toISOString();
    this.withTransaction(() => {
      const posRow = this.db
        .prepare(
          'SELECT COALESCE(MAX(position), -1) AS max_pos FROM playlist_tracks WHERE playlist_id = ?'
        )
        .get(playlistId) as DbRow | undefined;
      let nextPos = Number(posRow?.max_pos ?? -1) + 1;

      const checkStmt = this.db.prepare(
        'SELECT 1 FROM playlist_tracks WHERE playlist_id = ? AND track_id = ?'
      );
      const insertStmt = this.db.prepare(
        `INSERT INTO playlist_tracks (playlist_id, track_id, position, updated_at)
         VALUES (?, ?, ?, ?)`
      );

      let addedAny = false;
      for (const trackId of trackIds) {
        if (!checkStmt.get(playlistId, trackId)) {
          insertStmt.run(playlistId, trackId, nextPos++, now);
          addedAny = true;
        }
      }

      if (addedAny) {
        this.db
          .prepare('UPDATE playlists SET updated_at = ? WHERE id = ?')
          .run(now, playlistId);
      }
    });

    return this.getSnapshot();
  }

  removeTrackFromPlaylist(playlistId: string, trackId: string): LibrarySnapshot {
    if (playlistId === 'pl-liked') return this.toggleLike(trackId);
    const now = new Date().toISOString();
    this.db
      .prepare('DELETE FROM playlist_tracks WHERE playlist_id = ? AND track_id = ?')
      .run(playlistId, trackId);
    this.db
      .prepare('UPDATE playlists SET updated_at = ? WHERE id = ?')
      .run(now, playlistId);
    return this.getSnapshot();
  }

  recordPlay(trackId: string): void {
    const now = new Date().toISOString();
    this.db
      .prepare(
        'INSERT INTO play_history (id, track_id, played_at) VALUES (?, ?, ?)'
      )
      .run(`play-${crypto.randomUUID()}`, trackId, now);
  }

  // --- Phase 3: Paired devices & bidirectional delta sync ---

  registerPairedDevice(name: string, tokenHash: string): PairedDeviceInfo {
    const now = new Date().toISOString();
    const id = `dev-${crypto.randomUUID()}`;
    const cleanName = name.trim() || 'iPhone';

    this.db
      .prepare(
        `INSERT INTO paired_devices (id, name, token_hash, last_synced_at)
         VALUES (?, ?, ?, ?)`
      )
      .run(id, cleanName, tokenHash, now);

    return { id, name: cleanName, lastSyncedAt: now };
  }

  authenticateDeviceTokenHash(
    tokenHash: string,
    touchSyncTime = false
  ): PairedDeviceInfo | null {
    const rows = this.db
      .prepare(
        'SELECT id, name, token_hash, last_synced_at FROM paired_devices'
      )
      .all() as DbRow[];

    const incomingBuf = Buffer.from(tokenHash, 'utf8');
    for (const row of rows) {
      const storedHash = String(row.token_hash ?? '');
      const storedBuf = Buffer.from(storedHash, 'utf8');
      if (
        storedBuf.length === incomingBuf.length &&
        crypto.timingSafeEqual(storedBuf, incomingBuf)
      ) {
        const id = String(row.id);
        let lastSyncedAt = row.last_synced_at ? String(row.last_synced_at) : null;
        if (touchSyncTime) {
          lastSyncedAt = new Date().toISOString();
          this.db
            .prepare('UPDATE paired_devices SET last_synced_at = ? WHERE id = ?')
            .run(lastSyncedAt, id);
        }
        return {
          id,
          name: String(row.name),
          lastSyncedAt,
        };
      }
    }
    return null;
  }

  listPairedDevices(): PairedDeviceInfo[] {
    const rows = this.db
      .prepare(
        `SELECT id, name, last_synced_at
         FROM paired_devices
         ORDER BY last_synced_at DESC`
      )
      .all() as DbRow[];

    return rows.map((row) => ({
      id: String(row.id),
      name: String(row.name),
      lastSyncedAt: row.last_synced_at ? String(row.last_synced_at) : null,
    }));
  }

  revokePairedDevice(deviceId: string): void {
    this.db.prepare('DELETE FROM paired_devices WHERE id = ?').run(deviceId);
  }

  getDeltaChanges(since?: string | null): SyncChangesResponse {
    const serverTime = new Date().toISOString();
    const cleanSince = since && since.trim() ? since.trim() : null;
    const isFullSnapshot = !cleanSince;

    const artistRows = (
      isFullSnapshot
        ? this.db
            .prepare(
              'SELECT id, name, image_path, updated_at, deleted_at FROM artists WHERE deleted_at IS NULL'
            )
            .all()
        : this.db
            .prepare(
              'SELECT id, name, image_path, updated_at, deleted_at FROM artists WHERE updated_at > ?'
            )
            .all(cleanSince)
    ) as DbRow[];

    const artists: SyncArtistRecord[] = artistRows.map((r) => ({
      id: String(r.id),
      name: String(r.name),
      imageFileName: r.image_path ? String(r.image_path) : null,
      updatedAt: String(r.updated_at),
      deletedAt: r.deleted_at ? String(r.deleted_at) : null,
    }));

    const albumRows = (
      isFullSnapshot
        ? this.db
            .prepare(
              'SELECT id, title, artist_id, cover_path, year, genre, updated_at, deleted_at FROM albums WHERE deleted_at IS NULL AND manual = 1'
            )
            .all()
        : this.db
            .prepare(
              'SELECT id, title, artist_id, cover_path, year, genre, updated_at, deleted_at FROM albums WHERE manual = 1 AND updated_at > ?'
            )
            .all(cleanSince)
    ) as DbRow[];

    const albums: SyncAlbumRecord[] = albumRows.map((r) => ({
      id: String(r.id),
      title: String(r.title),
      artistId: String(r.artist_id),
      coverFileName: r.cover_path ? String(r.cover_path) : null,
      year: Number(r.year) || 0,
      genre: String(r.genre ?? ''),
      updatedAt: String(r.updated_at),
      deletedAt: r.deleted_at ? String(r.deleted_at) : null,
    }));

    const trackRows = (
      isFullSnapshot
        ? this.db
            .prepare(
              `SELECT t.*, alb.cover_path AS album_cover_path
               FROM tracks t
               LEFT JOIN albums alb ON alb.id = t.album_id AND alb.deleted_at IS NULL
               WHERE t.deleted_at IS NULL`
            )
            .all()
        : this.db
            .prepare(
              `SELECT t.*, alb.cover_path AS album_cover_path
               FROM tracks t
               LEFT JOIN albums alb ON alb.id = t.album_id AND alb.deleted_at IS NULL
               WHERE t.updated_at > ?`
            )
            .all(cleanSince)
    ) as DbRow[];

    const tracks: SyncTrackRecord[] = trackRows.map((r) => ({
      id: String(r.id),
      title: String(r.title),
      artistId: String(r.artist_id),
      albumId: String(r.album_id ?? ''),
      trackNo: Number(r.track_no) || 1,
      discNo: Number(r.disc_no) || 1,
      durationMs: Number(r.duration_ms) || 0,
      genre: String(r.genre ?? 'Unknown'),
      year: Number(r.year) || 0,
      fileSizeBytes: Number(r.file_size) || 0,
      sha256: String(r.sha256 ?? ''),
      coverFileName:
        (r.cover_path ? String(r.cover_path) : null) ??
        (r.album_cover_path ? String(r.album_cover_path) : null),
      addedAt: String(r.added_at),
      updatedAt: String(r.updated_at),
      deletedAt: r.deleted_at ? String(r.deleted_at) : null,
    }));

    const likeRows = (
      isFullSnapshot
        ? this.db
            .prepare(
              `SELECT l.track_id, l.liked, l.updated_at
               FROM likes l
               JOIN tracks t ON t.id = l.track_id
               WHERE l.liked = 1 AND t.deleted_at IS NULL`
            )
            .all()
        : this.db
            .prepare(
              'SELECT track_id, liked, updated_at FROM likes WHERE updated_at > ?'
            )
            .all(cleanSince)
    ) as DbRow[];

    const likes: SyncLikeRecord[] = likeRows.map((r) => ({
      trackId: String(r.track_id),
      liked: Number(r.liked) === 1,
      updatedAt: String(r.updated_at),
    }));

    const playlistRows = (
      isFullSnapshot
        ? this.db
            .prepare(
              'SELECT id, name, description, cover_path, is_system, updated_at, deleted_at FROM playlists WHERE deleted_at IS NULL'
            )
            .all()
        : this.db
            .prepare(
              'SELECT id, name, description, cover_path, is_system, updated_at, deleted_at FROM playlists WHERE updated_at > ?'
            )
            .all(cleanSince)
    ) as DbRow[];

    const activeLikedIds = (
      this.db
        .prepare(
          `SELECT l.track_id
           FROM likes l
           JOIN tracks t ON t.id = l.track_id
           WHERE l.liked = 1 AND t.deleted_at IS NULL
           ORDER BY l.updated_at DESC`
        )
        .all() as DbRow[]
    ).map((r) => String(r.track_id));

    const playlistTrackStmt = this.db.prepare(
      `SELECT pt.track_id
       FROM playlist_tracks pt
       JOIN tracks t ON t.id = pt.track_id
       WHERE pt.playlist_id = ? AND t.deleted_at IS NULL
       ORDER BY pt.position ASC`
    );

    const playlists: SyncPlaylistRecord[] = playlistRows.map((r) => {
      const id = String(r.id);
      const deletedAt = r.deleted_at ? String(r.deleted_at) : null;
      const trackIds =
        id === 'pl-liked'
          ? activeLikedIds
          : deletedAt === null
          ? (playlistTrackStmt.all(id) as DbRow[]).map((tr) => String(tr.track_id))
          : [];

      return {
        id,
        name: String(r.name),
        description: String(r.description ?? ''),
        coverFileName: r.cover_path ? String(r.cover_path) : null,
        isSystem: Number(r.is_system) === 1,
        trackIds,
        updatedAt: String(r.updated_at),
        deletedAt,
      };
    });

    return {
      since: cleanSince,
      serverTime,
      isFullSnapshot,
      artists,
      albums,
      tracks,
      playlists,
      likes,
    };
  }

  applyClientSyncPush(payload: SyncPushPayload): {
    appliedLikes: number;
    appliedPlaylists: number;
    mutated: boolean;
    serverTime: string;
  } {
    let appliedLikes = 0;
    let appliedPlaylists = 0;
    let likedChanged = false;
    const now = new Date().toISOString();

    this.withTransaction(() => {
      const activeTrackStmt = this.db.prepare(
        'SELECT 1 FROM tracks WHERE id = ? AND deleted_at IS NULL LIMIT 1'
      );

      if (Array.isArray(payload.likes)) {
        const existingLikeStmt = this.db.prepare(
          'SELECT liked, updated_at FROM likes WHERE track_id = ?'
        );
        const upsertLikeStmt = this.db.prepare(
          `INSERT INTO likes (track_id, liked, updated_at)
           VALUES (?, ?, ?)
           ON CONFLICT(track_id) DO UPDATE SET liked = excluded.liked, updated_at = excluded.updated_at`
        );

        for (const incoming of payload.likes) {
          if (!incoming || !incoming.trackId || !incoming.updatedAt) continue;
          if (!activeTrackStmt.get(incoming.trackId)) continue;

          const existing = existingLikeStmt.get(incoming.trackId) as DbRow | undefined;
          if (existing && incoming.updatedAt < String(existing.updated_at)) {
            continue;
          }

          upsertLikeStmt.run(
            incoming.trackId,
            incoming.liked ? 1 : 0,
            incoming.updatedAt
          );
          appliedLikes++;
          likedChanged = true;
        }
      }

      if (likedChanged) {
        this.db
          .prepare('UPDATE playlists SET updated_at = ? WHERE id = ?')
          .run(now, 'pl-liked');
      }

      if (Array.isArray(payload.playlists)) {
        const existingPlStmt = this.db.prepare(
          'SELECT id, cover_path, is_system, updated_at FROM playlists WHERE id = ?'
        );
        const insertPlStmt = this.db.prepare(
          `INSERT INTO playlists (id, name, description, cover_path, is_system, updated_at, deleted_at)
           VALUES (?, ?, ?, NULL, 0, ?, NULL)`
        );
        const updatePlStmt = this.db.prepare(
          `UPDATE playlists
           SET name = ?, description = ?, updated_at = ?, deleted_at = NULL
           WHERE id = ?`
        );
        const softDeletePlStmt = this.db.prepare(
          'UPDATE playlists SET deleted_at = ?, updated_at = ? WHERE id = ?'
        );
        const clearPlTracksStmt = this.db.prepare(
          'DELETE FROM playlist_tracks WHERE playlist_id = ?'
        );
        const insertPlTrackStmt = this.db.prepare(
          `INSERT INTO playlist_tracks (playlist_id, track_id, position, updated_at)
           VALUES (?, ?, ?, ?)`
        );

        for (const incoming of payload.playlists) {
          if (!incoming || !incoming.id || incoming.id === 'pl-liked') continue;
          if (!incoming.updatedAt) continue;

          const existing = existingPlStmt.get(incoming.id) as DbRow | undefined;
          if (existing && Number(existing.is_system) === 1) continue;
          if (existing && incoming.updatedAt < String(existing.updated_at)) {
            continue;
          }

          if (incoming.deletedAt) {
            if (existing) {
              softDeletePlStmt.run(
                incoming.deletedAt,
                incoming.updatedAt,
                incoming.id
              );
              clearPlTracksStmt.run(incoming.id);
              appliedPlaylists++;
            }
            continue;
          }

          const cleanName = (incoming.name ?? '').trim() || 'Untitled Playlist';
          const cleanDesc = (incoming.description ?? '').trim();

          if (existing) {
            updatePlStmt.run(cleanName, cleanDesc, incoming.updatedAt, incoming.id);
          } else {
            insertPlStmt.run(incoming.id, cleanName, cleanDesc, incoming.updatedAt);
          }

          clearPlTracksStmt.run(incoming.id);
          const seen = new Set<string>();
          let pos = 0;
          for (const tid of Array.isArray(incoming.trackIds) ? incoming.trackIds : []) {
            if (typeof tid !== 'string' || seen.has(tid)) continue;
            if (!activeTrackStmt.get(tid)) continue;
            seen.add(tid);
            insertPlTrackStmt.run(incoming.id, tid, pos++, incoming.updatedAt);
          }
          appliedPlaylists++;
        }
      }
    });

    return {
      appliedLikes,
      appliedPlaylists,
      mutated: appliedLikes > 0 || appliedPlaylists > 0,
      serverTime: new Date().toISOString(),
    };
  }

  getSnapshot(): LibrarySnapshot {
    const trackRows = this.db
      .prepare(
        `SELECT t.*, COALESCE(l.liked, 0) AS is_liked, alb.cover_path AS album_cover_path
         FROM tracks t
         LEFT JOIN likes l ON l.track_id = t.id
         LEFT JOIN albums alb ON alb.id = t.album_id AND alb.deleted_at IS NULL
         WHERE t.deleted_at IS NULL
         ORDER BY t.added_at DESC, t.disc_no ASC, t.track_no ASC`
      )
      .all() as DbRow[];

    const artistCounts = new Map<string, number>();
    let totalBytes = 0;

    const tracks: Track[] = trackRows.map((row) => {
      const artistId = String(row.artist_id);
      artistCounts.set(artistId, (artistCounts.get(artistId) ?? 0) + 1);
      const size = Number(row.file_size) || 0;
      totalBytes += size;
      const effectiveCover =
        (row.cover_path ? String(row.cover_path) : null) ??
        (row.album_cover_path ? String(row.album_cover_path) : null);

      return {
        id: String(row.id),
        title: String(row.title),
        artistId,
        albumId: String(row.album_id ?? ''),
        albumArtist: String(row.album_artist ?? ''),
        trackNo: Number(row.track_no) || 1,
        discNo: Number(row.disc_no) || 1,
        durationMs: Number(row.duration_ms) || 0,
        genre: String(row.genre ?? 'Unknown'),
        year: Number(row.year) || 0,
        addedAt: String(row.added_at),
        liked: Number(row.is_liked) === 1,
        downloaded: true,
        fileSizeBytes: size,
        sha256: String(row.sha256 ?? ''),
        coverUrl: coverUrlFor(effectiveCover),
      };
    });

    const albumRows = this.db
      .prepare(
        `SELECT id, title, artist_id, cover_path, year, genre
         FROM albums
         WHERE deleted_at IS NULL AND manual = 1
         ORDER BY updated_at DESC, title COLLATE NOCASE ASC`
      )
      .all() as DbRow[];

    const albums: Album[] = albumRows.map((row) => ({
      id: String(row.id),
      title: String(row.title),
      artistId: String(row.artist_id),
      year: Number(row.year) || 0,
      genre: String(row.genre ?? ''),
      coverUrl: coverUrlFor(row.cover_path ? String(row.cover_path) : null),
    }));

    const artistRows = this.db
      .prepare(
        `SELECT id, name, image_path
         FROM artists
         WHERE deleted_at IS NULL
         ORDER BY name COLLATE NOCASE ASC`
      )
      .all() as DbRow[];

    const artists: Artist[] = artistRows.map((row) => {
      const id = String(row.id);
      const count = artistCounts.get(id) ?? 0;
      return {
        id,
        name: String(row.name),
        monthlyLabel: `${count} song${count === 1 ? '' : 's'} in library`,
        imageUrl: coverUrlFor(row.image_path ? String(row.image_path) : null),
      };
    });

    const likedRows = this.db
      .prepare(
        `SELECT l.track_id
         FROM likes l
         JOIN tracks t ON t.id = l.track_id
         WHERE l.liked = 1 AND t.deleted_at IS NULL
         ORDER BY l.updated_at DESC`
      )
      .all() as DbRow[];

    const likedTrackIds = likedRows.map((r) => String(r.track_id));

    const playlistRows = this.db
      .prepare(
        `SELECT id, name, description, cover_path, is_system, updated_at
         FROM playlists
         WHERE deleted_at IS NULL
         ORDER BY is_system DESC, updated_at DESC, name COLLATE NOCASE ASC`
      )
      .all() as DbRow[];

    const playlistTrackStmt = this.db.prepare(
      `SELECT pt.track_id
       FROM playlist_tracks pt
       JOIN tracks t ON t.id = pt.track_id
       WHERE pt.playlist_id = ? AND t.deleted_at IS NULL
       ORDER BY pt.position ASC`
    );

    const playlists: Playlist[] = playlistRows.map((row) => {
      const id = String(row.id);
      const isSystem = Number(row.is_system) === 1;
      const trackIds =
        id === 'pl-liked'
          ? likedTrackIds
          : (playlistTrackStmt.all(id) as DbRow[]).map((r) => String(r.track_id));

      return {
        id,
        name: String(row.name),
        description: String(row.description ?? ''),
        trackIds,
        updatedAt: String(row.updated_at),
        isSystem,
        coverUrl: coverUrlFor(row.cover_path ? String(row.cover_path) : null),
      };
    });

    return { artists, albums, tracks, playlists, totalBytes };
  }

  close(): void {
    this.db.close();
  }
}
