import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { RepeatMode, Track } from '@smile/shared';
import { useMusic } from '../music/MusicContext';

interface PlayerContextValue {
  currentTrack: Track | null;
  queue: string[];
  sourceLabel: string;
  isPlaying: boolean;
  progressMs: number;
  durationMs: number;
  shuffle: boolean;
  repeat: RepeatMode;
  volume: number;
  playbackError: string | null;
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
  const { tracks, getTrack, getArtist, getAlbum } = useMusic();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const loadedTrackIdRef = useRef<string | null>(null);

  const [currentTrackId, setCurrentTrackId] = useState<string | null>(null);
  const [queue, setQueue] = useState<string[]>([]);
  const [sourceLabel, setSourceLabel] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [progressMs, setProgressMs] = useState(0);
  const [mediaDurationMs, setMediaDurationMs] = useState(0);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>('off');
  const [volume, setVolumeState] = useState(72);
  const [playbackError, setPlaybackError] = useState<string | null>(null);

  const currentTrack = useMemo(
    () => (currentTrackId ? getTrack(currentTrackId) ?? null : null),
    [currentTrackId, getTrack]
  );

  // Stop & clear cleanly if active track was deleted from the library.
  useEffect(() => {
    if (!currentTrackId) return;
    const stillExists = tracks.some((t) => t.id === currentTrackId);
    if (!stillExists) {
      audioRef.current?.pause();
      if (audioRef.current) audioRef.current.removeAttribute('src');
      loadedTrackIdRef.current = null;
      setCurrentTrackId(null);
      setIsPlaying(false);
      setProgressMs(0);
      setMediaDurationMs(0);
    }
  }, [tracks, currentTrackId]);

  const queueRef = useRef(queue);
  const shuffleRef = useRef(shuffle);
  const repeatRef = useRef(repeat);
  const currentIdRef = useRef(currentTrackId);
  queueRef.current = queue;
  shuffleRef.current = shuffle;
  repeatRef.current = repeat;
  currentIdRef.current = currentTrackId;

  const loadAndPlay = useCallback((trackId: string) => {
    const audio = audioRef.current;
    if (!audio) return;
    setPlaybackError(null);

    if (loadedTrackIdRef.current !== trackId) {
      audio.src = `smile-media://track/${encodeURIComponent(trackId)}`;
      loadedTrackIdRef.current = trackId;
      setProgressMs(0);
      setMediaDurationMs(0);
    }

    audio
      .play()
      .then(() => {
        setIsPlaying(true);
        void window.smile?.recordPlay(trackId);
      })
      .catch((err) => {
        setIsPlaying(false);
        setPlaybackError(
          err instanceof Error ? err.message : 'Unable to play audio file'
        );
      });
  }, []);

  const next = useCallback(() => {
    const q = queueRef.current;
    const cur = currentIdRef.current;
    if (q.length === 0) return;

    if (shuffleRef.current && q.length > 1) {
      const others = q.filter((id) => id !== cur);
      const pick = others[Math.floor(Math.random() * others.length)];
      setCurrentTrackId(pick);
      loadAndPlay(pick);
      return;
    }

    const idx = cur ? q.indexOf(cur) : -1;
    const nextIdx = idx + 1;
    if (nextIdx >= q.length) {
      if (repeatRef.current === 'all') {
        setCurrentTrackId(q[0]);
        loadAndPlay(q[0]);
      } else {
        audioRef.current?.pause();
        setIsPlaying(false);
        setProgressMs(0);
      }
      return;
    }
    setCurrentTrackId(q[nextIdx]);
    loadAndPlay(q[nextIdx]);
  }, [loadAndPlay]);

  const prev = useCallback(() => {
    const audio = audioRef.current;
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      setProgressMs(0);
      return;
    }
    const q = queueRef.current;
    const cur = currentIdRef.current;
    if (q.length === 0) return;
    const idx = cur ? q.indexOf(cur) : 0;
    const prevIdx = (idx - 1 + q.length) % q.length;
    setCurrentTrackId(q[prevIdx]);
    loadAndPlay(q[prevIdx]);
  }, [loadAndPlay]);

  const nextRef = useRef(next);
  const prevRef = useRef(prev);
  nextRef.current = next;
  prevRef.current = prev;

  // Create persistent HTMLAudioElement once.
  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.volume = volume / 100;
    audioRef.current = audio;

    const onTimeUpdate = () => {
      setProgressMs(Math.round(audio.currentTime * 1000));
    };
    const onDuration = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setMediaDurationMs(Math.round(audio.duration * 1000));
      }
    };
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onEnded = () => {
      if (repeatRef.current === 'one') {
        audio.currentTime = 0;
        void audio.play();
        return;
      }
      nextRef.current();
    };
    const onError = () => {
      setIsPlaying(false);
      setPlaybackError('Audio file could not be decoded or found.');
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onDuration);
    audio.addEventListener('durationchange', onDuration);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('error', onError);

    return () => {
      audio.pause();
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onDuration);
      audio.removeEventListener('durationchange', onDuration);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('error', onError);
      audioRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = Math.max(0, Math.min(1, volume / 100));
    }
  }, [volume]);

  const playTrack = useCallback(
    (trackId: string, contextQueue?: string[], source?: string) => {
      if (contextQueue && contextQueue.length > 0) {
        setQueue(contextQueue);
      } else if (queueRef.current.length === 0) {
        setQueue(tracks.map((t) => t.id));
      }
      if (source) setSourceLabel(source);
      setCurrentTrackId(trackId);
      loadAndPlay(trackId);
    },
    [tracks, loadAndPlay]
  );

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!currentIdRef.current) {
      if (tracks[0]) {
        playTrack(
          tracks[0].id,
          tracks.map((t) => t.id),
          'Library'
        );
      }
      return;
    }
    if (audio.paused) {
      if (loadedTrackIdRef.current !== currentIdRef.current) {
        loadAndPlay(currentIdRef.current);
      } else {
        void audio.play();
      }
    } else {
      audio.pause();
    }
  }, [tracks, playTrack, loadAndPlay]);

  const seek = useCallback((ms: number) => {
    const clamped = Math.max(0, ms);
    setProgressMs(clamped);
    if (audioRef.current && loadedTrackIdRef.current) {
      audioRef.current.currentTime = clamped / 1000;
    }
  }, []);

  const toggleShuffle = useCallback(() => setShuffle((s) => !s), []);
  const cycleRepeat = useCallback(
    () => setRepeat((r) => (r === 'off' ? 'all' : r === 'all' ? 'one' : 'off')),
    []
  );
  const setVolume = useCallback((v: number) => setVolumeState(v), []);

  // Windows media keys / lock-screen integration via Media Session API.
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    if (currentTrack) {
      const artist = getArtist(currentTrack.artistId);
      const album = getAlbum(currentTrack.albumId);
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentTrack.title,
        artist: artist?.name ?? 'Unknown Artist',
        album: album?.title ?? '',
        artwork: currentTrack.coverUrl
          ? [{ src: currentTrack.coverUrl, sizes: '512x512' }]
          : [],
      });
    } else {
      navigator.mediaSession.metadata = null;
    }
    navigator.mediaSession.setActionHandler('play', togglePlay);
    navigator.mediaSession.setActionHandler('pause', togglePlay);
    navigator.mediaSession.setActionHandler('nexttrack', () => nextRef.current());
    navigator.mediaSession.setActionHandler('previoustrack', () => prevRef.current());
    navigator.mediaSession.setActionHandler('seekto', (details) => {
      if (typeof details.seekTime === 'number') {
        seek(details.seekTime * 1000);
      }
    });
  }, [currentTrack, getArtist, getAlbum, togglePlay, seek]);

  const durationMs = mediaDurationMs || currentTrack?.durationMs || 0;

  return (
    <PlayerContext.Provider
      value={{
        currentTrack,
        queue,
        sourceLabel,
        isPlaying,
        progressMs,
        durationMs,
        shuffle,
        repeat,
        volume,
        playbackError,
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
