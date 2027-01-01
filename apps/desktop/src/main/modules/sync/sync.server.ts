import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import type {
  DesktopSyncInfo,
  PairingSessionInfo,
  PairRequest,
  PairResponse,
  SyncPushPayload,
  SyncPushResponse,
} from '@smile/shared';
import type { LibraryDatabase } from '../music/library.db.ts';
import { parseByteRange } from '../player/byte-range.ts';
import { detectLanIpv4Addresses } from './lan.network.ts';
import { MdnsAdvertiser } from './mdns.advertiser.ts';

const PAIRING_TTL_MS = 15 * 60_000;
const MAX_JSON_BODY_BYTES = 256 * 1024;

function buildPairingPayload(host: string, port: number, code: string): string {
  return `smile://pair?host=${encodeURIComponent(host)}&port=${port}&code=${encodeURIComponent(code)}`;
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

function mimeForCover(fileName: string): string {
  const ext = path.extname(fileName).toLowerCase();
  if (ext === '.png') return 'image/png';
  if (ext === '.webp') return 'image/webp';
  return 'image/jpeg';
}

function readJsonBody(req: http.IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;

    req.on('data', (chunk: Buffer) => {
      total += chunk.length;
      if (total > MAX_JSON_BODY_BYTES) {
        reject(Object.assign(new Error('Payload too large'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('error', reject);
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        resolve(text.trim() ? JSON.parse(text) : {});
      } catch {
        reject(Object.assign(new Error('Invalid JSON'), { statusCode: 400 }));
      }
    });
  });
}

function sendJson(
  res: http.ServerResponse,
  status: number,
  body: unknown
): void {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(payload),
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  });
  res.end(payload);
}

export interface SyncServerOptions {
  getDb: () => LibraryDatabase;
  getMusicFolder: () => string;
  hostName?: string;
  enableMdns?: boolean;
  onSyncStateChanged?: () => void;
  onLibraryMutated?: () => void;
}

export class SyncServer {
  private readonly getDb: () => LibraryDatabase;
  private readonly getMusicFolder: () => string;
  private readonly hostName: string;
  private readonly enableMdns: boolean;
  private readonly onSyncStateChanged?: () => void;
  private readonly onLibraryMutated?: () => void;
  private readonly mdns = new MdnsAdvertiser();

  private server: http.Server | null = null;
  private running = false;
  private boundPort = 47800;
  private lastError: string | null = null;
  private selectedHost: string;
  private pairingCode = '';
  private pairingExpiresAtMs = 0;

  constructor(options: SyncServerOptions) {
    this.getDb = options.getDb;
    this.getMusicFolder = options.getMusicFolder;
    this.hostName = options.hostName ?? os.hostname();
    this.enableMdns = options.enableMdns ?? true;
    this.onSyncStateChanged = options.onSyncStateChanged;
    this.onLibraryMutated = options.onLibraryMutated;

    const lan = detectLanIpv4Addresses();
    this.selectedHost = lan[0];
    this.rotatePairingCode();
  }

  private rotatePairingCode(): void {
    this.pairingCode = crypto.randomBytes(6).toString('hex').toUpperCase();
    this.pairingExpiresAtMs = Date.now() + PAIRING_TTL_MS;
  }

  private buildPairingSession(): PairingSessionInfo {
    if (Date.now() >= this.pairingExpiresAtMs) {
      this.rotatePairingCode();
    }
    return {
      code: this.pairingCode,
      host: this.selectedHost,
      port: this.boundPort,
      qrPayload: buildPairingPayload(
        this.selectedHost,
        this.boundPort,
        this.pairingCode
      ),
      expiresAt: new Date(this.pairingExpiresAtMs).toISOString(),
    };
  }

  refreshPairingSession(): PairingSessionInfo {
    this.rotatePairingCode();
    const session = this.buildPairingSession();
    this.onSyncStateChanged?.();
    return session;
  }

  setSelectedHost(host: string): void {
    const clean = host.trim();
    if (!clean) return;
    this.selectedHost = clean;
    this.onSyncStateChanged?.();
  }

  getInfo(): DesktopSyncInfo {
    const lanAddresses = detectLanIpv4Addresses();
    if (!lanAddresses.includes(this.selectedHost) && lanAddresses.length > 0) {
      this.selectedHost = lanAddresses[0];
    }

    return {
      running: this.running,
      port: this.boundPort,
      lanAddresses,
      selectedHost: this.selectedHost,
      mdnsActive: this.mdns.isActive(),
      mdnsName: this.mdns.getServiceName() || `Smile (${this.hostName})`,
      pairingSession: this.buildPairingSession(),
      pairedDevices: this.getDb().listPairedDevices(),
      error: this.lastError,
    };
  }

  async start(port: number): Promise<number> {
    await this.stop();
    this.lastError = null;

    const server = http.createServer((req, res) => {
      void this.handleRequest(req, res);
    });

    try {
      await new Promise<void>((resolve, reject) => {
        server.once('error', reject);
        server.listen(port, '0.0.0.0', () => {
          server.removeListener('error', reject);
          resolve();
        });
      });
    } catch (err) {
      this.running = false;
      this.lastError =
        err instanceof Error ? err.message : 'Unable to start sync server';
      this.onSyncStateChanged?.();
      throw err;
    }

    const addr = server.address() as AddressInfo | null;
    this.server = server;
    this.boundPort = addr?.port ?? port;
    this.running = true;

    if (this.enableMdns) {
      this.mdns.start(this.boundPort, this.hostName);
    }

    this.onSyncStateChanged?.();
    return this.boundPort;
  }

  async stop(): Promise<void> {
    this.mdns.stop();
    if (this.server) {
      const s = this.server;
      this.server = null;
      await new Promise<void>((resolve) => s.close(() => resolve()));
    }
    this.running = false;
  }

  private authenticate(
    req: http.IncomingMessage,
    url: URL,
    allowQueryToken: boolean,
    touchSyncTime: boolean
  ) {
    let rawToken = '';
    const auth = req.headers.authorization;
    if (auth && /^bearer\s+/i.test(auth)) {
      rawToken = auth.replace(/^bearer\s+/i, '').trim();
    } else if (allowQueryToken) {
      rawToken = (url.searchParams.get('token') ?? '').trim();
    }

    if (!rawToken) return null;
    return this.getDb().authenticateDeviceTokenHash(
      sha256Hex(rawToken),
      touchSyncTime
    );
  }

  private async handleRequest(
    req: http.IncomingMessage,
    res: http.ServerResponse
  ): Promise<void> {
    const method = (req.method ?? 'GET').toUpperCase();

    if (method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      });
      res.end();
      return;
    }

    let url: URL;
    try {
      url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
    } catch {
      sendJson(res, 400, { error: 'Bad request URL' });
      return;
    }

    try {
      // 1. Health check (used by phone to verify laptop is reachable)
      if (method === 'GET' && url.pathname === '/api/health') {
        sendJson(res, 200, {
          ok: true,
          app: 'smile',
          version: '0.3.0',
          laptopName: this.hostName,
        });
        return;
      }

      // 2. One-time QR pairing handshake
      if (method === 'POST' && url.pathname === '/api/pair') {
        const body = (await readJsonBody(req)) as Partial<PairRequest>;
        const submittedCode = String(body.code ?? '')
          .trim()
          .toUpperCase();

        if (
          !submittedCode ||
          Date.now() >= this.pairingExpiresAtMs ||
          submittedCode !== this.pairingCode
        ) {
          sendJson(res, 401, { error: 'Invalid or expired pairing code' });
          return;
        }

        const rawToken = crypto.randomBytes(32).toString('hex');
        const device = this.getDb().registerPairedDevice(
          String(body.deviceName ?? 'iPhone'),
          sha256Hex(rawToken)
        );

        // Rotate one-time code immediately so it cannot be reused.
        this.rotatePairingCode();
        this.onSyncStateChanged?.();

        const response: PairResponse = {
          deviceId: device.id,
          laptopName: this.hostName,
          token: rawToken,
          serverTime: new Date().toISOString(),
        };
        sendJson(res, 200, response);
        return;
      }

      // 3. Delta pull (full snapshot or changes since cursor)
      if (method === 'GET' && url.pathname === '/api/sync/changes') {
        const device = this.authenticate(req, url, false, true);
        if (!device) {
          sendJson(res, 401, { error: 'Unauthorized' });
          return;
        }
        const since = url.searchParams.get('since');
        const delta = this.getDb().getDeltaChanges(since);
        this.onSyncStateChanged?.();
        sendJson(res, 200, delta);
        return;
      }

      // 4. Bidirectional push (likes & playlists only — NEVER MP3 uploads)
      if (method === 'POST' && url.pathname === '/api/sync/push') {
        const device = this.authenticate(req, url, false, true);
        if (!device) {
          sendJson(res, 401, { error: 'Unauthorized' });
          return;
        }
        const payload = (await readJsonBody(req)) as SyncPushPayload;
        const result = this.getDb().applyClientSyncPush(payload);
        if (result.mutated) {
          this.onLibraryMutated?.();
        }
        this.onSyncStateChanged?.();

        const response: SyncPushResponse = {
          ok: true,
          appliedLikes: result.appliedLikes,
          appliedPlaylists: result.appliedPlaylists,
          serverTime: result.serverTime,
        };
        sendJson(res, 200, response);
        return;
      }

      // 5. MP3 streaming / download with HTTP 206 byte-range support
      if (method === 'GET' && url.pathname.startsWith('/api/media/track/')) {
        const device = this.authenticate(req, url, true, false);
        if (!device) {
          sendJson(res, 401, { error: 'Unauthorized' });
          return;
        }

        const trackId = decodeURIComponent(
          url.pathname.slice('/api/media/track/'.length)
        );
        const audioPath = this.getDb().getTrackAudioPath(trackId);
        if (!audioPath) {
          sendJson(res, 404, { error: 'Track not found' });
          return;
        }

        const stat = await fs.promises.stat(audioPath);
        const range = parseByteRange(req.headers.range, stat.size);
        if (!range) {
          res.writeHead(416, {
            'Content-Range': `bytes */${stat.size}`,
            'Access-Control-Allow-Origin': '*',
          });
          res.end();
          return;
        }

        const headers: Record<string, string | number> = {
          'Content-Type': 'audio/mpeg',
          'Accept-Ranges': 'bytes',
          'Content-Length': range.end - range.start + 1,
          'Access-Control-Allow-Origin': '*',
        };
        if (range.partial) {
          headers['Content-Range'] = `bytes ${range.start}-${range.end}/${stat.size}`;
        }

        res.writeHead(range.partial ? 206 : 200, headers);
        fs.createReadStream(audioPath, { start: range.start, end: range.end }).pipe(
          res
        );
        return;
      }

      // 6. Cover art download
      if (method === 'GET' && url.pathname.startsWith('/api/media/cover/')) {
        const device = this.authenticate(req, url, true, false);
        if (!device) {
          sendJson(res, 401, { error: 'Unauthorized' });
          return;
        }

        const rawName = decodeURIComponent(
          url.pathname.slice('/api/media/cover/'.length)
        );
        const safeName = path.basename(rawName);
        const coverPath = path.join(this.getMusicFolder(), 'covers', safeName);
        if (!fs.existsSync(coverPath)) {
          sendJson(res, 404, { error: 'Cover not found' });
          return;
        }

        const data = await fs.promises.readFile(coverPath);
        res.writeHead(200, {
          'Content-Type': mimeForCover(safeName),
          'Content-Length': data.length,
          'Cache-Control': 'public, max-age=31536000, immutable',
          'Access-Control-Allow-Origin': '*',
        });
        res.end(data);
        return;
      }

      // Strictly reject upload endpoints and any unknown routes.
      sendJson(res, 404, { error: 'Not found' });
    } catch (err) {
      const status =
        typeof (err as { statusCode?: number }).statusCode === 'number'
          ? (err as { statusCode: number }).statusCode
          : 500;
      sendJson(res, status, {
        error: err instanceof Error ? err.message : 'Internal server error',
      });
    }
  }
}
