import { useState } from 'react';
import { HashRouter, Route, Routes } from 'react-router-dom';
import { AppProviders } from '@renderer/modules/shell/AppProviders';
import { Sidebar } from '@renderer/modules/shell/Sidebar';
import { TopBar } from '@renderer/modules/shell/TopBar';
import { PlayerBar } from '@renderer/modules/player/PlayerBar';
import { MusicHomePage } from '@renderer/modules/music/MusicHomePage';
import { AllSongsPage } from '@renderer/modules/music/AllSongsPage';
import { MusicSearchPage } from '@renderer/modules/music/MusicSearchPage';
import { MusicDetailPage } from '@renderer/modules/music/MusicDetailPage';
import { MusicManagePage } from '@renderer/modules/music/MusicManagePage';
import { PlaylistDetailPage } from '@renderer/modules/playlist/PlaylistDetailPage';
import { MusicUploadPage } from '@renderer/modules/upload/MusicUploadPage';
import { PairPhonePage } from '@renderer/modules/sync/PairPhonePage';
import { UserSettingsPage } from '@renderer/modules/user/UserSettingsPage';

function AppShell() {
  const [query, setQuery] = useState('');

  return (
    <div className="app-shell">
      <Sidebar />
      <main className="main-panel">
        <TopBar query={query} onQueryChange={setQuery} />
        <div className="main-scroll">
          <Routes>
            <Route path="/" element={<MusicHomePage />} />
            <Route path="/songs" element={<AllSongsPage />} />
            <Route
              path="/search"
              element={<MusicSearchPage query={query} onQueryChange={setQuery} />}
            />
            <Route path="/album/:id" element={<MusicDetailPage kind="album" />} />
            <Route path="/artist/:id" element={<MusicDetailPage kind="artist" />} />
            <Route path="/playlist/:id" element={<PlaylistDetailPage />} />
            <Route path="/upload" element={<MusicUploadPage />} />
            <Route path="/manage" element={<MusicManagePage />} />
            <Route path="/pair" element={<PairPhonePage />} />
            <Route path="/settings" element={<UserSettingsPage />} />
          </Routes>
        </div>
      </main>
      <PlayerBar />
    </div>
  );
}

export function App() {
  return (
    <HashRouter>
      <AppProviders>
        <AppShell />
      </AppProviders>
    </HashRouter>
  );
}
