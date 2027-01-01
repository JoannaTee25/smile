import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron';
import { join } from 'node:path';
import type {
  CreateAlbumInput,
  DesktopSettings,
  StagedUploadCommit,
  TrackMetadataPatch,
} from '@smile/shared';
import { SettingsStore } from './modules/user/settings.store.ts';
import { LibraryDatabase } from './modules/music/library.db.ts';
import {
  collectMp3FilesInFolder,
  commitStagedUpload,
  processMp3Files,
  saveCoverFromFile,
} from './modules/upload/mp3.importer.ts';
import {
  registerMediaProtocolHandler,
  registerMediaSchemePrivileges,
} from './modules/player/media.protocol.ts';

registerMediaSchemePrivileges();

let settingsStore: SettingsStore;
let libraryDb: LibraryDatabase;
let mainWindow: BrowserWindow | null = null;

function createWindow(): void {
  mainWindow = new BrowserWindow({
    title: 'Smile',
    width: 1280,
    height: 820,
    minWidth: 1100,
    minHeight: 700,
    backgroundColor: '#121212',
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.on('ready-to-show', () => {
    mainWindow?.show();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url);
    return { action: 'deny' };
  });

  if (process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL']);
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'));
  }
}

function registerIpcHandlers(): void {
  ipcMain.handle('library:getSnapshot', () => libraryDb.getSnapshot());

  ipcMain.handle('settings:get', () => settingsStore.get());

  ipcMain.handle('settings:update', (_event, patch: Partial<DesktopSettings>) => {
    const previous = settingsStore.get();
    const next = settingsStore.update(patch);

    if (next.musicFolder !== previous.musicFolder) {
      libraryDb.close();
      libraryDb = new LibraryDatabase(next.musicFolder);
    }

    return { settings: next, snapshot: libraryDb.getSnapshot() };
  });

  ipcMain.handle('dialog:pickMusicFolder', async () => {
    const options: Electron.OpenDialogOptions = {
      title: 'Choose Smile Music Library Folder',
      defaultPath: settingsStore.get().musicFolder,
      properties: ['openDirectory', 'createDirectory'],
    };
    const result = mainWindow
      ? await dialog.showOpenDialog(mainWindow, options)
      : await dialog.showOpenDialog(options);
    if (result.canceled || result.filePaths.length === 0) return null;
    return result.filePaths[0];
  });

  ipcMain.handle('dialog:pickMp3Files', async () => {
    const options: Electron.OpenDialogOptions = {
      title: 'Select MP3 Files to Import',
      properties: ['openFile', 'multiSelections'],
      filters: [{ name: 'MP3 Audio', extensions: ['mp3'] }],
    };
    const result = mainWindow
      ? await dialog.showOpenDialog(mainWindow, options)
      : await dialog.showOpenDialog(options);
    if (result.canceled) return [];
    return result.filePaths;
  });

  ipcMain.handle('dialog:pickMp3Folder', async () => {
    const options: Electron.OpenDialogOptions = {
      title: 'Select Folder Containing MP3 Files',
      properties: ['openDirectory'],
    };
    const result = mainWindow
      ? await dialog.showOpenDialog(mainWindow, options)
      : await dialog.showOpenDialog(options);
    if (result.canceled || result.filePaths.length === 0) return [];
    return collectMp3FilesInFolder(result.filePaths[0]);
  });

  ipcMain.handle('dialog:pickCoverImage', async () => {
    const options: Electron.OpenDialogOptions = {
      title: 'Select Cover Image',
      properties: ['openFile'],
      filters: [{ name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'webp'] }],
    };
    const result = mainWindow
      ? await dialog.showOpenDialog(mainWindow, options)
      : await dialog.showOpenDialog(options);
    if (result.canceled || result.filePaths.length === 0) return null;
    return result.filePaths[0];
  });

  ipcMain.handle('upload:importFiles', async (event, filePaths: string[]) => {
    const cleanPaths = Array.isArray(filePaths)
      ? filePaths.filter((p): p is string => typeof p === 'string' && p.length > 0)
      : [];

    const items = await processMp3Files(
      cleanPaths,
      libraryDb,
      settingsStore.get().musicFolder,
      (item) => {
        if (!event.sender.isDestroyed()) {
          event.sender.send('upload:progress', item);
        }
      }
    );

    return { items, snapshot: libraryDb.getSnapshot() };
  });

  ipcMain.handle(
    'upload:commitStaged',
    async (_event, payload: StagedUploadCommit) => {
      const item = await commitStagedUpload(
        payload,
        libraryDb,
        settingsStore.get().musicFolder
      );
      return { item, snapshot: libraryDb.getSnapshot() };
    }
  );

  ipcMain.handle(
    'music:updateTracksMetadata',
    (_event, trackIds: string[], patch: TrackMetadataPatch) => {
      const coverFileName = patch.coverImagePath
        ? saveCoverFromFile(settingsStore.get().musicFolder, patch.coverImagePath)
        : undefined;

      const { coverImagePath: _ignored, ...rest } = patch;
      return libraryDb.updateTracksMetadata(trackIds, {
        ...rest,
        ...(coverFileName !== undefined ? { coverFileName } : {}),
      });
    }
  );

  ipcMain.handle('music:deleteTracks', (_event, trackIds: string[]) =>
    libraryDb.deleteTracks(trackIds)
  );

  ipcMain.handle('music:toggleLike', (_event, trackId: string) =>
    libraryDb.toggleLike(trackId)
  );

  ipcMain.handle('music:createAlbum', (_event, input: CreateAlbumInput) => {
    const coverFileName = input.coverImagePath
      ? saveCoverFromFile(settingsStore.get().musicFolder, input.coverImagePath)
      : null;
    return libraryDb.createAlbum({
      title: input.title,
      artist: input.artist,
      year: input.year,
      genre: input.genre,
      coverFileName,
    });
  });

  ipcMain.handle('music:deleteAlbum', (_event, albumId: string) =>
    libraryDb.deleteAlbum(albumId)
  );

  ipcMain.handle(
    'music:addTracksToAlbum',
    (_event, albumId: string, trackIds: string[]) =>
      libraryDb.addTracksToAlbum(albumId, trackIds)
  );

  ipcMain.handle('music:removeTrackFromAlbum', (_event, trackId: string) =>
    libraryDb.removeTrackFromAlbum(trackId)
  );

  ipcMain.handle('playlist:create', (_event, name: string, description?: string) =>
    libraryDb.createPlaylist(name, description)
  );

  ipcMain.handle('playlist:delete', (_event, playlistId: string) =>
    libraryDb.deletePlaylist(playlistId)
  );

  ipcMain.handle(
    'playlist:addTrack',
    (_event, playlistId: string, trackId: string) =>
      libraryDb.addTrackToPlaylist(playlistId, trackId)
  );

  ipcMain.handle(
    'playlist:addTracks',
    (_event, playlistId: string, trackIds: string[]) =>
      libraryDb.addTracksToPlaylist(playlistId, trackIds)
  );

  ipcMain.handle(
    'playlist:removeTrack',
    (_event, playlistId: string, trackId: string) =>
      libraryDb.removeTrackFromPlaylist(playlistId, trackId)
  );

  ipcMain.handle('player:recordPlay', (_event, trackId: string) => {
    libraryDb.recordPlay(trackId);
  });
}

app.whenReady().then(() => {
  settingsStore = new SettingsStore(app.getPath('userData'), app.getPath('music'));
  const initialSettings = settingsStore.get();
  libraryDb = new LibraryDatabase(initialSettings.musicFolder);

  registerMediaProtocolHandler(
    () => libraryDb,
    () => settingsStore.get().musicFolder
  );
  registerIpcHandlers();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('before-quit', () => {
  libraryDb?.close();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
