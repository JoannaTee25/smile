import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react';
import type {
  Playlist,
  SyncPlaylistPushRecord,
  SyncPlaylistRecord,
} from '@smile/shared';
import { useMusic } from '../music/MusicContext';
import {
  buildMediaCoverUrl,
  clearDirtyPlaylistsInDb,
  loadPersistedLibrary,
  saveCustomPlaylists,
  saveDirtyPlaylistInDb,
} from '../music/mobileDb';

interface PlaylistContextValue {
  playlists: Playlist[];
  createPlaylist: (name: string) => Playlist;
  addTrackToPlaylist: (playlistId: string, trackId: string) => void;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => void;
  deletePlaylist: (playlistId: string) => void;
  togglePlaylistDownload: (playlistId: string) => Promise<void>;
  getDirtyPlaylists: () => SyncPlaylistPushRecord[];
  clearDirtyPlaylists: () => void;
  applySyncedPlaylists: (
    records: SyncPlaylistRecord[],
    mediaBaseUrl: string,
    token: string,
    isFullSnapshot: boolean
  ) => void;
}

const PlaylistContext = createContext<PlaylistContextValue | null>(null);

export function PlaylistProvider({ children }: { children: React.ReactNode }) {
  const { tracks, setTrackIdsDownloaded } = useMusic();

  const initialRef = useRef<ReturnType<typeof loadPersistedLibrary> | null>(
    null
  );
  if (!initialRef.current) {
    initialRef.current = loadPersistedLibrary();
  }

  const [customPlaylists, setCustomPlaylists] = useState<Playlist[]>(
    () => initialRef.current!.playlists
  );
  const customPlaylistsRef = useRef<Playlist[]>(initialRef.current.playlists);
  customPlaylistsRef.current = customPlaylists;

  const dirtyPlaylistsRef = useRef<Map<string, SyncPlaylistPushRecord>>(
    new Map(initialRef.current.dirtyPlaylists.map((p) => [p.id, p]))
  );

  // Liked Songs is derived directly from tracks so likes stay in sync with no duplicate state.
  const playlists = useMemo<Playlist[]>(() => {
    const likedPlaylist: Playlist = {
      id: 'pl-liked',
      name: 'Liked Songs',
      description: 'Every song you tapped the heart on',
      trackIds: tracks.filter((t) => t.liked).map((t) => t.id),
      updatedAt: new Date().toISOString(),
      isSystem: true,
    };

    return [likedPlaylist, ...customPlaylists];
  }, [tracks, customPlaylists]);

  const createPlaylist = useCallback((name: string): Playlist => {
    const now = new Date().toISOString();
    const newPl: Playlist = {
      id: `pl-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      name: name.trim() || `Playlist #${customPlaylistsRef.current.length + 1}`,
      description: 'Created on iPhone',
      trackIds: [],
      updatedAt: now,
    };
    const nextList = [...customPlaylistsRef.current, newPl];
    customPlaylistsRef.current = nextList;
    setCustomPlaylists(nextList);
    saveCustomPlaylists(nextList);

    const dirty: SyncPlaylistPushRecord = {
      id: newPl.id,
      name: newPl.name,
      description: newPl.description,
      trackIds: [],
      updatedAt: now,
      deletedAt: null,
    };
    dirtyPlaylistsRef.current.set(newPl.id, dirty);
    saveDirtyPlaylistInDb(dirty);
    return newPl;
  }, []);

  const addTrackToPlaylist = useCallback((playlistId: string, trackId: string) => {
    if (playlistId === 'pl-liked') return;
    const now = new Date().toISOString();
    const existing = customPlaylistsRef.current.find((p) => p.id === playlistId);
    if (!existing || existing.trackIds.includes(trackId)) return;

    const updated: Playlist = {
      ...existing,
      trackIds: [...existing.trackIds, trackId],
      updatedAt: now,
    };
    const nextList = customPlaylistsRef.current.map((pl) =>
      pl.id === playlistId ? updated : pl
    );
    customPlaylistsRef.current = nextList;
    setCustomPlaylists(nextList);
    saveCustomPlaylists(nextList);

    const dirty: SyncPlaylistPushRecord = {
      id: updated.id,
      name: updated.name,
      description: updated.description,
      trackIds: updated.trackIds,
      updatedAt: now,
      deletedAt: null,
    };
    dirtyPlaylistsRef.current.set(updated.id, dirty);
    saveDirtyPlaylistInDb(dirty);
  }, []);

  const removeTrackFromPlaylist = useCallback(
    (playlistId: string, trackId: string) => {
      if (playlistId === 'pl-liked') return;
      const now = new Date().toISOString();
      const existing = customPlaylistsRef.current.find(
        (p) => p.id === playlistId
      );
      if (!existing) return;

      const updated: Playlist = {
        ...existing,
        trackIds: existing.trackIds.filter((id) => id !== trackId),
        updatedAt: now,
      };
      const nextList = customPlaylistsRef.current.map((pl) =>
        pl.id === playlistId ? updated : pl
      );
      customPlaylistsRef.current = nextList;
      setCustomPlaylists(nextList);
      saveCustomPlaylists(nextList);

      const dirty: SyncPlaylistPushRecord = {
        id: updated.id,
        name: updated.name,
        description: updated.description,
        trackIds: updated.trackIds,
        updatedAt: now,
        deletedAt: null,
      };
      dirtyPlaylistsRef.current.set(updated.id, dirty);
      saveDirtyPlaylistInDb(dirty);
    },
    []
  );

  const deletePlaylist = useCallback((playlistId: string) => {
    if (playlistId === 'pl-liked') return;
    const now = new Date().toISOString();
    const target = customPlaylistsRef.current.find((p) => p.id === playlistId);
    const nextList = customPlaylistsRef.current.filter(
      (p) => p.id !== playlistId
    );
    customPlaylistsRef.current = nextList;
    setCustomPlaylists(nextList);
    saveCustomPlaylists(nextList);

    if (target) {
      const dirty: SyncPlaylistPushRecord = {
        id: playlistId,
        name: target.name,
        description: target.description,
        trackIds: [],
        updatedAt: now,
        deletedAt: now,
      };
      dirtyPlaylistsRef.current.set(playlistId, dirty);
      saveDirtyPlaylistInDb(dirty);
    }
  }, []);

  const togglePlaylistDownload = useCallback(
    async (playlistId: string) => {
      const pl = playlists.find((p) => p.id === playlistId);
      if (!pl) return;
      await setTrackIdsDownloaded(pl.trackIds);
    },
    [playlists, setTrackIdsDownloaded]
  );

  const getDirtyPlaylists = useCallback(
    () => Array.from(dirtyPlaylistsRef.current.values()),
    []
  );

  const clearDirtyPlaylists = useCallback(() => {
    dirtyPlaylistsRef.current.clear();
    clearDirtyPlaylistsInDb();
  }, []);

  const applySyncedPlaylists = useCallback(
    (
      records: SyncPlaylistRecord[],
      mediaBaseUrl: string,
      token: string,
      isFullSnapshot: boolean
    ) => {
      const customRecords = records.filter(
        (r) => !r.isSystem && r.id !== 'pl-liked'
      );

      if (isFullSnapshot) {
        const nextList: Playlist[] = customRecords
          .filter((r) => !r.deletedAt)
          .map((r) => ({
            id: r.id,
            name: r.name,
            description: r.description,
            trackIds: r.trackIds,
            updatedAt: r.updatedAt,
            coverFileName: r.coverFileName,
            coverUrl: buildMediaCoverUrl(mediaBaseUrl, r.coverFileName, token),
          }));
        customPlaylistsRef.current = nextList;
        setCustomPlaylists(nextList);
        saveCustomPlaylists(nextList);
        return;
      }

      if (customRecords.length === 0) return;

      const map = new Map(customPlaylistsRef.current.map((p) => [p.id, p]));
      for (const r of customRecords) {
        if (r.deletedAt) {
          map.delete(r.id);
        } else {
          map.set(r.id, {
            id: r.id,
            name: r.name,
            description: r.description,
            trackIds: r.trackIds,
            updatedAt: r.updatedAt,
            coverFileName: r.coverFileName,
            coverUrl: buildMediaCoverUrl(mediaBaseUrl, r.coverFileName, token),
          });
        }
      }
      const nextList = Array.from(map.values());
      customPlaylistsRef.current = nextList;
      setCustomPlaylists(nextList);
      saveCustomPlaylists(nextList);
    },
    []
  );

  return (
    <PlaylistContext.Provider
      value={{
        playlists,
        createPlaylist,
        addTrackToPlaylist,
        removeTrackFromPlaylist,
        deletePlaylist,
        togglePlaylistDownload,
        getDirtyPlaylists,
        clearDirtyPlaylists,
        applySyncedPlaylists,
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
