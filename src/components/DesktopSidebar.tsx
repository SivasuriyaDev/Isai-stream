import React from 'react';
import { Disc3, Heart, Home, Library, Plus, Search } from 'lucide-react';
import type { UserPlaylist } from '../../lib/types.ts';
import { usePlayerStore } from '../store/usePlayerStore.ts';
import type { NavTab } from './BottomNav.tsx';

interface DesktopSidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenLikedSongs: () => void;
  onOpenUserPlaylist: (pl: UserPlaylist) => void;
  onCreateQuickPlaylist: () => void;
}

export const DesktopSidebar: React.FC<DesktopSidebarProps> = ({
  activeTab,
  onSelectTab,
  onOpenLikedSongs,
  onOpenUserPlaylist,
  onCreateQuickPlaylist,
}) => {
  const playlists = usePlayerStore((s) => s.playlists);
  const likedSongs = usePlayerStore((s) => s.likedSongs);

  return (
    <aside
      aria-label="Desktop navigation"
      className="hidden md:flex flex-col w-60 shrink-0 bg-black border-r border-white/[0.06] h-screen sticky top-0 p-3 gap-3"
    >
      {/* Brand Wordmark */}
      <div className="flex items-center gap-2.5 px-3 py-2">
        <span className="w-8 h-8 rounded-full bg-[#1DB954] flex items-center justify-center text-black shrink-0">
          <Disc3 className="w-5 h-5" />
        </span>
        <span className="text-lg font-extrabold tracking-tight text-white whitespace-nowrap">
          IsaiStream
        </span>
      </div>

      {/* Primary Nav */}
      <nav className="bg-[#121212] rounded-xl p-2 space-y-1">
        {[
          { id: 'home' as const, label: 'Home', icon: Home },
          { id: 'search' as const, label: 'Search', icon: Search },
          { id: 'library' as const, label: 'Your Library', icon: Library },
        ].map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`w-full min-h-[44px] flex items-center gap-3 px-3 rounded-lg text-sm font-semibold transition-colors ${
                active
                  ? 'bg-[#282828] text-white'
                  : 'text-[#B3B3B3] hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Playlists Panel */}
      <div className="flex-1 bg-[#121212] rounded-xl p-3 flex flex-col overflow-hidden">
        <div className="flex items-center justify-between mb-3 px-1">
          <span className="text-xs font-bold uppercase tracking-wider text-[#B3B3B3]">
            Playlists
          </span>
          <button
            type="button"
            onClick={onCreateQuickPlaylist}
            aria-label="Create playlist from sidebar"
            className="w-8 h-8 flex items-center justify-center rounded-full text-[#B3B3B3] hover:text-white hover:bg-white/10"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-1 pr-1">
          <button
            type="button"
            onClick={onOpenLikedSongs}
            className="w-full min-h-[44px] flex items-center gap-2.5 px-2 py-1.5 rounded-lg hover:bg-white/[0.06] text-left transition-colors"
          >
            <span className="w-8 h-8 rounded bg-gradient-to-br from-[#450AF5] to-[#C4EFD9] flex items-center justify-center shrink-0">
              <Heart className="w-4 h-4 text-white fill-white" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-medium text-white truncate">Liked Songs</p>
              <p className="text-[11px] text-[#B3B3B3] font-mono-nums">
                {likedSongs.length} {likedSongs.length === 1 ? 'song' : 'songs'}
              </p>
            </div>
          </button>

          {playlists.map((pl) => (
            <button
              key={pl.id}
              type="button"
              onClick={() => onOpenUserPlaylist(pl)}
              className="w-full min-h-[40px] flex items-center justify-between px-2 py-1.5 rounded-lg hover:bg-white/[0.06] text-left transition-colors"
            >
              <span className="text-sm text-[#D4D4D4] hover:text-white truncate">
                {pl.name}
              </span>
              <span className="text-xs text-[#737373] font-mono-nums ml-2 shrink-0">
                {pl.tracks.length}
              </span>
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
};
