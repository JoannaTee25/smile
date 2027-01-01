import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type {
  Album,
  Artist,
  CreateAlbumInput,
  LibrarySnapshot,
  Playlist,
  Track,
  TrackMetadataPatch,
} from '@smile/shared';

interface MusicContextValue {
  artists: Artist[];
  albums: Album[];
  tracks: Track[];
  playlists: Playlist[];
  totalBytes: number;
  loading: boolean;
  error: string | null;
  getArtist: (id: string) => Artist | undefined;
  getAlbum: (id: string) => Album | undefined;
  getTrack: (id: string) => Track | undefined;
  applySnapshot: (snapshot: LibrarySnapshot) => void;
  refreshSnapshot: () => Promise<void>;
  toggleLike: (trackId: string) => Promise<void>;
  deleteTracks: (trackIds: string[]) => Promise<void>;
  updateTracksMetadata: (
    trackIds: string[],
    patch: TrackMetadataPatch
  ) => Promise<void>;
  createAlbum: (input: CreateAlbumInput) => Promise<Album | null>;
  deleteAlbum: (albumId: string) => Promise<void>;
  addTracksToAlbum: (albumId: string, trackIds: string[]) => Promise<void>;
  removeTrackFromAlbum: (trackId: string) => Promise<void>;
  pickCoverImage: () => Promise<string | null>;
}

const MusicContext = createContext<MusicContextValue | null>(null);

const EMPTY_SNAPSHOT: LibrarySnapshot = {
  artists: [],
  albums: [],
  tracks: [],
  playlists: [],
  totalBytes: 0,
};

export function MusicProvider({ children }: { children: React.ReactNode }) {
  const [snapshot, setSnapshot] = useState<LibrarySnapshot>(EMPTY_SNAPSHOT);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const applySnapshot = useCallback((next: LibrarySnapshot) => {
    setSnapshot(next);
    setError(null);
  }, []);

  const refreshSnapshot = useCallback(async () => {
    if (!window.smile) {
      setLoading(false);
      return;
    }
    try {
      const next = await window.smile.getSnapshot();
      setSnapshot(next);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load library');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSnapshot();
    if (!window.smile?.onSnapshotChanged) return;
    return window.smile.onSnapshotChanged((next) => {
      applySnapshot(next);
    });
  }, [refreshSnapshot, applySnapshot]);

  const artistMap = useMemo(
    () => Object.fromEntries(snapshot.artists.map((a) => [a.id, a])),
    [snapshot.artists]
  );
  const albumMap = useMemo(
    () => Object.fromEntries(snapshot.albums.map((a) => [a.id, a])),
    [snapshot.albums]
  );
  const trackMap = useMemo(
    () => Object.fromEntries(snapshot.tracks.map((t) => [t.id, t])),
    [snapshot.tracks]
  );

  const toggleLike = useCallback(
    async (trackId: string) => {
      if (!window.smile) return;
      const next = await window.smile.toggleLike(trackId);
      applySnapshot(next);
    },
    [applySnapshot]
  );

  const deleteTracks = useCallback(
    async (trackIds: string[]) => {
      if (!window.smile || trackIds.length === 0) return;
      const next = await window.smile.deleteTracks(trackIds);
      applySnapshot(next);
    },
    [applySnapshot]
  );

  const updateTracksMetadata = useCallback(
    async (trackIds: string[], patch: TrackMetadataPatch) => {
      if (!window.smile || trackIds.length === 0) return;
      const next = await window.smile.updateTracksMetadata(trackIds, patch);
      applySnapshot(next);
    },
    [applySnapshot]
  );

  const pickCoverImage = useCallback(async (): Promise<string | null> => {
    if (!window.smile) return null;
    return window.smile.pickCoverImage();
  }, []);

  const createAlbum = useCallback(
    async (input: CreateAlbumInput): Promise<Album | null> => {
      if (!window.smile) return null;
      const res = await window.smile.createAlbum(input);
      applySnapshot(res.snapshot);
      return res.album;
    },
    [applySnapshot]
  );

  const deleteAlbum = useCallback(
    async (albumId: string) => {
      if (!window.smile) return;
      const next = await window.smile.deleteAlbum(albumId);
      applySnapshot(next);
    },
    [applySnapshot]
  );

  const addTracksToAlbum = useCallback(
    async (albumId: string, trackIds: string[]) => {
      if (!window.smile || trackIds.length === 0) return;
      const next = await window.smile.addTracksToAlbum(albumId, trackIds);
      applySnapshot(next);
    },
    [applySnapshot]
  );

  const removeTrackFromAlbum = useCallback(
    async (trackId: string) => {
      if (!window.smile) return;
      const next = await window.smile.removeTrackFromAlbum(trackId);
      applySnapshot(next);
    },
    [applySnapshot]
  );

  return (
    <MusicContext.Provider
      value={{
        artists: snapshot.artists,
        albums: snapshot.albums,
        tracks: snapshot.tracks,
        playlists: snapshot.playlists,
        totalBytes: snapshot.totalBytes,
        loading,
        error,
        getArtist: (id) => artistMap[id],
        getAlbum: (id) => albumMap[id],
        getTrack: (id) => trackMap[id],
        applySnapshot,
        refreshSnapshot,
        toggleLike,
        deleteTracks,
        updateTracksMetadata,
        createAlbum,
        deleteAlbum,
        addTracksToAlbum,
        removeTrackFromAlbum,
        pickCoverImage,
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
