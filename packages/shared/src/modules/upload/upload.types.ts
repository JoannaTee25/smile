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
  durationMs?: number;
  sha256?: string;
}
