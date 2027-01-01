# Smile — Module Architecture

The codebase is organized into **7 domain modules** shared across `packages/shared`, `apps/desktop` (Windows Electron app), and `apps/mobile` (iOS Expo app).

> **Note:** `modules/upload` exists **only in `apps/desktop`** (and shared types), enforcing the rule that only the owner can upload MP3s from the laptop.

---

## Module Overview

| # | Module | Purpose | Shared (`packages/shared/src/modules/`) | Desktop (`apps/desktop/src/renderer/src/modules/`) | Mobile (`apps/mobile/src/modules/`) |
|---|---|---|---|---|---|
| 1 | **User & Settings** | Owner profile, app preferences, music folder, sync port, Face ID lock | `user/user.types.ts`, `user/user.mock.ts` | `user/UserContext.tsx`, `user/UserSettingsPage.tsx` | `user/UserContext.tsx`, `user/UserSettingsScreen.tsx` |
| 2 | **Music Catalog** | Artists, albums, tracks, search, browse categories, offline downloads, desktop library management | `music/music.types.ts`, `music/music.helpers.ts`, `music/music.mock.ts` | `music/MusicContext.tsx`, `music/CoverTile.tsx`, `music/TrackTable.tsx`, `music/MusicHomePage.tsx`, `music/MusicSearchPage.tsx`, `music/MusicDetailPage.tsx`, `music/MusicManagePage.tsx` | `music/MusicContext.tsx`, `music/mobileDb.ts`, `music/download.manager.ts`, `music/CoverTile.tsx`, `music/TrackRow.tsx`, `music/TrackActionSheet.tsx`, `music/MusicHomeScreen.tsx`, `music/MusicSearchScreen.tsx`, `music/MusicLibraryScreen.tsx`, `music/AlbumDetailScreen.tsx`, `music/ArtistDetailScreen.tsx` |
| 3 | **Playlist & Likes** | Custom playlists and derived `Liked Songs` playlist (stays in sync with track likes automatically) | `playlist/playlist.types.ts`, `playlist/playlist.mock.ts` | `playlist/PlaylistContext.tsx`, `playlist/PlaylistDetailPage.tsx` | `playlist/PlaylistContext.tsx`, `playlist/PlaylistDetailScreen.tsx` |
| 4 | **Audio Player & Queue** | Playback state, shuffle/repeat, scrubber, queue, mini/full player UI, haptics | `player/player.types.ts` | `player/PlayerContext.tsx`, `player/PlayerBar.tsx` | `player/PlayerContext.tsx`, `player/MiniPlayer.tsx`, `player/NowPlayingScreen.tsx`, `player/QueueScreen.tsx` |
| 5 | **MP3 Upload & Metadata** *(Desktop Only)* | Drag & drop MP3 uploader, duplicate/validation checks, metadata editor | `upload/upload.types.ts`, `upload/upload.mock.ts` | `upload/UploadContext.tsx`, `upload/MusicUploadPage.tsx` | *(Intentionally absent)* |
| 6 | **Wi-Fi Sync & Pairing** | Sync status, QR pairing code display (desktop) and scanner screen (iPhone) | `sync/sync.types.ts`, `sync/sync.mock.ts` | `sync/SyncContext.tsx`, `sync/PairPhonePage.tsx` | `sync/SyncContext.tsx`, `sync/PairLaptopScreen.tsx` |
| 7 | **Theme & App Shell** | Design tokens, global CSS, provider wiring, navigation chrome | `theme/theme.ts` | `shell/AppProviders.tsx`, `shell/Sidebar.tsx`, `shell/TopBar.tsx`, `shell/theme.css` | `shell/AppProviders.tsx`, plus thin routes in `src/app/` |

---

## Desktop Main-Process Modules (`apps/desktop/src/main/modules/`)

The Electron **Main process** mirrors the same domain modules and runs privileged local operations (kept free of GUI code so they can be tested directly with Node):

| Module | File | Responsibility |
|---|---|---|
| **User & Settings** | `user/settings.store.ts` | Persists `settings.json` (`musicFolder`, `syncPort`, `startWithWindows`) and creates `<musicFolder>/tracks` and `<musicFolder>/covers`. |
| **Music Catalog** | `music/library.db.ts` | Built-in `node:sqlite` (`DatabaseSync`) database storing `artists`, `albums`, `tracks` (with SHA-256 partial unique index and `deleted_at` tombstones), `playlists`, `playlist_tracks`, `likes`, `play_history`, and `paired_devices`. |
| **MP3 Upload & Metadata** | `upload/mp3.importer.ts` | Streams SHA-256 hashes, parses ID3 tags & embedded covers via `music-metadata` v13, stages `missing-meta` files, and copies verified `.mp3` files into `tracks/`. |
| **Audio Player** | `player/byte-range.ts`, `player/media.protocol.ts` | Registers the `smile-media://` protocol serving covers and byte-range (`206 Partial Content`) MP3 audio streams for instant seeking. |
| **Wi-Fi Sync & Pairing** | `sync/lan.network.ts`, `sync/mdns.advertiser.ts`, `sync/sync.server.ts` | Detects LAN IPv4 adapters, advertises `_smile-sync._tcp` via mDNS (`bonjour-service`), runs the embedded HTTP sync server with one-time QR pairing, token auth, delta sync, bidirectional LWW push (`likes`/`playlists`), and MP3/cover media endpoints. |

---

## Provider Nesting Order

Both apps wrap their UI inside `modules/shell/AppProviders.tsx`:

- **Desktop:** `MusicProvider` → `UserProvider` → `PlaylistProvider` → `SyncProvider` → `UploadProvider` → `PlayerProvider`
- **Mobile:** `UserProvider` → `MusicProvider` → `PlaylistProvider` → `SyncProvider` → `PlayerProvider`

On **desktop**, `MusicProvider` holds the real SQLite `LibrarySnapshot` so `UserProvider`, `PlaylistProvider`, `UploadProvider`, and `PlayerProvider` all stay in sync via `applySnapshot()`. On **mobile**, `MusicProvider`, `PlaylistProvider`, and `SyncProvider` persist to local `expo-sqlite` (`mobileDb.ts`), download real MP3s via `expo-file-system` (`download.manager.ts`, resolving paths dynamically from `Paths.document`), stream or play offline via `expo-audio`, and scan pairing QR codes via `expo-camera`. Standalone unsigned `.ipa` builds run manually from `.github/workflows/build-ios-ipa.yml` (see `docs/SIDELOADLY_INSTALL.md`).

---

## Expo Router Entrypoints (`apps/mobile/src/app/`)

Route files inside `apps/mobile/src/app/` are thin wrappers that re-export screens from their domain modules:

- `_layout.tsx` — Root Stack + `AppProviders` + `TrackActionSheet`
- `(tabs)/_layout.tsx` — Bottom Tab Bar + `MiniPlayer`
- `(tabs)/index.tsx` → `modules/music/MusicHomeScreen`
- `(tabs)/search.tsx` → `modules/music/MusicSearchScreen`
- `(tabs)/library.tsx` → `modules/music/MusicLibraryScreen`
- `album/[id].tsx` → `modules/music/AlbumDetailScreen`
- `artist/[id].tsx` → `modules/music/ArtistDetailScreen`
- `playlist/[id].tsx` → `modules/playlist/PlaylistDetailScreen`
- `now-playing.tsx` → `modules/player/NowPlayingScreen`
- `queue.tsx` → `modules/player/QueueScreen`
- `settings.tsx` → `modules/user/UserSettingsScreen`
- `pair.tsx` → `modules/sync/PairLaptopScreen`
