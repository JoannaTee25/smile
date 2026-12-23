import { useLibrary } from '@renderer/context/LibraryContext';

export function SettingsPage() {
  const { settings, updateSettings } = useLibrary();

  return (
    <div className="page-pad">
      <h1 className="page-title">Settings</h1>

      <div className="settings-card">
        <label className="field-label">
          Music library folder
          <input
            className="field-input"
            value={settings.musicFolder}
            onChange={(e) => updateSettings({ musicFolder: e.target.value })}
          />
        </label>

        <label className="field-label">
          Local sync port
          <input
            className="field-input"
            style={{ maxWidth: 180 }}
            value={settings.syncPort}
            onChange={(e) => updateSettings({ syncPort: e.target.value })}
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
              updateSettings({ startWithWindows: !settings.startWithWindows })
            }
          >
            <div className="toggle-knob" />
          </button>
        </div>

        <div style={{ borderTop: '1px solid #2A2A2A', paddingTop: 14, color: '#727272', fontSize: 12 }}>
          Smile Desktop v0.1.0 (UI Prototype — mock data only)
        </div>
      </div>
    </div>
  );
}
