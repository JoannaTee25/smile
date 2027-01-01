# Smile — Private Music Manager Plan

**App name:** Smile  
**Owner / Budget:** Single student owner, **\$0 total budget** (no paid Apple Developer account, no paid cloud storage, no paid build service).  
**Core rule:** Only the owner uploads music (`.mp3`) from the **Windows desktop app**. The **iPhone app** syncs over local Wi-Fi, plays offline, and lets the user like songs and create/edit playlists.

---

## 1. Key Decisions

| Decision | Choice |
|---|---|
| Audience | Single owner only (for now) |
| Sync method | **Local Wi-Fi only** (free, no cloud, no Cloudflare R2 needed) |
| Backend | **None** — the Electron laptop app holds the music folder, SQLite DB, and local sync server |
| Desktop stack | Electron + Vite + React + TypeScript (`electron-vite`) |
| Mobile stack | Expo / React Native (TypeScript) with `expo-router` |
| iOS installation | Free Apple ID + **Sideloadly** (re-sign every 7 days over USB/Wi-Fi, max 3 sideloaded apps) |
| iOS cloud build | **GitHub Actions** macOS runner (private repo: ~190 free macOS min/month, so build sparingly) |
| Dev preview | Expo Go on iPhone (same Wi-Fi as laptop) during UI phases |
| Visual identity | Dark theme (`#121212`), Spotify-inspired layout, **sky blue `#38BDF8` → light purple `#A78BFA`** gradient accent (no Spotify name/logo/green) |
| Phone editing | May **like songs** and **create/edit playlists**; uploading, editing metadata, and deleting songs are **desktop-only** |

---

## 2. Architecture

```text
Windows Laptop (Electron App)                     iPhone (Expo / React Native)
┌─────────────────────────────────┐  same Wi-Fi   ┌───────────────────────────────┐
│ • Drag & drop MP3 upload        │ ◀───────────▶ │ • Discovers laptop via mDNS   │
│ • ID3 parsing + SHA-256 dedupe  │   paired by   │ • Pulls delta changes         │
│ • Music folder + SQLite DB      │    QR code    │ • Downloads MP3s for offline  │
│ • Local HTTP sync service       │   + token     │ • Pushes likes & playlists    │
└─────────────────────────────────┘               └───────────────────────────────┘
```

- **Pairing:** Desktop generates a one-time QR code containing host IP, port, and secret pairing token (`smile://pair?host=...&port=...&token=...`). Only paired phones with a valid token may sync.
- **Discovery:** mDNS/Bonjour advertises the laptop sync service on the local LAN.
- **Upload restriction:** There is no upload endpoint in the sync server and no upload UI on the phone.
- **Sync strategy:** Delta sync using `updated_at` and soft deletes (`deleted_at`). Deletions on the laptop remove the corresponding local MP3 file on the phone on next sync. Playlist/like conflicts resolve with last-write-wins.
- **Offline playback:** Once synced, all downloaded MP3s play anywhere without the laptop or internet.

---

## 3. Data Model

Stored in **SQLite** (Node built-in `node:sqlite` on laptop — no C++ compiler needed — and `expo-sqlite` on phone):

- `artists` — `id`, `name`, `image_path`, `updated_at`, `deleted_at`
- `albums` — `id`, `title`, `artist_id`, `cover_path`, `year`, `genre`, `updated_at`, `deleted_at`
- `tracks` — `id`, `title`, `artist_id`, `album_id`, `track_no`, `disc_no`, `duration_ms`, `genre`, `year`, `file_path`, `file_size`, `sha256` (unique), `cover_path`, `added_at`, `updated_at`, `deleted_at`
- `playlists` — `id`, `name`, `description`, `cover_path`, `updated_at`, `deleted_at`
- `playlist_tracks` — `playlist_id`, `track_id`, `position`, `updated_at`
- `likes` — `track_id`, `liked`, `updated_at`
- `play_history` — `id`, `track_id`, `played_at`
- `paired_devices` (laptop only) — `id`, `name`, `token_hash`, `last_synced_at`

---

## 4. Development Phases

- [x] **Phase 0 — Setup:** Node.js LTS, Git repo, npm workspaces monorepo (`apps/mobile`, `apps/desktop`, `packages/shared`).
- [x] **Phase 1 — Design system & UI prototypes:** Shared theme/types/helpers/mock data, full clickable iOS and desktop UIs with mock playback and mock upload queue. **Pause for user UI approval.**
- [x] **Phase 2 — Desktop library & real MP3 import:** Built-in `node:sqlite` database, `music-metadata` ID3 parsing and embedded cover extraction, SHA-256 duplicate detection, real local file storage folder, real desktop HTML5 `<audio>` playback with HTTP `206` byte-range streaming (`smile-media://`), single & bulk metadata editor persistence, cover replacement, playlist/like persistence, and soft-delete tombstones.
- [x] **Phase 3 — Sync service & pairing:** Embedded HTTP sync server inside Electron main process, mDNS advertisement (`bonjour-service`), one-time QR code pairing with SHA-256 token verification, delta sync endpoints (`likes` + `playlists` bidirectional with LWW), and MP3 byte-range streaming/download + cover endpoints.
- [x] **Phase 4 — iPhone real playback & dev build:** Integrate `expo-audio` (streaming + offline playback, background audio, silent-switch playback, lock-screen / Control Center controls), `expo-file-system` (real MP3 offline downloads with relative filenames surviving re-signs), `expo-sqlite` (offline library/playlists/dirty-sync/session persistence), `expo-camera` QR scanner, manual GitHub Actions workflow to build unsigned `.ipa` for Sideloadly, and install guide (`docs/SIDELOADLY_INSTALL.md`).
- [ ] **Phase 5 — Offline & sync hardening:** Reliable resumable downloads, soft-delete local file cleanup, airplane mode browsing, conflict handling, retry queue, Windows firewall guidance.
- [ ] **Phase 6 — Polish:** Cover-art dominant color extraction, smooth transitions, haptics, skeleton states, empty states, app icon and splash screen.
- [ ] **Phase 7 — Tests & release:** Unit tests (sync & metadata), E2E smoke checks, Electron Windows installer (`electron-builder` NSIS), final release `.ipa`.

---

## 5. Free Tools You'll Need Later (Phases 3–4)

1. **GitHub account** (private repository `smile` — note the ~190 min/month free macOS build quota).
2. **Sideloadly** on Windows (free) for installing the `.ipa` using your free Apple ID.
3. **iTunes** and **iCloud** installed directly from **apple.com** (not the Microsoft Store versions — required by Sideloadly).
4. **iPhone Developer Mode** enabled once in Settings → Privacy & Security → Developer Mode.
5. **7-day refresh:** Reconnect iPhone (USB or same Wi-Fi) and click Start in Sideloadly once a week. Your music and playlists stay intact.
