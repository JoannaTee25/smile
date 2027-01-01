import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { DesktopSyncInfo, SyncStatus } from '@smile/shared';
import { useMusic } from '../music/MusicContext';

interface SyncContextValue {
  syncStatus: SyncStatus;
  syncInfo: DesktopSyncInfo | null;
  triggerSync: () => Promise<void>;
  refreshPairingCode: () => Promise<void>;
  selectHost: (host: string) => Promise<void>;
  revokeDevice: (deviceId: string) => Promise<void>;
}

const SyncContext = createContext<SyncContextValue | null>(null);

export function SyncProvider({ children }: { children: React.ReactNode }) {
  const { refreshSnapshot } = useMusic();
  const [syncInfo, setSyncInfo] = useState<DesktopSyncInfo | null>(null);

  useEffect(() => {
    if (!window.smile) return;
    window.smile
      .getSyncInfo()
      .then((info) => setSyncInfo(info))
      .catch(() => {});
    return window.smile.onSyncInfoChanged((info) => {
      setSyncInfo(info);
    });
  }, []);

  const syncStatus = useMemo<SyncStatus>(() => {
    const devices = syncInfo?.pairedDevices ?? [];
    if (devices.length === 0) {
      return {
        state: 'never-paired',
        lastSyncedAt: null,
        deviceName: 'iPhone',
      };
    }
    return {
      state: 'synced',
      lastSyncedAt: devices[0].lastSyncedAt,
      deviceName: devices[0].name,
    };
  }, [syncInfo]);

  const triggerSync = useCallback(async () => {
    if (!window.smile) return;
    const [info] = await Promise.all([
      window.smile.getSyncInfo(),
      refreshSnapshot(),
    ]);
    setSyncInfo(info);
  }, [refreshSnapshot]);

  const refreshPairingCode = useCallback(async () => {
    if (!window.smile) return;
    const info = await window.smile.refreshPairingCode();
    setSyncInfo(info);
  }, []);

  const selectHost = useCallback(async (host: string) => {
    if (!window.smile) return;
    const info = await window.smile.selectSyncHost(host);
    setSyncInfo(info);
  }, []);

  const revokeDevice = useCallback(async (deviceId: string) => {
    if (!window.smile) return;
    const info = await window.smile.revokePairedDevice(deviceId);
    setSyncInfo(info);
  }, []);

  return (
    <SyncContext.Provider
      value={{
        syncStatus,
        syncInfo,
        triggerSync,
        refreshPairingCode,
        selectHost,
        revokeDevice,
      }}
    >
      {children}
    </SyncContext.Provider>
  );
}

export function useSync() {
  const ctx = useContext(SyncContext);
  if (!ctx) throw new Error('useSync must be used inside SyncProvider');
  return ctx;
}
