import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Check,
  Copy,
  RefreshCw,
  ShieldAlert,
  Smartphone,
  Trash2,
  Wifi,
} from 'lucide-react';
import { timeAgo } from '@smile/shared';
import { useSync } from './SyncContext';

export function PairPhonePage() {
  const { syncInfo, refreshPairingCode, selectHost, revokeDevice } = useSync();
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const session = syncInfo?.pairingSession;
  const payload =
    session?.qrPayload ?? 'smile://pair?host=127.0.0.1&port=47800&code=LOADING';

  const copyText = (field: string, value: string) => {
    void navigator.clipboard?.writeText(value);
    setCopiedField(field);
    window.setTimeout(() => setCopiedField(null), 1600);
  };

  return (
    <div className="page-pad">
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <div>
          <h1 className="page-title">Pair your iPhone</h1>
          <p style={{ color: '#B3B3B3', marginTop: 6 }}>
            Connect once over the same Wi-Fi. After pairing, only your paired phone can download songs and sync likes/playlists.
          </p>
        </div>
        <button
          className="btn-secondary"
          onClick={() => void refreshPairingCode()}
        >
          <RefreshCw size={15} />
          <span>Refresh QR code</span>
        </button>
      </div>

      {syncInfo?.error && (
        <div
          className="stat-card"
          style={{
            marginTop: 16,
            borderColor: 'rgba(248,113,113,0.45)',
            color: '#F87171',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ShieldAlert size={18} />
            <span>Sync server error: {syncInfo.error}</span>
          </div>
        </div>
      )}

      <div className="pair-grid">
        <div className="qr-card">
          <QRCodeSVG value={payload} size={230} />
          <div style={{ fontWeight: 800, fontSize: 13 }}>
            One-time pairing code
          </div>
          <button
            type="button"
            onClick={() => session && copyText('code', session.code)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 12px',
              borderRadius: 999,
              background: '#EEF2FF',
              color: '#111827',
              fontFamily: 'monospace',
              fontSize: 14,
              fontWeight: 700,
              letterSpacing: 1,
            }}
          >
            <span>{session?.code ?? '------'}</span>
            {copiedField === 'code' ? <Check size={14} /> : <Copy size={14} />}
          </button>
          <button
            type="button"
            onClick={() => copyText('url', payload)}
            style={{
              fontSize: 11,
              color: '#4B5563',
              wordBreak: 'break-all',
              textAlign: 'center',
            }}
          >
            {copiedField === 'url' ? 'Copied pairing link!' : payload}
          </button>
        </div>

        <div className="step-list">
          <div className="stat-card" style={{ padding: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Wifi
                size={18}
                color={syncInfo?.running ? '#4ADE80' : '#F87171'}
              />
              <div>
                <div style={{ fontWeight: 700, fontSize: 13 }}>
                  {syncInfo?.running
                    ? `LAN Sync Server running on ${syncInfo.selectedHost}:${syncInfo.port}`
                    : 'Sync server stopped'}
                </div>
                <div style={{ fontSize: 12, color: '#B3B3B3', marginTop: 2 }}>
                  mDNS discovery:{' '}
                  {syncInfo?.mdnsActive
                    ? `Active (${syncInfo.mdnsName})`
                    : 'Unavailable (use IP/QR directly)'}
                </div>
              </div>
            </div>
          </div>

          {syncInfo && syncInfo.lanAddresses.length > 1 && (
            <label className="field-label">
              Network adapter IP (choose your Wi-Fi IP)
              <select
                className="field-input"
                value={syncInfo.selectedHost}
                onChange={(e) => void selectHost(e.target.value)}
              >
                {syncInfo.lanAddresses.map((ip) => (
                  <option key={ip} value={ip}>
                    {ip}
                  </option>
                ))}
              </select>
            </label>
          )}

          <div className="step-row">
            <span className="step-num">1</span>
            <div>
              <div style={{ fontWeight: 700 }}>Connect to the same Wi-Fi</div>
              <div style={{ color: '#B3B3B3', fontSize: 13, marginTop: 3 }}>
                If Windows Defender Firewall asks, allow Smile / Node.js on <strong>Private networks</strong>.
              </div>
            </div>
          </div>
          <div className="step-row">
            <span className="step-num">2</span>
            <div>
              <div style={{ fontWeight: 700 }}>Open Smile on your iPhone</div>
              <div style={{ color: '#B3B3B3', fontSize: 13, marginTop: 3 }}>
                Go to Home → sync chip (or Settings) → tap &ldquo;Pair with laptop&rdquo;.
              </div>
            </div>
          </div>
          <div className="step-row">
            <span className="step-num">3</span>
            <div>
              <div style={{ fontWeight: 700 }}>Paste link or enter code</div>
              <div style={{ color: '#B3B3B3', fontSize: 13, marginTop: 3 }}>
                In Expo Go preview, paste the pairing link or type Host IP, Port, and the one-time code. Camera QR scanning unlocks in Phase 4.
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="section-header" style={{ marginTop: 32 }}>
        <h2 className="section-title">
          Paired devices ({syncInfo?.pairedDevices.length ?? 0})
        </h2>
      </div>

      {!syncInfo || syncInfo.pairedDevices.length === 0 ? (
        <p style={{ color: '#727272', fontSize: 13 }}>
          No paired phones yet. Complete pairing above to connect your iPhone.
        </p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {syncInfo.pairedDevices.map((dev) => (
            <div key={dev.id} className="stat-card" style={{ padding: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <Smartphone size={22} color="#38BDF8" />
                <div>
                  <div style={{ fontWeight: 700 }}>{dev.name}</div>
                  <div style={{ color: '#B3B3B3', fontSize: 12 }}>
                    Last synced:{' '}
                    {dev.lastSyncedAt ? timeAgo(dev.lastSyncedAt) : 'never'}
                  </div>
                </div>
              </div>
              <button
                className="btn-danger"
                onClick={() => void revokeDevice(dev.id)}
              >
                <Trash2 size={14} />
                <span>Unpair</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
