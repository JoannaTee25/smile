import React, { createContext, useContext, useMemo, useState } from 'react';
import {
  type Album,
  type Artist,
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
}

const MusicContext = createContext<MusicContextValue | null>(null);

export function MusicProvider({ children }: { children: React.ReactNode }) {
  const [artists] = useState<Artist[]>(mockArtists);
  const [albums] = useState<Album[]>(mockAlbums);
  const [tracks, setTracks] = useState<Track[]>(mockTracks);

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

  const setTrackIdsDownloaded = (trackIds: string[]) => {
    const set = new Set(trackIds);
    setTracks((prev) => {
      const group = prev.filter((t) => set.has(t.id));
      const allDownloaded = group.length > 0 && group.every((t) => t.downloaded);
      return prev.map((t) =>
        set.has(t.id) ? { ...t, downloaded: !allDownloaded } : t
      );
    });
  };

  const clearDownloads = () => {
    setTracks((prev) => prev.map((t) => ({ ...t, downloaded: false })));
  };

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
