import type {
  Album,
  Artist,
  BrowseCategory,
  Playlist,
  SyncStatus,
  Track,
  UploadQueueItem,
} from './types';

function daysAgo(days: number): string {
  return new Date(Date.now() - days * 86400000).toISOString();
}

function minsAgo(mins: number): string {
  return new Date(Date.now() - mins * 60000).toISOString();
}

export const mockArtists: Artist[] = [
  { id: 'art-1', name: 'Mina Harbor', monthlyLabel: 'Local favorite · 7 tracks' },
  { id: 'art-2', name: 'Cloudline Trio', monthlyLabel: 'Chill instrumental · 7 tracks' },
  { id: 'art-3', name: 'Theo Park', monthlyLabel: 'Bedroom pop · 7 tracks' },
  { id: 'art-4', name: 'Kiri & Waves', monthlyLabel: 'City lo-fi · 6 tracks' },
  { id: 'art-5', name: 'Velvet Lantern', monthlyLabel: 'Late-night synth · 7 tracks' },
  { id: 'art-6', name: 'Paper Bicycle', monthlyLabel: 'Acoustic folk · 6 tracks' },
];

export const mockAlbums: Album[] = [
  { id: 'alb-1', title: 'Skyward Postcards', artistId: 'art-1', year: 2025, genre: 'Indie Pop' },
  { id: 'alb-2', title: 'Rain on Glass', artistId: 'art-2', year: 2024, genre: 'Lo-Fi' },
  { id: 'alb-3', title: 'Dorm Room Echoes', artistId: 'art-3', year: 2026, genre: 'Indie Pop' },
  { id: 'alb-4', title: 'Midnight Platform', artistId: 'art-4', year: 2023, genre: 'Ambient' },
  { id: 'alb-5', title: 'Purple Horizon', artistId: 'art-5', year: 2025, genre: 'Synthwave' },
  { id: 'alb-6', title: 'Breeze & Cedar', artistId: 'art-6', year: 2022, genre: 'Acoustic' },
  { id: 'alb-7', title: 'Blue Hour Sessions', artistId: 'art-2', year: 2026, genre: 'Jazz Hop' },
  { id: 'alb-8', title: 'Soft Signals', artistId: 'art-5', year: 2024, genre: 'Electronic' },
];

export const mockTracks: Track[] = [
  // Album 1: Skyward Postcards (Mina Harbor)
  { id: 'trk-01', title: 'Paper Clouds', artistId: 'art-1', albumId: 'alb-1', trackNo: 1, durationMs: 214000, genre: 'Indie Pop', year: 2025, addedAt: daysAgo(1), liked: true, downloaded: true, fileSizeBytes: 5120000 },
  { id: 'trk-02', title: 'Window Seat 14A', artistId: 'art-1', albumId: 'alb-1', trackNo: 2, durationMs: 198000, genre: 'Indie Pop', year: 2025, addedAt: daysAgo(1), liked: true, downloaded: true, fileSizeBytes: 4780000 },
  { id: 'trk-03', title: 'Sunlit Pavement', artistId: 'art-1', albumId: 'alb-1', trackNo: 3, durationMs: 229000, genre: 'Indie Pop', year: 2025, addedAt: daysAgo(2), liked: false, downloaded: true, fileSizeBytes: 5420000 },
  { id: 'trk-04', title: 'Lemonade Sky', artistId: 'art-1', albumId: 'alb-1', trackNo: 4, durationMs: 185000, genre: 'Indie Pop', year: 2025, addedAt: daysAgo(2), liked: true, downloaded: false, fileSizeBytes: 4320000 },
  { id: 'trk-05', title: 'Harbor Lights', artistId: 'art-1', albumId: 'alb-1', trackNo: 5, durationMs: 247000, genre: 'Indie Pop', year: 2025, addedAt: daysAgo(3), liked: false, downloaded: true, fileSizeBytes: 5900000 },

  // Album 2: Rain on Glass (Cloudline Trio)
  { id: 'trk-06', title: 'Drizzle Loop', artistId: 'art-2', albumId: 'alb-2', trackNo: 1, durationMs: 162000, genre: 'Lo-Fi', year: 2024, addedAt: daysAgo(4), liked: true, downloaded: true, fileSizeBytes: 3890000 },
  { id: 'trk-07', title: 'Tea Steam', artistId: 'art-2', albumId: 'alb-2', trackNo: 2, durationMs: 174000, genre: 'Lo-Fi', year: 2024, addedAt: daysAgo(4), liked: false, downloaded: true, fileSizeBytes: 4100000 },
  { id: 'trk-08', title: 'Quiet Notebook', artistId: 'art-2', albumId: 'alb-2', trackNo: 3, durationMs: 189000, genre: 'Lo-Fi', year: 2024, addedAt: daysAgo(5), liked: true, downloaded: true, fileSizeBytes: 4510000 },
  { id: 'trk-09', title: 'Corner Library', artistId: 'art-2', albumId: 'alb-2', trackNo: 4, durationMs: 201000, genre: 'Lo-Fi', year: 2024, addedAt: daysAgo(5), liked: false, downloaded: false, fileSizeBytes: 4820000 },

  // Album 3: Dorm Room Echoes (Theo Park)
  { id: 'trk-10', title: 'Desk Lamp Glow', artistId: 'art-3', albumId: 'alb-3', trackNo: 1, durationMs: 208000, genre: 'Indie Pop', year: 2026, addedAt: daysAgo(1), liked: true, downloaded: true, fileSizeBytes: 4990000 },
  { id: 'trk-11', title: 'Late Bus Home', artistId: 'art-3', albumId: 'alb-3', trackNo: 2, durationMs: 221000, genre: 'Indie Pop', year: 2026, addedAt: daysAgo(1), liked: false, downloaded: true, fileSizeBytes: 5310000 },
  { id: 'trk-12', title: 'Headphone Static', artistId: 'art-3', albumId: 'alb-3', trackNo: 3, durationMs: 176000, genre: 'Indie Pop', year: 2026, addedAt: daysAgo(6), liked: true, downloaded: false, fileSizeBytes: 4210000 },
  { id: 'trk-13', title: 'Two Floors Up', artistId: 'art-3', albumId: 'alb-3', trackNo: 4, durationMs: 194000, genre: 'Indie Pop', year: 2026, addedAt: daysAgo(6), liked: false, downloaded: true, fileSizeBytes: 4650000 },
  { id: 'trk-14', title: 'Friday Noodles', artistId: 'art-3', albumId: 'alb-3', trackNo: 5, durationMs: 168000, genre: 'Indie Pop', year: 2026, addedAt: daysAgo(7), liked: true, downloaded: true, fileSizeBytes: 4020000 },
  { id: 'trk-15', title: 'Half Awake', artistId: 'art-3', albumId: 'alb-3', trackNo: 6, durationMs: 235000, genre: 'Indie Pop', year: 2026, addedAt: daysAgo(7), liked: false, downloaded: false, fileSizeBytes: 5640000 },
  { id: 'trk-16', title: 'Semester Break', artistId: 'art-3', albumId: 'alb-3', trackNo: 7, durationMs: 212000, genre: 'Indie Pop', year: 2026, addedAt: daysAgo(8), liked: true, downloaded: true, fileSizeBytes: 5080000 },

  // Album 4: Midnight Platform (Kiri & Waves)
  { id: 'trk-17', title: 'Station Chime', artistId: 'art-4', albumId: 'alb-4', trackNo: 1, durationMs: 256000, genre: 'Ambient', year: 2023, addedAt: daysAgo(9), liked: false, downloaded: true, fileSizeBytes: 6140000 },
  { id: 'trk-18', title: 'Escalator Hum', artistId: 'art-4', albumId: 'alb-4', trackNo: 2, durationMs: 238000, genre: 'Ambient', year: 2023, addedAt: daysAgo(10), liked: true, downloaded: true, fileSizeBytes: 5710000 },
  { id: 'trk-19', title: 'Neon Puddles', artistId: 'art-4', albumId: 'alb-4', trackNo: 3, durationMs: 274000, genre: 'Ambient', year: 2023, addedAt: daysAgo(10), liked: false, downloaded: false, fileSizeBytes: 6570000 },
  { id: 'trk-20', title: 'Last Departure', artistId: 'art-4', albumId: 'alb-4', trackNo: 4, durationMs: 249000, genre: 'Ambient', year: 2023, addedAt: daysAgo(11), liked: true, downloaded: true, fileSizeBytes: 5970000 },
  { id: 'trk-21', title: 'Tunnel Breeze', artistId: 'art-4', albumId: 'alb-4', trackNo: 5, durationMs: 219000, genre: 'Ambient', year: 2023, addedAt: daysAgo(12), liked: false, downloaded: false, fileSizeBytes: 5250000 },
  { id: 'trk-22', title: 'Blue Vending Machine', artistId: 'art-4', albumId: 'alb-4', trackNo: 6, durationMs: 204000, genre: 'Ambient', year: 2023, addedAt: daysAgo(12), liked: false, downloaded: true, fileSizeBytes: 4890000 },

  // Album 5: Purple Horizon (Velvet Lantern)
  { id: 'trk-23', title: 'Violet Drive', artistId: 'art-5', albumId: 'alb-5', trackNo: 1, durationMs: 242000, genre: 'Synthwave', year: 2025, addedAt: daysAgo(3), liked: true, downloaded: true, fileSizeBytes: 5800000 },
  { id: 'trk-24', title: 'Chrome Skyline', artistId: 'art-5', albumId: 'alb-5', trackNo: 2, durationMs: 226000, genre: 'Synthwave', year: 2025, addedAt: daysAgo(3), liked: true, downloaded: true, fileSizeBytes: 5420000 },
  { id: 'trk-25', title: 'Mirror Highway', artistId: 'art-5', albumId: 'alb-5', trackNo: 3, durationMs: 251000, genre: 'Synthwave', year: 2025, addedAt: daysAgo(13), liked: false, downloaded: false, fileSizeBytes: 6020000 },
  { id: 'trk-26', title: 'Starlight Dash', artistId: 'art-5', albumId: 'alb-5', trackNo: 4, durationMs: 217000, genre: 'Synthwave', year: 2025, addedAt: daysAgo(14), liked: true, downloaded: true, fileSizeBytes: 5200000 },

  // Album 6: Breeze & Cedar (Paper Bicycle)
  { id: 'trk-27', title: 'Porch Swing', artistId: 'art-6', albumId: 'alb-6', trackNo: 1, durationMs: 192000, genre: 'Acoustic', year: 2022, addedAt: daysAgo(15), liked: true, downloaded: true, fileSizeBytes: 4600000 },
  { id: 'trk-28', title: 'Morning Kettle', artistId: 'art-6', albumId: 'alb-6', trackNo: 2, durationMs: 178000, genre: 'Acoustic', year: 2022, addedAt: daysAgo(16), liked: false, downloaded: true, fileSizeBytes: 4270000 },
  { id: 'trk-29', title: 'Pinecone Trail', artistId: 'art-6', albumId: 'alb-6', trackNo: 3, durationMs: 215000, genre: 'Acoustic', year: 2022, addedAt: daysAgo(17), liked: false, downloaded: false, fileSizeBytes: 5160000 },
  { id: 'trk-30', title: 'Wooden Bridge', artistId: 'art-6', albumId: 'alb-6', trackNo: 4, durationMs: 203000, genre: 'Acoustic', year: 2022, addedAt: daysAgo(18), liked: true, downloaded: true, fileSizeBytes: 4870000 },
  { id: 'trk-31', title: 'Cicada Evening', artistId: 'art-6', albumId: 'alb-6', trackNo: 5, durationMs: 231000, genre: 'Acoustic', year: 2022, addedAt: daysAgo(20), liked: false, downloaded: false, fileSizeBytes: 5540000 },
  { id: 'trk-32', title: 'Lantern Walk', artistId: 'art-6', albumId: 'alb-6', trackNo: 6, durationMs: 187000, genre: 'Acoustic', year: 2022, addedAt: daysAgo(22), liked: true, downloaded: true, fileSizeBytes: 4480000 },

  // Album 7: Blue Hour Sessions (Cloudline Trio)
  { id: 'trk-33', title: 'Velvet Keys', artistId: 'art-2', albumId: 'alb-7', trackNo: 1, durationMs: 196000, genre: 'Jazz Hop', year: 2026, addedAt: daysAgo(2), liked: true, downloaded: true, fileSizeBytes: 4700000 },
  { id: 'trk-34', title: 'Soft Brushes', artistId: 'art-2', albumId: 'alb-7', trackNo: 2, durationMs: 184000, genre: 'Jazz Hop', year: 2026, addedAt: daysAgo(2), liked: false, downloaded: true, fileSizeBytes: 4410000 },
  { id: 'trk-35', title: 'Coffee Ring', artistId: 'art-2', albumId: 'alb-7', trackNo: 3, durationMs: 207000, genre: 'Jazz Hop', year: 2026, addedAt: daysAgo(5), liked: true, downloaded: false, fileSizeBytes: 4960000 },

  // Album 8: Soft Signals (Velvet Lantern)
  { id: 'trk-36', title: 'Dial Tone Waltz', artistId: 'art-5', albumId: 'alb-8', trackNo: 1, durationMs: 211000, genre: 'Electronic', year: 2024, addedAt: daysAgo(11), liked: false, downloaded: true, fileSizeBytes: 5060000 },
  { id: 'trk-37', title: 'Pastel Pulse', artistId: 'art-5', albumId: 'alb-8', trackNo: 2, durationMs: 224000, genre: 'Electronic', year: 2024, addedAt: daysAgo(12), liked: true, downloaded: true, fileSizeBytes: 5370000 },
  { id: 'trk-38', title: 'Aurora Relay', artistId: 'art-5', albumId: 'alb-8', trackNo: 3, durationMs: 239000, genre: 'Electronic', year: 2024, addedAt: daysAgo(14), liked: false, downloaded: false, fileSizeBytes: 5730000 },
  { id: 'trk-39', title: 'Sky Bridge', artistId: 'art-1', albumId: 'alb-1', trackNo: 6, durationMs: 202000, genre: 'Indie Pop', year: 2025, addedAt: daysAgo(3), liked: false, downloaded: true, fileSizeBytes: 4840000 },
  { id: 'trk-40', title: 'Cloud Nine Outro', artistId: 'art-1', albumId: 'alb-1', trackNo: 7, durationMs: 171000, genre: 'Indie Pop', year: 2025, addedAt: daysAgo(3), liked: true, downloaded: true, fileSizeBytes: 4100000 },
];

export const mockPlaylists: Playlist[] = [
  {
    id: 'pl-liked',
    name: 'Liked Songs',
    description: 'Every track you tapped the heart on',
    trackIds: mockTracks.filter((t) => t.liked).map((t) => t.id),
    updatedAt: minsAgo(15),
    isSystem: true,
  },
  {
    id: 'pl-study',
    name: 'Late Night Study',
    description: 'Soft beats and calm keys for long assignments',
    trackIds: ['trk-06', 'trk-07', 'trk-08', 'trk-09', 'trk-17', 'trk-18', 'trk-33', 'trk-34'],
    updatedAt: daysAgo(1),
  },
  {
    id: 'pl-walk',
    name: 'Campus Walk',
    description: 'Upbeat sky-blue favorites between lectures',
    trackIds: ['trk-01', 'trk-02', 'trk-10', 'trk-11', 'trk-14', 'trk-23', 'trk-24', 'trk-40'],
    updatedAt: daysAgo(2),
  },
  {
    id: 'pl-sunday',
    name: 'Rainy Sunday',
    description: 'Acoustic chords and slow afternoon echoes',
    trackIds: ['trk-27', 'trk-28', 'trk-30', 'trk-32', 'trk-20', 'trk-22', 'trk-37'],
    updatedAt: daysAgo(5),
  },
];

export const mockSyncStatus: SyncStatus = {
  state: 'synced',
  lastSyncedAt: minsAgo(2),
  deviceName: 'DESKTOP-SMILE',
};

export const mockBrowseCategories: BrowseCategory[] = [
  { id: 'cat-dl', label: 'Downloaded', kind: 'downloaded', value: 'downloaded', colors: ['#38BDF8', '#A78BFA'] },
  { id: 'cat-indie', label: 'Indie Pop', kind: 'genre', value: 'Indie Pop', colors: ['#0EA5E9', '#6366F1'] },
  { id: 'cat-lofi', label: 'Lo-Fi', kind: 'genre', value: 'Lo-Fi', colors: ['#818CF8', '#C084FC'] },
  { id: 'cat-synth', label: 'Synthwave', kind: 'genre', value: 'Synthwave', colors: ['#F472B6', '#A78BFA'] },
  { id: 'cat-ambient', label: 'Ambient', kind: 'genre', value: 'Ambient', colors: ['#22D3EE', '#6366F1'] },
  { id: 'cat-acoustic', label: 'Acoustic', kind: 'genre', value: 'Acoustic', colors: ['#34D399', '#38BDF8'] },
  { id: 'cat-jazz', label: 'Jazz Hop', kind: 'genre', value: 'Jazz Hop', colors: ['#FBBF24', '#F472B6'] },
  { id: 'cat-elec', label: 'Electronic', kind: 'genre', value: 'Electronic', colors: ['#C084FC', '#38BDF8'] },
  { id: 'cat-2026', label: '2026 Releases', kind: 'decade', value: '2026', colors: ['#60A5FA', '#A78BFA'] },
  { id: 'cat-2025', label: '2025 Releases', kind: 'decade', value: '2025', colors: ['#2DD4BF', '#6366F1'] },
];

export const mockInitialUploadQueue: UploadQueueItem[] = [
  {
    id: 'up-1',
    fileName: 'paper_clouds_master.mp3',
    fileSizeBytes: 5120000,
    status: 'uploaded',
    progress: 100,
    title: 'Paper Clouds',
    artist: 'Mina Harbor',
    album: 'Skyward Postcards',
    albumArtist: 'Mina Harbor',
    trackNo: '1',
    discNo: '1',
    year: '2025',
    genre: 'Indie Pop',
  },
  {
    id: 'up-2',
    fileName: 'drizzle_loop_copy.mp3',
    fileSizeBytes: 3890000,
    status: 'duplicate',
    progress: 100,
    error: 'Duplicate – skipped',
    title: 'Drizzle Loop',
    artist: 'Cloudline Trio',
    album: 'Rain on Glass',
    albumArtist: 'Cloudline Trio',
    trackNo: '1',
    discNo: '1',
    year: '2024',
    genre: 'Lo-Fi',
  },
  {
    id: 'up-3',
    fileName: 'untitled_voice_memo_09.mp3',
    fileSizeBytes: 2740000,
    status: 'missing-meta',
    progress: 0,
    error: 'Missing artist',
    title: 'Untitled Voice Memo 09',
    artist: '',
    album: 'Demos',
    albumArtist: '',
    trackNo: '',
    discNo: '1',
    year: '2026',
    genre: 'Acoustic',
  },
];

export const artistById = Object.fromEntries(mockArtists.map((a) => [a.id, a]));
export const albumById = Object.fromEntries(mockAlbums.map((a) => [a.id, a]));
export const trackById = Object.fromEntries(mockTracks.map((t) => [t.id, t]));
