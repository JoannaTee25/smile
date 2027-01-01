import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import {
  type Album,
  type Artist,
  type SyncChangesResponse,
  type SyncLikeRecord,
  type Track,
  mockAlbums,
  mockArtists,
  mockTracks,
} from '@smile/shared';

interface MusicContextValue {
  artists: Artist[];
  albums: Album[];
  tracks: Track[];
  getArtist: (id: string) => Artist | undefined;
  getAlbum: (id: string) => Album | undefined;
  getTrack: (id: string) => Track | undefined;
  toggleLike: (trackId: string) => void;
  toggleDownload: (trackId: string) => void;
  toggleAlbumDownload: (albumId: string) => void;
  setTrackIdsDownloaded: (trackIds: string[]) => void;
  clearDownloads: () => void;
  getDirtyLikes: () => SyncLikeRecord[];
  clearDirtyLikes: () => void;
  applySyncChanges: (
    changes: SyncChangesResponse,
    mediaBaseUrl: string,
    token: string
  ) => void;
}

const MusicContext = createContext<MusicContextValue | null>(null);

function makeCoverUrl(
  baseUrl: string,
  fileName: string | null,
  token: string
): string | null {
  if (!fileName) return null;
  return `${baseUrl}/api/media/cover/${encodeURIComponent(fileName)}?token=${encodeURIComponent(token)}`;
}

export function MusicProvider({ children }: { children: React.ReactNode }) {
  const [artists, setArtists] = useState<Artist[]>(mockArtists);
  const [albums, setAlbums] = useState<Album[]>(mockAlbums);
  const [tracks, setTracks] = useState<Track[]>(mockTracks);
  const dirtyLikesRef = useRef<Map<string, SyncLikeRecord>>(new Map());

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

  const toggleLike = useCallback((trackId: string) => {
    const now = new Date().toISOString();
    setTracks((prev) =>
      prev.map((t) => {
        if (t.id !== trackId) return t;
        const nextLiked = !t.liked;
        dirtyLikesRef.current.set(trackId, {
          trackId,
          liked: nextLiked,
          updatedAt: now,
        });
        return { ...t, liked: nextLiked };
      })
    );
  }, []);

  const toggleDownload = useCallback((trackId: string) => {
    setTracks((prev) =>
      prev.map((t) =>
        t.id === trackId ? { ...t, downloaded: !t.downloaded } : t
      )
    );
  }, []);

  const toggleAlbumDownload = useCallback((albumId: string) => {
    setTracks((prev) => {
      const albTracks = prev.filter((t) => t.albumId === albumId);
      const allDownloaded = albTracks.every((t) => t.downloaded);
      return prev.map((t) =>
        t.albumId === albumId ? { ...t, downloaded: !allDownloaded } : t
      );
    });
  }, []);

  const setTrackIdsDownloaded = useCallback((trackIds: string[]) => {
    const set = new Set(trackIds);
    setTracks((prev) => {
      const group = prev.filter((t) => set.has(t.id));
      const allDownloaded = group.length > 0 && group.every((t) => t.downloaded);
      return prev.map((t) =>
        set.has(t.id) ? { ...t, downloaded: !allDownloaded } : t
      );
    });
  }, []);

  const clearDownloads = useCallback(() => {
    setTracks((prev) => prev.map((t) => ({ ...t, downloaded: false })));
  }, []);

  const getDirtyLikes = useCallback(
    () => Array.from(dirtyLikesRef.current.values()),
    []
  );

  const clearDirtyLikes = useCallback(() => {
    dirtyLikesRef.current.clear();
  }, []);

  const applySyncChanges = useCallback(
    (changes: SyncChangesResponse, mediaBaseUrl: string, token: string) => {
      const likeMap = new Map<string, boolean>();
      for (const like of changes.likes) {
        likeMap.set(like.trackId, like.liked);
      }

      if (changes.isFullSnapshot) {
        const trackCounts = new Map<string, number>();
        for (const t of changes.tracks) {
          if (!t.deletedAt) {
            trackCounts.set(t.artistId, (trackCounts.get(t.artistId) ?? 0) + 1);
          }
        }

        setArtists(
          changes.artists
            .filter((a) => !a.deletedAt)
            .map((a) => {
              const count = trackCounts.get(a.id) ?? 0;
              return {
                id: a.id,
                name: a.name,
                monthlyLabel: `${count} song${count === 1 ? '' : 's'} in library`,
                imageUrl: makeCoverUrl(mediaBaseUrl, a.imageFileName, token),
              };
            })
        );

        setAlbums(
          changes.albums
            .filter((a) => !a.deletedAt)
            .map((a) => ({
              id: a.id,
              title: a.title,
              artistId: a.artistId,
              year: a.year,
              genre: a.genre,
              coverUrl: makeCoverUrl(mediaBaseUrl, a.coverFileName, token),
            }))
        );

        setTracks(
          changes.tracks
            .filter((t) => !t.deletedAt)
            .map((t) => ({
              id: t.id,
              title: t.title,
              artistId: t.artistId,
              albumId: t.albumId,
              trackNo: t.trackNo,
              discNo: t.discNo,
              durationMs: t.durationMs,
              genre: t.genre,
              year: t.year,
              addedAt: t.addedAt,
              liked: likeMap.get(t.id) ?? false,
              downloaded: false,
              fileSizeBytes: t.fileSizeBytes,
              sha256: t.sha256,
              coverUrl: makeCoverUrl(mediaBaseUrl, t.coverFileName, token),
            }))
        );
        return;
      }

      // Delta merge
      if (changes.artists.length > 0) {
        setArtists((prev) => {
          const map = new Map(prev.map((a) => [a.id, a]));
          for (const rec of changes.artists) {
            if (rec.deletedAt) {
              map.delete(rec.id);
            } else {
              map.set(rec.id, {
                id: rec.id,
                name: rec.name,
                monthlyLabel: map.get(rec.id)?.monthlyLabel ?? 'In library',
                imageUrl: makeCoverUrl(mediaBaseUrl, rec.imageFileName, token),
              });
            }
          }
          return Array.from(map.values());
        });
      }

      if (changes.albums.length > 0) {
        setAlbums((prev) => {
          const map = new Map(prev.map((a) => [a.id, a]));
          for (const rec of changes.albums) {
            if (rec.deletedAt) {
              map.delete(rec.id);
            } else {
              map.set(rec.id, {
                id: rec.id,
                title: rec.title,
                artistId: rec.artistId,
                year: rec.year,
                genre: rec.genre,
                coverUrl: makeCoverUrl(mediaBaseUrl, rec.coverFileName, token),
              });
            }
          }
          return Array.from(map.values());
        });
      }

      if (changes.tracks.length > 0 || changes.likes.length > 0) {
        setTracks((prev) => {
          const map = new Map(prev.map((t) => [t.id, t]));
          for (const rec of changes.tracks) {
            if (rec.deletedAt) {
              map.delete(rec.id);
            } else {
              const existing = map.get(rec.id);
              map.set(rec.id, {
                id: rec.id,
                title: rec.title,
                artistId: rec.artistId,
                albumId: rec.albumId,
                trackNo: rec.trackNo,
                discNo: rec.discNo,
                durationMs: rec.durationMs,
                genre: rec.genre,
                year: rec.year,
                addedAt: rec.addedAt,
                liked: likeMap.has(rec.id)
                  ? likeMap.get(rec.id)!
                  : existing?.liked ?? false,
                downloaded: existing?.downloaded ?? false,
                fileSizeBytes: rec.fileSizeBytes,
                sha256: rec.sha256,
                coverUrl: makeCoverUrl(mediaBaseUrl, rec.coverFileName, token),
              });
            }
          }
          for (const [trackId, liked] of likeMap.entries()) {
            const existing = map.get(trackId);
            if (existing) {
              map.set(trackId, { ...existing, liked });
            }
          }
          return Array.from(map.values());
        });
      }
    },
    []
  );

  return (
    <MusicContext.Provider
      value={{
        artists,
        albums,
        tracks,
        getArtist: (id) => artistMap[id],
        getAlbum: (id) => albumMap[id],
        getTrack: (id) => trackMap[id],
        toggleLike,
        toggleDownload,
        toggleAlbumDownload,
        setTrackIdsDownloaded,
        clearDownloads,
        getDirtyLikes,
        clearDirtyLikes,
        applySyncChanges,
      }}
    >
      {children}
    </MusicContext.Provider>
  );
}

export function useMusic() {
  const ctx = useContext(MusicContext);
  if (!ctx) throw new Error('useMusic must be used inside MusicProvider');
  return ctx;
}
