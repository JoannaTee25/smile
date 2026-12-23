import React, { createContext, useContext, useState } from 'react';
import {
  type DesktopSettings,
  type UserProfile,
  defaultDesktopSettings,
  mockOwnerProfile,
} from '@smile/shared';

interface UserContextValue {
  profile: UserProfile;
  settings: DesktopSettings;
  updateSettings: (patch: Partial<DesktopSettings>) => void;
}

const UserContext = createContext<UserContextValue | null>(null);

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [profile] = useState<UserProfile>(mockOwnerProfile);
  const [settings, setSettings] = useState<DesktopSettings>(
    defaultDesktopSettings
  );

  const updateSettings = (patch: Partial<DesktopSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  return (
    <UserContext.Provider value={{ profile, settings, updateSettings }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const ctx = useContext(UserContext);
  if (!ctx) throw new Error('useUser must be used inside UserProvider');
  return ctx;
}
