import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Search, Upload, Smartphone } from 'lucide-react';
import { useLibrary } from '@renderer/context/LibraryContext';
import { timeAgo } from '@smile/shared';

interface TopBarProps {
  query: string;
  onQueryChange: (val: string) => void;
}

export function TopBar({ query, onQueryChange }: TopBarProps) {
  const navigate = useNavigate();
  const { syncStatus } = useLibrary();

  const handleSearchChange = (val: string) => {
    onQueryChange(val);
    navigate('/search');
  };

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          className="nav-circle"
          title="Back"
          onClick={() => navigate(-1)}
        >
          <ChevronLeft size={18} />
        </button>
        <button
          className="nav-circle"
          title="Forward"
          onClick={() => navigate(1)}
        >
          <ChevronRight size={18} />
        </button>

        <div className="search-box">
          <Search size={16} color="#727272" />
          <input
            type="text"
            placeholder="Search songs, artists, albums..."
            value={query}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
      </div>

      <div className="topbar-right">
        <button className="sync-pill" onClick={() => navigate('/pair')}>
          <Smartphone size={14} />
          <span>
            {syncStatus.state === 'syncing'
              ? 'Syncing...'
              : `iPhone · ${
                  syncStatus.lastSyncedAt
                    ? timeAgo(syncStatus.lastSyncedAt)
                    : 'Not paired'
                }`}
          </span>
        </button>
        <button className="btn-gradient" onClick={() => navigate('/upload')}>
          <Upload size={15} />
          <span>Upload</span>
        </button>
      </div>
    </header>
  );
}
