import { Platform } from 'react-native';
import { Directory, File, Paths } from 'expo-file-system';

function getMusicDirectory(): Directory | null {
  if (Platform.OS === 'web') return null;
  const dir = new Directory(Paths.document, 'music');
  if (!dir.exists) {
    dir.create({ idempotent: true, intermediates: true });
  }
  return dir;
}

function safeTrackFileName(trackId: string): string {
  const sanitized = trackId.replace(/[^a-zA-Z0-9._-]/g, '_');
  return `${sanitized}.mp3`;
}

/**
 * Dynamically resolves the local file URI for a track from Paths.document.
 * Never store absolute iOS container UUID paths in SQLite because Sideloadly
 * re-signing or iOS updates can rotate the container directory UUID.
 */
export function getLocalTrackUri(trackId: string): string | null {
  if (Platform.OS === 'web') return null;
  try {
    const dir = new Directory(Paths.document, 'music');
    if (!dir.exists) return null;
    const file = new File(dir, safeTrackFileName(trackId));
    if (!file.exists || file.size <= 0) return null;
    return file.uri;
  } catch {
    return null;
  }
}

export function hasLocalTrackFile(trackId: string): boolean {
  return getLocalTrackUri(trackId) !== null;
}

export async function downloadTrackMp3(
  trackId: string,
  mediaBaseUrl: string,
  token: string
): Promise<{ uri: string; sizeBytes: number }> {
  const dir = getMusicDirectory();
  if (!dir) {
    throw new Error('Offline MP3 downloads are only available on iPhone.');
  }

  const fileName = safeTrackFileName(trackId);
  const tempFile = new File(dir, `${fileName}.part`);
  const targetFile = new File(dir, fileName);
  const url = `${mediaBaseUrl}/api/media/track/${encodeURIComponent(trackId)}?token=${encodeURIComponent(token)}`;

  try {
    if (tempFile.exists) {
      tempFile.delete();
    }

    const downloaded = await File.downloadFileAsync(url, tempFile, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      idempotent: true,
    });

    if (!downloaded.exists || downloaded.size <= 0) {
      throw new Error('Downloaded audio file was empty.');
    }

    downloaded.moveSync(targetFile, { overwrite: true });
    return {
      uri: targetFile.uri,
      sizeBytes: targetFile.size,
    };
  } catch (err) {
    try {
      if (tempFile.exists) {
        tempFile.delete();
      }
    } catch {
      // ignore cleanup error
    }
    throw err;
  }
}

export async function deleteLocalTrackMp3(trackId: string): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const dir = new Directory(Paths.document, 'music');
    if (!dir.exists) return;
    const fileName = safeTrackFileName(trackId);
    const file = new File(dir, fileName);
    if (file.exists) {
      file.delete();
    }
    const part = new File(dir, `${fileName}.part`);
    if (part.exists) {
      part.delete();
    }
  } catch {
    // ignore delete error
  }
}

export async function clearAllLocalTrackMp3s(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const dir = new Directory(Paths.document, 'music');
    if (!dir.exists) return;
    const entries = dir.list();
    for (const entry of entries) {
      if (
        entry instanceof File &&
        (entry.name.endsWith('.mp3') || entry.name.endsWith('.part'))
      ) {
        try {
          entry.delete();
        } catch {
          // ignore individual delete errors
        }
      }
    }
  } catch {
    // ignore cleanup errors
  }
}
