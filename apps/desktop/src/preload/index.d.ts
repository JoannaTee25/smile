import type {
  Album,
  CreateAlbumInput,
  DesktopSettings,
  DesktopSyncInfo,
  LibrarySnapshot,
  Playlist,
  StagedUploadCommit,
  TrackMetadataPatch,
  UploadImportSummary,
  UploadProgressEvent,
  UploadQueueItem,
} from '@smile/shared';

export interface SmileApi {
  platform: NodeJS.Platform;
  appVersion: string;
  getPathForFile: (file: File) => string;
  getSnapshot: () => Promise<LibrarySnapshot>;
  getSettings: () => Promise<DesktopSettings>;
  updateSettings: (
    patch: Partial<DesktopSettings>
  ) => Promise<{ settings: DesktopSettings; snapshot: LibrarySnapshot }>;
  getSyncInfo: () => Promise<DesktopSyncInfo>;
  refreshPairingCode: () => Promise<DesktopSyncInfo>;
  selectSyncHost: (host: string) => Promise<DesktopSyncInfo>;
  revokePairedDevice: (deviceId: string) => Promise<DesktopSyncInfo>;
  pickMusicFolder: () => Promise<string | null>;
  pickMp3Files: () => Promise<string[]>;
  pickMp3Folder: () => Promise<string | null>;
  pickCoverImage: () => Promise<string | null>;
  importFiles: (filePaths: string[]) => Promise<{
    items: UploadQueueItem[];
    summary: UploadImportSummary;
    snapshot: LibrarySnapshot;
  }>;
  commitStagedUpload: (
    payload: StagedUploadCommit
  ) => Promise<{ item: UploadQueueItem; snapshot: LibrarySnapshot }>;
  updateTracksMetadata: (
    trackIds: string[],
    patch: TrackMetadataPatch
  ) => Promise<LibrarySnapshot>;
  deleteTracks: (trackIds: string[]) => Promise<LibrarySnapshot>;
  toggleLike: (trackId: string) => Promise<LibrarySnapshot>;
  createAlbum: (
    input: CreateAlbumInput
  ) => Promise<{ album: Album; snapshot: LibrarySnapshot }>;
  deleteAlbum: (albumId: string) => Promise<LibrarySnapshot>;
  addTracksToAlbum: (
    albumId: string,
    trackIds: string[]
  ) => Promise<LibrarySnapshot>;
  removeTrackFromAlbum: (trackId: string) => Promise<LibrarySnapshot>;
  createPlaylist: (
    name: string,
    description?: string
  ) => Promise<{ playlist: Playlist; snapshot: LibrarySnapshot }>;
  deletePlaylist: (playlistId: string) => Promise<LibrarySnapshot>;
  addTrackToPlaylist: (
    playlistId: string,
    trackId: string
  ) => Promise<LibrarySnapshot>;
  addTracksToPlaylist: (
    playlistId: string,
    trackIds: string[]
  ) => Promise<LibrarySnapshot>;
  removeTrackFromPlaylist: (
    playlistId: string,
    trackId: string
  ) => Promise<LibrarySnapshot>;
  recordPlay: (trackId: string) => Promise<void>;
  onUploadProgress: (
    callback: (event: UploadProgressEvent) => void
  ) => () => void;
  onSyncInfoChanged: (callback: (info: DesktopSyncInfo) => void) => () => void;
  onSnapshotChanged: (callback: (snapshot: LibrarySnapshot) => void) => () => void;
}

declare global {
  interface Window {
    smile?: SmileApi;
  }
}
