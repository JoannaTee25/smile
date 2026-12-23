import React, { createContext, useContext, useMemo, useState } from 'react';
import {
  type Album,
  type Artist,
  type Playlist,
  type SyncStatus,
  type Track,
  mockAlbums,
  mockArtists,
  mockPlaylists,
  mockSyncStatus,
  mockTracks,
} from '@smile/shared';

interface LibraryContextValue {
  artists: Artist[];
  albums: Album[];
  tracks: Track[];
  playlists: Playlist[];
  syncStatus: SyncStatus;
  faceIdEnabled: boolean;
  getArtist: (id: string) => Artist | undefined;
  getAlbum: (id: string) => Album | undefined;
  getTrack: (id: string) => Track | undefined;
  toggleLike: (trackId: string) => void;
  toggleDownload: (trackId: string) => void;
  toggleAlbumDownload: (albumId: string) => void;
  togglePlaylistDownload: (playlistId: string) => void;
  createPlaylist: (name: string) => Playlist;
  addTrackToPlaylist: (playlistId: string, trackId: string) => void;
  clearDownloads: () => void;
  syncNow: () => void;
  setFaceIdEnabled: (val: boolean) => void;
}

const LibraryContext = createContext<LibraryContextValue | null>(null);

export function LibraryProvider({ children }: { children: React.ReactNode }) {
  const [artists] = useState<Artist[]>(mockArtists);
  const [albums] = useState<Album[]>(mockAlbums);
  const [tracks, setTracks] = useState<Track[]>(mockTracks);
  const [playlists, setPlaylists] = useState<Playlist[]>(mockPlaylists);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(mockSyncStatus);
  const [faceIdEnabled, setFaceIdEnabled] = useState(true);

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

  const toggleDownload = (trackId: string) => {
    setTracks((prev) =>
      prev.map((t) =>
        t.id === trackId ? { ...t, downloaded: !t.downloaded } : t
      )
    );
  };

  const toggleAlbumDownload = (albumId: string) => {
    setTracks((prev) => {
      const albTracks = prev.filter((t) => t.albumId === albumId);
      const allDownloaded = albTracks.every((t) => t.downloaded);
      return prev.map((t) =>
        t.albumId === albumId ? { ...t, downloaded: !allDownloaded } : t
      );
    });
  };

  const togglePlaylistDownload = (playlistId: string) => {
    const pl = playlists.find((p) => p.id === playlistId);
    if (!pl) return;
    const set = new Set(pl.trackIds);
    setTracks((prev) => {
      const plTracks = prev.filter((t) => set.has(t.id));
      const allDownloaded = plTracks.every((t) => t.downloaded);
      return prev.map((t) =>
        set.has(t.id) ? { ...t, downloaded: !allDownloaded } : t
      );
    });
  };

  const createPlaylist = (name: string): Playlist => {
    const newPl: Playlist = {
      id: `pl-${Date.now()}`,
      name: name.trim() || `Playlist #${playlists.length}`,
      description: 'Created on iPhone',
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

  const clearDownloads = () => {
    setTracks((prev) => prev.map((t) => ({ ...t, downloaded: false })));
  };

  const syncNow = () => {
    setSyncStatus((prev) => ({ ...prev, state: 'syncing' }));
    setTimeout(() => {
      setSyncStatus((prev) => ({
        ...prev,
        state: 'synced',
        lastSyncedAt: new Date().toISOString(),
      }));
    }, 1000);
  };

  return (
    <LibraryContext.Provider
      value={{
        artists,
        albums,
        tracks,
        playlists,
        syncStatus,
        faceIdEnabled,
        getArtist: (id) => artistMap[id],
        getAlbum: (id) => albumMap[id],
        getTrack: (id) => trackMap[id],
        toggleLike,
        toggleDownload,
        toggleAlbumDownload,
        togglePlaylistDownload,
        createPlaylist,
        addTrackToPlaylist,
        clearDownloads,
        syncNow,
        setFaceIdEnabled,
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
