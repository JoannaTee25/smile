import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Home,
  Search,
  Upload,
  SlidersHorizontal,
  Library,
  Plus,
  Settings,
} from 'lucide-react';
import { useMusic } from '../music/MusicContext';
import { usePlaylists } from '../playlist/PlaylistContext';
import { CoverTile } from '../music/CoverTile';

type Filter = 'all' | 'playlists' | 'albums';

export function Sidebar() {
  const { albums, getArtist } = useMusic();
  const { playlists, createPlaylist } = usePlaylists();
  const [filter, setFilter] = useState<Filter>('all');
  const navigate = useNavigate();

  const handleCreatePlaylist = async () => {
    const pl = await createPlaylist(`My Playlist #${playlists.length}`);
    if (pl) navigate(`/playlist/${pl.id}`);
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-card">
        <div className="brand-row">
          <div className="brand-logo">
            <div className="brand-mark">S</div>
            <span className="brand-text">Smile</span>
          </div>
          <button
            className="icon-btn"
            title="Settings"
            onClick={() => navigate('/settings')}
          >
            <Settings size={17} />
          </button>
        </div>

        <nav className="nav-list">
          <NavLink
            to="/"
            end
            className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
          >
            <Home size={20} />
            <span>Home</span>
          </NavLink>
          <NavLink
            to="/search"
            className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
          >
            <Search size={20} />
            <span>Search</span>
          </NavLink>
          <NavLink
            to="/upload"
            className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
          >
            <Upload size={20} />
            <span>Upload</span>
          </NavLink>
          <NavLink
            to="/manage"
            className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
          >
            <SlidersHorizontal size={20} />
            <span>Manage</span>
          </NavLink>
        </nav>
      </div>

      <div className="sidebar-card library-card">
        <div className="library-header">
          <div className="library-header-left">
            <Library size={19} />
            <span>Your Library</span>
          </div>
          <button
            className="icon-btn"
            title="Create playlist"
            onClick={() => void handleCreatePlaylist()}
          >
            <Plus size={18} />
          </button>
        </div>

        <div className="chip-row">
          {(['all', 'playlists', 'albums'] as Filter[]).map((item) => (
            <button
              key={item}
              className={`chip${filter === item ? ' active' : ''}`}
              onClick={() => setFilter(item)}
            >
              {item === 'all'
                ? 'All'
                : item === 'playlists'
                ? 'Playlists'
                : 'Albums'}
            </button>
          ))}
        </div>

        <div className="library-scroll">
          {(filter === 'all' || filter === 'playlists') &&
            playlists.map((pl) => (
              <NavLink
                key={pl.id}
                to={`/playlist/${pl.id}`}
                className={({ isActive }) =>
                  `lib-row${isActive ? ' active' : ''}`
                }
              >
                <CoverTile
                  id={pl.id}
                  label={pl.name}
                  coverUrl={pl.coverUrl}
                  size={42}
                  isLiked={pl.id === 'pl-liked'}
                />
                <div className="lib-row-text">
                  <span className="lib-row-title">{pl.name}</span>
                  <span className="lib-row-sub">
                    Playlist · {pl.trackIds.length} song
                    {pl.trackIds.length === 1 ? '' : 's'}
                  </span>
                </div>
              </NavLink>
            ))}

          {(filter === 'all' || filter === 'albums') &&
            albums.map((alb) => {
              const artist = getArtist(alb.artistId);
              return (
                <NavLink
                  key={alb.id}
                  to={`/album/${alb.id}`}
                  className={({ isActive }) =>
                    `lib-row${isActive ? ' active' : ''}`
                  }
                >
                  <CoverTile
                    id={alb.id}
                    label={alb.title}
                    coverUrl={alb.coverUrl}
                    size={42}
                  />
                  <div className="lib-row-text">
                    <span className="lib-row-title">{alb.title}</span>
                    <span className="lib-row-sub">
                      Album · {artist?.name ?? 'Unknown'}
                    </span>
                  </div>
                </NavLink>
              );
            })}
        </div>
      </div>
    </aside>
  );
}
