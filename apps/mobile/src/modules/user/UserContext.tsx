import React, { createContext, useContext, useState } from 'react';
import { type UserProfile, mockOwnerProfile } from '@smile/shared';

interface UserContextValue {
  profile: UserProfile;
  faceIdEnabled: boolean;
  setFaceIdEnabled: (val: boolean) => void;
}

const UserContext = createContext<UserContextValue | null>(null);

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [profile] = useState<UserProfile>(mockOwnerProfile);
  const [faceIdEnabled, setFaceIdEnabled] = useState(true);

  return (
    <UserContext.Provider value={{ profile, faceIdEnabled, setFaceIdEnabled }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const ctx = useContext(UserContext);
  if (!ctx) throw new Error('useUser must be used inside UserProvider');
  return ctx;
}
