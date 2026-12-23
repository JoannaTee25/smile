export type UserRole = 'owner';

export interface UserProfile {
  id: string;
  displayName: string;
  role: UserRole;
}

export interface DesktopSettings {
  musicFolder: string;
  syncPort: string;
  startWithWindows: boolean;
}

export interface MobilePreferences {
  faceIdEnabled: boolean;
}
