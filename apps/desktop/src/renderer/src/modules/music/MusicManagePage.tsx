import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { HardDrive, Image, Pencil, QrCode, Smartphone, Trash2 } from 'lucide-react';
import { formatFileSize, timeAgo } from '@smile/shared';
import { useMusic } from './MusicContext';
import { useSync } from '../sync/SyncContext';
import { TrackTable } from './TrackTable';

export function MusicManagePage() {
  const { tracks, deleteTracks } = useMusic();
  const { syncStatus, triggerSync } = useSync();
  const navigate = useNavigate();
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [confirmDelete, setConfirmDelete] = useState(false);

  const totalBytes = tracks.reduce(
    (sum, t) => sum + (t.fileSizeBytes ?? 4800000),
    0
  );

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

  const handleConfirmDelete = () => {
    deleteTracks(Array.from(selectedIds));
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
              {tracks.length} songs · stored on this PC (free)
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
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-end' }}>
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
        <div className="bulk-bar">
          <span style={{ fontWeight: 600 }}>
            {selectedIds.size} selected
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn-secondary">
              <Pencil size={14} />
              <span>Edit</span>
            </button>
            <button className="btn-secondary">
              <Image size={14} />
              <span>Replace cover</span>
            </button>
            <button className="btn-danger" onClick={() => setConfirmDelete(true)}>
              <Trash2 size={14} />
              <span>Delete</span>
            </button>
          </div>
        </div>
      )}

      <div className="section-header">
        <h2 className="section-title">All songs</h2>
      </div>
      <TrackTable
        tracks={tracks}
        sourceLabel="Manage Library"
        selectable
        selectedIds={selectedIds}
        onToggleSelect={toggleSelect}
        onToggleSelectAll={toggleSelectAll}
      />

      {confirmDelete && (
        <div className="modal-backdrop" onClick={() => setConfirmDelete(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: 18, fontWeight: 800 }}>
              Delete {selectedIds.size} song{selectedIds.size === 1 ? '' : 's'}?
            </h3>
            <p style={{ color: '#B3B3B3', fontSize: 13 }}>
              In the full app, deleting a song here soft-deletes it and removes its downloaded copy from your iPhone on the next Wi-Fi sync.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                className="btn-secondary"
                onClick={() => setConfirmDelete(false)}
              >
                Cancel
              </button>
              <button className="btn-danger" onClick={handleConfirmDelete}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
