export interface Artist {
  id: string;
  name: string;
  monthlyLabel: string;
}

export interface Album {
  id: string;
  title: string;
  artistId: string;
  year: number;
  genre: string;
}

export interface Track {
  id: string;
  title: string;
  artistId: string;
  albumId: string;
  trackNo: number;
  durationMs: number;
  genre: string;
  year: number;
  addedAt: string;
  liked: boolean;
  downloaded: boolean;
  fileSizeBytes?: number;
}

export interface Playlist {
  id: string;
  name: string;
  description: string;
  trackIds: string[];
  updatedAt: string;
  isSystem?: boolean;
}

export type SyncState =
  | 'synced'
  | 'syncing'
  | 'laptop-not-found'
  | 'never-paired';

export interface SyncStatus {
  state: SyncState;
  lastSyncedAt: string | null;
  deviceName: string;
}

export interface BrowseCategory {
  id: string;
  label: string;
  kind: 'genre' | 'decade' | 'downloaded';
  value: string;
  colors: readonly [string, string];
}

export interface UploadQueueItem {
  id: string;
  fileName: string;
  fileSizeBytes: number;
  status:
    | 'queued'
    | 'uploading'
    | 'uploaded'
    | 'duplicate'
    | 'missing-meta'
    | 'invalid';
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
}
