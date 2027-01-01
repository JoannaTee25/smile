import { contextBridge, ipcRenderer, webUtils } from 'electron';
import type {
  CreateAlbumInput,
  DesktopSettings,
  DesktopSyncInfo,
  LibrarySnapshot,
  StagedUploadCommit,
  TrackMetadataPatch,
  UploadProgressEvent,
} from '@smile/shared';

const smileApi = {
  platform: process.platform,
  appVersion: '0.3.0',

  getPathForFile: (file: File): string => webUtils.getPathForFile(file),

  getSnapshot: () => ipcRenderer.invoke('library:getSnapshot'),
  getSettings: () => ipcRenderer.invoke('settings:get'),
  updateSettings: (patch: Partial<DesktopSettings>) =>
    ipcRenderer.invoke('settings:update', patch),

  getSyncInfo: () => ipcRenderer.invoke('sync:getInfo'),
  refreshPairingCode: () => ipcRenderer.invoke('sync:refreshPairingCode'),
  selectSyncHost: (host: string) => ipcRenderer.invoke('sync:selectHost', host),
  revokePairedDevice: (deviceId: string) =>
    ipcRenderer.invoke('sync:revokeDevice', deviceId),

  pickMusicFolder: () => ipcRenderer.invoke('dialog:pickMusicFolder'),
  pickMp3Files: () => ipcRenderer.invoke('dialog:pickMp3Files'),
  pickMp3Folder: () => ipcRenderer.invoke('dialog:pickMp3Folder'),
  pickCoverImage: () => ipcRenderer.invoke('dialog:pickCoverImage'),

  importFiles: (filePaths: string[]) =>
    ipcRenderer.invoke('upload:importFiles', filePaths),
  commitStagedUpload: (payload: StagedUploadCommit) =>
    ipcRenderer.invoke('upload:commitStaged', payload),

  updateTracksMetadata: (trackIds: string[], patch: TrackMetadataPatch) =>
    ipcRenderer.invoke('music:updateTracksMetadata', trackIds, patch),
  deleteTracks: (trackIds: string[]) =>
    ipcRenderer.invoke('music:deleteTracks', trackIds),
  toggleLike: (trackId: string) =>
    ipcRenderer.invoke('music:toggleLike', trackId),

  createAlbum: (input: CreateAlbumInput) =>
    ipcRenderer.invoke('music:createAlbum', input),
  deleteAlbum: (albumId: string) =>
    ipcRenderer.invoke('music:deleteAlbum', albumId),
  addTracksToAlbum: (albumId: string, trackIds: string[]) =>
    ipcRenderer.invoke('music:addTracksToAlbum', albumId, trackIds),
  removeTrackFromAlbum: (trackId: string) =>
    ipcRenderer.invoke('music:removeTrackFromAlbum', trackId),

  createPlaylist: (name: string, description?: string) =>
    ipcRenderer.invoke('playlist:create', name, description),
  deletePlaylist: (playlistId: string) =>
    ipcRenderer.invoke('playlist:delete', playlistId),
  addTrackToPlaylist: (playlistId: string, trackId: string) =>
    ipcRenderer.invoke('playlist:addTrack', playlistId, trackId),
  addTracksToPlaylist: (playlistId: string, trackIds: string[]) =>
    ipcRenderer.invoke('playlist:addTracks', playlistId, trackIds),
  removeTrackFromPlaylist: (playlistId: string, trackId: string) =>
    ipcRenderer.invoke('playlist:removeTrack', playlistId, trackId),

  recordPlay: (trackId: string) =>
    ipcRenderer.invoke('player:recordPlay', trackId),

  onUploadProgress: (
    callback: (event: UploadProgressEvent) => void
  ): (() => void) => {
    const listener = (
      _event: Electron.IpcRendererEvent,
      payload: UploadProgressEvent
    ) => {
      callback(payload);
    };
    ipcRenderer.on('upload:progress', listener);
    return () => {
      ipcRenderer.removeListener('upload:progress', listener);
    };
  },

  onSyncInfoChanged: (callback: (info: DesktopSyncInfo) => void): (() => void) => {
    const listener = (_event: Electron.IpcRendererEvent, info: DesktopSyncInfo) => {
      callback(info);
    };
    ipcRenderer.on('sync:infoChanged', listener);
    return () => {
      ipcRenderer.removeListener('sync:infoChanged', listener);
    };
  },

  onSnapshotChanged: (callback: (snapshot: LibrarySnapshot) => void): (() => void) => {
    const listener = (_event: Electron.IpcRendererEvent, snapshot: LibrarySnapshot) => {
      callback(snapshot);
    };
    ipcRenderer.on('library:snapshotChanged', listener);
    return () => {
      ipcRenderer.removeListener('library:snapshotChanged', listener);
    };
  },
};

contextBridge.exposeInMainWorld('smile', smileApi);
