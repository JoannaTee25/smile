import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { UploadCloud } from 'lucide-react';
import { coverColors } from '@smile/shared';
import { useMusic } from './MusicContext';
import { usePlaylists } from '../playlist/PlaylistContext';
import { CoverTile } from './CoverTile';
import { TrackTable } from './TrackTable';

interface MusicSearchPageProps {
  query: string;
  onQueryChange: (val: string) => void;
}

export function MusicSearchPage({ query, onQueryChange }: MusicSearchPageProps) {
  const { tracks, albums, artists, getArtist } = useMusic();
  const { playlists } = usePlaylists();
  const navigate = useNavigate();
  const q = query.trim().toLowerCase();

  const browseTiles = useMemo(() => {
    const genres = Array.from(
      new Set(
        tracks
          .map((t) => t.genre.trim())
          .filter((g) => g && g.toLowerCase() !== 'unknown')
      )
    ).sort();
    const years = Array.from(
      new Set(tracks.map((t) => t.year).filter((y) => y > 0))
    )
      .sort((a, b) => b - a)
      .slice(0, 6);

    return [
      ...genres.map((g) => ({
        id: `genre-${g}`,
        label: g,
        value: g,
        colors: coverColors(g),
      })),
      ...years.map((y) => ({
        id: `year-${y}`,
        label: `${y} Releases`,
        value: String(y),
        colors: coverColors(`yr-${y}`),
      })),
    ];
  }, [tracks]);

  if (!q) {
    if (tracks.length === 0) {
      return (
        <div className="page-pad">
          <h1 className="page-title">Browse library</h1>
          <p style={{ color: '#B3B3B3', marginTop: 12 }}>
            Import some MP3 files to automatically generate genre and release-year browse tiles.
          </p>
          <button
            className="btn-gradient"
            style={{ marginTop: 16 }}
            onClick={() => navigate('/upload')}
          >
            <UploadCloud size={15} />
            <span>Upload MP3s</span>
          </button>
        </div>
      );
    }

    return (
      <div className="page-pad">
        <h1 className="page-title">Browse library</h1>
        {browseTiles.length === 0 ? (
          <p style={{ color: '#B3B3B3', marginTop: 12 }}>
            Type in the search bar above to filter songs, artists, albums, or playlists.
          </p>
        ) : (
          <div className="browse-grid">
            {browseTiles.map((cat) => (
              <button
                key={cat.id}
                className="browse-tile"
                style={{
                  background: `linear-gradient(135deg, ${cat.colors[0]}, ${cat.colors[1]})`,
                }}
                onClick={() => onQueryChange(cat.value)}
              >
                {cat.label}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  const matchedTracks = tracks.filter((t) => {
    const artistName = getArtist(t.artistId)?.name.toLowerCase() ?? '';
    return (
      t.title.toLowerCase().includes(q) ||
      t.genre.toLowerCase().includes(q) ||
      String(t.year).includes(q) ||
      artistName.includes(q)
    );
  });
  const matchedAlbums = albums.filter((a) => a.title.toLowerCase().includes(q));
  const matchedArtists = artists.filter((a) => a.name.toLowerCase().includes(q));
  const matchedPlaylists = playlists.filter((p) =>
    p.name.toLowerCase().includes(q)
  );

  return (
    <div className="page-pad">
      <h1 className="page-title">Results for &ldquo;{query}&rdquo;</h1>

      {matchedTracks.length > 0 && (
        <>
          <div className="section-header">
            <h2 className="section-title">Songs ({matchedTracks.length})</h2>
          </div>
          <TrackTable tracks={matchedTracks} sourceLabel={`Search: ${query}`} />
        </>
      )}

      {matchedAlbums.length > 0 && (
        <>
          <div className="section-header">
            <h2 className="section-title">Albums</h2>
          </div>
          <div className="card-grid">
            {matchedAlbums.map((alb) => (
              <button
                key={alb.id}
                className="media-card"
                onClick={() => navigate(`/album/${alb.id}`)}
              >
                <CoverTile
                  id={alb.id}
                  label={alb.title}
                  coverUrl={alb.coverUrl}
                  size="100%"
                />
                <span className="media-card-title">{alb.title}</span>
                <span className="media-card-sub">
                  {alb.year > 0 ? alb.year : alb.genre}
                </span>
              </button>
            ))}
          </div>
        </>
      )}

      {(matchedArtists.length > 0 || matchedPlaylists.length > 0) && (
        <>
          <div className="section-header">
            <h2 className="section-title">Artists & Playlists</h2>
          </div>
          <div className="card-grid">
            {matchedArtists.map((art) => (
              <button
                key={art.id}
                className="media-card"
                onClick={() => navigate(`/artist/${art.id}`)}
              >
                <CoverTile
                  id={art.id}
                  label={art.name}
                  coverUrl={art.imageUrl}
                  size="100%"
                  round
                />
                <span className="media-card-title">{art.name}</span>
                <span className="media-card-sub">Artist</span>
              </button>
            ))}
            {matchedPlaylists.map((pl) => (
              <button
                key={pl.id}
                className="media-card"
                onClick={() => navigate(`/playlist/${pl.id}`)}
              >
                <CoverTile
                  id={pl.id}
                  label={pl.name}
                  coverUrl={pl.coverUrl}
                  size="100%"
                  isLiked={pl.id === 'pl-liked'}
                />
                <span className="media-card-title">{pl.name}</span>
                <span className="media-card-sub">
                  Playlist · {pl.trackIds.length} songs
                </span>
              </button>
            ))}
          </div>
        </>
      )}

      {matchedTracks.length === 0 &&
        matchedAlbums.length === 0 &&
        matchedArtists.length === 0 &&
        matchedPlaylists.length === 0 && (
          <p style={{ color: '#B3B3B3', marginTop: 24 }}>
            No matches in your library for &ldquo;{query}&rdquo;.
          </p>
        )}
    </div>
  );
}
