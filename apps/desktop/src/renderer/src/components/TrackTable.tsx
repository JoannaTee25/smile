import { Clock, Heart, Play } from 'lucide-react';
import { type Track, formatDuration, timeAgo } from '@smile/shared';
import { useLibrary } from '@renderer/context/LibraryContext';
import { usePlayer } from '@renderer/context/PlayerContext';
import { CoverTile } from './CoverTile';

interface TrackTableProps {
  tracks: Track[];
  sourceLabel: string;
  showAlbum?: boolean;
  selectable?: boolean;
  selectedIds?: Set<string>;
  onToggleSelect?: (trackId: string) => void;
  onToggleSelectAll?: () => void;
}

export function TrackTable({
  tracks,
  sourceLabel,
  showAlbum = true,
  selectable = false,
  selectedIds,
  onToggleSelect,
  onToggleSelectAll,
}: TrackTableProps) {
  const { getArtist, getAlbum, toggleLike } = useLibrary();
  const { currentTrack, playTrack } = usePlayer();
  const queueIds = tracks.map((t) => t.id);
  const allSelected =
    selectable && tracks.length > 0 && selectedIds?.size === tracks.length;

  return (
    <table className="track-table">
      <thead>
        <tr>
          {selectable && (
            <th style={{ width: 38 }}>
              <input
                type="checkbox"
                className="checkbox"
                checked={!!allSelected}
                onChange={onToggleSelectAll}
              />
            </th>
          )}
          <th style={{ width: 42 }}>#</th>
          <th>Title</th>
          {showAlbum && <th>Album</th>}
          <th style={{ width: 110 }}>Added</th>
          <th style={{ width: 46 }} />
          <th style={{ width: 64, textAlign: 'right' }}>
            <Clock size={14} />
          </th>
        </tr>
      </thead>
      <tbody>
        {tracks.map((track, idx) => {
          const artist = getArtist(track.artistId);
          const album = getAlbum(track.albumId);
          const isCurrent = currentTrack?.id === track.id;

          return (
            <tr
              key={track.id}
              className={`track-row${isCurrent ? ' playing' : ''}`}
              onClick={() => playTrack(track.id, queueIds, sourceLabel)}
            >
              {selectable && (
                <td onClick={(e) => e.stopPropagation()}>
                  <input
                    type="checkbox"
                    className="checkbox"
                    checked={selectedIds?.has(track.id) ?? false}
                    onChange={() => onToggleSelect?.(track.id)}
                  />
                </td>
              )}
              <td style={{ color: isCurrent ? '#38BDF8' : '#727272' }}>
                {isCurrent ? <Play size={13} fill="#38BDF8" color="#38BDF8" /> : idx + 1}
              </td>
              <td>
                <div className="track-title-cell">
                  <CoverTile
                    id={track.albumId}
                    label={album?.title ?? track.title}
                    size={38}
                  />
                  <div className="lib-row-text">
                    <span className="track-title-text">{track.title}</span>
                    <span className="track-artist-text">
                      {artist?.name ?? 'Unknown Artist'}
                    </span>
                  </div>
                </div>
              </td>
              {showAlbum && <td>{album?.title ?? '—'}</td>}
              <td>{timeAgo(track.addedAt)}</td>
              <td onClick={(e) => e.stopPropagation()}>
                <button
                  className="icon-btn"
                  onClick={() => toggleLike(track.id)}
                  title="Like"
                >
                  <Heart
                    size={15}
                    color={track.liked ? '#38BDF8' : '#727272'}
                    fill={track.liked ? '#38BDF8' : 'none'}
                  />
                </button>
              </td>
              <td style={{ textAlign: 'right' }}>
                {formatDuration(track.durationMs)}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
