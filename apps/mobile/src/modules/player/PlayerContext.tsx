import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Alert } from 'react-native';
import {
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
} from 'expo-audio';
import * as Haptics from 'expo-haptics';
import type { RepeatMode, Track } from '@smile/shared';
import { useMusic } from '../music/MusicContext';
import { getLocalTrackUri } from '../music/download.manager';
import { useSync } from '../sync/SyncContext';

interface PlayerContextValue {
  currentTrack: Track | null;
  queue: string[];
  upNext: string[];
  sourceLabel: string;
  isPlaying: boolean;
  progressMs: number;
  durationMs: number;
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
  const { tracks, getTrack, getAlbum } = useMusic();
  const { session } = useSync();

  const player = useAudioPlayer(null, { updateInterval: 250 });
  const status = useAudioPlayerStatus(player);

  const [currentTrackId, setCurrentTrackId] = useState<string | null>(null);
  const [queue, setQueue] = useState<string[]>([]);
  const [upNext, setUpNext] = useState<string[]>([]);
  const [sourceLabel, setSourceLabel] = useState('Songs');
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>('off');
  const [actionSheetTrackId, setActionSheetTrackId] = useState<string | null>(
    null
  );

  const loadedUriRef = useRef<string | null>(null);
  const didHandleFinishRef = useRef(false);
  const currentTrackIdRef = useRef<string | null>(null);
  const queueRef = useRef<string[]>([]);
  const upNextRef = useRef<string[]>([]);
  const shuffleRef = useRef(false);
  const repeatRef = useRef<RepeatMode>('off');

  currentTrackIdRef.current = currentTrackId;
  queueRef.current = queue;
  upNextRef.current = upNext;
  shuffleRef.current = shuffle;
  repeatRef.current = repeat;

  // Configure iOS background audio & silent-switch playback once on mount.
  useEffect(() => {
    void setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: 'doNotMix',
    }).catch(() => {});
  }, []);

  // Keep queue aligned when tracks arrive if nothing has been queued yet.
  useEffect(() => {
    if (queueRef.current.length === 0 && tracks.length > 0) {
      setQueue(tracks.map((t) => t.id));
    }
  }, [tracks]);

  const currentTrack = useMemo(
    () => (currentTrackId ? getTrack(currentTrackId) ?? null : null),
    [currentTrackId, getTrack]
  );

  const isPlaying = Boolean(status.playing);
  const progressMs = Math.max(0, Math.round((status.currentTime ?? 0) * 1000));
  const durationMs =
    status.duration && status.duration > 0
      ? Math.round(status.duration * 1000)
      : currentTrack?.durationMs ?? 0;

  const resolveAudioUri = useCallback(
    (trackId: string): string | null => {
      const localUri = getLocalTrackUri(trackId);
      if (localUri) return localUri;
      if (session) {
        return `http://${session.host}:${session.port}/api/media/track/${encodeURIComponent(trackId)}?token=${encodeURIComponent(session.token)}`;
      }
      return null;
    },
    [session]
  );

  const loadAndPlayTrack = useCallback(
    (trackId: string): boolean => {
      const track = getTrack(trackId);
      if (!track) return false;

      const uri = resolveAudioUri(track.id);
      if (!uri) {
        Alert.alert(
          'Offline',
          'Download this song while on Wi-Fi or connect to your Windows laptop to stream it.'
        );
        return false;
      }

      setCurrentTrackId(track.id);
      currentTrackIdRef.current = track.id;
      loadedUriRef.current = uri;
      didHandleFinishRef.current = false;

      player.replace({ uri });

      try {
        if (typeof player.setActiveForLockScreen === 'function') {
          const album = getAlbum(track.albumId);
          player.setActiveForLockScreen(
            true,
            {
              title: track.title,
              albumTitle: album?.title || 'Smile',
              artworkUrl: track.coverUrl ?? album?.coverUrl ?? undefined,
            },
            {
              showSeekForward: true,
              showSeekBackward: true,
            }
          );
        }
      } catch {
        // Lock screen controls are best-effort across environments.
      }

      player.play();
      return true;
    },
    [getTrack, getAlbum, resolveAudioUri, player]
  );

  const advanceToNext = useCallback(
    (fromFinishEvent: boolean) => {
      const pending = upNextRef.current;
      if (pending.length > 0) {
        const [first, ...rest] = pending;
        setUpNext(rest);
        upNextRef.current = rest;
        loadAndPlayTrack(first);
        return;
      }

      const q = queueRef.current;
      if (q.length === 0) return;

      const curId = currentTrackIdRef.current;
      if (shuffleRef.current && q.length > 1) {
        const others = q.filter((id) => id !== curId);
        const pick = others[Math.floor(Math.random() * others.length)];
        loadAndPlayTrack(pick);
        return;
      }

      const idx = curId ? q.indexOf(curId) : -1;
      const isLast = idx >= q.length - 1;

      if (fromFinishEvent && repeatRef.current === 'off' && isLast) {
        player.pause();
        void player.seekTo(0);
        return;
      }

      const nextId = q[(idx + 1) % q.length];
      loadAndPlayTrack(nextId);
    },
    [loadAndPlayTrack, player]
  );

  // Advance automatically when a track finishes playing.
  useEffect(() => {
    if (!status.didJustFinish) {
      didHandleFinishRef.current = false;
      return;
    }
    if (didHandleFinishRef.current || !currentTrackIdRef.current) return;
    didHandleFinishRef.current = true;

    if (repeatRef.current === 'one') {
      void player.seekTo(0);
      player.play();
      return;
    }
    advanceToNext(true);
  }, [status.didJustFinish, advanceToNext, player]);

  const next = useCallback(() => {
    advanceToNext(false);
  }, [advanceToNext]);

  const prev = useCallback(() => {
    if (progressMs > 3000) {
      void player.seekTo(0);
      return;
    }
    const q = queueRef.current;
    if (q.length === 0) return;
    const curId = currentTrackIdRef.current;
    const idx = curId ? q.indexOf(curId) : 0;
    const prevId = q[(idx - 1 + q.length) % q.length];
    loadAndPlayTrack(prevId);
  }, [progressMs, loadAndPlayTrack, player]);

  const playTrack = useCallback(
    (trackId: string, contextQueue?: string[], source?: string) => {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      if (contextQueue && contextQueue.length > 0) {
        setQueue(contextQueue);
        queueRef.current = contextQueue;
      }
      if (source) setSourceLabel(source);

      if (trackId === currentTrackIdRef.current && loadedUriRef.current) {
        player.play();
        return;
      }
      loadAndPlayTrack(trackId);
    },
    [loadAndPlayTrack, player]
  );

  const togglePlay = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (status.playing) {
      player.pause();
      return;
    }
    const curId = currentTrackIdRef.current;
    if (curId && loadedUriRef.current) {
      player.play();
      return;
    }
    if (curId) {
      loadAndPlayTrack(curId);
      return;
    }
    const fallbackId = queueRef.current[0] ?? tracks[0]?.id;
    if (fallbackId) {
      loadAndPlayTrack(fallbackId);
    }
  }, [status.playing, player, loadAndPlayTrack, tracks]);

  const seek = useCallback(
    (ms: number) => {
      void player.seekTo(Math.max(0, ms) / 1000);
    },
    [player]
  );

  const toggleShuffle = useCallback(() => setShuffle((s) => !s), []);
  const cycleRepeat = useCallback(
    () => setRepeat((r) => (r === 'off' ? 'all' : r === 'all' ? 'one' : 'off')),
    []
  );
  const addToQueue = useCallback(
    (trackId: string) => setUpNext((prev) => [...prev, trackId]),
    []
  );
  const removeFromUpNext = useCallback(
    (index: number) => setUpNext((prev) => prev.filter((_, i) => i !== index)),
    []
  );

  return (
    <PlayerContext.Provider
      value={{
        currentTrack,
        queue,
        upNext,
        sourceLabel,
        isPlaying,
        progressMs,
        durationMs,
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
