import os from 'node:os';

function scoreAdapter(name: string): number {
  const lower = name.toLowerCase();
  if (/(wi-fi|wifi|wlan|wireless)/.test(lower)) return 0;
  if (/(ethernet|en\d|eth\d)/.test(lower)) return 1;
  if (/(vethernet|wsl|virtual|vmware|vbox|hyper-v|vpn|tailscale|docker|bridge|loopback)/.test(lower)) {
    return 10;
  }
  return 5;
}

/**
 * Returns non-internal IPv4 addresses sorted with physical Wi-Fi/Ethernet adapters first.
 */
export function detectLanIpv4Addresses(): string[] {
  const interfaces = os.networkInterfaces();
  const candidates: { address: string; score: number }[] = [];

  for (const [name, list] of Object.entries(interfaces)) {
    if (!list) continue;
    for (const info of list) {
      if (info.family !== 'IPv4' || info.internal) continue;
      if (info.address.startsWith('169.254.')) continue;
      candidates.push({ address: info.address, score: scoreAdapter(name) });
    }
  }

  candidates.sort((a, b) => a.score - b.score || a.address.localeCompare(b.address));

  const unique = Array.from(new Set(candidates.map((c) => c.address)));
  return unique.length > 0 ? unique : ['127.0.0.1'];
}
