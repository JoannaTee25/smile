import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { LibraryDatabase } from '../src/main/modules/music/library.db.ts';
import { processMp3Files } from '../src/main/modules/upload/mp3.importer.ts';
import { SyncServer } from '../src/main/modules/sync/sync.server.ts';
import {
  buildPairingUrl,
  parsePairingUrl,
} from '../../../packages/shared/src/modules/sync/sync.helpers.ts';

// Valid 1x1 transparent PNG (67 bytes)
const TINY_PNG = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
  'hex'
);

function encodeSyncsafe(n) {
  return Buffer.from([
    (n >> 21) & 0x7f,
    (n >> 14) & 0x7f,
    (n >> 7) & 0x7f,
    n & 0x7f,
  ]);
}

function id3TextFrame(id, text) {
  const payload = Buffer.concat([Buffer.from([0x03]), Buffer.from(text, 'utf-8')]);
  const header = Buffer.alloc(10);
  header.write(id, 0, 'ascii');
  header.writeUInt32BE(payload.length, 4);
  return Buffer.concat([header, payload]);
}

function id3ApicFrame(mime, imageBuffer) {
  const payload = Buffer.concat([
    Buffer.from([0x00]),
    Buffer.from(mime, 'ascii'),
    Buffer.from([0x00, 0x03, 0x00]),
    imageBuffer,
  ]);
  const header = Buffer.alloc(10);
  header.write('APIC', 0, 'ascii');
  header.writeUInt32BE(payload.length, 4);
  return Buffer.concat([header, payload]);
}

function buildSyntheticMp3(tags, includeCover = false) {
  const frames = Object.entries(tags).map(([k, v]) => id3TextFrame(k, v));
  if (includeCover) frames.push(id3ApicFrame('image/png', TINY_PNG));
  const body = Buffer.concat(frames);
  const id3Header = Buffer.concat([
    Buffer.from('ID3', 'ascii'),
    Buffer.from([0x03, 0x00, 0x00]),
    encodeSyncsafe(body.length),
  ]);
  const audioFrames = Array.from({ length: 30 }, () => {
    const f = Buffer.alloc(417);
    f[0] = 0xff;
    f[1] = 0xfb;
    f[2] = 0x90;
    f[3] = 0x64;
    return f;
  });
  return Buffer.concat([id3Header, body, ...audioFrames]);
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function run() {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'smile-phase3-'));
  const incomingDir = path.join(tempRoot, 'incoming');
  const libraryDir = path.join(tempRoot, 'library');
  fs.mkdirSync(incomingDir, { recursive: true });

  const song1Path = path.join(incomingDir, 'song1.mp3');
  const song2Path = path.join(incomingDir, 'song2.mp3');
  fs.writeFileSync(
    song1Path,
    buildSyntheticMp3({ TIT2: 'Blue Sky', TPE1: 'Mina Harbor', TYER: '2027' }, true)
  );
  fs.writeFileSync(
    song2Path,
    buildSyntheticMp3({ TIT2: 'Quiet Room', TPE1: 'Theo Park', TYER: '2027' }, false)
  );

  const db = new LibraryDatabase(libraryDir);
  const imported = await processMp3Files([song1Path, song2Path], db, libraryDir);
  const track1Id = imported[0].trackId;
  const track2Id = imported[1].trackId;
  const coverFileName = imported[0].coverFileName;

  const syncServer = new SyncServer({
    getDb: () => db,
    getMusicFolder: () => libraryDir,
    hostName: 'TEST-LAPTOP',
    enableMdns: false,
  });

  const port = await syncServer.start(0);
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Health endpoint
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const health = await healthRes.json();
    assert.equal(health.ok, true);
    assert.equal(health.app, 'smile');

    // 2. Unauthenticated delta pull rejected
    const unauthRes = await fetch(`${baseUrl}/api/sync/changes`);
    assert.equal(unauthRes.status, 401);

    // 3. Pairing helper round-trip
    const sampleUrl = buildPairingUrl('192.168.1.25', 47800, 'ABCDEF123456');
    assert.deepEqual(parsePairingUrl(sampleUrl), {
      host: '192.168.1.25',
      port: 47800,
      code: 'ABCDEF123456',
    });
    assert.equal(parsePairingUrl('https://example.com'), null);

    // 4. Pairing handshake (bad code, valid code, replay blocked)
    const badPair = await fetch(`${baseUrl}/api/pair`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: 'WRONGCODE', deviceName: 'iPhone' }),
    });
    assert.equal(badPair.status, 401);

    const firstCode = syncServer.getInfo().pairingSession.code;
    const goodPair = await fetch(`${baseUrl}/api/pair`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: firstCode, deviceName: 'Joanna iPhone' }),
    });
    assert.equal(goodPair.status, 200);
    const { token, deviceId } = await goodPair.json();
    assert.ok(token && deviceId);

    const replayPair = await fetch(`${baseUrl}/api/pair`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: firstCode, deviceName: 'Attacker' }),
    });
    assert.equal(replayPair.status, 401, 'one-time code must rotate after use');

    // 5. Initial full snapshot pull
    const fullRes = await fetch(`${baseUrl}/api/sync/changes`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(fullRes.status, 200);
    const fullData = await fullRes.json();
    assert.equal(fullData.isFullSnapshot, true);
    assert.equal(fullData.tracks.length, 2);
    assert.ok(coverFileName, 'song1 should have extracted PNG cover');
    const prevCursor = fullData.serverTime;

    // 6. Verify upload endpoints do NOT exist (owner laptop-only rule)
    const uploadAttempt1 = await fetch(`${baseUrl}/api/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: 'fake mp3',
    });
    assert.equal(uploadAttempt1.status, 404);
    const uploadAttempt2 = await fetch(`${baseUrl}/api/media/track/new`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: 'fake mp3',
    });
    assert.equal(uploadAttempt2.status, 404);

    // 7. MP3 streaming (200 + 206 byte range) & cover download
    const audioFull = await fetch(`${baseUrl}/api/media/track/${track1Id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(audioFull.status, 200);
    assert.equal(audioFull.headers.get('content-type'), 'audio/mpeg');
    const audioBytes = await audioFull.arrayBuffer();
    assert.ok(audioBytes.byteLength > 1000);

    const audioRange = await fetch(
      `${baseUrl}/api/media/track/${track1Id}?token=${encodeURIComponent(token)}`,
      { headers: { Range: 'bytes=0-127' } }
    );
    assert.equal(audioRange.status, 206);
    assert.ok(audioRange.headers.get('content-range')?.startsWith('bytes 0-127/'));
    assert.equal((await audioRange.arrayBuffer()).byteLength, 128);

    const coverRes = await fetch(
      `${baseUrl}/api/media/cover/${encodeURIComponent(coverFileName)}?token=${encodeURIComponent(token)}`
    );
    assert.equal(coverRes.status, 200);
    assert.equal(coverRes.headers.get('content-type'), 'image/png');

    // 8. Bidirectional push (likes + playlists) + LWW conflict resolution
    const newerTime = new Date(Date.now() + 10_000).toISOString();
    const olderTime = new Date(Date.now() - 60_000).toISOString();
    const pushRes = await fetch(`${baseUrl}/api/sync/push`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        likes: [{ trackId: track1Id, liked: true, updatedAt: newerTime }],
        playlists: [
          {
            id: 'pl-phone-walk',
            name: 'iPhone Walk',
            description: 'Created on phone',
            trackIds: [track1Id, track2Id],
            updatedAt: newerTime,
          },
          {
            id: 'pl-liked',
            name: 'Hacked Liked',
            description: 'Should be ignored',
            trackIds: [],
            updatedAt: newerTime,
          },
        ],
      }),
    });
    assert.equal(pushRes.status, 200);
    const pushBody = await pushRes.json();
    assert.equal(pushBody.appliedLikes, 1);
    assert.equal(pushBody.appliedPlaylists, 1);

    // Attempt stale write (older timestamp) — must be ignored by LWW
    const stalePush = await fetch(`${baseUrl}/api/sync/push`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        likes: [{ trackId: track1Id, liked: false, updatedAt: olderTime }],
        playlists: [
          {
            id: 'pl-phone-walk',
            name: 'Stale Name',
            description: 'Old',
            trackIds: [],
            updatedAt: olderTime,
          },
        ],
      }),
    });
    assert.equal(stalePush.status, 200);
    const staleBody = await stalePush.json();
    assert.equal(staleBody.appliedLikes, 0);
    assert.equal(staleBody.appliedPlaylists, 0);

    const snapAfterPush = db.getSnapshot();
    assert.equal(snapAfterPush.tracks.find((t) => t.id === track1Id)?.liked, true);
    assert.equal(
      snapAfterPush.playlists.find((p) => p.id === 'pl-phone-walk')?.name,
      'iPhone Walk'
    );
    assert.equal(
      snapAfterPush.playlists.find((p) => p.id === 'pl-liked')?.name,
      'Liked Songs'
    );

    // 9. Delta pull picks up soft-deleted tombstone
    await sleep(25);
    db.deleteTracks([track2Id]);
    const deltaRes = await fetch(
      `${baseUrl}/api/sync/changes?since=${encodeURIComponent(prevCursor)}`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    assert.equal(deltaRes.status, 200);
    const delta = await deltaRes.json();
    assert.equal(delta.isFullSnapshot, false);
    const deletedTrack = delta.tracks.find((t) => t.id === track2Id);
    assert.ok(deletedTrack?.deletedAt, 'delta must include soft-deleted track2');
    assert.ok(
      !delta.tracks.some((t) => t.id === track1Id),
      'unchanged track1 should not be resent in delta'
    );

    // 10. Revoking paired device immediately blocks access
    db.revokePairedDevice(deviceId);
    const revokedRes = await fetch(`${baseUrl}/api/sync/changes`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(revokedRes.status, 401);

    console.log('PASS: All 10 Phase 3 LAN sync & pairing integration checks succeeded!');
  } finally {
    await syncServer.stop();
    db.close();
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
}

run().catch((err) => {
  console.error('FAIL:', err);
  process.exit(1);
});
