import React, {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from 'react';
import {
  type PairResponse,
  type SyncChangesResponse,
  type SyncStatus,
  parsePairingUrl,
} from '@smile/shared';
import { useMusic } from '../music/MusicContext';
import {
  type PersistedSession,
  loadPersistedSession,
  loadSyncMeta,
  savePersistedSession,
  saveSyncMeta,
} from '../music/mobileDb';
import { usePlaylists } from '../playlist/PlaylistContext';

export type PairedSession = PersistedSession;

interface PairParams {
  pairingUrl?: string;
  host?: string;
  port?: string;
  code?: string;
  deviceName?: string;
}

interface SyncContextValue {
  syncStatus: SyncStatus;
  session: PairedSession | null;
  pairError: string | null;
  pairWithLaptop: (params: PairParams) => Promise<boolean>;
  syncNow: () => Promise<void>;
  unpair: () => void;
}

const SyncContext = createContext<SyncContextValue | null>(null);

export function SyncProvider({ children }: { children: React.ReactNode }) {
  const { setMediaAuth, getDirtyLikes, clearDirtyLikes, applySyncChanges } =
    useMusic();
  const { getDirtyPlaylists, clearDirtyPlaylists, applySyncedPlaylists } =
    usePlaylists();

  const initialSessionRef = useRef<PairedSession | null | undefined>(undefined);
  if (initialSessionRef.current === undefined) {
    initialSessionRef.current = loadPersistedSession();
  }
  const initialMetaRef = useRef<ReturnType<typeof loadSyncMeta> | null>(null);
  if (!initialMetaRef.current) {
    initialMetaRef.current = loadSyncMeta();
  }

  const [session, setSession] = useState<PairedSession | null>(
    () => initialSessionRef.current ?? null
  );
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() => {
    const s = initialSessionRef.current;
    const meta = initialMetaRef.current!;
    if (s) {
      return {
        state: 'synced',
        lastSyncedAt: meta.lastSyncedAt,
        deviceName: s.laptopName,
      };
    }
    return {
      state: 'never-paired',
      lastSyncedAt: null,
      deviceName: 'Not paired',
    };
  });
  const [pairError, setPairError] = useState<string | null>(null);
  const sinceCursorRef = useRef<string | null>(
    initialMetaRef.current.sinceCursor
  );

  const handleRevoked = useCallback(() => {
    setSession(null);
    sinceCursorRef.current = null;
    savePersistedSession(null);
    saveSyncMeta(null, null);
    setMediaAuth(null);
    setSyncStatus({
      state: 'never-paired',
      lastSyncedAt: null,
      deviceName: 'Not paired',
    });
    setPairError('This phone was unpaired on the laptop.');
  }, [setMediaAuth]);

  const runSync = useCallback(
    async (activeSession: PairedSession, forceFull = false) => {
      const baseUrl = `http://${activeSession.host}:${activeSession.port}`;
      const authHeaders = {
        Authorization: `Bearer ${activeSession.token}`,
        'Content-Type': 'application/json',
      };

      setMediaAuth({ baseUrl, token: activeSession.token });
      setSyncStatus((prev) => ({
        ...prev,
        state: 'syncing',
        deviceName: activeSession.laptopName,
      }));

      try {
        // 1. Push any local phone likes / playlist edits first
        const likes = forceFull ? [] : getDirtyLikes();
        const playlists = forceFull ? [] : getDirtyPlaylists();
        if (likes.length > 0 || playlists.length > 0) {
          const pushRes = await fetch(`${baseUrl}/api/sync/push`, {
            method: 'POST',
            headers: authHeaders,
            body: JSON.stringify({ likes, playlists }),
          });
          if (pushRes.status === 401) {
            handleRevoked();
            return;
          }
          if (!pushRes.ok) {
            throw new Error(`Push failed (${pushRes.status})`);
          }
          clearDirtyLikes();
          clearDirtyPlaylists();
        }

        // 2. Pull delta changes (or full snapshot on initial pair)
        const cursor = forceFull ? null : sinceCursorRef.current;
        const changesUrl = cursor
          ? `${baseUrl}/api/sync/changes?since=${encodeURIComponent(cursor)}`
          : `${baseUrl}/api/sync/changes`;

        const changesRes = await fetch(changesUrl, {
          headers: { Authorization: `Bearer ${activeSession.token}` },
        });
        if (changesRes.status === 401) {
          handleRevoked();
          return;
        }
        if (!changesRes.ok) {
          throw new Error(`Sync failed (${changesRes.status})`);
        }

        const changes = (await changesRes.json()) as SyncChangesResponse;
        applySyncChanges(changes, baseUrl, activeSession.token);
        applySyncedPlaylists(
          changes.playlists,
          baseUrl,
          activeSession.token,
          changes.isFullSnapshot
        );
        sinceCursorRef.current = changes.serverTime;
        saveSyncMeta(changes.serverTime, changes.serverTime);

        setPairError(null);
        setSyncStatus({
          state: 'synced',
          lastSyncedAt: changes.serverTime,
          deviceName: activeSession.laptopName,
        });
      } catch (err) {
        setSyncStatus((prev) => ({
          ...prev,
          state: 'laptop-not-found',
          deviceName: activeSession.laptopName,
        }));
        setPairError(
          err instanceof Error
            ? err.message
            : 'Could not reach laptop on this Wi-Fi.'
        );
      }
    },
    [
      setMediaAuth,
      getDirtyLikes,
      getDirtyPlaylists,
      clearDirtyLikes,
      clearDirtyPlaylists,
      applySyncChanges,
      applySyncedPlaylists,
      handleRevoked,
    ]
  );

  const pairWithLaptop = useCallback(
    async (params: PairParams): Promise<boolean> => {
      setPairError(null);

      let host = (params.host ?? '').trim();
      let port = Number.parseInt(params.port ?? '', 10);
      let code = (params.code ?? '').trim().toUpperCase();

      if (params.pairingUrl && params.pairingUrl.trim()) {
        const parsed = parsePairingUrl(params.pairingUrl);
        if (!parsed) {
          setPairError(
            'Invalid pairing link. Expected smile://pair?host=...&port=...&code=...'
          );
          return false;
        }
        host = parsed.host;
        port = parsed.port;
        code = parsed.code;
      }

      if (!host || !Number.isFinite(port) || port <= 0 || !code) {
        setPairError(
          'Enter a valid Laptop IP, Port, and one-time Pairing Code.'
        );
        return false;
      }

      setSyncStatus((prev) => ({ ...prev, state: 'syncing' }));

      try {
        const res = await fetch(`http://${host}:${port}/api/pair`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            code,
            deviceName: params.deviceName?.trim() || 'iPhone',
          }),
        });

        if (!res.ok) {
          const errBody = (await res.json().catch(() => ({}))) as {
            error?: string;
          };
          throw new Error(errBody.error || `Pairing failed (${res.status})`);
        }

        const data = (await res.json()) as PairResponse;
        const nextSession: PairedSession = {
          host,
          port,
          token: data.token,
          laptopName: data.laptopName || host,
        };
        setSession(nextSession);
        savePersistedSession(nextSession);
        sinceCursorRef.current = null;
        saveSyncMeta(null, null);
        setMediaAuth({
          baseUrl: `http://${nextSession.host}:${nextSession.port}`,
          token: nextSession.token,
        });
        clearDirtyLikes();
        clearDirtyPlaylists();
        await runSync(nextSession, true);
        return true;
      } catch (err) {
        setSyncStatus((prev) => ({
          state: session ? 'laptop-not-found' : 'never-paired',
          lastSyncedAt: prev.lastSyncedAt,
          deviceName: session ? session.laptopName : 'Not paired',
        }));
        setPairError(
          err instanceof Error
            ? err.message
            : 'Could not reach laptop. Check Wi-Fi and Windows Firewall.'
        );
        return false;
      }
    },
    [clearDirtyLikes, clearDirtyPlaylists, runSync, setMediaAuth, session]
  );

  const syncNow = useCallback(async () => {
    if (!session) {
      setSyncStatus({
        state: 'never-paired',
        lastSyncedAt: null,
        deviceName: 'Not paired',
      });
      return;
    }
    await runSync(session, false);
  }, [session, runSync]);

  const unpair = useCallback(() => {
    setSession(null);
    sinceCursorRef.current = null;
    savePersistedSession(null);
    saveSyncMeta(null, null);
    setMediaAuth(null);
    setPairError(null);
    setSyncStatus({
      state: 'never-paired',
      lastSyncedAt: null,
      deviceName: 'Not paired',
    });
  }, [setMediaAuth]);

  return (
    <SyncContext.Provider
      value={{
        syncStatus,
        session,
        pairError,
        pairWithLaptop,
        syncNow,
        unpair,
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
