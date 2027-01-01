import { FolderOpen } from 'lucide-react';
import { useUser } from './UserContext';

export function UserSettingsPage() {
  const { profile, settings, updateSettings, browseMusicFolder } = useUser();

  return (
    <div className="page-pad">
      <h1 className="page-title">Settings</h1>

      <div className="settings-card">
        <div className="setting-row">
          <div>
            <div style={{ fontWeight: 600 }}>
              Signed in as {profile.displayName}
            </div>
            <div style={{ color: '#B3B3B3', fontSize: 12, marginTop: 2 }}>
              Role: {profile.role} (only this Windows app can upload MP3s)
            </div>
          </div>
        </div>

        <label className="field-label">
          Music library folder
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              className="field-input"
              style={{ flex: 1 }}
              value={settings.musicFolder}
              readOnly
            />
            <button
              type="button"
              className="btn-secondary"
              onClick={() => void browseMusicFolder()}
            >
              <FolderOpen size={15} />
              <span>Browse...</span>
            </button>
          </div>
        </label>

        <label className="field-label">
          Local sync port
          <input
            className="field-input"
            style={{ maxWidth: 180 }}
            value={settings.syncPort}
            onChange={(e) => void updateSettings({ syncPort: e.target.value })}
          />
        </label>

        <div className="setting-row">
          <div>
            <div style={{ fontWeight: 600 }}>Start Smile with Windows</div>
            <div style={{ color: '#B3B3B3', fontSize: 12, marginTop: 2 }}>
              Keep Smile running in the background so your iPhone can sync anytime on Wi-Fi.
            </div>
          </div>
          <button
            className={`toggle${settings.startWithWindows ? ' on' : ''}`}
            onClick={() =>
              void updateSettings({
                startWithWindows: !settings.startWithWindows,
              })
            }
          >
            <div className="toggle-knob" />
          </button>
        </div>

        <div
          style={{
            borderTop: '1px solid #2A2A2A',
            paddingTop: 14,
            color: '#727272',
            fontSize: 12,
          }}
        >
          Smile Desktop v0.2.0 — Local SQLite Library &amp; MP3 Engine
        </div>
      </div>
    </div>
  );
}
