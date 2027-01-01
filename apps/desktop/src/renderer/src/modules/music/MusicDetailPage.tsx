import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Play, Plus, Shuffle, Trash2 } from 'lucide-react';
import { coverColors, hexToRgba } from '@smile/shared';
import { useMusic } from './MusicContext';
import { usePlayer } from '../player/PlayerContext';
import { CoverTile } from './CoverTile';
import { TrackTable } from './TrackTable';
import { SongPickerModal } from './SongPickerModal';

interface MusicDetailPageProps {
  kind: 'album' | 'artist';
}

export function MusicDetailPage({ kind }: MusicDetailPageProps) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    tracks,
    albums,
    artists,
    getArtist,
    deleteAlbum,
    addTracksToAlbum,
  } = useMusic();
  const { playTrack, toggleShuffle, shuffle } = usePlayer();
  const [pickerOpen, setPickerOpen] = useState(false);

  let title = '';
  let subtitle = '';
  let coverUrl: string | null | undefined = null;
  const coverId = id ?? 'alb-1';
  let isRound = false;
  let list = tracks;
  let activeAlbumId: string | undefined;

  if (kind === 'album') {
    const album = albums.find((a) => a.id === id);
    if (!album) return <div className="page-pad">Album not found.</div>;
    activeAlbumId = album.id;
    const artist = getArtist(album.artistId);
    title = album.title;
    coverUrl = album.coverUrl;
    list = tracks.filter((t) => t.albumId === album.id);
    subtitle = `${artist?.name ?? 'Unknown'}${
      album.year > 0 ? ` · ${album.year}` : ''
    } · ${list.length} song${list.length === 1 ? '' : 's'}`;
  } else {
    const artist = artists.find((a) => a.id === id);
    if (!artist) return <div className="page-pad">Artist not found.</div>;
    title = artist.name;
    coverUrl = artist.imageUrl;
    isRound = true;
    list = tracks.filter((t) => t.artistId === artist.id);
    subtitle = `${artist.monthlyLabel}`;
  }

  const [c1, c2] = coverColors(coverId);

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
          coverUrl={coverUrl}
          size={190}
          round={isRound}
          fontSize={64}
        />
        <div className="detail-meta">
          <span className="detail-kind">
            {kind === 'album' ? 'Album' : 'Artist'}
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

        {activeAlbumId && (
          <>
            <button
              className="btn-secondary"
              onClick={() => setPickerOpen(true)}
            >
              <Plus size={15} />
              <span>Add songs</span>
            </button>
            <button
              className="btn-danger"
              title="Deletes album only — your songs remain in All Songs"
              onClick={async () => {
                await deleteAlbum(activeAlbumId!);
                navigate('/');
              }}
            >
              <Trash2 size={14} />
              <span>Delete album</span>
            </button>
          </>
        )}
      </div>

      <div style={{ padding: '0 28px 40px' }}>
        {list.length === 0 ? (
          <p style={{ color: '#B3B3B3', marginTop: 12 }}>
            {kind === 'album'
              ? 'No songs in this album yet. Click "Add songs" to manually choose songs from your library.'
              : 'No songs found for this artist.'}
          </p>
        ) : (
          <TrackTable
            tracks={list}
            sourceLabel={title}
            showAlbum={kind !== 'album'}
            removableAlbumId={activeAlbumId}
          />
        )}
      </div>

      {pickerOpen && activeAlbumId && (
        <SongPickerModal
          title={`Add songs to "${title}"`}
          saveLabel="Save to album"
          existingTrackIds={new Set(list.map((t) => t.id))}
          onSave={(ids) => addTracksToAlbum(activeAlbumId!, ids)}
          onClose={() => setPickerOpen(false)}
        />
      )}
    </div>
  );
}
