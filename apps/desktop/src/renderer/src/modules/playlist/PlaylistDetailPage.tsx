import { useParams } from 'react-router-dom';
import { Heart, Play, Shuffle } from 'lucide-react';
import { coverColors, hexToRgba } from '@smile/shared';
import { useMusic } from '../music/MusicContext';
import { usePlaylists } from './PlaylistContext';
import { usePlayer } from '../player/PlayerContext';
import { CoverTile } from '../music/CoverTile';
import { TrackTable } from '../music/TrackTable';

export function PlaylistDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { getTrack } = useMusic();
  const { playlists } = usePlaylists();
  const { playTrack, toggleShuffle, shuffle } = usePlayer();

  const playlist = playlists.find((p) => p.id === id);
  if (!playlist) return <div className="page-pad">Playlist not found.</div>;

  const isLikedCover = playlist.id === 'pl-liked';
  const list = playlist.trackIds
    .map((tid) => getTrack(tid))
    .filter((t): t is NonNullable<typeof t> => !!t);
  const [c1, c2] = isLikedCover ? ['#38BDF8', '#A78BFA'] : coverColors(playlist.id);

  return (
    <div
      style={{
        background: `linear-gradient(180deg, ${hexToRgba(c1, 0.35)} 0%, ${hexToRgba(
          c2,
          0.14
        )} 210px, #121212 360px)`,
        minHeight: '100%',
      }}
    >
      <div className="detail-hero">
        <CoverTile
          id={playlist.id}
          label={playlist.name}
          size={190}
          isLiked={isLikedCover}
          fontSize={64}
        />
        <div className="detail-meta">
          <span className="detail-kind">Playlist</span>
          <h1 className="detail-title">{playlist.name}</h1>
          <p className="detail-sub">
            {playlist.description} · {list.length} songs
          </p>
        </div>
      </div>

      <div className="detail-actions">
        <button
          className="play-btn-lg"
          onClick={() => {
            if (list[0]) {
              playTrack(
                list[0].id,
                list.map((t) => t.id),
                playlist.name
              );
            }
          }}
        >
          <Play size={24} fill="#0b0e14" color="#0b0e14" style={{ marginLeft: 3 }} />
        </button>
        <button className="icon-btn" onClick={toggleShuffle} title="Shuffle">
          <Shuffle size={22} color={shuffle ? '#38BDF8' : '#B3B3B3'} />
        </button>
        {!isLikedCover && (
          <button className="icon-btn" title="Favorite">
            <Heart size={22} />
          </button>
        )}
      </div>

      <div style={{ padding: '0 28px 40px' }}>
        <TrackTable tracks={list} sourceLabel={playlist.name} showAlbum />
      </div>
    </div>
  );
}
