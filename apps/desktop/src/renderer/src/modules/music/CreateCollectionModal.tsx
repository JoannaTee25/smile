import { useState } from 'react';
import { Disc3, ImagePlus, ListMusic, X } from 'lucide-react';
import { useMusic } from './MusicContext';
import { usePlaylists } from '../playlist/PlaylistContext';

interface CreateCollectionModalProps {
  initialKind?: 'playlist' | 'album';
  onClose: () => void;
  onCreated: (kind: 'playlist' | 'album', id: string) => void;
}

export function CreateCollectionModal({
  initialKind = 'playlist',
  onClose,
  onCreated,
}: CreateCollectionModalProps) {
  const { createAlbum, pickCoverImage } = useMusic();
  const { createPlaylist } = usePlaylists();

  const [kind, setKind] = useState<'playlist' | 'album'>(initialKind);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [artist, setArtist] = useState('');
  const [year, setYear] = useState('');
  const [genre, setGenre] = useState('');
  const [coverPath, setCoverPath] = useState<string | undefined>(undefined);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async () => {
    const cleanName = name.trim();
    if (!cleanName || saving) return;

    setSaving(true);
    try {
      if (kind === 'playlist') {
        const pl = await createPlaylist(
          cleanName,
          description.trim() || 'Created manually'
        );
        if (pl) {
          onCreated('playlist', pl.id);
          onClose();
        }
      } else {
        const alb = await createAlbum({
          title: cleanName,
          artist: artist.trim() || undefined,
          year: Number.parseInt(year, 10) || undefined,
          genre: genre.trim() || undefined,
          coverImagePath: coverPath,
        });
        if (alb) {
          onCreated('album', alb.id);
          onClose();
        }
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card"
        style={{ maxWidth: 440 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <h3 style={{ fontSize: 18, fontWeight: 800 }}>
            Create new {kind}
          </h3>
          <button className="icon-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="chip-row" style={{ padding: 0 }}>
          <button
            type="button"
            className={`chip${kind === 'playlist' ? ' active' : ''}`}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            onClick={() => setKind('playlist')}
          >
            <ListMusic size={14} />
            <span>Playlist</span>
          </button>
          <button
            type="button"
            className={`chip${kind === 'album' ? ' active' : ''}`}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            onClick={() => setKind('album')}
          >
            <Disc3 size={14} />
            <span>Album</span>
          </button>
        </div>

        <label className="field-label">
          {kind === 'playlist' ? 'Playlist name' : 'Album title'}
          <input
            className="field-input"
            autoFocus
            placeholder={
              kind === 'playlist'
                ? 'e.g. Late Night Study'
                : 'e.g. Summer Favorites'
            }
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void handleSubmit();
            }}
          />
        </label>

        {kind === 'playlist' ? (
          <label className="field-label">
            Description (optional)
            <input
              className="field-input"
              placeholder="What's this playlist for?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </label>
        ) : (
          <>
            <button
              type="button"
              className="cover-drop"
              style={{ width: '100%' }}
              onClick={async () => {
                const picked = await pickCoverImage();
                if (picked) setCoverPath(picked);
              }}
            >
              <ImagePlus
                size={20}
                style={{ margin: '0 auto 6px', color: '#A78BFA' }}
              />
              <div>
                {coverPath
                  ? `Cover: ${coverPath.split(/[/\\]/).pop()}`
                  : 'Choose album cover (optional)'}
              </div>
            </button>

            <label className="field-label">
              Artist (optional)
              <input
                className="field-input"
                placeholder="e.g. Mina Harbor"
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
              />
            </label>

            <div className="field-grid-2">
              <label className="field-label">
                Year (optional)
                <input
                  className="field-input"
                  placeholder="2027"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                />
              </label>
              <label className="field-label">
                Genre (optional)
                <input
                  className="field-input"
                  placeholder="Indie Pop"
                  value={genre}
                  onChange={(e) => setGenre(e.target.value)}
                />
              </label>
            </div>
          </>
        )}

        <p style={{ color: '#727272', fontSize: 12 }}>
          After creating, you can manually pick which uploaded songs to add into this {kind}.
        </p>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn-gradient"
            disabled={!name.trim() || saving}
            style={{ opacity: !name.trim() || saving ? 0.5 : 1 }}
            onClick={() => void handleSubmit()}
          >
            {saving
              ? 'Creating...'
              : kind === 'playlist'
              ? 'Create playlist'
              : 'Create album'}
          </button>
        </div>
      </div>
    </div>
  );
}
