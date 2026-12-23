import { mockTracks } from '../music/music.mock';
import type { Playlist } from './playlist.types';

function daysAgo(days: number): string {
  return new Date(Date.now() - days * 86400000).toISOString();
}

function minsAgo(mins: number): string {
  return new Date(Date.now() - mins * 60000).toISOString();
}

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
