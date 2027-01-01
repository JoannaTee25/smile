export interface Playlist {
  id: string;
  name: string;
  description: string;
  trackIds: string[];
  updatedAt: string;
  isSystem?: boolean;
  coverUrl?: string | null;
  coverFileName?: string | null;
}
