import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type {
  Album,
  Artist,
  LibrarySnapshot,
  Playlist,
  Track,
  TrackMetadataPatch,
} from '@smile/shared';
import { ensureLibraryDirs } from '../user/settings.store.ts';

export interface InsertImportedTrackInput {
  id: string;
  title: string;
  artist: string;
  album: string;
  albumArtist: string;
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
        updated_at TEXT NOT NULL,
        deleted_at TEXT
      );

      CREATE TABLE IF NOT EXISTS tracks (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        artist_id TEXT NOT NULL,
        album_id TEXT NOT NULL,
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

  private findOrCreateAlbum(
    title: string,
    artistId: string,
    year: number,
    genre: string,
    coverFileName: string | null,
    now: string
  ): string {
    const clean = title.trim() || 'Singles';
    const existing = this.db
      .prepare(
        `SELECT id, cover_path, year, genre, deleted_at
         FROM albums
         WHERE LOWER(title) = LOWER(?) AND artist_id = ?
         LIMIT 1`
      )
      .get(clean, artistId) as DbRow | undefined;

    if (existing) {
      const id = String(existing.id);
      const nextCover = existing.cover_path
        ? String(existing.cover_path)
        : coverFileName;
      const nextYear = Number(existing.year) > 0 ? Number(existing.year) : year;
      const nextGenre =
        typeof existing.genre === 'string' && existing.genre.trim()
          ? existing.genre
          : genre;

      if (
        existing.deleted_at ||
        nextCover !== existing.cover_path ||
        nextYear !== existing.year ||
        nextGenre !== existing.genre
      ) {
        this.db
          .prepare(
            `UPDATE albums
             SET title = ?, cover_path = ?, year = ?, genre = ?, deleted_at = NULL, updated_at = ?
             WHERE id = ?`
          )
          .run(clean, nextCover ?? null, nextYear, nextGenre, now, id);
      }
      return id;
    }

    const id = `alb-${crypto.randomUUID()}`;
    this.db
      .prepare(
        `INSERT INTO albums (id, title, artist_id, cover_path, year, genre, updated_at, deleted_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, NULL)`
      )
      .run(id, clean, artistId, coverFileName ?? null, year, genre, now);
    return id;
  }

  insertImportedTrack(input: InsertImportedTrackInput): void {
    const now = new Date().toISOString();
    this.withTransaction(() => {
      const artistId = this.findOrCreateArtist(input.artist, now);
      const albumArtist = input.albumArtist.trim() || input.artist.trim();
      const albumArtistId =
        albumArtist.toLowerCase() === input.artist.trim().toLowerCase()
          ? artistId
          : this.findOrCreateArtist(albumArtist, now);
      const albumId = this.findOrCreateAlbum(
        input.album,
        albumArtistId,
        input.year,
        input.genre,
        input.coverFileName,
        now
      );

      this.db
        .prepare(
          `INSERT INTO tracks (
             id, title, artist_id, album_id, album_artist,
             track_no, disc_no, duration_ms, genre, year,
             file_path, file_size, sha256, cover_path,
             added_at, updated_at, deleted_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`
        )
        .run(
          input.id,
          input.title.trim() || 'Untitled',
          artistId,
          albumId,
          albumArtist,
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
            `SELECT t.*, a.name AS artist_name, alb.title AS album_title, alb.artist_id AS album_owner_id
             FROM tracks t
             JOIN artists a ON a.id = t.artist_id
             JOIN albums alb ON alb.id = t.album_id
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
        const nextAlbumTitle =
          patch.album !== undefined && patch.album.trim()
            ? patch.album.trim()
            : String(row.album_title);
        const nextAlbumArtist =
          patch.albumArtist !== undefined && patch.albumArtist.trim()
            ? patch.albumArtist.trim()
            : patch.artist !== undefined && patch.artist.trim()
            ? patch.artist.trim()
            : String(row.album_artist || nextArtistName);
        const nextTrackNo =
          patch.trackNo !== undefined && Number.isFinite(patch.trackNo) && patch.trackNo > 0
            ? Math.round(patch.trackNo)
            : Number(row.track_no);
        const nextDiscNo =
          patch.discNo !== undefined && Number.isFinite(patch.discNo) && patch.discNo > 0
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
        const albumOwnerId =
          nextAlbumArtist.toLowerCase() === nextArtistName.toLowerCase()
            ? nextArtistId
            : this.findOrCreateArtist(nextAlbumArtist, now);

        const nextAlbumId = this.findOrCreateAlbum(
          nextAlbumTitle,
          albumOwnerId,
          nextYear,
          nextGenre,
          nextCoverFile,
          now
        );

        this.db
          .prepare(
            `UPDATE tracks
             SET title = ?, artist_id = ?, album_id = ?, album_artist = ?,
                 track_no = ?, disc_no = ?, year = ?, genre = ?, cover_path = ?,
                 updated_at = ?
             WHERE id = ?`
          )
          .run(
            nextTitle,
            nextArtistId,
            nextAlbumId,
            nextAlbumArtist,
            nextTrackNo,
            nextDiscNo,
            nextYear,
            nextGenre,
            nextCoverFile,
            now,
            trackId
          );

        if (patch.coverFileName) {
          this.db
            .prepare('UPDATE albums SET cover_path = ?, updated_at = ? WHERE id = ?')
            .run(patch.coverFileName, now, nextAlbumId);
        }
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
    this.db
      .prepare(
        `UPDATE albums
         SET deleted_at = ?, updated_at = ?
         WHERE deleted_at IS NULL
           AND id NOT IN (SELECT DISTINCT album_id FROM tracks WHERE deleted_at IS NULL)`
      )
      .run(now, now);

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
    if (playlistId === 'pl-liked') return this.toggleLike(trackId);
    const now = new Date().toISOString();

    const exists = this.db
      .prepare(
        'SELECT 1 FROM playlist_tracks WHERE playlist_id = ? AND track_id = ?'
      )
      .get(playlistId, trackId);

    if (!exists) {
      const posRow = this.db
        .prepare(
          'SELECT COALESCE(MAX(position), -1) AS max_pos FROM playlist_tracks WHERE playlist_id = ?'
        )
        .get(playlistId) as DbRow | undefined;
      const nextPos = Number(posRow?.max_pos ?? -1) + 1;

      this.db
        .prepare(
          `INSERT INTO playlist_tracks (playlist_id, track_id, position, updated_at)
           VALUES (?, ?, ?, ?)`
        )
        .run(playlistId, trackId, nextPos, now);
      this.db
        .prepare('UPDATE playlists SET updated_at = ? WHERE id = ?')
        .run(now, playlistId);
    }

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

  getSnapshot(): LibrarySnapshot {
    const trackRows = this.db
      .prepare(
        `SELECT t.*, COALESCE(l.liked, 0) AS is_liked, alb.cover_path AS album_cover_path
         FROM tracks t
         LEFT JOIN likes l ON l.track_id = t.id
         LEFT JOIN albums alb ON alb.id = t.album_id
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
        albumId: String(row.album_id),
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
         WHERE deleted_at IS NULL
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
