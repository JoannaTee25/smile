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

export interface PairedDeviceInfo {
  id: string;
  name: string;
  lastSyncedAt: string | null;
}

export interface PairingSessionInfo {
  code: string;
  host: string;
  port: number;
  qrPayload: string;
  expiresAt: string;
}

export interface DesktopSyncInfo {
  running: boolean;
  port: number;
  lanAddresses: string[];
  selectedHost: string;
  mdnsActive: boolean;
  mdnsName: string;
  pairingSession: PairingSessionInfo;
  pairedDevices: PairedDeviceInfo[];
  error?: string | null;
}

export interface PairRequest {
  code: string;
  deviceName?: string;
}

export interface PairResponse {
  deviceId: string;
  laptopName: string;
  token: string;
  serverTime: string;
}

export interface SyncArtistRecord {
  id: string;
  name: string;
  imageFileName: string | null;
  updatedAt: string;
  deletedAt: string | null;
}

export interface SyncAlbumRecord {
  id: string;
  title: string;
  artistId: string;
  coverFileName: string | null;
  year: number;
  genre: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface SyncTrackRecord {
  id: string;
  title: string;
  artistId: string;
  albumId: string;
  trackNo: number;
  discNo: number;
  durationMs: number;
  genre: string;
  year: number;
  fileSizeBytes: number;
  sha256: string;
  coverFileName: string | null;
  addedAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface SyncPlaylistRecord {
  id: string;
  name: string;
  description: string;
  coverFileName: string | null;
  isSystem: boolean;
  trackIds: string[];
  updatedAt: string;
  deletedAt: string | null;
}

export interface SyncLikeRecord {
  trackId: string;
  liked: boolean;
  updatedAt: string;
}

export interface SyncChangesResponse {
  since: string | null;
  serverTime: string;
  isFullSnapshot: boolean;
  artists: SyncArtistRecord[];
  albums: SyncAlbumRecord[];
  tracks: SyncTrackRecord[];
  playlists: SyncPlaylistRecord[];
  likes: SyncLikeRecord[];
}

export interface SyncPlaylistPushRecord {
  id: string;
  name: string;
  description: string;
  trackIds: string[];
  updatedAt: string;
  deletedAt?: string | null;
}

export interface SyncPushPayload {
  likes?: SyncLikeRecord[];
  playlists?: SyncPlaylistPushRecord[];
}

export interface SyncPushResponse {
  ok: true;
  appliedLikes: number;
  appliedPlaylists: number;
  serverTime: string;
}
