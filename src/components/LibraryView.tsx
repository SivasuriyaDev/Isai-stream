import React, { useState } from 'react';
import { Plus, Settings2, X } from 'lucide-react';
import type { UserPlaylist } from '../../lib/types.ts';
import { usePlayerStore } from '../store/usePlayerStore.ts';
import { ArtworkCover } from './ArtworkCover.tsx';

interface LibraryViewProps {
  onOpenLikedSongs: () => void;
  onOpenRecentlyPlayed: () => void;
  onOpenUserPlaylist: (playlist: UserPlaylist) => void;
  onOpenSettings: () => void;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  onOpenLikedSongs,
  onOpenRecentlyPlayed,
  onOpenUserPlaylist,
  onOpenSettings,
}) => {
  const likedSongs = usePlayerStore((s) => s.likedSongs);
  const recentlyPlayed = usePlayerStore((s) => s.recentlyPlayed);
  const playlists = usePlayerStore((s) => s.playlists);
  const createPlaylist = usePlayerStore((s) => s.createPlaylist);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [playlistName, setPlaylistName] = useState('');
  const [playlistDesc, setPlaylistDesc] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!playlistName.trim()) return;
    const created = createPlaylist(playlistName.trim(), playlistDesc.trim() || 'Personal Tamil MP3 playlist');
    setPlaylistName('');
    setPlaylistDesc('');
    setShowCreateModal(false);
    onOpenUserPlaylist(created);
  };

  return (
    <div className="pb-36 md:pb-24 px-4 sm:px-6 pt-5">
      <div className="flex items-center justify-between gap-3 mb-5">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
          Your Library
        </h1>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            aria-label="Create playlist"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-white hover:bg-white/10 transition-colors"
          >
            <Plus className="w-6 h-6" />
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Isaimini source settings"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-[#B3B3B3] hover:text-white hover:bg-white/10 transition-colors"
          >
            <Settings2 className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="space-y-1.5 md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-3 md:space-y-0">
        {/* Liked Songs */}
        <button
          type="button"
          onClick={onOpenLikedSongs}
          className="w-full min-h-[64px] flex items-center gap-3.5 p-2 rounded-lg hover:bg-white/[0.06] active:bg-white/10 text-left transition-colors"
        >
          <ArtworkCover
            src="svg:liked"
            alt="Liked Songs"
            className="w-16 h-16 rounded-md shrink-0"
          />
          <div className="min-w-0 flex-1">
            <p className="text-base font-semibold text-white truncate">Liked Songs</p>
            <p className="text-xs text-[#B3B3B3] mt-0.5 font-mono-nums">
              Playlist · {likedSongs.length} {likedSongs.length === 1 ? 'song' : 'songs'}
            </p>
          </div>
        </button>

        {/* Recently Played */}
        <button
          type="button"
          onClick={onOpenRecentlyPlayed}
          className="w-full min-h-[64px] flex items-center gap-3.5 p-2 rounded-lg hover:bg-white/[0.06] active:bg-white/10 text-left transition-colors"
        >
          <ArtworkCover
            src="svg:recent"
            alt="Recently Played"
            className="w-16 h-16 rounded-md shrink-0"
          />
          <div className="min-w-0 flex-1">
            <p className="text-base font-semibold text-white truncate">Recently Played</p>
            <p className="text-xs text-[#B3B3B3] mt-0.5 font-mono-nums">
              History · {recentlyPlayed.length} {recentlyPlayed.length === 1 ? 'song' : 'songs'}
            </p>
          </div>
        </button>

        {/* Custom Playlists */}
        {playlists.map((pl) => (
          <button
            key={pl.id}
            type="button"
            onClick={() => onOpenUserPlaylist(pl)}
            className="w-full min-h-[64px] flex items-center gap-3.5 p-2 rounded-lg hover:bg-white/[0.06] active:bg-white/10 text-left transition-colors"
          >
            <ArtworkCover
              src={pl.coverArt || pl.tracks[0]?.coverArt || 'svg:indigo'}
              alt={pl.name}
              className="w-16 h-16 rounded-md shrink-0"
            />
            <div className="min-w-0 flex-1">
              <p className="text-base font-semibold text-white truncate">{pl.name}</p>
              <p className="text-xs text-[#B3B3B3] mt-0.5 font-mono-nums">
                Playlist · {pl.tracks.length} {pl.tracks.length === 1 ? 'song' : 'songs'}
              </p>
            </div>
          </button>
        ))}
      </div>

      {/* Create Playlist Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Create new playlist"
            className="w-full max-w-sm rounded-2xl bg-[#181818] border border-white/10 p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-white">Create playlist</h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                aria-label="Close create playlist"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-[#B3B3B3] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label htmlFor="playlist-name-input" className="block text-xs font-semibold text-[#B3B3B3] mb-1.5">
                  Playlist name
                </label>
                <input
                  id="playlist-name-input"
                  type="text"
                  value={playlistName}
                  onChange={(e) => setPlaylistName(e.target.value)}
                  placeholder="e.g. Kollywood Morning Vibes"
                  autoFocus
                  required
                  className="w-full rounded-lg bg-[#282828] px-3.5 py-2.5 text-sm text-white border border-white/10 focus:outline-none focus:border-[#1DB954]"
                />
              </div>
              <div>
                <label htmlFor="playlist-desc-input" className="block text-xs font-semibold text-[#B3B3B3] mb-1.5">
                  Description (optional)
                </label>
                <input
                  id="playlist-desc-input"
                  type="text"
                  value={playlistDesc}
                  onChange={(e) => setPlaylistDesc(e.target.value)}
                  placeholder="Tamil MP3 hits for the road"
                  className="w-full rounded-lg bg-[#282828] px-3.5 py-2.5 text-sm text-white border border-white/10 focus:outline-none focus:border-[#1DB954]"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="min-h-[44px] px-4 rounded-full text-sm font-semibold text-[#B3B3B3] hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-6 rounded-full bg-[#1DB954] text-sm font-bold text-black hover:bg-[#1ED760]"
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
