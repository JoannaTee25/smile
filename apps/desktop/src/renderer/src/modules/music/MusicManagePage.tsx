import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Disc3,
  HardDrive,
  Image,
  ImagePlus,
  ListPlus,
  Pencil,
  QrCode,
  Smartphone,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { type TrackMetadataPatch, formatFileSize, timeAgo } from '@smile/shared';
import { useMusic } from './MusicContext';
import { usePlaylists } from '../playlist/PlaylistContext';
import { useSync } from '../sync/SyncContext';
import { TrackTable } from './TrackTable';

export function MusicManagePage() {
  const {
    tracks,
    albums,
    totalBytes,
    getArtist,
    deleteTracks,
    updateTracksMetadata,
    addTracksToAlbum,
    pickCoverImage,
  } = useMusic();
  const { playlists, addTracksToPlaylist } = usePlaylists();
  const { syncStatus, triggerSync } = useSync();
  const navigate = useNavigate();

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [bulkMenu, setBulkMenu] = useState<'playlist' | 'album' | null>(null);

  const [editTitle, setEditTitle] = useState('');
  const [editArtist, setEditArtist] = useState('');
  const [editTrackNo, setEditTrackNo] = useState('');
  const [editDiscNo, setEditDiscNo] = useState('');
  const [editYear, setEditYear] = useState('');
  const [editGenre, setEditGenre] = useState('');
  const [editCoverPath, setEditCoverPath] = useState<string | undefined>(
    undefined
  );

  const isSingleEdit = selectedIds.size === 1;
  const customPlaylists = playlists.filter((p) => !p.isSystem && p.id !== 'pl-liked');

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === tracks.length) setSelectedIds(new Set());
    else setSelectedIds(new Set(tracks.map((t) => t.id)));
  };

  const openEditModal = () => {
    setBulkMenu(null);
    setEditCoverPath(undefined);
    if (selectedIds.size === 1) {
      const onlyId = Array.from(selectedIds)[0];
      const track = tracks.find((t) => t.id === onlyId);
      if (!track) return;
      setEditTitle(track.title);
      setEditArtist(getArtist(track.artistId)?.name ?? '');
      setEditTrackNo(String(track.trackNo));
      setEditDiscNo(String(track.discNo ?? 1));
      setEditYear(track.year > 0 ? String(track.year) : '');
      setEditGenre(track.genre);
    } else {
      setEditTitle('');
      setEditArtist('');
      setEditTrackNo('');
      setEditDiscNo('');
      setEditYear('');
      setEditGenre('');
    }
    setEditOpen(true);
  };

  const handleSaveEdit = async () => {
    const patch: TrackMetadataPatch = {};
    if (isSingleEdit && editTitle.trim()) patch.title = editTitle.trim();
    if (editArtist.trim()) patch.artist = editArtist.trim();
    if (isSingleEdit && editTrackNo.trim()) {
      const n = Number.parseInt(editTrackNo, 10);
      if (Number.isFinite(n) && n > 0) patch.trackNo = n;
    }
    if (isSingleEdit && editDiscNo.trim()) {
      const n = Number.parseInt(editDiscNo, 10);
      if (Number.isFinite(n) && n > 0) patch.discNo = n;
    }
    if (editYear.trim()) {
      const n = Number.parseInt(editYear, 10);
      if (Number.isFinite(n) && n > 0) patch.year = n;
    }
    if (editGenre.trim()) patch.genre = editGenre.trim();
    if (editCoverPath) patch.coverImagePath = editCoverPath;

    await updateTracksMetadata(Array.from(selectedIds), patch);
    setEditOpen(false);
    setEditCoverPath(undefined);
  };

  const handleReplaceCoverBulk = async () => {
    setBulkMenu(null);
    const imagePath = await pickCoverImage();
    if (!imagePath) return;
    await updateTracksMetadata(Array.from(selectedIds), {
      coverImagePath: imagePath,
    });
  };

  const handleConfirmDelete = async () => {
    await deleteTracks(Array.from(selectedIds));
    setSelectedIds(new Set());
    setConfirmDelete(false);
  };

  return (
    <div className="page-pad">
      <h1 className="page-title">Manage Library</h1>

      <div className="stat-grid">
        <div className="stat-card">
          <div>
            <div className="stat-label">Local storage</div>
            <div className="stat-value">{formatFileSize(totalBytes)}</div>
            <div className="stat-sub">
              {tracks.length} song{tracks.length === 1 ? '' : 's'} · stored in
              SQLite on this PC (free)
            </div>
          </div>
          <HardDrive size={30} color="#38BDF8" />
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Connected phone</div>
            <div className="stat-value">iPhone</div>
            <div className="stat-sub">
              {syncStatus.state === 'syncing'
                ? 'Syncing now...'
                : `Last synced ${
                    syncStatus.lastSyncedAt
                      ? timeAgo(syncStatus.lastSyncedAt)
                      : 'never'
                  }`}
            </div>
          </div>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              alignItems: 'flex-end',
            }}
          >
            <button className="btn-gradient" onClick={() => navigate('/pair')}>
              <QrCode size={15} />
              <span>Pair phone</span>
            </button>
            <button className="btn-secondary" onClick={triggerSync}>
              <Smartphone size={14} />
              <span>Sync now</span>
            </button>
          </div>
        </div>
      </div>

      {selectedIds.size > 0 && (
        <div className="bulk-bar" style={{ position: 'relative' }}>
          <span style={{ fontWeight: 600 }}>{selectedIds.size} selected</span>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <div style={{ position: 'relative' }}>
              <button
                className="btn-secondary"
                onClick={() =>
                  setBulkMenu(bulkMenu === 'playlist' ? null : 'playlist')
                }
              >
                <ListPlus size={14} />
                <span>Add to playlist</span>
              </button>
              {bulkMenu === 'playlist' && (
                <div
                  style={{
                    position: 'absolute',
                    right: 0,
                    top: 40,
                    minWidth: 190,
                    background: '#1f1f1f',
                    border: '1px solid #2a2a2a',
                    borderRadius: 8,
                    padding: 6,
                    zIndex: 50,
                    boxShadow: '0 10px 28px rgba(0,0,0,0.55)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 2,
                  }}
                >
                  {customPlaylists.length === 0 ? (
                    <span style={{ color: '#727272', fontSize: 12, padding: '6px 8px' }}>
                      No playlists yet — create one with + in Your Library.
                    </span>
                  ) : (
                    customPlaylists.map((pl) => (
                      <button
                        key={pl.id}
                        style={{
                          textAlign: 'left',
                          padding: '7px 10px',
                          borderRadius: 6,
                          fontSize: 13,
                        }}
                        onClick={async () => {
                          await addTracksToPlaylist(
                            pl.id,
                            Array.from(selectedIds)
                          );
                          setBulkMenu(null);
                        }}
                      >
                        {pl.name}
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            <div style={{ position: 'relative' }}>
              <button
                className="btn-secondary"
                onClick={() =>
                  setBulkMenu(bulkMenu === 'album' ? null : 'album')
                }
              >
                <Disc3 size={14} />
                <span>Add to album</span>
              </button>
              {bulkMenu === 'album' && (
                <div
                  style={{
                    position: 'absolute',
                    right: 0,
                    top: 40,
                    minWidth: 190,
                    background: '#1f1f1f',
                    border: '1px solid #2a2a2a',
                    borderRadius: 8,
                    padding: 6,
                    zIndex: 50,
                    boxShadow: '0 10px 28px rgba(0,0,0,0.55)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 2,
                  }}
                >
                  {albums.length === 0 ? (
                    <span style={{ color: '#727272', fontSize: 12, padding: '6px 8px' }}>
                      No albums yet — create one with + in Your Library.
                    </span>
                  ) : (
                    albums.map((alb) => (
                      <button
                        key={alb.id}
                        style={{
                          textAlign: 'left',
                          padding: '7px 10px',
                          borderRadius: 6,
                          fontSize: 13,
                        }}
                        onClick={async () => {
                          await addTracksToAlbum(
                            alb.id,
                            Array.from(selectedIds)
                          );
                          setBulkMenu(null);
                        }}
                      >
                        {alb.title}
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            <button className="btn-secondary" onClick={openEditModal}>
              <Pencil size={14} />
              <span>Edit</span>
            </button>
            <button
              className="btn-secondary"
              onClick={() => void handleReplaceCoverBulk()}
            >
              <Image size={14} />
              <span>Replace cover</span>
            </button>
            <button
              className="btn-danger"
              onClick={() => {
                setBulkMenu(null);
                setConfirmDelete(true);
              }}
            >
              <Trash2 size={14} />
              <span>Delete</span>
            </button>
          </div>
        </div>
      )}

      <div className="section-header">
        <h2 className="section-title">All songs</h2>
      </div>

      {tracks.length === 0 ? (
        <div
          className="stat-card"
          style={{
            flexDirection: 'column',
            alignItems: 'center',
            padding: '44px 20px',
            textAlign: 'center',
          }}
        >
          <UploadCloud size={36} color="#38BDF8" />
          <div style={{ fontSize: 16, fontWeight: 700 }}>No songs yet</div>
          <p style={{ color: '#B3B3B3', fontSize: 13 }}>
            Upload MP3 files to start managing tags, album covers, and playlists.
          </p>
          <button
            className="btn-gradient"
            onClick={() => navigate('/upload')}
          >
            <UploadCloud size={15} />
            <span>Upload MP3s</span>
          </button>
        </div>
      ) : (
        <TrackTable
          tracks={tracks}
          sourceLabel="Manage Library"
          selectable
          selectedIds={selectedIds}
          onToggleSelect={toggleSelect}
          onToggleSelectAll={toggleSelectAll}
        />
      )}

      {editOpen && (
        <div className="modal-backdrop" onClick={() => setEditOpen(false)}>
          <div
            className="modal-card"
            style={{ maxWidth: 460 }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ fontSize: 18, fontWeight: 800 }}>
              {isSingleEdit
                ? 'Edit song metadata'
                : `Bulk edit ${selectedIds.size} songs`}
            </h3>
            {!isSingleEdit && (
              <p style={{ color: '#B3B3B3', fontSize: 12 }}>
                Leave any field blank to keep each song&apos;s existing value.
              </p>
            )}

            <button
              type="button"
              className="cover-drop"
              style={{ width: '100%' }}
              onClick={async () => {
                const picked = await pickCoverImage();
                if (picked) setEditCoverPath(picked);
              }}
            >
              <ImagePlus
                size={20}
                style={{ margin: '0 auto 6px', color: '#A78BFA' }}
              />
              <div>
                {editCoverPath
                  ? `Selected: ${editCoverPath.split(/[/\\]/).pop()}`
                  : 'Click to choose replacement cover image'}
              </div>
            </button>

            {isSingleEdit && (
              <label className="field-label">
                Title
                <input
                  className="field-input"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                />
              </label>
            )}
            <label className="field-label">
              Artist
              <input
                className="field-input"
                placeholder={isSingleEdit ? '' : 'Leave blank to keep existing'}
                value={editArtist}
                onChange={(e) => setEditArtist(e.target.value)}
              />
            </label>

            {isSingleEdit && (
              <div className="field-grid-2">
                <label className="field-label">
                  Track #
                  <input
                    className="field-input"
                    value={editTrackNo}
                    onChange={(e) => setEditTrackNo(e.target.value)}
                  />
                </label>
                <label className="field-label">
                  Disc #
                  <input
                    className="field-input"
                    value={editDiscNo}
                    onChange={(e) => setEditDiscNo(e.target.value)}
                  />
                </label>
              </div>
            )}

            <div className="field-grid-2">
              <label className="field-label">
                Year
                <input
                  className="field-input"
                  placeholder={isSingleEdit ? '' : 'Keep existing'}
                  value={editYear}
                  onChange={(e) => setEditYear(e.target.value)}
                />
              </label>
              <label className="field-label">
                Genre
                <input
                  className="field-input"
                  placeholder={isSingleEdit ? '' : 'Keep existing'}
                  value={editGenre}
                  onChange={(e) => setEditGenre(e.target.value)}
                />
              </label>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: 10,
                marginTop: 6,
              }}
            >
              <button
                className="btn-secondary"
                onClick={() => setEditOpen(false)}
              >
                Cancel
              </button>
              <button
                className="btn-gradient"
                onClick={() => void handleSaveEdit()}
              >
                Save changes
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmDelete && (
        <div className="modal-backdrop" onClick={() => setConfirmDelete(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: 18, fontWeight: 800 }}>
              Delete {selectedIds.size} song{selectedIds.size === 1 ? '' : 's'}?
            </h3>
            <p style={{ color: '#B3B3B3', fontSize: 13 }}>
              This deletes the local MP3 file from your library folder and leaves a soft-delete record in SQLite so your iPhone removes its copy on the next Wi-Fi sync.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                className="btn-secondary"
                onClick={() => setConfirmDelete(false)}
              >
                Cancel
              </button>
              <button
                className="btn-danger"
                onClick={() => void handleConfirmDelete()}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
