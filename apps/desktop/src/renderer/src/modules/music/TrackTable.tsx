import { useState } from 'react';
import { Clock, Disc3, Heart, ListPlus, Play, Trash2 } from 'lucide-react';
import { type Track, formatDuration, timeAgo } from '@smile/shared';
import { useMusic } from './MusicContext';
import { usePlaylists } from '../playlist/PlaylistContext';
import { usePlayer } from '../player/PlayerContext';
import { CoverTile } from './CoverTile';
import { CreateCollectionModal } from './CreateCollectionModal';

interface TrackTableProps {
  tracks: Track[];
  sourceLabel: string;
  showAlbum?: boolean;
  selectable?: boolean;
  selectedIds?: Set<string>;
  onToggleSelect?: (trackId: string) => void;
  onToggleSelectAll?: () => void;
  removablePlaylistId?: string;
  removableAlbumId?: string;
}

export function TrackTable({
  tracks,
  sourceLabel,
  showAlbum = true,
  selectable = false,
  selectedIds,
  onToggleSelect,
  onToggleSelectAll,
  removablePlaylistId,
  removableAlbumId,
}: TrackTableProps) {
  const { albums, getArtist, getAlbum, toggleLike, addTracksToAlbum, removeTrackFromAlbum } =
    useMusic();
  const { playlists, addTrackToPlaylist, removeTrackFromPlaylist } =
    usePlaylists();
  const { currentTrack, playTrack } = usePlayer();

  const [openMenuTrackId, setOpenMenuTrackId] = useState<string | null>(null);
  const [createForTrack, setCreateForTrack] = useState<{
    trackId: string;
    kind: 'playlist' | 'album';
  } | null>(null);

  const queueIds = tracks.map((t) => t.id);
  const allSelected =
    selectable && tracks.length > 0 && selectedIds?.size === tracks.length;
  const customPlaylists = playlists.filter((p) => !p.isSystem && p.id !== 'pl-liked');

  return (
    <>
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
            <th style={{ width: 84 }} />
            <th style={{ width: 64, textAlign: 'right' }}>
              <Clock size={14} />
            </th>
          </tr>
        </thead>
        <tbody>
          {tracks.map((track, idx) => {
            const artist = getArtist(track.artistId);
            const album = track.albumId ? getAlbum(track.albumId) : undefined;
            const isCurrent = currentTrack?.id === track.id;
            const menuOpen = openMenuTrackId === track.id;

            return (
              <tr
                key={track.id}
                className={`track-row${isCurrent ? ' playing' : ''}`}
                onClick={() => {
                  setOpenMenuTrackId(null);
                  playTrack(track.id, queueIds, sourceLabel);
                }}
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
                  {isCurrent ? (
                    <Play size={13} fill="#38BDF8" color="#38BDF8" />
                  ) : (
                    idx + 1
                  )}
                </td>
                <td>
                  <div className="track-title-cell">
                    <CoverTile
                      id={track.albumId || track.id}
                      label={album?.title ?? track.title}
                      coverUrl={track.coverUrl ?? album?.coverUrl}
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
                {showAlbum && <td>{album?.title ?? 'Standalone song'}</td>}
                <td>{timeAgo(track.addedAt)}</td>
                <td
                  onClick={(e) => e.stopPropagation()}
                  style={{ position: 'relative' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <button
                      className="icon-btn"
                      onClick={() => void toggleLike(track.id)}
                      title={track.liked ? 'Unlike' : 'Like'}
                    >
                      <Heart
                        size={15}
                        color={track.liked ? '#38BDF8' : '#727272'}
                        fill={track.liked ? '#38BDF8' : 'none'}
                      />
                    </button>

                    {removablePlaylistId ? (
                      <button
                        className="icon-btn"
                        onClick={() =>
                          void removeTrackFromPlaylist(
                            removablePlaylistId,
                            track.id
                          )
                        }
                        title="Remove from playlist"
                      >
                        <Trash2 size={14} color="#B3B3B3" />
                      </button>
                    ) : removableAlbumId ? (
                      <button
                        className="icon-btn"
                        onClick={() => void removeTrackFromAlbum(track.id)}
                        title="Remove from album (keeps song)"
                      >
                        <Trash2 size={14} color="#B3B3B3" />
                      </button>
                    ) : (
                      <>
                        <button
                          className="icon-btn"
                          onClick={() =>
                            setOpenMenuTrackId(menuOpen ? null : track.id)
                          }
                          title="Add to playlist or album"
                        >
                          <ListPlus size={15} color="#B3B3B3" />
                        </button>
                        {menuOpen && (
                          <div
                            style={{
                              position: 'absolute',
                              right: 12,
                              top: 42,
                              minWidth: 210,
                              background: '#1f1f1f',
                              border: '1px solid #2a2a2a',
                              borderRadius: 8,
                              padding: 6,
                              zIndex: 40,
                              boxShadow: '0 10px 28px rgba(0,0,0,0.55)',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: 2,
                            }}
                          >
                            <div
                              style={{
                                fontSize: 11,
                                color: '#727272',
                                padding: '4px 8px',
                                fontWeight: 700,
                                textTransform: 'uppercase',
                              }}
                            >
                              Add to playlist
                            </div>
                            {customPlaylists.map((pl) => (
                              <button
                                key={pl.id}
                                style={{
                                  textAlign: 'left',
                                  padding: '6px 10px',
                                  borderRadius: 6,
                                  fontSize: 13,
                                  color: '#fff',
                                }}
                                onClick={() => {
                                  void addTrackToPlaylist(pl.id, track.id);
                                  setOpenMenuTrackId(null);
                                }}
                              >
                                {pl.name}
                              </button>
                            ))}
                            <button
                              style={{
                                textAlign: 'left',
                                padding: '6px 10px',
                                borderRadius: 6,
                                fontSize: 12,
                                color: '#38BDF8',
                                fontWeight: 600,
                              }}
                              onClick={() => {
                                setOpenMenuTrackId(null);
                                setCreateForTrack({
                                  trackId: track.id,
                                  kind: 'playlist',
                                });
                              }}
                            >
                              + New playlist...
                            </button>

                            <div
                              style={{
                                fontSize: 11,
                                color: '#727272',
                                padding: '6px 8px 4px',
                                fontWeight: 700,
                                textTransform: 'uppercase',
                                borderTop: '1px solid #2a2a2a',
                                marginTop: 4,
                              }}
                            >
                              Add to album
                            </div>
                            {albums.map((alb) => (
                              <button
                                key={alb.id}
                                style={{
                                  textAlign: 'left',
                                  padding: '6px 10px',
                                  borderRadius: 6,
                                  fontSize: 13,
                                  color: '#fff',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 6,
                                }}
                                onClick={() => {
                                  void addTracksToAlbum(alb.id, [track.id]);
                                  setOpenMenuTrackId(null);
                                }}
                              >
                                <Disc3 size={13} color="#A78BFA" />
                                <span>{alb.title}</span>
                              </button>
                            ))}
                            <button
                              style={{
                                textAlign: 'left',
                                padding: '6px 10px',
                                borderRadius: 6,
                                fontSize: 12,
                                color: '#A78BFA',
                                fontWeight: 600,
                              }}
                              onClick={() => {
                                setOpenMenuTrackId(null);
                                setCreateForTrack({
                                  trackId: track.id,
                                  kind: 'album',
                                });
                              }}
                            >
                              + New album...
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </td>
                <td style={{ textAlign: 'right' }}>
                  {formatDuration(track.durationMs)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {createForTrack && (
        <CreateCollectionModal
          initialKind={createForTrack.kind}
          onClose={() => setCreateForTrack(null)}
          onCreated={async (kind, id) => {
            if (kind === 'playlist') {
              await addTrackToPlaylist(id, createForTrack.trackId);
            } else {
              await addTracksToAlbum(id, [createForTrack.trackId]);
            }
          }}
        />
      )}
    </>
  );
}
