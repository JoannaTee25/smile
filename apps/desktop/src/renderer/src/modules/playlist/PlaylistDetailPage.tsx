import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Heart, Play, Plus, Shuffle, Trash2 } from 'lucide-react';
import { coverColors, hexToRgba } from '@smile/shared';
import { useMusic } from '../music/MusicContext';
import { usePlaylists } from './PlaylistContext';
import { usePlayer } from '../player/PlayerContext';
import { CoverTile } from '../music/CoverTile';
import { TrackTable } from '../music/TrackTable';
import { SongPickerModal } from '../music/SongPickerModal';

export function PlaylistDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getTrack } = useMusic();
  const { playlists, deletePlaylist, addTracksToPlaylist } = usePlaylists();
  const { playTrack, toggleShuffle, shuffle } = usePlayer();
  const [pickerOpen, setPickerOpen] = useState(false);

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
          coverUrl={playlist.coverUrl}
          size={190}
          isLiked={isLikedCover}
          fontSize={64}
        />
        <div className="detail-meta">
          <span className="detail-kind">Playlist</span>
          <h1 className="detail-title">{playlist.name}</h1>
          <p className="detail-sub">
            {playlist.description} · {list.length} song
            {list.length === 1 ? '' : 's'}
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
        {!isLikedCover ? (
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
              onClick={async () => {
                await deletePlaylist(playlist.id);
                navigate('/');
              }}
            >
              <Trash2 size={14} />
              <span>Delete playlist</span>
            </button>
          </>
        ) : (
          <button className="icon-btn" title="Favorite">
            <Heart size={22} color="#38BDF8" fill="#38BDF8" />
          </button>
        )}
      </div>

      <div style={{ padding: '0 28px 40px' }}>
        {list.length === 0 ? (
          <p style={{ color: '#B3B3B3', marginTop: 12 }}>
            {isLikedCover
              ? 'Songs you tap the heart on will appear here.'
              : 'This playlist is empty. Click "Add songs" to manually choose songs from your library.'}
          </p>
        ) : (
          <TrackTable
            tracks={list}
            sourceLabel={playlist.name}
            showAlbum
            removablePlaylistId={isLikedCover ? undefined : playlist.id}
          />
        )}
      </div>

      {pickerOpen && !isLikedCover && (
        <SongPickerModal
          title={`Add songs to "${playlist.name}"`}
          saveLabel="Save to playlist"
          existingTrackIds={new Set(playlist.trackIds)}
          onSave={(ids) => addTracksToPlaylist(playlist.id, ids)}
          onClose={() => setPickerOpen(false)}
        />
      )}
    </div>
  );
}
