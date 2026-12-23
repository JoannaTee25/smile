import { useState } from 'react';
import { HashRouter, Route, Routes } from 'react-router-dom';
import { LibraryProvider } from '@renderer/context/LibraryContext';
import { PlayerProvider } from '@renderer/context/PlayerContext';
import { Sidebar } from '@renderer/components/Sidebar';
import { TopBar } from '@renderer/components/TopBar';
import { PlayerBar } from '@renderer/components/PlayerBar';
import { HomePage } from '@renderer/pages/HomePage';
import { SearchPage } from '@renderer/pages/SearchPage';
import { DetailPage } from '@renderer/pages/DetailPage';
import { UploadPage } from '@renderer/pages/UploadPage';
import { ManagePage } from '@renderer/pages/ManagePage';
import { PairPhonePage } from '@renderer/pages/PairPhonePage';
import { SettingsPage } from '@renderer/pages/SettingsPage';

function AppShell() {
  const [query, setQuery] = useState('');

  return (
    <div className="app-shell">
      <Sidebar />
      <main className="main-panel">
        <TopBar query={query} onQueryChange={setQuery} />
        <div className="main-scroll">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route
              path="/search"
              element={<SearchPage query={query} onQueryChange={setQuery} />}
            />
            <Route path="/album/:id" element={<DetailPage kind="album" />} />
            <Route path="/artist/:id" element={<DetailPage kind="artist" />} />
            <Route
              path="/playlist/:id"
              element={<DetailPage kind="playlist" />}
            />
            <Route path="/upload" element={<UploadPage />} />
            <Route path="/manage" element={<ManagePage />} />
            <Route path="/pair" element={<PairPhonePage />} />
            <Route path="/settings" element={<SettingsPage />} />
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
      <LibraryProvider>
        <PlayerProvider>
          <AppShell />
        </PlayerProvider>
      </LibraryProvider>
    </HashRouter>
  );
}
