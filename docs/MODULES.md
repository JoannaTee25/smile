# Smile — Module Architecture

The codebase is organized into **7 domain modules** shared across `packages/shared`, `apps/desktop` (Windows Electron app), and `apps/mobile` (iOS Expo app).

> **Note:** `modules/upload` exists **only in `apps/desktop`** (and shared types), enforcing the rule that only the owner can upload MP3s from the laptop.

---

## Module Overview

| # | Module | Purpose | Shared (`packages/shared/src/modules/`) | Desktop (`apps/desktop/src/renderer/src/modules/`) | Mobile (`apps/mobile/src/modules/`) |
|---|---|---|---|---|---|
| 1 | **User & Settings** | Owner profile, app preferences, music folder, sync port, Face ID lock | `user/user.types.ts`, `user/user.mock.ts` | `user/UserContext.tsx`, `user/UserSettingsPage.tsx` | `user/UserContext.tsx`, `user/UserSettingsScreen.tsx` |
| 2 | **Music Catalog** | Artists, albums, tracks, search, browse categories, offline downloads, desktop library management | `music/music.types.ts`, `music/music.helpers.ts`, `music/music.mock.ts` | `music/MusicContext.tsx`, `music/CoverTile.tsx`, `music/TrackTable.tsx`, `music/MusicHomePage.tsx`, `music/MusicSearchPage.tsx`, `music/MusicDetailPage.tsx`, `music/MusicManagePage.tsx` | `music/MusicContext.tsx`, `music/CoverTile.tsx`, `music/TrackRow.tsx`, `music/TrackActionSheet.tsx`, `music/MusicHomeScreen.tsx`, `music/MusicSearchScreen.tsx`, `music/MusicLibraryScreen.tsx`, `music/AlbumDetailScreen.tsx`, `music/ArtistDetailScreen.tsx` |
| 3 | **Playlist & Likes** | Custom playlists and derived `Liked Songs` playlist (stays in sync with track likes automatically) | `playlist/playlist.types.ts`, `playlist/playlist.mock.ts` | `playlist/PlaylistContext.tsx`, `playlist/PlaylistDetailPage.tsx` | `playlist/PlaylistContext.tsx`, `playlist/PlaylistDetailScreen.tsx` |
| 4 | **Audio Player & Queue** | Playback state, shuffle/repeat, scrubber, queue, mini/full player UI, haptics | `player/player.types.ts` | `player/PlayerContext.tsx`, `player/PlayerBar.tsx` | `player/PlayerContext.tsx`, `player/MiniPlayer.tsx`, `player/NowPlayingScreen.tsx`, `player/QueueScreen.tsx` |
| 5 | **MP3 Upload & Metadata** *(Desktop Only)* | Drag & drop MP3 uploader, duplicate/validation checks, metadata editor | `upload/upload.types.ts`, `upload/upload.mock.ts` | `upload/UploadContext.tsx`, `upload/MusicUploadPage.tsx` | *(Intentionally absent)* |
| 6 | **Wi-Fi Sync & Pairing** | Sync status, QR pairing code display (desktop) and scanner screen (iPhone) | `sync/sync.types.ts`, `sync/sync.mock.ts` | `sync/SyncContext.tsx`, `sync/PairPhonePage.tsx` | `sync/SyncContext.tsx`, `sync/PairLaptopScreen.tsx` |
| 7 | **Theme & App Shell** | Design tokens, global CSS, provider wiring, navigation chrome | `theme/theme.ts` | `shell/AppProviders.tsx`, `shell/Sidebar.tsx`, `shell/TopBar.tsx`, `shell/theme.css` | `shell/AppProviders.tsx`, plus thin routes in `src/app/` |

---

## Provider Nesting Order

Both apps wrap their UI inside `modules/shell/AppProviders.tsx`:

- **Desktop:** `UserProvider` → `MusicProvider` → `PlaylistProvider` → `SyncProvider` → `UploadProvider` → `PlayerProvider`
- **Mobile:** `UserProvider` → `MusicProvider` → `PlaylistProvider` → `SyncProvider` → `PlayerProvider`

Because `PlaylistProvider` sits inside `MusicProvider`, the system **`Liked Songs`** (`pl-liked`) playlist is computed directly from `tracks.filter((t) => t.liked)` — no duplicate state to drift out of sync.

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
