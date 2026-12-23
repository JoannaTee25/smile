import React, { createContext, useContext, useMemo, useState } from 'react';
import { type Playlist, mockPlaylists } from '@smile/shared';
import { useMusic } from '../music/MusicContext';

interface PlaylistContextValue {
  playlists: Playlist[];
  createPlaylist: (name: string) => Playlist;
  addTrackToPlaylist: (playlistId: string, trackId: string) => void;
  togglePlaylistDownload: (playlistId: string) => void;
}

const PlaylistContext = createContext<PlaylistContextValue | null>(null);

export function PlaylistProvider({ children }: { children: React.ReactNode }) {
  const { tracks, setTrackIdsDownloaded } = useMusic();
  const [customPlaylists, setCustomPlaylists] = useState<Playlist[]>(() =>
    mockPlaylists.filter((pl) => pl.id !== 'pl-liked')
  );

  // Liked Songs is derived directly from tracks so likes stay in sync with no duplicate state.
  const playlists = useMemo<Playlist[]>(() => {
    const likedTemplate = mockPlaylists.find((pl) => pl.id === 'pl-liked');
    const likedPlaylist: Playlist = {
      id: 'pl-liked',
      name: likedTemplate?.name ?? 'Liked Songs',
      description:
        likedTemplate?.description ?? 'Every track you tapped the heart on',
      trackIds: tracks.filter((t) => t.liked).map((t) => t.id),
      updatedAt: likedTemplate?.updatedAt ?? new Date().toISOString(),
      isSystem: true,
    };

    return [likedPlaylist, ...customPlaylists];
  }, [tracks, customPlaylists]);

  const createPlaylist = (name: string): Playlist => {
    const newPl: Playlist = {
      id: `pl-${Date.now()}`,
      name: name.trim() || `Playlist #${customPlaylists.length + 1}`,
      description: 'Created on iPhone',
      trackIds: [],
      updatedAt: new Date().toISOString(),
    };
    setCustomPlaylists((prev) => [...prev, newPl]);
    return newPl;
  };

  const addTrackToPlaylist = (playlistId: string, trackId: string) => {
    if (playlistId === 'pl-liked') return;
    setCustomPlaylists((prev) =>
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

  const togglePlaylistDownload = (playlistId: string) => {
    const pl = playlists.find((p) => p.id === playlistId);
    if (!pl) return;
    setTrackIdsDownloaded(pl.trackIds);
  };

  return (
    <PlaylistContext.Provider
      value={{
        playlists,
        createPlaylist,
        addTrackToPlaylist,
        togglePlaylistDownload,
      }}
    >
      {children}
    </PlaylistContext.Provider>
  );
}

export function usePlaylists() {
  const ctx = useContext(PlaylistContext);
  if (!ctx) throw new Error('usePlaylists must be used inside PlaylistProvider');
  return ctx;
}
