import React, { createContext, useContext, useMemo, useState } from 'react';
import {
  type Album,
  type Artist,
  type Playlist,
  type SyncStatus,
  type Track,
  type UploadQueueItem,
  mockAlbums,
  mockArtists,
  mockInitialUploadQueue,
  mockPlaylists,
  mockSyncStatus,
  mockTracks,
} from '@smile/shared';

interface DesktopSettings {
  musicFolder: string;
  syncPort: string;
  startWithWindows: boolean;
}

interface LibraryContextValue {
  artists: Artist[];
  albums: Album[];
  tracks: Track[];
  playlists: Playlist[];
  syncStatus: SyncStatus;
  uploadQueue: UploadQueueItem[];
  settings: DesktopSettings;
  getArtist: (id: string) => Artist | undefined;
  getAlbum: (id: string) => Album | undefined;
  getTrack: (id: string) => Track | undefined;
  toggleLike: (trackId: string) => void;
  createPlaylist: (name: string) => Playlist;
  addTrackToPlaylist: (playlistId: string, trackId: string) => void;
  deleteTracks: (trackIds: string[]) => void;
  updateTrackMeta: (
    trackId: string,
    patch: Partial<Pick<Track, 'title' | 'genre' | 'year' | 'trackNo'>>
  ) => void;
  addUploadFiles: (files: File[]) => void;
  updateUploadItem: (id: string, patch: Partial<UploadQueueItem>) => void;
  removeUploadItem: (id: string) => void;
  clearCompletedUploads: () => void;
  triggerSync: () => void;
  updateSettings: (patch: Partial<DesktopSettings>) => void;
}

const LibraryContext = createContext<LibraryContextValue | null>(null);

export function LibraryProvider({ children }: { children: React.ReactNode }) {
  const [artists] = useState<Artist[]>(mockArtists);
  const [albums] = useState<Album[]>(mockAlbums);
  const [tracks, setTracks] = useState<Track[]>(mockTracks);
  const [playlists, setPlaylists] = useState<Playlist[]>(mockPlaylists);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(mockSyncStatus);
  const [uploadQueue, setUploadQueue] = useState<UploadQueueItem[]>(
    mockInitialUploadQueue
  );
  const [settings, setSettings] = useState<DesktopSettings>({
    musicFolder: 'D:\\Music\\Smile Library',
    syncPort: '47800',
    startWithWindows: true,
  });

  const artistMap = useMemo(
    () => Object.fromEntries(artists.map((a) => [a.id, a])),
    [artists]
  );
  const albumMap = useMemo(
    () => Object.fromEntries(albums.map((a) => [a.id, a])),
    [albums]
  );
  const trackMap = useMemo(
    () => Object.fromEntries(tracks.map((t) => [t.id, t])),
    [tracks]
  );

  const toggleLike = (trackId: string) => {
    setTracks((prev) =>
      prev.map((t) => (t.id === trackId ? { ...t, liked: !t.liked } : t))
    );
    setPlaylists((prev) =>
      prev.map((pl) => {
        if (pl.id !== 'pl-liked') return pl;
        const exists = pl.trackIds.includes(trackId);
        return {
          ...pl,
          trackIds: exists
            ? pl.trackIds.filter((id) => id !== trackId)
            : [trackId, ...pl.trackIds],
          updatedAt: new Date().toISOString(),
        };
      })
    );
  };

  const createPlaylist = (name: string): Playlist => {
    const newPl: Playlist = {
      id: `pl-${Date.now()}`,
      name: name.trim() || `Playlist ${playlists.length + 1}`,
      description: 'Created on Smile Desktop',
      trackIds: [],
      updatedAt: new Date().toISOString(),
    };
    setPlaylists((prev) => [...prev, newPl]);
    return newPl;
  };

  const addTrackToPlaylist = (playlistId: string, trackId: string) => {
    setPlaylists((prev) =>
      prev.map((pl) => {
        if (pl.id !== playlistId || pl.trackIds.includes(trackId)) return pl;
        return {
          ...pl,
          trackIds: [...pl.trackIds, trackId],
          updatedAt: new Date().toISOString(),
        };
      })
    );
  };

  const deleteTracks = (trackIds: string[]) => {
    const set = new Set(trackIds);
    setTracks((prev) => prev.filter((t) => !set.has(t.id)));
    setPlaylists((prev) =>
      prev.map((pl) => ({
        ...pl,
        trackIds: pl.trackIds.filter((id) => !set.has(id)),
      }))
    );
  };

  const updateTrackMeta = (
    trackId: string,
    patch: Partial<Pick<Track, 'title' | 'genre' | 'year' | 'trackNo'>>
  ) => {
    setTracks((prev) =>
      prev.map((t) => (t.id === trackId ? { ...t, ...patch } : t))
    );
  };

  const addUploadFiles = (files: File[]) => {
    const newItems: UploadQueueItem[] = files.map((file, idx) => {
      const isMp3 = file.name.toLowerCase().endsWith('.mp3');
      const baseName = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ');
      return {
        id: `up-${Date.now()}-${idx}`,
        fileName: file.name,
        fileSizeBytes: file.size || 4200000,
        status: isMp3 ? 'uploading' : 'invalid',
        progress: isMp3 ? 12 : 0,
        error: isMp3 ? undefined : 'Not an MP3',
        title: baseName,
        artist: isMp3 ? 'Mina Harbor' : '',
        album: isMp3 ? 'Imported Singles' : '',
        albumArtist: isMp3 ? 'Mina Harbor' : '',
        trackNo: '1',
        discNo: '1',
        year: String(new Date().getFullYear()),
        genre: 'Indie Pop',
      };
    });

    setUploadQueue((prev) => [...newItems, ...prev]);

    newItems
      .filter((item) => item.status === 'uploading')
      .forEach((item, index) => {
        const timer = window.setInterval(() => {
          setUploadQueue((curr) =>
            curr.map((row) => {
              if (row.id !== item.id) return row;
              if (row.status !== 'uploading') {
                window.clearInterval(timer);
                return row;
              }
              const nextProgress = Math.min(100, row.progress + 18 + index * 3);
              if (nextProgress >= 100) {
                window.clearInterval(timer);
                return { ...row, progress: 100, status: 'uploaded' };
              }
              return { ...row, progress: nextProgress };
            })
          );
        }, 420);
      });
  };

  const updateUploadItem = (id: string, patch: Partial<UploadQueueItem>) => {
    setUploadQueue((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const removeUploadItem = (id: string) => {
    setUploadQueue((prev) => prev.filter((item) => item.id !== id));
  };

  const clearCompletedUploads = () => {
    setUploadQueue((prev) =>
      prev.filter((item) => item.status !== 'uploaded' && item.status !== 'duplicate')
    );
  };

  const triggerSync = () => {
    setSyncStatus((prev) => ({ ...prev, state: 'syncing' }));
    window.setTimeout(() => {
      setSyncStatus((prev) => ({
        ...prev,
        state: 'synced',
        lastSyncedAt: new Date().toISOString(),
      }));
    }, 900);
  };

  const updateSettings = (patch: Partial<DesktopSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  return (
    <LibraryContext.Provider
      value={{
        artists,
        albums,
        tracks,
        playlists,
        syncStatus,
        uploadQueue,
        settings,
        getArtist: (id) => artistMap[id],
        getAlbum: (id) => albumMap[id],
        getTrack: (id) => trackMap[id],
        toggleLike,
        createPlaylist,
        addTrackToPlaylist,
        deleteTracks,
        updateTrackMeta,
        addUploadFiles,
        updateUploadItem,
        removeUploadItem,
        clearCompletedUploads,
        triggerSync,
        updateSettings,
      }}
    >
      {children}
    </LibraryContext.Provider>
  );
}

export function useLibrary() {
  const ctx = useContext(LibraryContext);
  if (!ctx) throw new Error('useLibrary must be used inside LibraryProvider');
  return ctx;
}
