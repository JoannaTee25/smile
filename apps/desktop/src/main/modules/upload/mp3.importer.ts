import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  StagedUploadCommit,
  UploadImportSummary,
  UploadProgressEvent,
  UploadQueueItem,
} from '@smile/shared';
import { ensureLibraryDirs } from '../user/settings.store.ts';
import type { LibraryDatabase } from '../music/library.db.ts';

function coverUrlFor(fileName: string | null | undefined): string | null {
  if (!fileName) return null;
  return `smile-media://cover/${encodeURIComponent(fileName)}`;
}

function extensionForMime(mime?: string): string {
  const lower = (mime ?? '').toLowerCase();
  if (lower.includes('png')) return '.png';
  if (lower.includes('webp')) return '.webp';
  return '.jpg';
}

function extensionForImagePath(imagePath: string): string {
  const ext = path.extname(imagePath).toLowerCase();
  if (ext === '.png') return 'image/png';
  if (ext === '.webp') return 'image/webp';
  return 'image/jpeg';
}

export function saveCoverBuffer(
  musicFolder: string,
  data: Uint8Array,
  mime?: string
): string {
  const { covers } = ensureLibraryDirs(musicFolder);
  const hash = crypto.createHash('sha256').update(data).digest('hex').slice(0, 20);
  const fileName = `${hash}${extensionForMime(mime)}`;
  const destPath = path.join(covers, fileName);
  if (!fs.existsSync(destPath)) {
    fs.writeFileSync(destPath, data);
  }
  return fileName;
}

export function saveCoverFromFile(musicFolder: string, imagePath: string): string {
  const buffer = fs.readFileSync(imagePath);
  return saveCoverBuffer(musicFolder, buffer, extensionForImagePath(imagePath));
}

export function computeFileSha256(
  filePath: string
): Promise<{ sha256: string; size: number }> {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    let size = 0;
    const stream = fs.createReadStream(filePath);
    stream.on('data', (chunk) => {
      const buf = typeof chunk === 'string' ? Buffer.from(chunk) : chunk;
      size += buf.length;
      hash.update(buf);
    });
    stream.on('error', reject);
    stream.on('end', () => resolve({ sha256: hash.digest('hex'), size }));
  });
}

export function collectMp3FilesInFolder(dirPath: string): string[] {
  const found: string[] = [];

  const walk = (current: string): void => {
    const entries = fs.readdirSync(current, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(current, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.mp3')) {
        found.push(fullPath);
      }
    }
  };

  walk(dirPath);
  return found.sort((a, b) => a.localeCompare(b));
}

function cleanTitleFromPath(filePath: string): string {
  return (
    path
      .basename(filePath, path.extname(filePath))
      .replace(/[_-]+/g, ' ')
      .trim() || 'Untitled'
  );
}

export async function processMp3Files(
  filePaths: string[],
  db: LibraryDatabase,
  musicFolder: string,
  onItem?: (item: UploadQueueItem, current: number, total: number) => void
): Promise<UploadQueueItem[]> {
  const { tracks: tracksDir } = ensureLibraryDirs(musicFolder);
  const { parseFile, selectCover } = await import('music-metadata');
  const results: UploadQueueItem[] = [];
  const total = filePaths.length;

  for (let index = 0; index < total; index += 1) {
    const filePath = filePaths[index];
    const current = index + 1;
    const queueId = `up-${crypto.randomUUID()}`;
    const fileName = path.basename(filePath);

    let item: UploadQueueItem;

    if (!fileName.toLowerCase().endsWith('.mp3')) {
      item = {
        id: queueId,
        fileName,
        fileSizeBytes: fs.existsSync(filePath) ? fs.statSync(filePath).size : 0,
        status: 'invalid',
        progress: 0,
        error: 'Not an MP3',
        title: cleanTitleFromPath(filePath),
        artist: '',
        album: '',
        albumArtist: '',
        trackNo: '',
        discNo: '',
        year: '',
        genre: '',
      };
      results.push(item);
      onItem?.(item, current, total);
      continue;
    }

    try {
      const stat = fs.statSync(filePath);
      if (!stat.isFile() || stat.size === 0) {
        throw new Error('Empty or unreadable file');
      }

      const { sha256, size } = await computeFileSha256(filePath);
      const duplicate = db.findActiveTrackBySha256(sha256);
      if (duplicate) {
        item = {
          id: queueId,
          fileName,
          fileSizeBytes: size,
          status: 'duplicate',
          progress: 100,
          error: 'Already in library – skipped',
          title: duplicate.title,
          artist: '',
          album: '',
          albumArtist: '',
          trackNo: '',
          discNo: '',
          year: '',
          genre: '',
          sha256,
          trackId: duplicate.id,
        };
        results.push(item);
        onItem?.(item, current, total);
        continue;
      }

      const metadata = await parseFile(filePath, { duration: true });
      const common = metadata.common;

      const coverPicture = selectCover(common.picture) ?? common.picture?.[0];
      const coverFileName = coverPicture
        ? saveCoverBuffer(musicFolder, coverPicture.data, coverPicture.format)
        : null;
      const coverUrl = coverUrlFor(coverFileName);

      const title = common.title?.trim() || cleanTitleFromPath(filePath);
      const artist = common.artist?.trim() || 'Unknown Artist';
      const trackNo = common.trackNumber ?? 1;
      const discNo = common.discNumber ?? 1;
      const year = common.year ?? new Date().getFullYear();
      const genre = common.genres?.[0]?.trim() || 'Unknown';
      const durationMs = Math.max(
        1000,
        Math.round((metadata.format.duration ?? 0) * 1000)
      );

      const trackId = crypto.randomUUID();
      const storedFileName = `${trackId}.mp3`;
      const destPath = path.join(tracksDir, storedFileName);
      fs.copyFileSync(filePath, destPath);

      try {
        db.insertImportedTrack({
          id: trackId,
          title,
          artist,
          trackNo,
          discNo,
          durationMs,
          genre,
          year,
          fileName: storedFileName,
          fileSizeBytes: size,
          sha256,
          coverFileName,
        });
      } catch (dbErr) {
        try {
          fs.unlinkSync(destPath);
        } catch {
          // ignore cleanup failure
        }
        throw dbErr;
      }

      item = {
        id: queueId,
        fileName,
        fileSizeBytes: size,
        status: 'uploaded',
        progress: 100,
        title,
        artist,
        album: '',
        albumArtist: '',
        trackNo: String(trackNo),
        discNo: String(discNo),
        year: String(year),
        genre,
        trackId,
        coverUrl,
        coverFileName,
        durationMs,
        sha256,
      };
    } catch {
      item = {
        id: queueId,
        fileName,
        fileSizeBytes: fs.existsSync(filePath) ? fs.statSync(filePath).size : 0,
        status: 'invalid',
        progress: 0,
        error: 'Corrupt or invalid MP3',
        title: cleanTitleFromPath(filePath),
        artist: '',
        album: '',
        albumArtist: '',
        trackNo: '',
        discNo: '',
        year: '',
        genre: '',
      };
    }

    results.push(item);
    onItem?.(item, current, total);
  }

  return results;
}

export async function importMp3Targets(
  inputPaths: string[],
  db: LibraryDatabase,
  musicFolder: string,
  onProgress?: (event: UploadProgressEvent) => void
): Promise<{ items: UploadQueueItem[]; summary: UploadImportSummary }> {
  let hasDirectory = false;
  const expanded: string[] = [];
  const seen = new Set<string>();

  const pushUnique = (targetPath: string): void => {
    const normalized = path.resolve(targetPath);
    if (!seen.has(normalized)) {
      seen.add(normalized);
      expanded.push(targetPath);
    }
  };

  for (const inputPath of inputPaths) {
    if (!inputPath || typeof inputPath !== 'string') continue;
    try {
      if (fs.existsSync(inputPath) && fs.statSync(inputPath).isDirectory()) {
        hasDirectory = true;
        const folderMp3s = collectMp3FilesInFolder(inputPath);
        for (const mp3Path of folderMp3s) {
          pushUnique(mp3Path);
        }
      } else {
        pushUnique(inputPath);
      }
    } catch {
      pushUnique(inputPath);
    }
  }

  const sourceKind: UploadImportSummary['sourceKind'] = hasDirectory
    ? 'folder'
    : inputPaths.length === 1
    ? 'file'
    : 'files';

  const label =
    inputPaths.length === 1
      ? path.basename(inputPaths[0]) || inputPaths[0]
      : `${inputPaths.length} files`;

  const items = await processMp3Files(
    expanded,
    db,
    musicFolder,
    (item, current, total) => {
      onProgress?.({ item, current, total });
    }
  );

  const newlyImportedItems = items.filter((i) => i.status === 'uploaded');
  const alreadyExistingItems = items.filter((i) => i.status === 'duplicate');
  const invalidItems = items.filter((i) => i.status === 'invalid');

  const summary: UploadImportSummary = {
    sourceKind,
    label,
    totalMp3Found: newlyImportedItems.length + alreadyExistingItems.length,
    newlyImportedCount: newlyImportedItems.length,
    alreadyExistingCount: alreadyExistingItems.length,
    invalidCount: invalidItems.length,
    alreadyExistingTitles: alreadyExistingItems.map(
      (i) => i.title || i.fileName
    ),
    newlyImportedTitles: newlyImportedItems.map((i) => i.title || i.fileName),
  };

  return { items, summary };
}

export async function commitStagedUpload(
  payload: StagedUploadCommit,
  db: LibraryDatabase,
  musicFolder: string
): Promise<UploadQueueItem> {
  const fileName = path.basename(payload.sourcePath);
  const artist = payload.artist.trim();
  if (!artist) {
    throw new Error('Artist name is required before importing.');
  }
  if (!fs.existsSync(payload.sourcePath)) {
    throw new Error('Source MP3 file no longer exists on disk.');
  }

  const { tracks: tracksDir } = ensureLibraryDirs(musicFolder);
  const { sha256, size } = await computeFileSha256(payload.sourcePath);
  const duplicate = db.findActiveTrackBySha256(sha256);
  if (duplicate) {
    return {
      id: `up-${crypto.randomUUID()}`,
      fileName,
      fileSizeBytes: size,
      status: 'duplicate',
      progress: 100,
      error: 'Already in library – skipped',
      title: duplicate.title,
      artist,
      album: payload.album,
      albumArtist: payload.albumArtist,
      trackNo: String(payload.trackNo || 1),
      discNo: String(payload.discNo || 1),
      year: String(payload.year || new Date().getFullYear()),
      genre: payload.genre || 'Unknown',
      sha256,
      trackId: duplicate.id,
    };
  }

  const { parseFile } = await import('music-metadata');
  const metadata = await parseFile(payload.sourcePath, { duration: true });
  const durationMs = Math.max(
    1000,
    Math.round((metadata.format.duration ?? 0) * 1000)
  );

  const coverFileName = payload.coverImagePath
    ? saveCoverFromFile(musicFolder, payload.coverImagePath)
    : payload.existingCoverFileName ?? null;
  const coverUrl = coverUrlFor(coverFileName);

  const trackId = crypto.randomUUID();
  const storedFileName = `${trackId}.mp3`;
  const destPath = path.join(tracksDir, storedFileName);
  fs.copyFileSync(payload.sourcePath, destPath);

  const title = payload.title.trim() || cleanTitleFromPath(payload.sourcePath);
  const trackNo = payload.trackNo > 0 ? Math.round(payload.trackNo) : 1;
  const discNo = payload.discNo > 0 ? Math.round(payload.discNo) : 1;
  const year = payload.year > 0 ? Math.round(payload.year) : new Date().getFullYear();
  const genre = payload.genre.trim() || 'Unknown';

  try {
    db.insertImportedTrack({
      id: trackId,
      title,
      artist,
      trackNo,
      discNo,
      durationMs,
      genre,
      year,
      fileName: storedFileName,
      fileSizeBytes: size,
      sha256,
      coverFileName,
    });
  } catch (err) {
    try {
      fs.unlinkSync(destPath);
    } catch {
      // ignore cleanup failure
    }
    throw err;
  }

  return {
    id: `up-${crypto.randomUUID()}`,
    fileName,
    fileSizeBytes: size,
    status: 'uploaded',
    progress: 100,
    title,
    artist,
    album: '',
    albumArtist: '',
    trackNo: String(trackNo),
    discNo: String(discNo),
    year: String(year),
    genre,
    trackId,
    coverUrl,
    coverFileName,
    durationMs,
    sha256,
  };
}
