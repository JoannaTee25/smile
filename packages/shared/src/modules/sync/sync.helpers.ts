export interface ParsedPairingUrl {
  host: string;
  port: number;
  code: string;
}

export function buildPairingUrl(host: string, port: number, code: string): string {
  return `smile://pair?host=${encodeURIComponent(host)}&port=${port}&code=${encodeURIComponent(code)}`;
}

/**
 * Pure string/regex parser for `smile://pair?host=...&port=...&code=...`.
 * Avoids `new URL('smile://...')` quirks across React Native URL polyfills.
 */
export function parsePairingUrl(raw: string): ParsedPairingUrl | null {
  const trimmed = raw.trim();
  const match = /^smile:\/\/pair\?(.+)$/i.exec(trimmed);
  if (!match) return null;

  const params = new Map<string, string>();
  for (const part of match[1].split('&')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = decodeURIComponent(part.slice(0, eqIdx)).toLowerCase();
    const value = decodeURIComponent(part.slice(eqIdx + 1));
    params.set(key, value);
  }

  const host = (params.get('host') ?? '').trim();
  const port = Number.parseInt(params.get('port') ?? '', 10);
  const code = (params.get('code') ?? params.get('token') ?? '').trim().toUpperCase();

  if (!host || !Number.isFinite(port) || port <= 0 || port > 65535 || !code) {
    return null;
  }

  return { host, port, code };
}
