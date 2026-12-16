import React from 'react';
import { Heart, Pause, Play } from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore.ts';
import { ArtworkCover } from './ArtworkCover.tsx';

export const MiniPlayer: React.FC = () => {
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const likedSongs = usePlayerStore((s) => s.likedSongs);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const toggleLike = usePlayerStore((s) => s.toggleLike);
  const openNowPlaying = usePlayerStore((s) => s.openNowPlaying);

  if (!currentTrack) return null;

  const isLiked = likedSongs.some((t) => t.id === currentTrack.id);
  const safeDuration = duration > 0 ? duration : currentTrack.durationSec || 1;
  const progressPct = Math.min(100, Math.max(0, (currentTime / safeDuration) * 100));

  return (
    <div
      data-testid="mini-player"
      style={{
        backgroundColor: currentTrack.accentColor || '#262626',
      }}
      className="fixed bottom-[60px] left-2 right-2 md:left-[252px] md:right-4 md:bottom-3 z-30 h-14 rounded-lg shadow-[0_8px_24px_rgba(0,0,0,0.65)] overflow-hidden border border-white/10"
    >
      {/* Subtle dark gradient scrim for guaranteed 4.5:1 contrast */}
      <div className="absolute inset-0 bg-gradient-to-r from-black/45 via-black/55 to-black/65 pointer-events-none" />

      <div className="relative z-10 h-full flex items-center justify-between px-2.5 gap-2">
        <button
          type="button"
          onClick={openNowPlaying}
          aria-label={`Open Now Playing for ${currentTrack.title}`}
          className="flex-1 min-w-0 h-full flex items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-[#1DB954]"
        >
          <ArtworkCover
            src={currentTrack.coverArt}
            alt={currentTrack.title}
            className="w-10 h-10 rounded-[4px] shrink-0 shadow-sm"
          />
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold text-white truncate leading-tight">
              {currentTrack.title}
            </p>
            <p className="text-[11px] text-[#D4D4D4] truncate leading-tight mt-0.5">
              {currentTrack.artist}
            </p>
          </div>
        </button>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => toggleLike(currentTrack)}
            aria-label={isLiked ? `Unlike ${currentTrack.title}` : `Like ${currentTrack.title}`}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-white hover:bg-white/10 transition-colors"
          >
            <Heart
              className={`w-5 h-5 ${isLiked ? 'text-[#1DB954] fill-[#1DB954]' : 'text-white'}`}
            />
          </button>

          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-white hover:bg-white/10 transition-colors"
          >
            {isPlaying ? (
              <Pause className="w-5 h-5 fill-white" />
            ) : (
              <Play className="w-5 h-5 fill-white ml-0.5" />
            )}
          </button>
        </div>
      </div>

      {/* Thin 2px progress bar along the bottom edge */}
      <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-white/20">
        <div
          className="h-full bg-white transition-[width] duration-150"
          style={{ width: `${progressPct}%` }}
        />
      </div>
    </div>
  );
};
