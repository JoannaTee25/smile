import type { SyncStatus } from './sync.types';

function minsAgo(mins: number): string {
  return new Date(Date.now() - mins * 60000).toISOString();
}

export const mockSyncStatus: SyncStatus = {
  state: 'synced',
  lastSyncedAt: minsAgo(2),
  deviceName: 'DESKTOP-SMILE',
};
