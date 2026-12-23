import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FolderOpen,
  ImagePlus,
  Pencil,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { formatFileSize } from '@smile/shared';
import { useLibrary } from '@renderer/context/LibraryContext';
import { CoverTile } from '@renderer/components/CoverTile';

export function UploadPage() {
  const {
    uploadQueue,
    addUploadFiles,
    updateUploadItem,
    removeUploadItem,
    clearCompletedUploads,
  } = useLibrary();

  const [dragging, setDragging] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const editingItem = uploadQueue.find((i) => i.id === editingId) ?? null;

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) addUploadFiles(files);
  };

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    if (files.length > 0) addUploadFiles(files);
    e.target.value = '';
  };

  return (
    <div className="page-pad">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h1 className="page-title">Upload Music</h1>
          <p style={{ color: '#B3B3B3', marginTop: 4 }}>
            Owner-only MP3 uploader. Files are checked for duplicates and synced to your iPhone over Wi-Fi.
          </p>
        </div>
        <button className="btn-secondary" onClick={clearCompletedUploads}>
          Clear completed
        </button>
      </div>

      <div className={`upload-layout${editingItem ? ' with-editor' : ''}`}>
        <div>
          <div
            className={`dropzone${dragging ? ' dragging' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
          >
            <UploadCloud size={44} color="#38BDF8" />
            <div style={{ fontSize: 18, fontWeight: 700 }}>
              Drag & drop MP3 files here
            </div>
            <div style={{ color: '#B3B3B3', fontSize: 13 }}>
              Mock Phase 1 preview — real filenames and sizes are checked locally.
            </div>
            <button
              className="btn-gradient"
              style={{ marginTop: 6 }}
              onClick={() => fileInputRef.current?.click()}
            >
              <FolderOpen size={15} />
              <span>Browse files</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              style={{ display: 'none' }}
              onChange={handleFilePick}
            />
          </div>

          <div className="upload-queue">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 4,
              }}
            >
              <h2 className="section-title">Upload queue ({uploadQueue.length})</h2>
            </div>

            {uploadQueue.map((item) => (
              <div key={item.id} className="upload-item">
                <CoverTile id={item.id} label={item.title || item.fileName} size={44} />

                <div style={{ minWidth: 0 }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      flexWrap: 'wrap',
                    }}
                  >
                    <span style={{ fontWeight: 600 }}>
                      {item.title || item.fileName}
                    </span>
                    <span style={{ color: '#727272', fontSize: 12 }}>
                      {formatFileSize(item.fileSizeBytes)}
                    </span>
                  </div>
                  <div style={{ color: '#B3B3B3', fontSize: 12, marginTop: 2 }}>
                    {item.artist || 'Missing artist'} · {item.album || 'No album'}
                  </div>

                  {item.status === 'uploading' && (
                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{ width: `${item.progress}%` }}
                      />
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {item.status === 'uploaded' && (
                    <span className="status-badge status-uploaded">
                      <CheckCircle2 size={13} /> Uploaded
                    </span>
                  )}
                  {item.status === 'uploading' && (
                    <span className="status-badge status-uploading">
                      {item.progress}%
                    </span>
                  )}
                  {item.status === 'duplicate' && (
                    <span className="status-badge status-warn">
                      <AlertTriangle size={13} /> Duplicate – skipped
                    </span>
                  )}
                  {item.status === 'missing-meta' && (
                    <button
                      className="status-badge status-warn"
                      onClick={() => setEditingId(item.id)}
                    >
                      <AlertTriangle size={13} /> Missing artist · Fix
                    </button>
                  )}
                  {item.status === 'invalid' && (
                    <span className="status-badge status-error">
                      <AlertTriangle size={13} /> Not an MP3
                    </span>
                  )}

                  {item.status !== 'invalid' && (
                    <button
                      className="icon-btn"
                      title="Edit metadata"
                      onClick={() => setEditingId(item.id)}
                    >
                      <Pencil size={15} />
                    </button>
                  )}
                  <button
                    className="icon-btn"
                    title="Remove"
                    onClick={() => {
                      removeUploadItem(item.id);
                      if (editingId === item.id) setEditingId(null);
                    }}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {editingItem && (
          <aside className="editor-panel">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <h3 style={{ fontSize: 16, fontWeight: 700 }}>Edit metadata</h3>
              <button className="icon-btn" onClick={() => setEditingId(null)}>
                <X size={16} />
              </button>
            </div>

            <div className="cover-drop">
              <ImagePlus size={22} style={{ margin: '0 auto 6px', color: '#A78BFA' }} />
              <div>Drop cover image (Phase 2)</div>
            </div>

            <label className="field-label">
              Title
              <input
                className="field-input"
                value={editingItem.title}
                onChange={(e) =>
                  updateUploadItem(editingItem.id, { title: e.target.value })
                }
              />
            </label>
            <label className="field-label">
              Artist
              <input
                className="field-input"
                value={editingItem.artist}
                placeholder="Required"
                onChange={(e) =>
                  updateUploadItem(editingItem.id, { artist: e.target.value })
                }
              />
            </label>
            <label className="field-label">
              Album
              <input
                className="field-input"
                value={editingItem.album}
                onChange={(e) =>
                  updateUploadItem(editingItem.id, { album: e.target.value })
                }
              />
            </label>
            <label className="field-label">
              Album artist
              <input
                className="field-input"
                value={editingItem.albumArtist}
                onChange={(e) =>
                  updateUploadItem(editingItem.id, { albumArtist: e.target.value })
                }
              />
            </label>

            <div className="field-grid-2">
              <label className="field-label">
                Track #
                <input
                  className="field-input"
                  value={editingItem.trackNo}
                  onChange={(e) =>
                    updateUploadItem(editingItem.id, { trackNo: e.target.value })
                  }
                />
              </label>
              <label className="field-label">
                Disc #
                <input
                  className="field-input"
                  value={editingItem.discNo}
                  onChange={(e) =>
                    updateUploadItem(editingItem.id, { discNo: e.target.value })
                  }
                />
              </label>
            </div>

            <div className="field-grid-2">
              <label className="field-label">
                Year
                <input
                  className="field-input"
                  value={editingItem.year}
                  onChange={(e) =>
                    updateUploadItem(editingItem.id, { year: e.target.value })
                  }
                />
              </label>
              <label className="field-label">
                Genre
                <input
                  className="field-input"
                  value={editingItem.genre}
                  onChange={(e) =>
                    updateUploadItem(editingItem.id, { genre: e.target.value })
                  }
                />
              </label>
            </div>

            <button
              className="btn-gradient"
              style={{ justifyContent: 'center', marginTop: 4 }}
              onClick={() => {
                if (editingItem.artist.trim()) {
                  updateUploadItem(editingItem.id, {
                    status: 'uploaded',
                    progress: 100,
                    error: undefined,
                  });
                }
                setEditingId(null);
              }}
            >
              Save &amp; mark ready
            </button>
          </aside>
        )}
      </div>
    </div>
  );
}
