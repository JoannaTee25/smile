import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { formatDuration } from '@smile/shared';
import { useMusic } from './MusicContext';
import { CoverTile } from './CoverTile';

interface SongPickerModalProps {
  title: string;
  saveLabel: string;
  existingTrackIds: Set<string>;
  onSave: (selectedIds: string[]) => Promise<void>;
  onClose: () => void;
}

export function SongPickerModal({
  title,
  saveLabel,
  existingTrackIds,
  onSave,
  onClose,
}: SongPickerModalProps) {
  const { tracks, getArtist } = useMusic();
  const [query, setQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return tracks;
    return tracks.filter((t) => {
      const artistName = getArtist(t.artistId)?.name.toLowerCase() ?? '';
      return (
        t.title.toLowerCase().includes(q) ||
        artistName.includes(q) ||
        t.genre.toLowerCase().includes(q)
      );
    });
  }, [tracks, query, getArtist]);

  const toggle = (trackId: string) => {
    if (existingTrackIds.has(trackId)) return;
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(trackId)) next.delete(trackId);
      else next.add(trackId);
      return next;
    });
  };

  const handleSave = async () => {
    if (selectedIds.size === 0 || saving) return;
    setSaving(true);
    try {
      await onSave(Array.from(selectedIds));
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card"
        style={{ maxWidth: 560, maxHeight: '80vh' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <h3 style={{ fontSize: 18, fontWeight: 800 }}>{title}</h3>
          <button className="icon-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="search-box" style={{ maxWidth: '100%' }}>
          <Search size={15} color="#727272" />
          <input
            type="text"
            placeholder="Filter your uploaded songs..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div
          style={{
            maxHeight: 340,
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
          }}
        >
          {filtered.length === 0 ? (
            <p style={{ color: '#727272', fontSize: 13, padding: '20px 0', textAlign: 'center' }}>
              No uploaded songs match your filter.
            </p>
          ) : (
            filtered.map((track) => {
              const artist = getArtist(track.artistId);
              const alreadyAdded = existingTrackIds.has(track.id);
              const checked = alreadyAdded || selectedIds.has(track.id);
              return (
                <button
                  key={track.id}
                  type="button"
                  disabled={alreadyAdded}
                  className="lib-row"
                  style={{
                    opacity: alreadyAdded ? 0.5 : 1,
                    cursor: alreadyAdded ? 'default' : 'pointer',
                  }}
                  onClick={() => toggle(track.id)}
                >
                  <input
                    type="checkbox"
                    className="checkbox"
                    checked={checked}
                    disabled={alreadyAdded}
                    readOnly
                  />
                  <CoverTile
                    id={track.albumId || track.id}
                    label={track.title}
                    coverUrl={track.coverUrl}
                    size={38}
                  />
                  <div className="lib-row-text" style={{ flex: 1 }}>
                    <span className="lib-row-title">{track.title}</span>
                    <span className="lib-row-sub">
                      {artist?.name ?? 'Unknown Artist'}
                      {alreadyAdded ? ' · Already added' : ''}
                    </span>
                  </div>
                  <span style={{ color: '#727272', fontSize: 12 }}>
                    {formatDuration(track.durationMs)}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid #2A2A2A',
            paddingTop: 12,
          }}
        >
          <span style={{ color: '#B3B3B3', fontSize: 13 }}>
            {selectedIds.size} song{selectedIds.size === 1 ? '' : 's'} selected
          </span>
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button
              className="btn-gradient"
              disabled={selectedIds.size === 0 || saving}
              style={{ opacity: selectedIds.size === 0 || saving ? 0.5 : 1 }}
              onClick={() => void handleSave()}
            >
              {saving ? 'Saving...' : saveLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
