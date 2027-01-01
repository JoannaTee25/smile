import { useNavigate } from 'react-router-dom';
import { Play, UploadCloud } from 'lucide-react';
import { greeting } from '@smile/shared';
import { useMusic } from './MusicContext';
import { usePlaylists } from '../playlist/PlaylistContext';
import { usePlayer } from '../player/PlayerContext';
import { CoverTile } from './CoverTile';

export function MusicHomePage() {
  const { albums, artists, tracks, loading, getArtist } = useMusic();
  const { playlists } = usePlaylists();
  const { playTrack } = usePlayer();
  const navigate = useNavigate();

  if (!loading && tracks.length === 0) {
    return (
      <div className="page-pad">
        <h1 className="page-title">{greeting()}</h1>
        <div
          style={{
            marginTop: 28,
            padding: '56px 32px',
            borderRadius: 12,
            background:
              'linear-gradient(135deg, rgba(56,189,248,0.12), rgba(167,139,250,0.12))',
            border: '1px solid rgba(56,189,248,0.28)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: 14,
          }}
        >
          <UploadCloud size={52} color="#38BDF8" />
          <h2 style={{ fontSize: 24, fontWeight: 800 }}>
            Your Smile library is empty
          </h2>
          <p style={{ color: '#B3B3B3', maxWidth: 460, lineHeight: 1.5 }}>
            Import your own MP3 files from this Windows laptop. Smile reads ID3 tags and album art automatically, skips duplicates, and stores everything locally in SQLite.
          </p>
          <button
            className="btn-gradient"
            style={{ marginTop: 6, padding: '11px 22px', fontSize: 14 }}
            onClick={() => navigate('/upload')}
          >
            <UploadCloud size={17} />
            <span>Upload your first MP3s</span>
          </button>
        </div>
      </div>
    );
  }

  const quickItems = [
    ...playlists.slice(0, 3).map((pl) => ({
      id: pl.id,
      title: pl.name,
      to: `/playlist/${pl.id}`,
      isLiked: pl.id === 'pl-liked',
      coverUrl: pl.coverUrl,
      trackIds: pl.trackIds,
    })),
    ...albums.slice(0, 3).map((alb) => ({
      id: alb.id,
      title: alb.title,
      to: `/album/${alb.id}`,
      isLiked: false,
      coverUrl: alb.coverUrl,
      trackIds: tracks.filter((t) => t.albumId === alb.id).map((t) => t.id),
    })),
  ];

  return (
    <div className="page-pad">
      <h1 className="page-title">{greeting()}</h1>

      {quickItems.length > 0 && (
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
                coverUrl={item.coverUrl}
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
                <Play
                  size={16}
                  fill="#0b0e14"
                  color="#0b0e14"
                  style={{ marginLeft: 2 }}
                />
              </span>
            </button>
          ))}
        </div>
      )}

      {albums.length > 0 && (
        <>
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
                    <CoverTile
                      id={alb.id}
                      label={alb.title}
                      coverUrl={alb.coverUrl}
                      size="100%"
                    />
                    <span
                      className="media-card-play"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (albTracks[0]) {
                          playTrack(albTracks[0], albTracks, alb.title);
                        }
                      }}
                    >
                      <Play
                        size={18}
                        fill="#0b0e14"
                        color="#0b0e14"
                        style={{ marginLeft: 2 }}
                      />
                    </span>
                  </div>
                  <span className="media-card-title">{alb.title}</span>
                  <span className="media-card-sub">
                    {alb.year > 0 ? `${alb.year} · ` : ''}
                    {artist?.name ?? 'Unknown'}
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}

      {artists.length > 0 && (
        <>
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
                      coverUrl={artist.imageUrl}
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
                      <Play
                        size={18}
                        fill="#0b0e14"
                        color="#0b0e14"
                        style={{ marginLeft: 2 }}
                      />
                    </span>
                  </div>
                  <span className="media-card-title">{artist.name}</span>
                  <span className="media-card-sub">{artist.monthlyLabel}</span>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
