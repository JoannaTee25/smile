import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  type DesktopSettings,
  type UserProfile,
  defaultDesktopSettings,
  mockOwnerProfile,
} from '@smile/shared';
import { useMusic } from '../music/MusicContext';

interface UserContextValue {
  profile: UserProfile;
  settings: DesktopSettings;
  updateSettings: (patch: Partial<DesktopSettings>) => Promise<void>;
  browseMusicFolder: () => Promise<void>;
}

const UserContext = createContext<UserContextValue | null>(null);

export function UserProvider({ children }: { children: React.ReactNode }) {
  const { applySnapshot } = useMusic();
  const [profile] = useState<UserProfile>(mockOwnerProfile);
  const [settings, setSettings] = useState<DesktopSettings>(
    defaultDesktopSettings
  );

  useEffect(() => {
    if (!window.smile) return;
    window.smile
      .getSettings()
      .then((loaded) => setSettings(loaded))
      .catch(() => {});
  }, []);

  const updateSettings = useCallback(
    async (patch: Partial<DesktopSettings>) => {
      if (!window.smile) {
        setSettings((prev) => ({ ...prev, ...patch }));
        return;
      }
      const res = await window.smile.updateSettings(patch);
      setSettings(res.settings);
      applySnapshot(res.snapshot);
    },
    [applySnapshot]
  );

  const browseMusicFolder = useCallback(async () => {
    if (!window.smile) return;
    const picked = await window.smile.pickMusicFolder();
    if (picked) {
      await updateSettings({ musicFolder: picked });
    }
  }, [updateSettings]);

  return (
    <UserContext.Provider
      value={{ profile, settings, updateSettings, browseMusicFolder }}
    >
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const ctx = useContext(UserContext);
  if (!ctx) throw new Error('useUser must be used inside UserProvider');
  return ctx;
}
