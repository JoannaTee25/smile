import { useParams } from 'react-router-dom';
import { Heart, Play, Shuffle } from 'lucide-react';
import { coverColors, hexToRgba } from '@smile/shared';
import { useLibrary } from '@renderer/context/LibraryContext';
import { usePlayer } from '@renderer/context/PlayerContext';
import { CoverTile } from '@renderer/components/CoverTile';
import { TrackTable } from '@renderer/components/TrackTable';

interface DetailPageProps {
  kind: 'album' | 'artist' | 'playlist';
}

export function DetailPage({ kind }: DetailPageProps) {
  const { id } = useParams<{ id: string }>();
  const { tracks, albums, artists, playlists, getArtist, getTrack } = useLibrary();
  const { playTrack, toggleShuffle, shuffle } = usePlayer();

  let title = '';
  let subtitle = '';
  let coverId = id ?? 'alb-1';
  let isLikedCover = false;
  let isRound = false;
  let list = tracks;

  if (kind === 'album') {
    const album = albums.find((a) => a.id === id);
    if (!album) return <div className="page-pad">Album not found.</div>;
    const artist = getArtist(album.artistId);
    title = album.title;
    list = tracks.filter((t) => t.albumId === album.id);
    subtitle = `${artist?.name ?? 'Unknown'} · ${album.year} · ${list.length} songs`;
  } else if (kind === 'artist') {
    const artist = artists.find((a) => a.id === id);
    if (!artist) return <div className="page-pad">Artist not found.</div>;
    title = artist.name;
    isRound = true;
    list = tracks.filter((t) => t.artistId === artist.id);
    subtitle = `${artist.monthlyLabel}`;
  } else {
    const playlist = playlists.find((p) => p.id === id);
    if (!playlist) return <div className="page-pad">Playlist not found.</div>;
    title = playlist.name;
    isLikedCover = playlist.id === 'pl-liked';
    list = playlist.trackIds
      .map((tid) => getTrack(tid))
      .filter((t): t is NonNullable<typeof t> => !!t);
    subtitle = `${playlist.description} · ${list.length} songs`;
  }

  const [c1, c2] = isLikedCover ? ['#38BDF8', '#A78BFA'] : coverColors(coverId);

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
          id={coverId}
          label={title}
          size={190}
          round={isRound}
          isLiked={isLikedCover}
          fontSize={64}
        />
        <div className="detail-meta">
          <span className="detail-kind">
            {kind === 'album' ? 'Album' : kind === 'artist' ? 'Artist' : 'Playlist'}
          </span>
          <h1 className="detail-title">{title}</h1>
          <p className="detail-sub">{subtitle}</p>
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
                title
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
        <TrackTable
          tracks={list}
          sourceLabel={title}
          showAlbum={kind !== 'album'}
        />
      </div>
    </div>
  );
}
