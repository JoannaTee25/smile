import React from 'react';
import { UserProvider } from '../user/UserContext';
import { MusicProvider } from '../music/MusicContext';
import { PlaylistProvider } from '../playlist/PlaylistContext';
import { SyncProvider } from '../sync/SyncContext';
import { UploadProvider } from '../upload/UploadContext';
import { PlayerProvider } from '../player/PlayerContext';

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <UserProvider>
      <MusicProvider>
        <PlaylistProvider>
          <SyncProvider>
            <UploadProvider>
              <PlayerProvider>{children}</PlayerProvider>
            </UploadProvider>
          </SyncProvider>
        </PlaylistProvider>
      </MusicProvider>
    </UserProvider>
  );
}
