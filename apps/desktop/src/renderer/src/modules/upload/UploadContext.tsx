import React, { createContext, useContext, useState } from 'react';
import { type UploadQueueItem, mockInitialUploadQueue } from '@smile/shared';

interface UploadContextValue {
  uploadQueue: UploadQueueItem[];
  addUploadFiles: (files: File[]) => void;
  updateUploadItem: (id: string, patch: Partial<UploadQueueItem>) => void;
  removeUploadItem: (id: string) => void;
  clearCompletedUploads: () => void;
}

const UploadContext = createContext<UploadContextValue | null>(null);

export function UploadProvider({ children }: { children: React.ReactNode }) {
  const [uploadQueue, setUploadQueue] = useState<UploadQueueItem[]>(
    mockInitialUploadQueue
  );

  const addUploadFiles = (files: File[]) => {
    const newItems: UploadQueueItem[] = files.map((file, idx) => {
      const isMp3 = file.name.toLowerCase().endsWith('.mp3');
      const baseName = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ');
      return {
        id: `up-${Date.now()}-${idx}`,
        fileName: file.name,
        fileSizeBytes: file.size || 4200000,
        status: isMp3 ? 'uploading' : 'invalid',
        progress: isMp3 ? 12 : 0,
        error: isMp3 ? undefined : 'Not an MP3',
        title: baseName,
        artist: isMp3 ? 'Mina Harbor' : '',
        album: isMp3 ? 'Imported Singles' : '',
        albumArtist: isMp3 ? 'Mina Harbor' : '',
        trackNo: '1',
        discNo: '1',
        year: String(new Date().getFullYear()),
        genre: 'Indie Pop',
      };
    });

    setUploadQueue((prev) => [...newItems, ...prev]);

    newItems
      .filter((item) => item.status === 'uploading')
      .forEach((item, index) => {
        const timer = window.setInterval(() => {
          setUploadQueue((curr) =>
            curr.map((row) => {
              if (row.id !== item.id) return row;
              if (row.status !== 'uploading') {
                window.clearInterval(timer);
                return row;
              }
              const nextProgress = Math.min(100, row.progress + 18 + index * 3);
              if (nextProgress >= 100) {
                window.clearInterval(timer);
                return { ...row, progress: 100, status: 'uploaded' };
              }
              return { ...row, progress: nextProgress };
            })
          );
        }, 420);
      });
  };

  const updateUploadItem = (id: string, patch: Partial<UploadQueueItem>) => {
    setUploadQueue((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const removeUploadItem = (id: string) => {
    setUploadQueue((prev) => prev.filter((item) => item.id !== id));
  };

  const clearCompletedUploads = () => {
    setUploadQueue((prev) =>
      prev.filter((item) => item.status !== 'uploaded' && item.status !== 'duplicate')
    );
  };

  return (
    <UploadContext.Provider
      value={{
        uploadQueue,
        addUploadFiles,
        updateUploadItem,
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
