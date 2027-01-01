import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { protocol } from 'electron';
import type { LibraryDatabase } from '../music/library.db.ts';
import { parseByteRange } from './byte-range.ts';

function mimeForCover(fileName: string): string {
  const ext = path.extname(fileName).toLowerCase();
  if (ext === '.png') return 'image/png';
  if (ext === '.webp') return 'image/webp';
  return 'image/jpeg';
}

export function registerMediaSchemePrivileges(): void {
  protocol.registerSchemesAsPrivileged([
    {
      scheme: 'smile-media',
      privileges: {
        standard: true,
        secure: true,
        supportFetchAPI: true,
        stream: true,
      },
    },
  ]);
}

export function registerMediaProtocolHandler(
  getDb: () => LibraryDatabase,
  getMusicFolder: () => string
): void {
  protocol.handle('smile-media', async (request) => {
    try {
      const url = new URL(request.url);
      const resourceType = url.hostname;
      const resourceId = decodeURIComponent(url.pathname.replace(/^\/+/, ''));

      if (resourceType === 'cover') {
        const safeName = path.basename(resourceId);
        const coverPath = path.join(getMusicFolder(), 'covers', safeName);
        if (!fs.existsSync(coverPath)) {
          return new Response('Cover not found', { status: 404 });
        }
        const data = await fs.promises.readFile(coverPath);
        return new Response(data, {
          status: 200,
          headers: {
            'Content-Type': mimeForCover(safeName),
            'Cache-Control': 'public, max-age=31536000, immutable',
          },
        });
      }

      if (resourceType === 'track') {
        const audioPath = getDb().getTrackAudioPath(resourceId);
        if (!audioPath) {
          return new Response('Track not found', { status: 404 });
        }

        const stat = await fs.promises.stat(audioPath);
        const range = parseByteRange(request.headers.get('range'), stat.size);
        if (!range) {
          return new Response(null, {
            status: 416,
            headers: {
              'Content-Range': `bytes */${stat.size}`,
            },
          });
        }

        const nodeStream = fs.createReadStream(audioPath, {
          start: range.start,
          end: range.end,
        });
        const webStream = Readable.toWeb(nodeStream) as ReadableStream;
        const headers: Record<string, string> = {
          'Content-Type': 'audio/mpeg',
          'Accept-Ranges': 'bytes',
          'Content-Length': String(range.end - range.start + 1),
        };
        if (range.partial) {
          headers['Content-Range'] = `bytes ${range.start}-${range.end}/${stat.size}`;
        }

        return new Response(webStream, {
          status: range.partial ? 206 : 200,
          headers,
        });
      }

      return new Response('Not found', { status: 404 });
    } catch (err) {
      console.error('smile-media protocol error:', err);
      return new Response('Internal server error', { status: 500 });
    }
  });
}
