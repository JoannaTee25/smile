import fs from 'node:fs';
import path from 'node:path';
import type { DesktopSettings } from '@smile/shared';

export function ensureLibraryDirs(musicFolder: string): {
  root: string;
  tracks: string;
  covers: string;
} {
  const tracks = path.join(musicFolder, 'tracks');
  const covers = path.join(musicFolder, 'covers');
  fs.mkdirSync(musicFolder, { recursive: true });
  fs.mkdirSync(tracks, { recursive: true });
  fs.mkdirSync(covers, { recursive: true });
  return { root: musicFolder, tracks, covers };
}

export class SettingsStore {
  private readonly filePath: string;
  private readonly defaults: DesktopSettings;

  constructor(configDir: string, defaultMusicRoot: string) {
    fs.mkdirSync(configDir, { recursive: true });
    this.filePath = path.join(configDir, 'settings.json');
    this.defaults = {
      musicFolder: path.join(defaultMusicRoot, 'Smile Library'),
      syncPort: '47800',
      startWithWindows: false,
    };
  }

  get(): DesktopSettings {
    try {
      if (!fs.existsSync(this.filePath)) {
        const initial = { ...this.defaults };
        this.save(initial);
        ensureLibraryDirs(initial.musicFolder);
        return initial;
      }
      const raw = JSON.parse(fs.readFileSync(this.filePath, 'utf-8')) as Partial<DesktopSettings>;
      const merged: DesktopSettings = {
        musicFolder:
          typeof raw.musicFolder === 'string' && raw.musicFolder.trim()
            ? raw.musicFolder.trim()
            : this.defaults.musicFolder,
        syncPort:
          typeof raw.syncPort === 'string' && raw.syncPort.trim()
            ? raw.syncPort.trim()
            : this.defaults.syncPort,
        startWithWindows:
          typeof raw.startWithWindows === 'boolean'
            ? raw.startWithWindows
            : this.defaults.startWithWindows,
      };
      ensureLibraryDirs(merged.musicFolder);
      return merged;
    } catch {
      const fallback = { ...this.defaults };
      ensureLibraryDirs(fallback.musicFolder);
      return fallback;
    }
  }

  update(patch: Partial<DesktopSettings>): DesktopSettings {
    const current = this.get();
    const next: DesktopSettings = {
      musicFolder:
        typeof patch.musicFolder === 'string' && patch.musicFolder.trim()
          ? patch.musicFolder.trim()
          : current.musicFolder,
      syncPort:
        typeof patch.syncPort === 'string' && patch.syncPort.trim()
          ? patch.syncPort.trim()
          : current.syncPort,
      startWithWindows:
        typeof patch.startWithWindows === 'boolean'
          ? patch.startWithWindows
          : current.startWithWindows,
    };
    ensureLibraryDirs(next.musicFolder);
    this.save(next);
    return next;
  }

  private save(settings: DesktopSettings): void {
    fs.writeFileSync(this.filePath, JSON.stringify(settings, null, 2), 'utf-8');
  }
}
