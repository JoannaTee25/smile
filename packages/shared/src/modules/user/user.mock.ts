import type { DesktopSettings, UserProfile } from './user.types';

export const mockOwnerProfile: UserProfile = {
  id: 'owner-1',
  displayName: 'Owner',
  role: 'owner',
};

export const defaultDesktopSettings: DesktopSettings = {
  musicFolder: 'D:\\Music\\Smile Library',
  syncPort: '47800',
  startWithWindows: true,
};
