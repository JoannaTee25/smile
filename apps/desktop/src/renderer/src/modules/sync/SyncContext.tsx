import React, { createContext, useContext, useState } from 'react';
import { type SyncStatus, mockSyncStatus } from '@smile/shared';

interface SyncContextValue {
  syncStatus: SyncStatus;
  triggerSync: () => void;
}

const SyncContext = createContext<SyncContextValue | null>(null);

export function SyncProvider({ children }: { children: React.ReactNode }) {
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(mockSyncStatus);

  const triggerSync = () => {
    setSyncStatus((prev) => ({ ...prev, state: 'syncing' }));
    window.setTimeout(() => {
      setSyncStatus((prev) => ({
        ...prev,
        state: 'synced',
        lastSyncedAt: new Date().toISOString(),
      }));
    }, 900);
  };

  return (
    <SyncContext.Provider value={{ syncStatus, triggerSync }}>
      {children}
    </SyncContext.Provider>
  );
}

export function useSync() {
  const ctx = useContext(SyncContext);
  if (!ctx) throw new Error('useSync must be used inside SyncProvider');
  return ctx;
}
