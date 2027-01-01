import React from 'react';
import { MusicProvider } from '../music/MusicContext';
import { UserProvider } from '../user/UserContext';
import { PlaylistProvider } from '../playlist/PlaylistContext';
import { SyncProvider } from '../sync/SyncContext';
import { UploadProvider } from '../upload/UploadContext';
import { PlayerProvider } from '../player/PlayerContext';

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <MusicProvider>
      <UserProvider>
        <PlaylistProvider>
          <SyncProvider>
            <UploadProvider>
              <PlayerProvider>{children}</PlayerProvider>
            </UploadProvider>
          </SyncProvider>
        </PlaylistProvider>
      </UserProvider>
    </MusicProvider>
  );
}
