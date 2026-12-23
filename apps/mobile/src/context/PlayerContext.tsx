import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import * as Haptics from 'expo-haptics';
import { type Track } from '@smile/shared';
import { useLibrary } from './LibraryContext';

type RepeatMode = 'off' | 'all' | 'one';

interface PlayerContextValue {
  currentTrack: Track | null;
  queue: string[];
  upNext: string[];
  sourceLabel: string;
  isPlaying: boolean;
  progressMs: number;
  shuffle: boolean;
  repeat: RepeatMode;
  actionSheetTrackId: string | null;
  playTrack: (trackId: string, contextQueue?: string[], source?: string) => void;
  togglePlay: () => void;
  next: () => void;
  prev: () => void;
  seek: (ms: number) => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  addToQueue: (trackId: string) => void;
  removeFromUpNext: (index: number) => void;
  openActionSheet: (trackId: string) => void;
  closeActionSheet: () => void;
}

const PlayerContext = createContext<PlayerContextValue | null>(null);

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const { tracks, getTrack } = useLibrary();
  const [currentTrackId, setCurrentTrackId] = useState<string | null>(
    tracks[0]?.id ?? null
  );
  const [queue, setQueue] = useState<string[]>(tracks.map((t) => t.id));
  const [upNext, setUpNext] = useState<string[]>([]);
  const [sourceLabel, setSourceLabel] = useState('Skyward Postcards');
  const [isPlaying, setIsPlaying] = useState(false);
  const [progressMs, setProgressMs] = useState(52000);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>('off');
  const [actionSheetTrackId, setActionSheetTrackId] = useState<string | null>(
    null
  );

  const currentTrack = useMemo(
    () => (currentTrackId ? getTrack(currentTrackId) ?? null : null),
    [currentTrackId, getTrack]
  );

  const next = useCallback(() => {
    if (upNext.length > 0) {
      const [first, ...rest] = upNext;
      setUpNext(rest);
      setCurrentTrackId(first);
      setProgressMs(0);
      return;
    }
    if (queue.length === 0) return;
    if (shuffle && queue.length > 1) {
      const others = queue.filter((id) => id !== currentTrackId);
      setCurrentTrackId(others[Math.floor(Math.random() * others.length)]);
      setProgressMs(0);
      return;
    }
    const idx = currentTrackId ? queue.indexOf(currentTrackId) : -1;
    setCurrentTrackId(queue[(idx + 1) % queue.length]);
    setProgressMs(0);
  }, [upNext, queue, shuffle, currentTrackId]);

  const prev = useCallback(() => {
    if (progressMs > 3000) {
      setProgressMs(0);
      return;
    }
    if (queue.length === 0) return;
    const idx = currentTrackId ? queue.indexOf(currentTrackId) : 0;
    setCurrentTrackId(queue[(idx - 1 + queue.length) % queue.length]);
    setProgressMs(0);
  }, [progressMs, queue, currentTrackId]);

  useEffect(() => {
    if (!isPlaying || !currentTrack) return;
    const id = setInterval(() => {
      setProgressMs((p) => {
        if (p + 500 >= currentTrack.durationMs) {
          if (repeat === 'one') return 0;
          setTimeout(next, 0);
          return 0;
        }
        return p + 500;
      });
    }, 500);
    return () => clearInterval(id);
  }, [isPlaying, currentTrack, repeat, next]);

  const playTrack = (
    trackId: string,
    contextQueue?: string[],
    source?: string
  ) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (contextQueue && contextQueue.length > 0) setQueue(contextQueue);
    if (source) setSourceLabel(source);
    if (trackId !== currentTrackId) {
      setCurrentTrackId(trackId);
      setProgressMs(0);
    }
    setIsPlaying(true);
  };

  const togglePlay = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIsPlaying((p) => !p);
  };

  const seek = (ms: number) => setProgressMs(Math.max(0, ms));
  const toggleShuffle = () => setShuffle((s) => !s);
  const cycleRepeat = () =>
    setRepeat((r) => (r === 'off' ? 'all' : r === 'all' ? 'one' : 'off'));
  const addToQueue = (trackId: string) =>
    setUpNext((prev) => [...prev, trackId]);
  const removeFromUpNext = (index: number) =>
    setUpNext((prev) => prev.filter((_, i) => i !== index));

  return (
    <PlayerContext.Provider
      value={{
        currentTrack,
        queue,
        upNext,
        sourceLabel,
        isPlaying,
        progressMs,
        shuffle,
        repeat,
        actionSheetTrackId,
        playTrack,
        togglePlay,
        next,
        prev,
        seek,
        toggleShuffle,
        cycleRepeat,
        addToQueue,
        removeFromUpNext,
        openActionSheet: (id) => setActionSheetTrackId(id),
        closeActionSheet: () => setActionSheetTrackId(null),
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
