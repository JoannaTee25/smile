import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FolderInput,
  FolderOpen,
  ImagePlus,
  Pencil,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { formatFileSize } from '@smile/shared';
import { useMusic } from '../music/MusicContext';
import { useUpload } from './UploadContext';
import { CoverTile } from '../music/CoverTile';

export function MusicUploadPage() {
  const { pickCoverImage } = useMusic();
  const {
    uploadQueue,
    importing,
    importProgress,
    lastSummary,
    promptSummary,
    dismissPromptSummary,
    clearLastSummary,
    browseFiles,
    browseFolder,
    importDroppedFiles,
    updateUploadItem,
    commitStagedItem,
    saveUploadedEdits,
    removeUploadItem,
    clearCompletedUploads,
  } = useUpload();

  const [dragging, setDragging] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editorCoverPath, setEditorCoverPath] = useState<string | undefined>(
    undefined
  );
  const [saving, setSaving] = useState(false);

  const editingItem = uploadQueue.find((i) => i.id === editingId) ?? null;

  const openEditor = (id: string) => {
    setEditorCoverPath(undefined);
    setEditingId(id);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) void importDroppedFiles(files);
  };

  const handleCoverDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = Array.from(e.dataTransfer.files).find((f) =>
      /\.(jpe?g|png|webp)$/i.test(f.name)
    );
    if (!file || !window.smile) return;
    const p = window.smile.getPathForFile(file);
    if (p) setEditorCoverPath(p);
  };

  const handleSaveEditor = async () => {
    if (!editingItem) return;
    setSaving(true);
    try {
      if (editingItem.status === 'missing-meta') {
        if (!editingItem.artist.trim()) return;
        await commitStagedItem(editingItem.id, editorCoverPath);
      } else if (editingItem.status === 'uploaded') {
        await saveUploadedEdits(editingItem.id, editorCoverPath);
      }
      setEditorCoverPath(undefined);
      setEditingId(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page-pad">
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <div>
          <h1 className="page-title">Upload Music</h1>
          <p style={{ color: '#B3B3B3', marginTop: 4 }}>
            Owner-only MP3 importer. Files are saved as standalone songs — no album or playlist is auto-created.
          </p>
        </div>
        {uploadQueue.length > 0 && (
          <button className="btn-secondary" onClick={clearCompletedUploads}>
            Clear completed
          </button>
        )}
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
              {importing
                ? importProgress
                  ? `Checking & importing songs (${importProgress.current} / ${importProgress.total})...`
                  : 'Scanning folder for MP3 files...'
                : 'Drag & drop MP3 files or a folder here'}
            </div>
            <div style={{ color: '#B3B3B3', fontSize: 13 }}>
              {importing && importProgress
                ? importProgress.fileName
                : 'Automatically checks if each song was already downloaded/uploaded and imports only new MP3s.'}
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 6 }}>
              <button
                className="btn-gradient"
                disabled={importing}
                onClick={() => void browseFiles()}
              >
                <FolderOpen size={15} />
                <span>Browse MP3 files</span>
              </button>
              <button
                className="btn-secondary"
                disabled={importing}
                onClick={() => void browseFolder()}
              >
                <FolderInput size={15} />
                <span>Import folder</span>
              </button>
            </div>
          </div>

          {lastSummary && (
            <div
              style={{
                marginTop: 18,
                padding: '12px 16px',
                borderRadius: 10,
                background: 'rgba(56,189,248,0.08)',
                border: '1px solid rgba(56,189,248,0.28)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <div style={{ fontSize: 13, color: '#E5E7EB' }}>
                <strong>Last check ({lastSummary.label}):</strong>{' '}
                <span style={{ color: '#38BDF8', fontWeight: 700 }}>
                  {lastSummary.newlyImportedCount} new song
                  {lastSummary.newlyImportedCount === 1 ? '' : 's'} added
                </span>
                {' · '}
                <span style={{ color: '#FBBF24', fontWeight: 700 }}>
                  {lastSummary.alreadyExistingCount} already in library
                </span>
                {lastSummary.invalidCount > 0
                  ? ` · ${lastSummary.invalidCount} invalid`
                  : ''}
              </div>
              <button
                className="icon-btn"
                title="Dismiss summary"
                onClick={clearLastSummary}
              >
                <X size={15} />
              </button>
            </div>
          )}

          <div className="upload-queue">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 4,
              }}
            >
              <h2 className="section-title">
                Import queue ({uploadQueue.length})
              </h2>
            </div>

            {uploadQueue.length === 0 ? (
              <p style={{ color: '#727272', fontSize: 13 }}>
                Imported, duplicate, missing-artist, and rejected files will appear here.
              </p>
            ) : (
              uploadQueue.map((item) => (
                <div key={item.id} className="upload-item">
                  <CoverTile
                    id={item.id}
                    label={item.title || item.fileName}
                    coverUrl={item.coverUrl}
                    size={44}
                  />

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
                    <div
                      style={{
                        color: '#B3B3B3',
                        fontSize: 12,
                        marginTop: 2,
                      }}
                    >
                      {item.artist || 'Missing artist'} ·{' '}
                      {item.status === 'uploaded'
                        ? 'Saved as standalone song'
                        : item.status === 'missing-meta'
                        ? 'Fix artist to save as song'
                        : item.fileName}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {item.status === 'uploaded' && (
                      <span className="status-badge status-uploaded">
                        <CheckCircle2 size={13} /> Imported
                      </span>
                    )}
                    {item.status === 'duplicate' && (
                      <span className="status-badge status-warn">
                        <AlertTriangle size={13} /> Already in library – skipped
                      </span>
                    )}
                    {item.status === 'missing-meta' && (
                      <button
                        className="status-badge status-warn"
                        onClick={() => openEditor(item.id)}
                      >
                        <AlertTriangle size={13} /> Missing artist · Fix
                      </button>
                    )}
                    {item.status === 'invalid' && (
                      <span className="status-badge status-error">
                        <AlertTriangle size={13} /> {item.error ?? 'Invalid file'}
                      </span>
                    )}

                    {(item.status === 'uploaded' ||
                      item.status === 'missing-meta') && (
                      <button
                        className="icon-btn"
                        title="Edit metadata"
                        onClick={() => openEditor(item.id)}
                      >
                        <Pencil size={15} />
                      </button>
                    )}
                    <button
                      className="icon-btn"
                      title="Remove from list"
                      onClick={() => {
                        removeUploadItem(item.id);
                        if (editingId === item.id) setEditingId(null);
                      }}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))
            )}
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
              <h3 style={{ fontSize: 16, fontWeight: 700 }}>
                {editingItem.status === 'missing-meta'
                  ? 'Fix metadata & import'
                  : 'Edit metadata'}
              </h3>
              <button
                className="icon-btn"
                onClick={() => setEditingId(null)}
              >
                <X size={16} />
              </button>
            </div>

            <button
              type="button"
              className="cover-drop"
              style={{ width: '100%' }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleCoverDrop}
              onClick={async () => {
                const picked = await pickCoverImage();
                if (picked) setEditorCoverPath(picked);
              }}
            >
              <ImagePlus
                size={22}
                style={{ margin: '0 auto 6px', color: '#A78BFA' }}
              />
              <div>
                {editorCoverPath
                  ? `New cover: ${editorCoverPath.split(/[/\\]/).pop()}`
                  : editingItem.coverUrl
                  ? 'Click or drop image to replace embedded cover'
                  : 'Click or drop cover image (.jpg/.png/.webp)'}
              </div>
            </button>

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

            <div className="field-grid-2">
              <label className="field-label">
                Track #
                <input
                  className="field-input"
                  value={editingItem.trackNo}
                  onChange={(e) =>
                    updateUploadItem(editingItem.id, {
                      trackNo: e.target.value,
                    })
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
              disabled={
                saving ||
                (editingItem.status === 'missing-meta' &&
                  !editingItem.artist.trim())
              }
              style={{
                justifyContent: 'center',
                marginTop: 4,
                opacity:
                  editingItem.status === 'missing-meta' &&
                  !editingItem.artist.trim()
                    ? 0.5
                    : 1,
              }}
              onClick={() => void handleSaveEditor()}
            >
              {saving
                ? 'Saving...'
                : editingItem.status === 'missing-meta'
                ? 'Save & import'
                : 'Save changes'}
            </button>
          </aside>
        )}
      </div>

      {promptSummary && (
        <div className="modal-backdrop" onClick={dismissPromptSummary}>
          <div
            className="modal-card"
            style={{ maxWidth: 480 }}
            onClick={(e) => e.stopPropagation()}
          >
            {promptSummary.sourceKind === 'file' &&
            promptSummary.alreadyExistingCount > 0 ? (
              <>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <div
                    style={{ display: 'flex', alignItems: 'center', gap: 10 }}
                  >
                    <AlertTriangle size={22} color="#FBBF24" />
                    <h3 style={{ fontSize: 18, fontWeight: 800 }}>
                      Already Downloaded / In Library
                    </h3>
                  </div>
                  <button className="icon-btn" onClick={dismissPromptSummary}>
                    <X size={16} />
                  </button>
                </div>

                <p style={{ color: '#D1D5DB', fontSize: 14, lineHeight: 1.55 }}>
                  <strong>
                    &ldquo;{promptSummary.alreadyExistingTitles[0] || promptSummary.label}&rdquo;
                  </strong>{' '}
                  <span style={{ color: '#9CA3AF' }}>
                    ({promptSummary.label})
                  </span>{' '}
                  has already been downloaded/uploaded into your Smile library
                  before, so it was skipped.
                </p>

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    className="btn-gradient"
                    onClick={dismissPromptSummary}
                  >
                    OK
                  </button>
                </div>
              </>
            ) : (
              <>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <div
                    style={{ display: 'flex', alignItems: 'center', gap: 10 }}
                  >
                    <CheckCircle2 size={22} color="#38BDF8" />
                    <h3 style={{ fontSize: 18, fontWeight: 800 }}>
                      {promptSummary.sourceKind === 'folder'
                        ? `Folder Check Complete — ${promptSummary.label}`
                        : 'Upload Check Complete'}
                    </h3>
                  </div>
                  <button className="icon-btn" onClick={dismissPromptSummary}>
                    <X size={16} />
                  </button>
                </div>

                {promptSummary.totalMp3Found === 0 &&
                promptSummary.invalidCount === 0 ? (
                  <p style={{ color: '#D1D5DB', fontSize: 14, lineHeight: 1.5 }}>
                    No <code>.mp3</code> files were found in{' '}
                    <strong>{promptSummary.label}</strong>.
                  </p>
                ) : (
                  <>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '1fr 1fr',
                        gap: 12,
                      }}
                    >
                      <div
                        style={{
                          padding: 14,
                          borderRadius: 10,
                          background: 'rgba(251,191,36,0.12)',
                          border: '1px solid rgba(251,191,36,0.35)',
                        }}
                      >
                        <div
                          style={{
                            fontSize: 28,
                            fontWeight: 800,
                            color: '#FBBF24',
                          }}
                        >
                          {promptSummary.alreadyExistingCount}
                        </div>
                        <div
                          style={{
                            fontSize: 12,
                            color: '#E5E7EB',
                            marginTop: 2,
                          }}
                        >
                          Already downloaded before (skipped)
                        </div>
                      </div>
                      <div
                        style={{
                          padding: 14,
                          borderRadius: 10,
                          background: 'rgba(56,189,248,0.12)',
                          border: '1px solid rgba(56,189,248,0.35)',
                        }}
                      >
                        <div
                          style={{
                            fontSize: 28,
                            fontWeight: 800,
                            color: '#38BDF8',
                          }}
                        >
                          {promptSummary.newlyImportedCount}
                        </div>
                        <div
                          style={{
                            fontSize: 12,
                            color: '#E5E7EB',
                            marginTop: 2,
                          }}
                        >
                          New song{promptSummary.newlyImportedCount === 1 ? '' : 's'} downloaded (added)
                        </div>
                      </div>
                    </div>

                    {promptSummary.invalidCount > 0 && (
                      <p style={{ color: '#F87171', fontSize: 12 }}>
                        {promptSummary.invalidCount} invalid or non-MP3 file
                        {promptSummary.invalidCount === 1 ? '' : 's'} skipped.
                      </p>
                    )}

                    {(promptSummary.newlyImportedTitles.length > 0 ||
                      promptSummary.alreadyExistingTitles.length > 0) && (
                      <div
                        style={{
                          maxHeight: 180,
                          overflowY: 'auto',
                          borderRadius: 8,
                          background: '#181818',
                          border: '1px solid #2A2A2A',
                          padding: '10px 12px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 8,
                          fontSize: 12,
                        }}
                      >
                        {promptSummary.newlyImportedTitles.length > 0 && (
                          <div>
                            <div
                              style={{
                                color: '#38BDF8',
                                fontWeight: 700,
                                marginBottom: 4,
                              }}
                            >
                              New songs added ({promptSummary.newlyImportedTitles.length})
                            </div>
                            {promptSummary.newlyImportedTitles
                              .slice(0, 25)
                              .map((title, idx) => (
                                <div
                                  key={`new-${idx}`}
                                  style={{
                                    color: '#E5E7EB',
                                    padding: '2px 0',
                                  }}
                                >
                                  + {title}
                                </div>
                              ))}
                            {promptSummary.newlyImportedTitles.length > 25 && (
                              <div style={{ color: '#9CA3AF', marginTop: 2 }}>
                                …and {promptSummary.newlyImportedTitles.length - 25} more
                              </div>
                            )}
                          </div>
                        )}
                        {promptSummary.alreadyExistingTitles.length > 0 && (
                          <div>
                            <div
                              style={{
                                color: '#FBBF24',
                                fontWeight: 700,
                                marginBottom: 4,
                              }}
                            >
                              Already in library ({promptSummary.alreadyExistingTitles.length})
                            </div>
                            {promptSummary.alreadyExistingTitles
                              .slice(0, 25)
                              .map((title, idx) => (
                                <div
                                  key={`dup-${idx}`}
                                  style={{
                                    color: '#9CA3AF',
                                    padding: '2px 0',
                                  }}
                                >
                                  • {title}
                                </div>
                              ))}
                            {promptSummary.alreadyExistingTitles.length > 25 && (
                              <div style={{ color: '#9CA3AF', marginTop: 2 }}>
                                …and {promptSummary.alreadyExistingTitles.length - 25} more
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    className="btn-gradient"
                    onClick={dismissPromptSummary}
                  >
                    Done
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
