import { QRCodeSVG } from 'qrcode.react';
import { Wifi } from 'lucide-react';
import { useLibrary } from '@renderer/context/LibraryContext';

export function PairPhonePage() {
  const { settings } = useLibrary();
  const payload = `smile://pair?host=192.168.1.10&port=${settings.syncPort}&token=demo`;

  return (
    <div className="page-pad">
      <h1 className="page-title">Pair your iPhone</h1>
      <p style={{ color: '#B3B3B3', marginTop: 6 }}>
        Connect once over the same Wi-Fi. After pairing, only your phone can sync music from this laptop.
      </p>

      <div className="pair-grid">
        <div className="qr-card">
          <QRCodeSVG value={payload} size={230} />
          <div style={{ fontWeight: 700, fontSize: 13 }}>Demo pairing QR code</div>
          <div
            style={{
              fontSize: 11,
              color: '#4B5563',
              wordBreak: 'break-all',
              textAlign: 'center',
            }}
          >
            {payload}
          </div>
        </div>

        <div className="step-list">
          <div className="step-row">
            <span className="step-num">1</span>
            <div>
              <div style={{ fontWeight: 700 }}>Connect to the same Wi-Fi</div>
              <div style={{ color: '#B3B3B3', fontSize: 13, marginTop: 3 }}>
                Make sure both this Windows laptop and your iPhone are on your home or dorm Wi-Fi network.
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
              <div style={{ fontWeight: 700 }}>Scan this QR code</div>
              <div style={{ color: '#B3B3B3', fontSize: 13, marginTop: 3 }}>
                Your iPhone saves a secure pairing token. It can download music and sync playlists/likes back, but can never upload songs.
              </div>
            </div>
          </div>
          <div className="stat-card" style={{ padding: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Wifi size={18} color="#38BDF8" />
              <span style={{ fontSize: 13, color: '#B3B3B3' }}>
                Local sync endpoint: 192.168.1.10:{settings.syncPort} (placeholder for Phase 3)
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
