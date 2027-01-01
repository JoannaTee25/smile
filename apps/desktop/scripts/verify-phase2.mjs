import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { LibraryDatabase } from '../src/main/modules/music/library.db.ts';
import {
  commitStagedUpload,
  importMp3Targets,
  processMp3Files,
} from '../src/main/modules/upload/mp3.importer.ts';
import { parseByteRange } from '../src/main/modules/player/byte-range.ts';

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
  const payload = Buffer.concat([
    Buffer.from([0x03]), // UTF-8
    Buffer.from(text, 'utf-8'),
  ]);
  const header = Buffer.alloc(10);
  header.write(id, 0, 'ascii');
  header.writeUInt32BE(payload.length, 4);
  return Buffer.concat([header, payload]);
}

function id3ApicFrame(mime, imageBuffer) {
  const payload = Buffer.concat([
    Buffer.from([0x00]), // ISO-8859-1
    Buffer.from(mime, 'ascii'),
    Buffer.from([0x00]),
    Buffer.from([0x03]), // Cover (front)
    Buffer.from([0x00]), // empty description
    imageBuffer,
  ]);
  const header = Buffer.alloc(10);
  header.write('APIC', 0, 'ascii');
  header.writeUInt32BE(payload.length, 4);
  return Buffer.concat([header, payload]);
}

function buildSyntheticMp3(tags, includeCover = false) {
  const frames = [];
  for (const [key, val] of Object.entries(tags)) {
    frames.push(id3TextFrame(key, val));
  }
  if (includeCover) {
    frames.push(id3ApicFrame('image/png', TINY_PNG));
  }
  const body = Buffer.concat(frames);
  const id3Header = Buffer.concat([
    Buffer.from('ID3', 'ascii'),
    Buffer.from([0x03, 0x00, 0x00]),
    encodeSyncsafe(body.length),
  ]);

  const audioFrames = [];
  for (let i = 0; i < 40; i++) {
    const frame = Buffer.alloc(417);
    frame[0] = 0xff;
    frame[1] = 0xfb;
    frame[2] = 0x90;
    frame[3] = 0x64;
    audioFrames.push(frame);
  }
  return Buffer.concat([id3Header, body, ...audioFrames]);
}

async function run() {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'smile-phase2-'));
  const incomingDir = path.join(tempRoot, 'incoming');
  const libraryDir = path.join(tempRoot, 'library');
  fs.mkdirSync(incomingDir, { recursive: true });

  const song1Path = path.join(incomingDir, 'song1.mp3');
  const song1DupPath = path.join(incomingDir, 'song1_dup.mp3');
  const missingArtistPath = path.join(incomingDir, 'missing_artist.mp3');
  const badTextPath = path.join(incomingDir, 'readme.txt');

  const song1Bytes = buildSyntheticMp3(
    {
      TIT2: 'Sky Postcard',
      TPE1: 'Mina Harbor',
      TALB: 'Should Not Auto-Create',
      TRCK: '1',
      TYER: '2026',
      TCON: 'Indie Pop',
    },
    true
  );
  fs.writeFileSync(song1Path, song1Bytes);
  fs.writeFileSync(song1DupPath, song1Bytes);
  fs.writeFileSync(
    missingArtistPath,
    buildSyntheticMp3({ TIT2: 'Voice Memo', TALB: 'Demos', TYER: '2026' }, false)
  );
  fs.writeFileSync(badTextPath, 'not an mp3 file');

  const db = new LibraryDatabase(libraryDir);
  try {
    // 1. Process all 4 files — verify NO auto-created albums or custom playlists!
    // Missing artist tag now auto-imports with 'Unknown Artist' so folder scans never stall.
    const items = await processMp3Files(
      [badTextPath, song1Path, song1DupPath, missingArtistPath],
      db,
      libraryDir
    );
    assert.equal(items.length, 4);
    assert.equal(items[0].status, 'invalid', 'non-mp3 should be invalid');
    assert.equal(items[1].status, 'uploaded', 'song1.mp3 should import');
    assert.equal(items[2].status, 'duplicate', 'copy should be skipped as duplicate');
    assert.equal(items[3].status, 'uploaded', 'missing artist should auto-import with fallback artist');
    assert.equal(items[3].artist, 'Unknown Artist');

    const track1Id = items[1].trackId;
    const track2Id = items[3].trackId;
    assert.ok(track1Id, 'uploaded item should carry trackId');
    assert.ok(
      fs.existsSync(path.join(libraryDir, 'tracks', `${track1Id}.mp3`)),
      'mp3 should be copied into tracks/'
    );

    const snap1 = db.getSnapshot();
    assert.equal(snap1.tracks.length, 2);
    assert.equal(snap1.albums.length, 0, 'uploading MP3 must NOT auto-create albums');
    assert.equal(
      snap1.playlists.filter((p) => !p.isSystem).length,
      0,
      'uploading MP3 must NOT auto-create playlists'
    );
    const track1Snap = snap1.tracks.find((t) => t.id === track1Id);
    assert.equal(track1Snap.albumId, '', 'uploaded track starts as standalone song');
    assert.equal(track1Snap.title, 'Sky Postcard');
    assert.equal(track1Snap.genre, 'Indie Pop');
    assert.equal(track1Snap.year, 2026);
    assert.equal(track1Snap.trackNo, 1);
    assert.ok(track1Snap.durationMs > 0, 'duration should be parsed');
    assert.ok(
      track1Snap.coverUrl?.startsWith('smile-media://cover/'),
      'embedded cover should be extracted'
    );

    // 2. Single-file duplicate check via importMp3Targets
    const singleDup = await importMp3Targets([song1Path], db, libraryDir);
    assert.equal(singleDup.summary.sourceKind, 'file');
    assert.equal(singleDup.summary.alreadyExistingCount, 1);
    assert.equal(singleDup.summary.newlyImportedCount, 0);
    assert.equal(singleDup.summary.alreadyExistingTitles[0], 'Sky Postcard');

    // 3. Folder scan with nested subfolder (mix of already-imported + brand-new songs)
    const folderScanDir = path.join(tempRoot, 'batch-folder');
    const nestedDir = path.join(folderScanDir, 'sub');
    fs.mkdirSync(nestedDir, { recursive: true });
    fs.writeFileSync(path.join(folderScanDir, 'already_here.mp3'), song1Bytes);
    fs.writeFileSync(
      path.join(nestedDir, 'brand_new_1.mp3'),
      buildSyntheticMp3({ TIT2: 'Neon Breeze', TPE1: 'Theo Park', TYER: '2027' }, false)
    );
    fs.writeFileSync(
      path.join(nestedDir, 'brand_new_no_artist.mp3'),
      buildSyntheticMp3({ TIT2: 'Untitled Sketch' }, false)
    );
    const folderRes = await importMp3Targets([folderScanDir], db, libraryDir);
    assert.equal(folderRes.summary.sourceKind, 'folder');
    assert.equal(folderRes.summary.totalMp3Found, 3);
    assert.equal(folderRes.summary.alreadyExistingCount, 1);
    assert.equal(folderRes.summary.newlyImportedCount, 2);
    assert.deepEqual(folderRes.summary.alreadyExistingTitles, ['Sky Postcard']);
    assert.equal(folderRes.summary.newlyImportedTitles.length, 2);

    // 4. Direct commitStagedUpload API remains working for manual commits
    const manualPath = path.join(incomingDir, 'manual_staged.mp3');
    fs.writeFileSync(
      manualPath,
      buildSyntheticMp3({ TIT2: 'Voice Memo Fixed', TYER: '2026' }, false)
    );
    const committed = await commitStagedUpload(
      {
        sourcePath: manualPath,
        title: 'Voice Memo Fixed',
        artist: 'Theo Park',
        album: '',
        albumArtist: '',
        trackNo: 1,
        discNo: 1,
        year: 2026,
        genre: 'Acoustic',
      },
      db,
      libraryDir
    );
    assert.equal(committed.status, 'uploaded');
    const snap2 = db.getSnapshot();
    assert.equal(snap2.tracks.length, 5);
    assert.equal(snap2.albums.length, 0, 'committing staged song must NOT auto-create albums');

    const extraTrackIds = [
      ...folderRes.items.filter((i) => i.status === 'uploaded').map((i) => i.trackId),
      committed.trackId,
    ];

    // 3. Manual album creation, persistence while empty, add/remove song, delete album keeps songs
    const { album: manualAlbum, snapshot: afterAlbumCreate } = db.createAlbum({
      title: 'My Manual Album',
      artist: 'Mina Harbor',
      year: 2027,
      genre: 'Indie Pop',
    });
    assert.equal(afterAlbumCreate.albums.length, 1);

    const afterAddToAlbum = db.addTracksToAlbum(manualAlbum.id, [track1Id]);
    assert.equal(
      afterAddToAlbum.tracks.find((t) => t.id === track1Id)?.albumId,
      manualAlbum.id
    );

    const afterRemoveFromAlbum = db.removeTrackFromAlbum(track1Id);
    assert.equal(
      afterRemoveFromAlbum.tracks.find((t) => t.id === track1Id)?.albumId,
      ''
    );
    assert.equal(
      afterRemoveFromAlbum.albums.length,
      1,
      'empty manual album must persist'
    );

    // Re-add then delete album — song must remain intact!
    db.addTracksToAlbum(manualAlbum.id, [track1Id]);
    const afterDeleteAlbum = db.deleteAlbum(manualAlbum.id);
    assert.equal(afterDeleteAlbum.albums.length, 0);
    assert.equal(
      afterDeleteAlbum.tracks.length,
      2 + extraTrackIds.length,
      'deleting an album must NOT delete songs'
    );
    assert.equal(
      afterDeleteAlbum.tracks.find((t) => t.id === track1Id)?.albumId,
      ''
    );

    // 4. Likes & manual batch playlist save
    const afterLike = db.toggleLike(track1Id);
    assert.ok(
      afterLike.playlists.find((p) => p.id === 'pl-liked')?.trackIds.includes(track1Id)
    );

    const { playlist: customPl } = db.createPlaylist('Roadtrip');
    const afterBatchAdd = db.addTracksToPlaylist(customPl.id, [track1Id, track2Id]);
    assert.deepEqual(
      afterBatchAdd.playlists.find((p) => p.id === customPl.id)?.trackIds,
      [track1Id, track2Id]
    );
    const afterRemove = db.removeTrackFromPlaylist(customPl.id, track1Id);
    assert.deepEqual(
      afterRemove.playlists.find((p) => p.id === customPl.id)?.trackIds,
      [track2Id]
    );

    // 5. Metadata edit + orphan artist cleanup (never creates albums)
    const afterEdit = db.updateTracksMetadata([track1Id], {
      artist: 'Velvet Lantern',
      genre: 'Synthwave',
    });
    const editedTrack = afterEdit.tracks.find((t) => t.id === track1Id);
    assert.equal(editedTrack?.genre, 'Synthwave');
    assert.equal(afterEdit.albums.length, 0);
    assert.ok(
      !afterEdit.artists.some((a) => a.name === 'Mina Harbor'),
      'orphaned artist Mina Harbor should be soft-deleted'
    );

    // 6. Soft delete + physical file removal + tombstone + re-import
    const track1AudioPath = path.join(libraryDir, 'tracks', `${track1Id}.mp3`);
    assert.ok(fs.existsSync(track1AudioPath));
    const afterDelete = db.deleteTracks([track1Id]);
    assert.equal(afterDelete.tracks.length, 1 + extraTrackIds.length);
    assert.ok(!fs.existsSync(track1AudioPath));
    assert.ok(db.getRawTrackTombstone(track1Id)?.deletedAt);

    const reimported = await processMp3Files([song1Path], db, libraryDir);
    assert.equal(reimported[0].status, 'uploaded');
    assert.equal(db.getSnapshot().tracks.length, 2 + extraTrackIds.length);

    // 7. Byte-range parsing
    assert.deepEqual(parseByteRange(null, 1000), {
      start: 0,
      end: 999,
      partial: false,
    });
    assert.deepEqual(parseByteRange('bytes=0-63', 1000), {
      start: 0,
      end: 63,
      partial: true,
    });
    assert.deepEqual(parseByteRange('bytes=500-', 1000), {
      start: 500,
      end: 999,
      partial: true,
    });
    assert.deepEqual(parseByteRange('bytes=-100', 1000), {
      start: 900,
      end: 999,
      partial: true,
    });
    assert.equal(parseByteRange('bytes=2000-3000', 1000), null);

    console.log('PASS: All standalone-song, manual album/playlist, and Phase 2 checks succeeded!');
  } finally {
    db.close();
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
}

run().catch((err) => {
  console.error('FAIL:', err);
  process.exit(1);
});
