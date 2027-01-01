import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Play, Plus, UploadCloud } from 'lucide-react';
import { greeting } from '@smile/shared';
import { useMusic } from './MusicContext';
import { usePlaylists } from '../playlist/PlaylistContext';
import { usePlayer } from '../player/PlayerContext';
import { CoverTile } from './CoverTile';
import { TrackTable } from './TrackTable';
import { CreateCollectionModal } from './CreateCollectionModal';

export function MusicHomePage() {
  const { albums, tracks, loading, getArtist } = useMusic();
  const { playlists } = usePlaylists();
  const { playTrack } = usePlayer();
  const navigate = useNavigate();
  const [createKind, setCreateKind] = useState<'playlist' | 'album' | null>(
    null
  );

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
            Import your own MP3 files from this Windows laptop. Songs are saved cleanly as standalone tracks, and you build playlists and albums manually whenever you want.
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

  const customPlaylists = playlists.filter(
    (pl) => !pl.isSystem && pl.id !== 'pl-liked'
  );
  const likedPlaylist = playlists.find((pl) => pl.id === 'pl-liked');

  const quickItems = [
    {
      id: 'all-songs',
      title: 'All Songs',
      to: '/songs',
      isLiked: false,
      coverUrl: null,
      trackIds: tracks.map((t) => t.id),
    },
    ...(likedPlaylist
      ? [
          {
            id: likedPlaylist.id,
            title: likedPlaylist.name,
            to: `/playlist/${likedPlaylist.id}`,
            isLiked: true,
            coverUrl: likedPlaylist.coverUrl,
            trackIds: likedPlaylist.trackIds,
          },
        ]
      : []),
    ...customPlaylists.slice(0, 2).map((pl) => ({
      id: pl.id,
      title: pl.name,
      to: `/playlist/${pl.id}`,
      isLiked: false,
      coverUrl: pl.coverUrl,
      trackIds: pl.trackIds,
    })),
    ...albums.slice(0, 2).map((alb) => ({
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

      <div className="section-header">
        <h2 className="section-title">Recently uploaded songs</h2>
        <button className="btn-secondary" onClick={() => navigate('/songs')}>
          Show all ({tracks.length})
        </button>
      </div>
      <TrackTable
        tracks={tracks.slice(0, 10)}
        sourceLabel="Recently uploaded"
        showAlbum={false}
      />

      <div className="section-header">
        <h2 className="section-title">Your playlists</h2>
        <button
          className="btn-secondary"
          onClick={() => setCreateKind('playlist')}
        >
          <Plus size={14} />
          <span>New playlist</span>
        </button>
      </div>
      {customPlaylists.length === 0 ? (
        <p style={{ color: '#727272', fontSize: 13 }}>
          No playlists yet. Click &ldquo;New playlist&rdquo; to create one and add songs manually.
        </p>
      ) : (
        <div className="card-grid">
          {customPlaylists.map((pl) => (
            <button
              key={pl.id}
              className="media-card"
              onClick={() => navigate(`/playlist/${pl.id}`)}
            >
              <div className="cover-wrap">
                <CoverTile
                  id={pl.id}
                  label={pl.name}
                  coverUrl={pl.coverUrl}
                  size="100%"
                />
                <span
                  className="media-card-play"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (pl.trackIds[0]) {
                      playTrack(pl.trackIds[0], pl.trackIds, pl.name);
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
              <span className="media-card-title">{pl.name}</span>
              <span className="media-card-sub">
                {pl.trackIds.length} song{pl.trackIds.length === 1 ? '' : 's'}
              </span>
            </button>
          ))}
        </div>
      )}

      <div className="section-header">
        <h2 className="section-title">Your albums</h2>
        <button
          className="btn-secondary"
          onClick={() => setCreateKind('album')}
        >
          <Plus size={14} />
          <span>New album</span>
        </button>
      </div>
      {albums.length === 0 ? (
        <p style={{ color: '#727272', fontSize: 13 }}>
          No albums yet. Click &ldquo;New album&rdquo; to build one and pick which songs belong in it.
        </p>
      ) : (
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
      )}

      {createKind && (
        <CreateCollectionModal
          initialKind={createKind}
          onClose={() => setCreateKind(null)}
          onCreated={(kind, id) => navigate(`/${kind}/${id}`)}
        />
      )}
    </div>
  );
}
