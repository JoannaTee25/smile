import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Alert } from 'react-native';
import type {
  Album,
  Artist,
  SyncChangesResponse,
  SyncLikeRecord,
  Track,
} from '@smile/shared';
import {
  clearAllLocalTrackMp3s,
  deleteLocalTrackMp3,
  downloadTrackMp3,
  hasLocalTrackFile,
} from './download.manager';
import {
  buildMediaCoverUrl,
  clearAllDownloadsInDb,
  clearDirtyLikesInDb,
  loadPersistedLibrary,
  loadPersistedSession,
  saveLibraryState,
  updateTrackDownloadedInDb,
  updateTrackLikedInDb,
} from './mobileDb';

export interface MediaAuth {
  baseUrl: string;
  token: string;
}

interface MusicContextValue {
  artists: Artist[];
  albums: Album[];
  tracks: Track[];
  downloadingTrackIds: string[];
  downloadError: string | null;
  isTrackDownloading: (trackId: string) => boolean;
  getArtist: (id: string) => Artist | undefined;
  getAlbum: (id: string) => Album | undefined;
  getTrack: (id: string) => Track | undefined;
  setMediaAuth: (auth: MediaAuth | null) => void;
  getMediaAuth: () => MediaAuth | null;
  toggleLike: (trackId: string) => void;
  toggleDownload: (trackId: string) => Promise<void>;
  toggleAlbumDownload: (albumId: string) => Promise<void>;
  setTrackIdsDownloaded: (trackIds: string[]) => Promise<void>;
  downloadAllTracks: () => Promise<void>;
  clearDownloads: () => Promise<void>;
  getDirtyLikes: () => SyncLikeRecord[];
  clearDirtyLikes: () => void;
  applySyncChanges: (
    changes: SyncChangesResponse,
    mediaBaseUrl: string,
    token: string
  ) => void;
}

const MusicContext = createContext<MusicContextValue | null>(null);

export function MusicProvider({ children }: { children: React.ReactNode }) {
  const initialDataRef = useRef<ReturnType<typeof loadPersistedLibrary> | null>(
    null
  );
  if (!initialDataRef.current) {
    initialDataRef.current = loadPersistedLibrary();
  }

  const initialSessionRef = useRef<MediaAuth | null | undefined>(undefined);
  if (initialSessionRef.current === undefined) {
    const s = loadPersistedSession();
    initialSessionRef.current = s
      ? { baseUrl: `http://${s.host}:${s.port}`, token: s.token }
      : null;
  }

  const [artists, setArtists] = useState<Artist[]>(
    () => initialDataRef.current!.artists
  );
  const [albums, setAlbums] = useState<Album[]>(
    () => initialDataRef.current!.albums
  );
  const [tracks, setTracks] = useState<Track[]>(
    () => initialDataRef.current!.tracks
  );
  const [downloadingTrackIds, setDownloadingTrackIds] = useState<string[]>([]);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const artistsRef = useRef<Artist[]>(initialDataRef.current.artists);
  const albumsRef = useRef<Album[]>(initialDataRef.current.albums);
  const tracksRef = useRef<Track[]>(initialDataRef.current.tracks);
  const downloadingSetRef = useRef<Set<string>>(new Set());
  const mediaAuthRef = useRef<MediaAuth | null>(
    initialSessionRef.current ?? null
  );
  const dirtyLikesRef = useRef<Map<string, SyncLikeRecord>>(
    new Map(initialDataRef.current.dirtyLikes.map((l) => [l.trackId, l]))
  );

  artistsRef.current = artists;
  albumsRef.current = albums;
  tracksRef.current = tracks;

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

  const isTrackDownloading = useCallback(
    (trackId: string) => downloadingTrackIds.includes(trackId),
    [downloadingTrackIds]
  );

  const setMediaAuth = useCallback((auth: MediaAuth | null) => {
    mediaAuthRef.current = auth;
    setArtists((prev) =>
      prev.map((a) => ({
        ...a,
        imageUrl: buildMediaCoverUrl(
          auth?.baseUrl,
          a.imageFileName,
          auth?.token
        ),
      }))
    );
    setAlbums((prev) =>
      prev.map((a) => ({
        ...a,
        coverUrl: buildMediaCoverUrl(
          auth?.baseUrl,
          a.coverFileName,
          auth?.token
        ),
      }))
    );
    setTracks((prev) =>
      prev.map((t) => ({
        ...t,
        coverUrl: buildMediaCoverUrl(
          auth?.baseUrl,
          t.coverFileName,
          auth?.token
        ),
      }))
    );
  }, []);

  const getMediaAuth = useCallback(() => mediaAuthRef.current, []);

  const toggleLike = useCallback((trackId: string) => {
    const target = tracksRef.current.find((t) => t.id === trackId);
    if (!target) return;
    const now = new Date().toISOString();
    const nextLiked = !target.liked;
    const dirtyRecord: SyncLikeRecord = {
      trackId,
      liked: nextLiked,
      updatedAt: now,
    };
    dirtyLikesRef.current.set(trackId, dirtyRecord);
    updateTrackLikedInDb(trackId, nextLiked, dirtyRecord);
    setTracks((prev) =>
      prev.map((t) => (t.id === trackId ? { ...t, liked: nextLiked } : t))
    );
  }, []);

  const downloadSingleTrack = useCallback(
    async (trackId: string, showAlertOnError: boolean): Promise<boolean> => {
      if (downloadingSetRef.current.has(trackId)) return false;

      const auth = mediaAuthRef.current;
      if (!auth) {
        if (showAlertOnError) {
          Alert.alert(
            'Pair with laptop first',
            'Pair with your Windows laptop on the same Wi-Fi to download MP3s for offline play.'
          );
        }
        return false;
      }

      downloadingSetRef.current.add(trackId);
      setDownloadingTrackIds(Array.from(downloadingSetRef.current));
      setDownloadError(null);

      try {
        const { sizeBytes } = await downloadTrackMp3(
          trackId,
          auth.baseUrl,
          auth.token
        );
        updateTrackDownloadedInDb(trackId, true, sizeBytes);
        setTracks((prev) =>
          prev.map((t) =>
            t.id === trackId
              ? { ...t, downloaded: true, fileSizeBytes: sizeBytes }
              : t
          )
        );
        return true;
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Could not download MP3. Check that your laptop is on the same Wi-Fi.';
        setDownloadError(msg);
        if (showAlertOnError) {
          Alert.alert('Download failed', msg);
        }
        return false;
      } finally {
        downloadingSetRef.current.delete(trackId);
        setDownloadingTrackIds(Array.from(downloadingSetRef.current));
      }
    },
    []
  );

  const removeSingleDownload = useCallback(async (trackId: string) => {
    await deleteLocalTrackMp3(trackId);
    updateTrackDownloadedInDb(trackId, false);
    setTracks((prev) =>
      prev.map((t) => (t.id === trackId ? { ...t, downloaded: false } : t))
    );
  }, []);

  const toggleDownload = useCallback(
    async (trackId: string) => {
      const target = tracksRef.current.find((t) => t.id === trackId);
      if (!target) return;
      if (target.downloaded) {
        await removeSingleDownload(trackId);
        return;
      }
      await downloadSingleTrack(trackId, true);
    },
    [downloadSingleTrack, removeSingleDownload]
  );

  const setTrackIdsDownloaded = useCallback(
    async (trackIds: string[]) => {
      const set = new Set(trackIds);
      const group = tracksRef.current.filter((t) => set.has(t.id));
      if (group.length === 0) return;

      const allDownloaded = group.every((t) => t.downloaded);
      if (allDownloaded) {
        for (const t of group) {
          await removeSingleDownload(t.id);
        }
        return;
      }

      if (!mediaAuthRef.current) {
        Alert.alert(
          'Pair with laptop first',
          'Pair with your Windows laptop on the same Wi-Fi to download MP3s for offline play.'
        );
        return;
      }

      let failed = 0;
      for (const t of group) {
        if (t.downloaded || downloadingSetRef.current.has(t.id)) continue;
        const ok = await downloadSingleTrack(t.id, false);
        if (!ok) failed += 1;
      }
      if (failed > 0) {
        Alert.alert(
          'Some downloads failed',
          `${failed} song${failed === 1 ? '' : 's'} could not be downloaded. Make sure your laptop is awake on the same Wi-Fi.`
        );
      }
    },
    [downloadSingleTrack, removeSingleDownload]
  );

  const toggleAlbumDownload = useCallback(
    async (albumId: string) => {
      const ids = tracksRef.current
        .filter((t) => t.albumId === albumId)
        .map((t) => t.id);
      await setTrackIdsDownloaded(ids);
    },
    [setTrackIdsDownloaded]
  );

  const downloadAllTracks = useCallback(async () => {
    const ids = tracksRef.current
      .filter((t) => !t.downloaded)
      .map((t) => t.id);
    if (ids.length === 0) return;
    await setTrackIdsDownloaded(ids);
  }, [setTrackIdsDownloaded]);

  const clearDownloads = useCallback(async () => {
    await clearAllLocalTrackMp3s();
    clearAllDownloadsInDb();
    setDownloadError(null);
    setTracks((prev) => prev.map((t) => ({ ...t, downloaded: false })));
  }, []);

  const getDirtyLikes = useCallback(
    () => Array.from(dirtyLikesRef.current.values()),
    []
  );

  const clearDirtyLikes = useCallback(() => {
    dirtyLikesRef.current.clear();
    clearDirtyLikesInDb();
  }, []);

  const applySyncChanges = useCallback(
    (changes: SyncChangesResponse, mediaBaseUrl: string, token: string) => {
      mediaAuthRef.current = { baseUrl: mediaBaseUrl, token };

      const likeMap = new Map<string, boolean>();
      for (const like of changes.likes) {
        likeMap.set(like.trackId, like.liked);
      }

      if (changes.isFullSnapshot) {
        const incomingTrackIds = new Set(
          changes.tracks.filter((t) => !t.deletedAt).map((t) => t.id)
        );
        // Clean up local MP3 files that were deleted on the laptop.
        for (const existing of tracksRef.current) {
          if (!incomingTrackIds.has(existing.id)) {
            void deleteLocalTrackMp3(existing.id);
          }
        }
        for (const t of changes.tracks) {
          if (t.deletedAt) {
            void deleteLocalTrackMp3(t.id);
          }
        }

        const trackCounts = new Map<string, number>();
        for (const t of changes.tracks) {
          if (!t.deletedAt) {
            trackCounts.set(t.artistId, (trackCounts.get(t.artistId) ?? 0) + 1);
          }
        }

        const nextArtists: Artist[] = changes.artists
          .filter((a) => !a.deletedAt)
          .map((a) => {
            const count = trackCounts.get(a.id) ?? 0;
            return {
              id: a.id,
              name: a.name,
              monthlyLabel: `${count} song${count === 1 ? '' : 's'} in library`,
              imageFileName: a.imageFileName,
              imageUrl: buildMediaCoverUrl(
                mediaBaseUrl,
                a.imageFileName,
                token
              ),
            };
          });

        const nextAlbums: Album[] = changes.albums
          .filter((a) => !a.deletedAt)
          .map((a) => ({
            id: a.id,
            title: a.title,
            artistId: a.artistId,
            year: a.year,
            genre: a.genre,
            coverFileName: a.coverFileName,
            coverUrl: buildMediaCoverUrl(mediaBaseUrl, a.coverFileName, token),
          }));

        const nextTracks: Track[] = changes.tracks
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
            downloaded: hasLocalTrackFile(t.id),
            fileSizeBytes: t.fileSizeBytes,
            sha256: t.sha256,
            coverFileName: t.coverFileName,
            coverUrl: buildMediaCoverUrl(mediaBaseUrl, t.coverFileName, token),
          }));

        artistsRef.current = nextArtists;
        albumsRef.current = nextAlbums;
        tracksRef.current = nextTracks;
        setArtists(nextArtists);
        setAlbums(nextAlbums);
        setTracks(nextTracks);
        saveLibraryState(nextArtists, nextAlbums, nextTracks);
        return;
      }

      // Delta merge
      let nextArtists = artistsRef.current;
      if (changes.artists.length > 0) {
        const map = new Map(nextArtists.map((a) => [a.id, a]));
        for (const rec of changes.artists) {
          if (rec.deletedAt) {
            map.delete(rec.id);
          } else {
            map.set(rec.id, {
              id: rec.id,
              name: rec.name,
              monthlyLabel: map.get(rec.id)?.monthlyLabel ?? 'In library',
              imageFileName: rec.imageFileName,
              imageUrl: buildMediaCoverUrl(
                mediaBaseUrl,
                rec.imageFileName,
                token
              ),
            });
          }
        }
        nextArtists = Array.from(map.values());
        artistsRef.current = nextArtists;
        setArtists(nextArtists);
      }

      let nextAlbums = albumsRef.current;
      if (changes.albums.length > 0) {
        const map = new Map(nextAlbums.map((a) => [a.id, a]));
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
              coverFileName: rec.coverFileName,
              coverUrl: buildMediaCoverUrl(
                mediaBaseUrl,
                rec.coverFileName,
                token
              ),
            });
          }
        }
        nextAlbums = Array.from(map.values());
        albumsRef.current = nextAlbums;
        setAlbums(nextAlbums);
      }

      let nextTracks = tracksRef.current;
      if (changes.tracks.length > 0 || changes.likes.length > 0) {
        const map = new Map(nextTracks.map((t) => [t.id, t]));
        for (const rec of changes.tracks) {
          if (rec.deletedAt) {
            map.delete(rec.id);
            void deleteLocalTrackMp3(rec.id);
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
              downloaded: hasLocalTrackFile(rec.id),
              fileSizeBytes: rec.fileSizeBytes,
              sha256: rec.sha256,
              coverFileName: rec.coverFileName,
              coverUrl: buildMediaCoverUrl(
                mediaBaseUrl,
                rec.coverFileName,
                token
              ),
            });
          }
        }
        for (const [trackId, liked] of likeMap.entries()) {
          const existing = map.get(trackId);
          if (existing) {
            map.set(trackId, { ...existing, liked });
          }
        }
        nextTracks = Array.from(map.values());
        tracksRef.current = nextTracks;
        setTracks(nextTracks);
      }

      if (
        changes.artists.length > 0 ||
        changes.albums.length > 0 ||
        changes.tracks.length > 0 ||
        changes.likes.length > 0
      ) {
        saveLibraryState(nextArtists, nextAlbums, nextTracks);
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
        downloadingTrackIds,
        downloadError,
        isTrackDownloading,
        getArtist: (id) => artistMap[id],
        getAlbum: (id) => albumMap[id],
        getTrack: (id) => trackMap[id],
        setMediaAuth,
        getMediaAuth,
        toggleLike,
        toggleDownload,
        toggleAlbumDownload,
        setTrackIdsDownloaded,
        downloadAllTracks,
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
