import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Download,
  Heart,
  ListPlus,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type { Track } from '../../lib/types.ts';
import { usePlayerStore } from '../store/usePlayerStore.ts';
import { getStreamUrl } from '../utils/format.ts';
import { ArtworkCover } from './ArtworkCover.tsx';

interface TrackActionSheetProps {
  track: Track | null;
  onClose: () => void;
  playlistContextId?: string;
}

export const TrackActionSheet: React.FC<TrackActionSheetProps> = ({
  track,
  onClose,
  playlistContextId,
}) => {
  const likedSongs = usePlayerStore((s) => s.likedSongs);
  const playlists = usePlayerStore((s) => s.playlists);
  const toggleLike = usePlayerStore((s) => s.toggleLike);
  const addToQueue = usePlayerStore((s) => s.addToQueue);
  const addTrackToPlaylist = usePlayerStore((s) => s.addTrackToPlaylist);
  const removeTrackFromPlaylist = usePlayerStore((s) => s.removeTrackFromPlaylist);
  const createPlaylist = usePlayerStore((s) => s.createPlaylist);

  const [showPlaylistPicker, setShowPlaylistPicker] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!track) return null;

  const isLiked = likedSongs.some((t) => t.id === track.id);

  const showToast = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => {
      setFeedback(null);
      onClose();
    }, 650);
  };

  const handleDownload = (quality: '320kbps' | '128kbps') => {
    const url = getStreamUrl(track, quality, true);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${track.title}-${quality}.mp3`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    showToast(`Downloading ${quality}`);
  };

  const handleCreateAndAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlaylistName.trim()) return;
    const created = createPlaylist(newPlaylistName.trim());
    addTrackToPlaylist(created.id, track);
    setNewPlaylistName('');
    showToast(`Added to ${created.name}`);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/70 backdrop-blur-sm"
        />
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={`Options for ${track.title}`}
          initial={{ y: '100%', opacity: 0.5 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: '100%', opacity: 0 }}
          transition={{ type: 'spring', damping: 28, stiffness: 320 }}
          className="relative z-10 w-full sm:max-w-md bg-[#181818] rounded-t-3xl sm:rounded-2xl border border-white/10 p-5 pb-8 sm:pb-5 shadow-2xl"
        >
          <div className="w-10 h-1 bg-white/20 rounded-full mx-auto mb-4 sm:hidden" />

          <div className="flex items-center gap-3.5 pb-4 border-b border-white/10">
            <ArtworkCover
              src={track.coverArt}
              alt={track.title}
              className="w-12 h-12 rounded-md shrink-0"
            />
            <div className="min-w-0 flex-1">
              <p className="text-base font-semibold text-white truncate">{track.title}</p>
              <p className="text-sm text-[#B3B3B3] truncate">{track.artist}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close track menu"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-[#B3B3B3] hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {feedback ? (
            <div className="py-10 flex flex-col items-center justify-center gap-2 text-[#1DB954]">
              <Check className="w-8 h-8" />
              <p className="text-sm font-semibold text-white">{feedback}</p>
            </div>
          ) : showPlaylistPicker ? (
            <div className="pt-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">Add to Playlist</h3>
                <button
                  type="button"
                  onClick={() => setShowPlaylistPicker(false)}
                  className="text-xs text-[#B3B3B3] hover:text-white py-1 px-2"
                >
                  Back
                </button>
              </div>
              <form onSubmit={handleCreateAndAdd} className="flex gap-2">
                <input
                  type="text"
                  value={newPlaylistName}
                  onChange={(e) => setNewPlaylistName(e.target.value)}
                  placeholder="New playlist name..."
                  aria-label="New playlist name"
                  className="flex-1 bg-[#282828] text-white text-sm rounded-lg px-3 py-2.5 border border-white/10 focus:outline-none focus:border-[#1DB954]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#1DB954] text-black font-semibold text-sm rounded-lg hover:bg-[#1ED760] transition-colors shrink-0 flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" />
                  Create
                </button>
              </form>
              <div className="max-h-56 overflow-y-auto space-y-1">
                {playlists.map((pl) => {
                  const alreadyIn = pl.tracks.some((t) => t.id === track.id);
                  return (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => {
                        addTrackToPlaylist(pl.id, track);
                        showToast(`Added to ${pl.name}`);
                      }}
                      className="w-full min-h-[48px] flex items-center justify-between px-3 py-2 rounded-lg hover:bg-white/10 text-left transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white truncate">{pl.name}</p>
                        <p className="text-xs text-[#B3B3B3]">{pl.tracks.length} songs</p>
                      </div>
                      {alreadyIn && <Check className="w-4 h-4 text-[#1DB954] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="pt-2 space-y-1">
              <button
                type="button"
                onClick={() => {
                  toggleLike(track);
                  showToast(isLiked ? 'Removed from Liked Songs' : 'Added to Liked Songs');
                }}
                className="w-full min-h-[48px] flex items-center gap-3.5 px-3 py-2.5 rounded-lg hover:bg-white/10 text-left transition-colors"
              >
                <Heart
                  className={`w-5 h-5 ${isLiked ? 'text-[#1DB954] fill-[#1DB954]' : 'text-[#B3B3B3]'}`}
                />
                <span className="text-sm font-medium text-white">
                  {isLiked ? 'Remove from Liked Songs' : 'Like Song'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  addToQueue(track);
                  showToast('Added to queue');
                }}
                className="w-full min-h-[48px] flex items-center gap-3.5 px-3 py-2.5 rounded-lg hover:bg-white/10 text-left transition-colors"
              >
                <ListPlus className="w-5 h-5 text-[#B3B3B3]" />
                <span className="text-sm font-medium text-white">Add to Queue</span>
              </button>

              <button
                type="button"
                onClick={() => setShowPlaylistPicker(true)}
                className="w-full min-h-[48px] flex items-center gap-3.5 px-3 py-2.5 rounded-lg hover:bg-white/10 text-left transition-colors"
              >
                <Plus className="w-5 h-5 text-[#B3B3B3]" />
                <span className="text-sm font-medium text-white">Add to Playlist</span>
              </button>

              {playlistContextId && (
                <button
                  type="button"
                  onClick={() => {
                    removeTrackFromPlaylist(playlistContextId, track.id);
                    showToast('Removed from playlist');
                  }}
                  className="w-full min-h-[48px] flex items-center gap-3.5 px-3 py-2.5 rounded-lg hover:bg-white/10 text-left transition-colors"
                >
                  <Trash2 className="w-5 h-5 text-rose-400" />
                  <span className="text-sm font-medium text-rose-300">Remove from this playlist</span>
                </button>
              )}

              <div className="pt-2 mt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => handleDownload('320kbps')}
                  className="w-full min-h-[48px] flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-white/10 text-left transition-colors"
                >
                  <span className="flex items-center gap-3.5">
                    <Download className="w-5 h-5 text-[#1DB954]" />
                    <span className="text-sm font-medium text-white">Download MP3 (320kbps)</span>
                  </span>
                  <span className="text-xs text-[#B3B3B3] font-mono-nums">HQ</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownload('128kbps')}
                  className="w-full min-h-[48px] flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-white/10 text-left transition-colors"
                >
                  <span className="flex items-center gap-3.5">
                    <Download className="w-5 h-5 text-[#B3B3B3]" />
                    <span className="text-sm font-medium text-white">Download MP3 (128kbps)</span>
                  </span>
                  <span className="text-xs text-[#B3B3B3] font-mono-nums">Saver</span>
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
