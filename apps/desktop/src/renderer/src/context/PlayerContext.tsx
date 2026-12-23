import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { type Track } from '@smile/shared';
import { useLibrary } from './LibraryContext';

type RepeatMode = 'off' | 'all' | 'one';

interface PlayerContextValue {
  currentTrack: Track | null;
  queue: string[];
  sourceLabel: string;
  isPlaying: boolean;
  progressMs: number;
  shuffle: boolean;
  repeat: RepeatMode;
  volume: number;
  playTrack: (trackId: string, contextQueue?: string[], source?: string) => void;
  togglePlay: () => void;
  next: () => void;
  prev: () => void;
  seek: (ms: number) => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  setVolume: (v: number) => void;
}

const PlayerContext = createContext<PlayerContextValue | null>(null);

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const { tracks, getTrack } = useLibrary();
  const [currentTrackId, setCurrentTrackId] = useState<string | null>(
    tracks[0]?.id ?? null
  );
  const [queue, setQueue] = useState<string[]>(tracks.map((t) => t.id));
  const [sourceLabel, setSourceLabel] = useState('Skyward Postcards');
  const [isPlaying, setIsPlaying] = useState(false);
  const [progressMs, setProgressMs] = useState(42000);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>('off');
  const [volume, setVolume] = useState(72);

  const currentTrack = useMemo(
    () => (currentTrackId ? getTrack(currentTrackId) ?? null : null),
    [currentTrackId, getTrack]
  );

  const next = useCallback(() => {
    if (queue.length === 0) return;
    if (shuffle && queue.length > 1) {
      const others = queue.filter((id) => id !== currentTrackId);
      const pick = others[Math.floor(Math.random() * others.length)];
      setCurrentTrackId(pick);
      setProgressMs(0);
      return;
    }
    const idx = currentTrackId ? queue.indexOf(currentTrackId) : -1;
    const nextIdx = (idx + 1) % queue.length;
    setCurrentTrackId(queue[nextIdx]);
    setProgressMs(0);
  }, [queue, shuffle, currentTrackId]);

  const prev = useCallback(() => {
    if (progressMs > 3000) {
      setProgressMs(0);
      return;
    }
    if (queue.length === 0) return;
    const idx = currentTrackId ? queue.indexOf(currentTrackId) : 0;
    const prevIdx = (idx - 1 + queue.length) % queue.length;
    setCurrentTrackId(queue[prevIdx]);
    setProgressMs(0);
  }, [progressMs, queue, currentTrackId]);

  useEffect(() => {
    if (!isPlaying || !currentTrack) return;
    const id = window.setInterval(() => {
      setProgressMs((p) => {
        if (p + 500 >= currentTrack.durationMs) {
          if (repeat === 'one') return 0;
          window.setTimeout(next, 0);
          return 0;
        }
        return p + 500;
      });
    }, 500);
    return () => window.clearInterval(id);
  }, [isPlaying, currentTrack, repeat, next]);

  const playTrack = (
    trackId: string,
    contextQueue?: string[],
    source?: string
  ) => {
    if (contextQueue && contextQueue.length > 0) setQueue(contextQueue);
    if (source) setSourceLabel(source);
    if (trackId !== currentTrackId) {
      setCurrentTrackId(trackId);
      setProgressMs(0);
    }
    setIsPlaying(true);
  };

  const togglePlay = () => setIsPlaying((p) => !p);
  const seek = (ms: number) => setProgressMs(Math.max(0, ms));
  const toggleShuffle = () => setShuffle((s) => !s);
  const cycleRepeat = () =>
    setRepeat((r) => (r === 'off' ? 'all' : r === 'all' ? 'one' : 'off'));

  return (
    <PlayerContext.Provider
      value={{
        currentTrack,
        queue,
        sourceLabel,
        isPlaying,
        progressMs,
        shuffle,
        repeat,
        volume,
        playTrack,
        togglePlay,
        next,
        prev,
        seek,
        toggleShuffle,
        cycleRepeat,
        setVolume,
      }}
    >
      {children}
    </PlayerContext.Provider>
  );
}

export function usePlayer() {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error('usePlayer must be used inside PlayerProvider');
  return ctx;
}
