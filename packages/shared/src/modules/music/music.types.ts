import type { Playlist } from '../playlist/playlist.types';

export interface Artist {
  id: string;
  name: string;
  monthlyLabel: string;
  imageUrl?: string | null;
  imageFileName?: string | null;
}

export interface Album {
  id: string;
  title: string;
  artistId: string;
  year: number;
  genre: string;
  coverUrl?: string | null;
  coverFileName?: string | null;
}

export interface Track {
  id: string;
  title: string;
  artistId: string;
  albumId: string;
  albumArtist?: string;
  trackNo: number;
  discNo?: number;
  durationMs: number;
  genre: string;
  year: number;
  addedAt: string;
  liked: boolean;
  downloaded: boolean;
  fileSizeBytes?: number;
  sha256?: string;
  coverUrl?: string | null;
  coverFileName?: string | null;
}

export interface BrowseCategory {
  id: string;
  label: string;
  kind: 'genre' | 'decade' | 'downloaded';
  value: string;
  colors: readonly [string, string];
}

export interface CreateAlbumInput {
  title: string;
  artist?: string;
  year?: number;
  genre?: string;
  coverImagePath?: string;
}

export interface TrackMetadataPatch {
  title?: string;
  artist?: string;
  trackNo?: number;
  discNo?: number;
  year?: number;
  genre?: string;
  coverImagePath?: string;
}

export interface LibrarySnapshot {
  artists: Artist[];
  albums: Album[];
  tracks: Track[];
  playlists: Playlist[];
  totalBytes: number;
}
