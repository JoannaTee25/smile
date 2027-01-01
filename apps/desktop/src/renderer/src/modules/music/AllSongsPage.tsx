import { useNavigate } from 'react-router-dom';
import { Music, Play, Shuffle, UploadCloud } from 'lucide-react';
import { useMusic } from './MusicContext';
import { usePlayer } from '../player/PlayerContext';
import { TrackTable } from './TrackTable';

export function AllSongsPage() {
  const { tracks } = useMusic();
  const { playTrack, toggleShuffle, shuffle } = usePlayer();
  const navigate = useNavigate();

  return (
    <div
      style={{
        background:
          'linear-gradient(180deg, rgba(56,189,248,0.28) 0%, rgba(167,139,250,0.12) 200px, #121212 340px)',
        minHeight: '100%',
      }}
    >
      <div className="detail-hero">
        <div
          className="cover-tile"
          style={{
            width: 190,
            height: 190,
            borderRadius: 10,
            background: 'linear-gradient(135deg, #38BDF8, #A78BFA)',
          }}
        >
          <Music size={72} color="#0b0e14" />
        </div>
        <div className="detail-meta">
          <span className="detail-kind">Collection</span>
          <h1 className="detail-title">All Songs</h1>
          <p className="detail-sub">
            {tracks.length} uploaded song{tracks.length === 1 ? '' : 's'} · add
            them manually to your playlists or albums anytime
          </p>
        </div>
      </div>

      <div className="detail-actions">
        <button
          className="play-btn-lg"
          onClick={() => {
            if (tracks[0]) {
              playTrack(
                tracks[0].id,
                tracks.map((t) => t.id),
                'All Songs'
              );
            }
          }}
        >
          <Play
            size={24}
            fill="#0b0e14"
            color="#0b0e14"
            style={{ marginLeft: 3 }}
          />
        </button>
        <button className="icon-btn" onClick={toggleShuffle} title="Shuffle">
          <Shuffle size={22} color={shuffle ? '#38BDF8' : '#B3B3B3'} />
        </button>
        <button className="btn-secondary" onClick={() => navigate('/upload')}>
          <UploadCloud size={15} />
          <span>Upload MP3</span>
        </button>
      </div>

      <div style={{ padding: '0 28px 40px' }}>
        {tracks.length === 0 ? (
          <p style={{ color: '#B3B3B3', marginTop: 12 }}>
            No songs uploaded yet. Click &ldquo;Upload MP3&rdquo; to import your
            first song.
          </p>
        ) : (
          <TrackTable tracks={tracks} sourceLabel="All Songs" showAlbum={false} />
        )}
      </div>
    </div>
  );
}
