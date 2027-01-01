import React, { createContext, useCallback, useContext } from 'react';
import type { Playlist } from '@smile/shared';
import { useMusic } from '../music/MusicContext';

interface PlaylistContextValue {
  playlists: Playlist[];
  createPlaylist: (name: string) => Promise<Playlist | null>;
  deletePlaylist: (playlistId: string) => Promise<void>;
  addTrackToPlaylist: (playlistId: string, trackId: string) => Promise<void>;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => Promise<void>;
}

const PlaylistContext = createContext<PlaylistContextValue | null>(null);

export function PlaylistProvider({ children }: { children: React.ReactNode }) {
  const { playlists, applySnapshot } = useMusic();

  const createPlaylist = useCallback(
    async (name: string): Promise<Playlist | null> => {
      if (!window.smile) return null;
      const res = await window.smile.createPlaylist(name);
      applySnapshot(res.snapshot);
      return res.playlist;
    },
    [applySnapshot]
  );

  const deletePlaylist = useCallback(
    async (playlistId: string) => {
      if (!window.smile) return;
      const snapshot = await window.smile.deletePlaylist(playlistId);
      applySnapshot(snapshot);
    },
    [applySnapshot]
  );

  const addTrackToPlaylist = useCallback(
    async (playlistId: string, trackId: string) => {
      if (!window.smile) return;
      const snapshot = await window.smile.addTrackToPlaylist(playlistId, trackId);
      applySnapshot(snapshot);
    },
    [applySnapshot]
  );

  const removeTrackFromPlaylist = useCallback(
    async (playlistId: string, trackId: string) => {
      if (!window.smile) return;
      const snapshot = await window.smile.removeTrackFromPlaylist(
        playlistId,
        trackId
      );
      applySnapshot(snapshot);
    },
    [applySnapshot]
  );

  return (
    <PlaylistContext.Provider
      value={{
        playlists,
        createPlaylist,
        deletePlaylist,
        addTrackToPlaylist,
        removeTrackFromPlaylist,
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
