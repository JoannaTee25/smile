import { useNavigate } from 'react-router-dom';
import { Play } from 'lucide-react';
import { greeting } from '@smile/shared';
import { useMusic } from './MusicContext';
import { usePlaylists } from '../playlist/PlaylistContext';
import { usePlayer } from '../player/PlayerContext';
import { CoverTile } from './CoverTile';

export function MusicHomePage() {
  const { albums, artists, tracks, getArtist } = useMusic();
  const { playlists } = usePlaylists();
  const { playTrack } = usePlayer();
  const navigate = useNavigate();

  const quickItems = [
    ...playlists.slice(0, 3).map((pl) => ({
      id: pl.id,
      title: pl.name,
      to: `/playlist/${pl.id}`,
      isLiked: pl.id === 'pl-liked',
      trackIds: pl.trackIds,
    })),
    ...albums.slice(0, 3).map((alb) => ({
      id: alb.id,
      title: alb.title,
      to: `/album/${alb.id}`,
      isLiked: false,
      trackIds: tracks.filter((t) => t.albumId === alb.id).map((t) => t.id),
    })),
  ];

  return (
    <div className="page-pad">
      <h1 className="page-title">{greeting()}</h1>

      <div className="quick-grid">
        {quickItems.map((item) => (
          <button
            key={item.id}
            className="quick-card"
            onClick={() => navigate(item.to)}
          >
            <CoverTile
              id={item.id}
              label={item.title}
              size={58}
              isLiked={item.isLiked}
            />
            <span className="quick-card-title">{item.title}</span>
            <span
              className="quick-play"
              onClick={(e) => {
                e.stopPropagation();
                if (item.trackIds[0]) {
                  playTrack(item.trackIds[0], item.trackIds, item.title);
                }
              }}
            >
              <Play size={16} fill="#0b0e14" color="#0b0e14" style={{ marginLeft: 2 }} />
            </span>
          </button>
        ))}
      </div>

      <div className="section-header">
        <h2 className="section-title">Recently added albums</h2>
      </div>
      <div className="card-grid">
        {albums.map((alb) => {
          const artist = getArtist(alb.artistId);
          const albTracks = tracks
            .filter((t) => t.albumId === alb.id)
            .map((t) => t.id);
          return (
            <button
              key={alb.id}
              className="media-card"
              onClick={() => navigate(`/album/${alb.id}`)}
            >
              <div className="cover-wrap">
                <CoverTile id={alb.id} label={alb.title} size="100%" />
                <span
                  className="media-card-play"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (albTracks[0]) {
                      playTrack(albTracks[0], albTracks, alb.title);
                    }
                  }}
                >
                  <Play size={18} fill="#0b0e14" color="#0b0e14" style={{ marginLeft: 2 }} />
                </span>
              </div>
              <span className="media-card-title">{alb.title}</span>
              <span className="media-card-sub">
                {alb.year} · {artist?.name ?? 'Unknown'}
              </span>
            </button>
          );
        })}
      </div>

      <div className="section-header">
        <h2 className="section-title">Your artists</h2>
      </div>
      <div className="card-grid">
        {artists.map((artist) => {
          const artTracks = tracks
            .filter((t) => t.artistId === artist.id)
            .map((t) => t.id);
          return (
            <button
              key={artist.id}
              className="media-card"
              onClick={() => navigate(`/artist/${artist.id}`)}
            >
              <div className="cover-wrap">
                <CoverTile
                  id={artist.id}
                  label={artist.name}
                  size="100%"
                  round
                />
                <span
                  className="media-card-play"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (artTracks[0]) {
                      playTrack(artTracks[0], artTracks, artist.name);
                    }
                  }}
                >
                  <Play size={18} fill="#0b0e14" color="#0b0e14" style={{ marginLeft: 2 }} />
                </span>
              </div>
              <span className="media-card-title">{artist.name}</span>
              <span className="media-card-sub">Artist</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
