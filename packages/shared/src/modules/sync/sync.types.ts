export type SyncState =
  | 'synced'
  | 'syncing'
  | 'laptop-not-found'
  | 'never-paired';

export interface SyncStatus {
  state: SyncState;
  lastSyncedAt: string | null;
  deviceName: string;
}
