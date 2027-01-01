export type UploadStatus =
  | 'queued'
  | 'uploading'
  | 'uploaded'
  | 'duplicate'
  | 'missing-meta'
  | 'invalid';

export interface UploadQueueItem {
  id: string;
  fileName: string;
  fileSizeBytes: number;
  status: UploadStatus;
  progress: number;
  error?: string;
  title: string;
  artist: string;
  album: string;
  albumArtist: string;
  trackNo: string;
  discNo: string;
  year: string;
  genre: string;
  sourcePath?: string;
  trackId?: string;
  coverUrl?: string | null;
  coverFileName?: string | null;
  durationMs?: number;
  sha256?: string;
}

export interface StagedUploadCommit {
  sourcePath: string;
  title: string;
  artist: string;
  album: string;
  albumArtist: string;
  trackNo: number;
  discNo: number;
  year: number;
  genre: string;
  coverImagePath?: string;
  existingCoverFileName?: string | null;
}

export interface UploadImportSummary {
  sourceKind: 'file' | 'files' | 'folder';
  label: string;
  totalMp3Found: number;
  newlyImportedCount: number;
  alreadyExistingCount: number;
  invalidCount: number;
  alreadyExistingTitles: string[];
  newlyImportedTitles: string[];
}

export interface UploadProgressEvent {
  item: UploadQueueItem;
  current: number;
  total: number;
}
