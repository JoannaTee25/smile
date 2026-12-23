import React, { createContext, useContext, useState } from 'react';
import { type SyncStatus, mockSyncStatus } from '@smile/shared';

interface SyncContextValue {
  syncStatus: SyncStatus;
  syncNow: () => void;
}

const SyncContext = createContext<SyncContextValue | null>(null);

export function SyncProvider({ children }: { children: React.ReactNode }) {
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(mockSyncStatus);

  const syncNow = () => {
    setSyncStatus((prev) => ({ ...prev, state: 'syncing' }));
    setTimeout(() => {
      setSyncStatus((prev) => ({
        ...prev,
        state: 'synced',
        lastSyncedAt: new Date().toISOString(),
      }));
    }, 1000);
  };

  return (
    <SyncContext.Provider value={{ syncStatus, syncNow }}>
      {children}
    </SyncContext.Provider>
  );
}

export function useSync() {
  const ctx = useContext(SyncContext);
  if (!ctx) throw new Error('useSync must be used inside SyncProvider');
  return ctx;
}
