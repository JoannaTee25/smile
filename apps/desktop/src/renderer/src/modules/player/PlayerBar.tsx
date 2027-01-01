import {
  Heart,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { formatDuration } from '@smile/shared';
import { useMusic } from '../music/MusicContext';
import { usePlayer } from './PlayerContext';
import { CoverTile } from '../music/CoverTile';

export function PlayerBar() {
  const { getArtist, getAlbum, toggleLike } = useMusic();
  const {
    currentTrack,
    isPlaying,
    progressMs,
    durationMs,
    shuffle,
    repeat,
    volume,
    playbackError,
    togglePlay,
    next,
    prev,
    seek,
    toggleShuffle,
    cycleRepeat,
    setVolume,
  } = usePlayer();

  const artist = currentTrack ? getArtist(currentTrack.artistId) : undefined;
  const album = currentTrack ? getAlbum(currentTrack.albumId) : undefined;

  return (
    <footer className="player-bar">
      <div className="player-left">
        {currentTrack ? (
          <>
            <CoverTile
              id={currentTrack.albumId || currentTrack.id}
              label={album?.title ?? currentTrack.title}
              coverUrl={currentTrack.coverUrl ?? album?.coverUrl}
              size={52}
            />
            <div className="lib-row-text" style={{ flex: 1 }}>
              <span className="lib-row-title" style={{ fontWeight: 600 }}>
                {currentTrack.title}
              </span>
              <span className="lib-row-sub">
                {playbackError
                  ? playbackError
                  : artist?.name ?? 'Unknown Artist'}
              </span>
            </div>
            <button
              className="icon-btn"
              title="Like"
              onClick={() => void toggleLike(currentTrack.id)}
            >
              <Heart
                size={18}
                color={currentTrack.liked ? '#38BDF8' : '#B3B3B3'}
                fill={currentTrack.liked ? '#38BDF8' : 'none'}
              />
            </button>
          </>
        ) : (
          <span style={{ color: '#727272' }}>Nothing playing</span>
        )}
      </div>

      <div className="player-center">
        <div className="player-controls">
          <button className="icon-btn" onClick={toggleShuffle} title="Shuffle">
            <Shuffle size={17} color={shuffle ? '#38BDF8' : '#B3B3B3'} />
          </button>
          <button className="icon-btn" onClick={prev} title="Previous">
            <SkipBack size={19} fill="#B3B3B3" color="#B3B3B3" />
          </button>
          <button
            className="player-play"
            onClick={togglePlay}
            title={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? (
              <Pause size={18} fill="#0b0e14" color="#0b0e14" />
            ) : (
              <Play
                size={18}
                fill="#0b0e14"
                color="#0b0e14"
                style={{ marginLeft: 2 }}
              />
            )}
          </button>
          <button className="icon-btn" onClick={next} title="Next">
            <SkipForward size={19} fill="#B3B3B3" color="#B3B3B3" />
          </button>
          <button className="icon-btn" onClick={cycleRepeat} title="Repeat">
            {repeat === 'one' ? (
              <Repeat1 size={17} color="#A78BFA" />
            ) : (
              <Repeat
                size={17}
                color={repeat === 'all' ? '#38BDF8' : '#B3B3B3'}
              />
            )}
          </button>
        </div>

        <div className="player-scrubber">
          <span style={{ minWidth: 32, textAlign: 'right' }}>
            {formatDuration(progressMs)}
          </span>
          <input
            className="range-input"
            type="range"
            min={0}
            max={Math.max(1000, durationMs)}
            value={Math.min(progressMs, Math.max(1000, durationMs))}
            onChange={(e) => seek(Number(e.target.value))}
          />
          <span style={{ minWidth: 32 }}>{formatDuration(durationMs)}</span>
        </div>
      </div>

      <div className="player-right">
        <button
          className="icon-btn"
          onClick={() => setVolume(volume > 0 ? 0 : 70)}
          title="Mute"
        >
          {volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
        <input
          className="range-input"
          style={{ width: 100 }}
          type="range"
          min={0}
          max={100}
          value={volume}
          onChange={(e) => setVolume(Number(e.target.value))}
        />
      </div>
    </footer>
  );
}
