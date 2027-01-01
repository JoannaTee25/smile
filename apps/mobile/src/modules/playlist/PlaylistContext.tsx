import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  type Playlist,
  type SyncPlaylistPushRecord,
  type SyncPlaylistRecord,
  mockPlaylists,
} from '@smile/shared';
import { useMusic } from '../music/MusicContext';

interface PlaylistContextValue {
  playlists: Playlist[];
  createPlaylist: (name: string) => Playlist;
  addTrackToPlaylist: (playlistId: string, trackId: string) => void;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => void;
  deletePlaylist: (playlistId: string) => void;
  togglePlaylistDownload: (playlistId: string) => void;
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

function makeCoverUrl(
  baseUrl: string,
  fileName: string | null,
  token: string
): string | null {
  if (!fileName) return null;
  return `${baseUrl}/api/media/cover/${encodeURIComponent(fileName)}?token=${encodeURIComponent(token)}`;
}

export function PlaylistProvider({ children }: { children: React.ReactNode }) {
  const { tracks, setTrackIdsDownloaded } = useMusic();
  const [customPlaylists, setCustomPlaylists] = useState<Playlist[]>(() =>
    mockPlaylists.filter((pl) => pl.id !== 'pl-liked')
  );
  const dirtyPlaylistsRef = useRef<Map<string, SyncPlaylistPushRecord>>(
    new Map()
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

  const createPlaylist = useCallback(
    (name: string): Playlist => {
      const now = new Date().toISOString();
      const newPl: Playlist = {
        id: `pl-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
        name: name.trim() || `Playlist #${customPlaylists.length + 1}`,
        description: 'Created on iPhone',
        trackIds: [],
        updatedAt: now,
      };
      setCustomPlaylists((prev) => [...prev, newPl]);
      dirtyPlaylistsRef.current.set(newPl.id, {
        id: newPl.id,
        name: newPl.name,
        description: newPl.description,
        trackIds: [],
        updatedAt: now,
        deletedAt: null,
      });
      return newPl;
    },
    [customPlaylists.length]
  );

  const addTrackToPlaylist = useCallback((playlistId: string, trackId: string) => {
    if (playlistId === 'pl-liked') return;
    const now = new Date().toISOString();
    setCustomPlaylists((prev) =>
      prev.map((pl) => {
        if (pl.id !== playlistId || pl.trackIds.includes(trackId)) return pl;
        const next: Playlist = {
          ...pl,
          trackIds: [...pl.trackIds, trackId],
          updatedAt: now,
        };
        dirtyPlaylistsRef.current.set(next.id, {
          id: next.id,
          name: next.name,
          description: next.description,
          trackIds: next.trackIds,
          updatedAt: now,
          deletedAt: null,
        });
        return next;
      })
    );
  }, []);

  const removeTrackFromPlaylist = useCallback(
    (playlistId: string, trackId: string) => {
      if (playlistId === 'pl-liked') return;
      const now = new Date().toISOString();
      setCustomPlaylists((prev) =>
        prev.map((pl) => {
          if (pl.id !== playlistId) return pl;
          const next: Playlist = {
            ...pl,
            trackIds: pl.trackIds.filter((id) => id !== trackId),
            updatedAt: now,
          };
          dirtyPlaylistsRef.current.set(next.id, {
            id: next.id,
            name: next.name,
            description: next.description,
            trackIds: next.trackIds,
            updatedAt: now,
            deletedAt: null,
          });
          return next;
        })
      );
    },
    []
  );

  const deletePlaylist = useCallback((playlistId: string) => {
    if (playlistId === 'pl-liked') return;
    const now = new Date().toISOString();
    setCustomPlaylists((prev) => {
      const target = prev.find((p) => p.id === playlistId);
      if (target) {
        dirtyPlaylistsRef.current.set(playlistId, {
          id: playlistId,
          name: target.name,
          description: target.description,
          trackIds: [],
          updatedAt: now,
          deletedAt: now,
        });
      }
      return prev.filter((p) => p.id !== playlistId);
    });
  }, []);

  const togglePlaylistDownload = useCallback(
    (playlistId: string) => {
      const pl = playlists.find((p) => p.id === playlistId);
      if (!pl) return;
      setTrackIdsDownloaded(pl.trackIds);
    },
    [playlists, setTrackIdsDownloaded]
  );

  const getDirtyPlaylists = useCallback(
    () => Array.from(dirtyPlaylistsRef.current.values()),
    []
  );

  const clearDirtyPlaylists = useCallback(() => {
    dirtyPlaylistsRef.current.clear();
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
        setCustomPlaylists(
          customRecords
            .filter((r) => !r.deletedAt)
            .map((r) => ({
              id: r.id,
              name: r.name,
              description: r.description,
              trackIds: r.trackIds,
              updatedAt: r.updatedAt,
              coverUrl: makeCoverUrl(mediaBaseUrl, r.coverFileName, token),
            }))
        );
        return;
      }

      if (customRecords.length === 0) return;

      setCustomPlaylists((prev) => {
        const map = new Map(prev.map((p) => [p.id, p]));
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
              coverUrl: makeCoverUrl(mediaBaseUrl, r.coverFileName, token),
            });
          }
        }
        return Array.from(map.values());
      });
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
