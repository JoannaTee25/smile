const COVER_PALETTES: readonly (readonly [string, string])[] = [
  ['#38BDF8', '#A78BFA'],
  ['#0EA5E9', '#6366F1'],
  ['#818CF8', '#C084FC'],
  ['#22D3EE', '#8B5CF6'],
  ['#34D399', '#38BDF8'],
  ['#F472B6', '#A78BFA'],
  ['#FB923C', '#F43F5E'],
  ['#60A5FA', '#34D399'],
  ['#C084FC', '#38BDF8'],
  ['#2DD4BF', '#6366F1'],
  ['#FBBF24', '#F472B6'],
  ['#A78BFA', '#60A5FA'],
];

function hashString(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

/**
 * Returns a deterministic pair of gradient hex colors from any id string.
 */
export function coverColors(id: string): readonly [string, string] {
  const index = hashString(id) % COVER_PALETTES.length;
  return COVER_PALETTES[index];
}

/**
 * Extracts up to 2 uppercase initials for gradient cover tiles.
 */
export function coverInitials(label: string): string {
  const parts = label.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

/**
 * Formats milliseconds into m:ss (or h:mm:ss for long tracks).
 */
export function formatDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const secStr = seconds.toString().padStart(2, '0');
  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${secStr}`;
  }
  return `${minutes}:${secStr}`;
}

/**
 * Formats total bytes into a readable MB/GB string.
 */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(1)} MB`;
  return `${(mb / 1024).toFixed(2)} GB`;
}

/**
 * Returns a time-of-day greeting.
 */
export function greeting(date: Date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

/**
 * Returns a short relative time label like "2 min ago" or "3d ago".
 */
export function timeAgo(input: string | Date, now: Date = new Date()): string {
  const target = typeof input === 'string' ? new Date(input) : input;
  const diffSec = Math.max(0, Math.floor((now.getTime() - target.getTime()) / 1000));
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} min ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  const diffMo = Math.floor(diffDay / 30);
  if (diffMo < 12) return `${diffMo}mo ago`;
  return `${Math.floor(diffMo / 12)}y ago`;
}

/**
 * Converts a hex color into an rgba() CSS string for gradients fading into #121212.
 */
export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
