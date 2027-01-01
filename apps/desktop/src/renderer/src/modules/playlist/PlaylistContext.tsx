import React, { createContext, useCallback, useContext } from 'react';
import type { Playlist } from '@smile/shared';
import { useMusic } from '../music/MusicContext';

interface PlaylistContextValue {
  playlists: Playlist[];
  createPlaylist: (name: string, description?: string) => Promise<Playlist | null>;
  deletePlaylist: (playlistId: string) => Promise<void>;
  addTrackToPlaylist: (playlistId: string, trackId: string) => Promise<void>;
  addTracksToPlaylist: (playlistId: string, trackIds: string[]) => Promise<void>;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => Promise<void>;
}

const PlaylistContext = createContext<PlaylistContextValue | null>(null);

export function PlaylistProvider({ children }: { children: React.ReactNode }) {
  const { playlists, applySnapshot } = useMusic();

  const createPlaylist = useCallback(
    async (name: string, description?: string): Promise<Playlist | null> => {
      if (!window.smile) return null;
      const res = await window.smile.createPlaylist(name, description);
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

  const addTracksToPlaylist = useCallback(
    async (playlistId: string, trackIds: string[]) => {
      if (!window.smile || trackIds.length === 0) return;
      const snapshot = await window.smile.addTracksToPlaylist(
        playlistId,
        trackIds
      );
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
        addTracksToPlaylist,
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
