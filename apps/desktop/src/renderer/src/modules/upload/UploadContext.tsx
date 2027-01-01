import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import type { UploadImportSummary, UploadQueueItem } from '@smile/shared';
import { useMusic } from '../music/MusicContext';

interface ImportProgressState {
  current: number;
  total: number;
  fileName: string;
}

interface UploadContextValue {
  uploadQueue: UploadQueueItem[];
  importing: boolean;
  importProgress: ImportProgressState | null;
  lastSummary: UploadImportSummary | null;
  promptSummary: UploadImportSummary | null;
  dismissPromptSummary: () => void;
  clearLastSummary: () => void;
  browseFiles: () => Promise<void>;
  browseFolder: () => Promise<void>;
  importPaths: (filePaths: string[]) => Promise<void>;
  importDroppedFiles: (files: File[]) => Promise<void>;
  updateUploadItem: (id: string, patch: Partial<UploadQueueItem>) => void;
  commitStagedItem: (id: string, coverImagePath?: string) => Promise<void>;
  saveUploadedEdits: (id: string, coverImagePath?: string) => Promise<void>;
  removeUploadItem: (id: string) => void;
  clearCompletedUploads: () => void;
}

const UploadContext = createContext<UploadContextValue | null>(null);

export function UploadProvider({ children }: { children: React.ReactNode }) {
  const { applySnapshot, updateTracksMetadata } = useMusic();
  const [uploadQueue, setUploadQueue] = useState<UploadQueueItem[]>([]);
  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] =
    useState<ImportProgressState | null>(null);
  const [lastSummary, setLastSummary] = useState<UploadImportSummary | null>(
    null
  );
  const [promptSummary, setPromptSummary] =
    useState<UploadImportSummary | null>(null);

  useEffect(() => {
    if (!window.smile) return;
    const unsubscribe = window.smile.onUploadProgress(
      ({ item, current, total }) => {
        setImportProgress({
          current,
          total,
          fileName: item.fileName,
        });
        setUploadQueue((prev) => {
          const idx = prev.findIndex((x) => x.id === item.id);
          if (idx >= 0) {
            const copy = [...prev];
            copy[idx] = item;
            return copy;
          }
          return [item, ...prev];
        });
      }
    );
    return unsubscribe;
  }, []);

  const importPaths = useCallback(
    async (filePaths: string[]) => {
      if (!window.smile || filePaths.length === 0) return;
      setImporting(true);
      setImportProgress(null);
      try {
        const res = await window.smile.importFiles(filePaths);
        applySnapshot(res.snapshot);
        setLastSummary(res.summary);

        if (
          res.summary.sourceKind === 'folder' ||
          res.summary.sourceKind === 'files' ||
          res.summary.alreadyExistingCount > 0 ||
          res.summary.invalidCount > 0
        ) {
          setPromptSummary(res.summary);
        }
      } finally {
        setImporting(false);
        setImportProgress(null);
      }
    },
    [applySnapshot]
  );

  const browseFiles = useCallback(async () => {
    if (!window.smile) return;
    const paths = await window.smile.pickMp3Files();
    if (paths.length > 0) {
      await importPaths(paths);
    }
  }, [importPaths]);

  const browseFolder = useCallback(async () => {
    if (!window.smile) return;
    const folderPath = await window.smile.pickMp3Folder();
    if (folderPath) {
      await importPaths([folderPath]);
    }
  }, [importPaths]);

  const dismissPromptSummary = useCallback(() => {
    setPromptSummary(null);
  }, []);

  const clearLastSummary = useCallback(() => {
    setLastSummary(null);
  }, []);

  const importDroppedFiles = useCallback(
    async (files: File[]) => {
      if (!window.smile || files.length === 0) return;
      const paths = files
        .map((file) => window.smile!.getPathForFile(file))
        .filter((p) => p && p.length > 0);
      if (paths.length > 0) {
        await importPaths(paths);
      }
    },
    [importPaths]
  );

  const updateUploadItem = useCallback(
    (id: string, patch: Partial<UploadQueueItem>) => {
      setUploadQueue((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
      );
    },
    []
  );

  const commitStagedItem = useCallback(
    async (id: string, coverImagePath?: string) => {
      if (!window.smile) return;
      const target = uploadQueue.find((i) => i.id === id);
      if (!target || !target.sourcePath || !target.artist.trim()) return;

      const res = await window.smile.commitStagedUpload({
        sourcePath: target.sourcePath,
        title: target.title,
        artist: target.artist,
        album: target.album,
        albumArtist: target.albumArtist,
        trackNo: Number.parseInt(target.trackNo, 10) || 1,
        discNo: Number.parseInt(target.discNo, 10) || 1,
        year: Number.parseInt(target.year, 10) || new Date().getFullYear(),
        genre: target.genre || 'Unknown',
        coverImagePath,
        existingCoverFileName: target.coverFileName ?? null,
      });

      setUploadQueue((prev) =>
        prev.map((row) => (row.id === id ? { ...res.item, id } : row))
      );
      applySnapshot(res.snapshot);
    },
    [uploadQueue, applySnapshot]
  );

  const saveUploadedEdits = useCallback(
    async (id: string, coverImagePath?: string) => {
      const target = uploadQueue.find((i) => i.id === id);
      if (!target || !target.trackId) return;

      await updateTracksMetadata([target.trackId], {
        title: target.title,
        artist: target.artist,
        trackNo: Number.parseInt(target.trackNo, 10) || undefined,
        discNo: Number.parseInt(target.discNo, 10) || undefined,
        year: Number.parseInt(target.year, 10) || undefined,
        genre: target.genre,
        ...(coverImagePath ? { coverImagePath } : {}),
      });
    },
    [uploadQueue, updateTracksMetadata]
  );

  const removeUploadItem = useCallback((id: string) => {
    setUploadQueue((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearCompletedUploads = useCallback(() => {
    setUploadQueue((prev) =>
      prev.filter(
        (item) => item.status !== 'uploaded' && item.status !== 'duplicate'
      )
    );
  }, []);

  return (
    <UploadContext.Provider
      value={{
        uploadQueue,
        importing,
        importProgress,
        lastSummary,
        promptSummary,
        dismissPromptSummary,
        clearLastSummary,
        browseFiles,
        browseFolder,
        importPaths,
        importDroppedFiles,
        updateUploadItem,
        commitStagedItem,
        saveUploadedEdits,
        removeUploadItem,
        clearCompletedUploads,
      }}
    >
      {children}
    </UploadContext.Provider>
  );
}

export function useUpload() {
  const ctx = useContext(UploadContext);
  if (!ctx) throw new Error('useUpload must be used inside UploadProvider');
  return ctx;
}
