import React from 'react';
import { ArrowDown, ArrowUp, Heart, MoreVertical } from 'lucide-react';
import type { Track } from '../../lib/types.ts';
import { usePlayerStore } from '../store/usePlayerStore.ts';
import { formatDuration } from '../utils/format.ts';
import { ArtworkCover } from './ArtworkCover.tsx';
import { EqualizerBars } from './EqualizerBars.tsx';

interface TrackRowProps {
  track: Track;
  index: number;
  showArtwork?: boolean;
  onPlay: () => void;
  onOpenMenu: () => void;
  canReorder?: boolean;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  isFirst?: boolean;
  isLast?: boolean;
}

export const TrackRow: React.FC<TrackRowProps> = ({
  track,
  index,
  showArtwork = true,
  onPlay,
  onOpenMenu,
  canReorder = false,
  onMoveUp,
  onMoveDown,
  isFirst = false,
  isLast = false,
}) => {
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const likedSongs = usePlayerStore((s) => s.likedSongs);
  const toggleLike = usePlayerStore((s) => s.toggleLike);

  const isActive = currentTrack?.id === track.id;
  const isLiked = likedSongs.some((t) => t.id === track.id);

  return (
    <div
      data-testid="track-row"
      className="group flex items-center gap-2 px-3 sm:px-4 py-1.5 rounded-lg hover:bg-white/[0.06] active:bg-white/10 transition-colors"
    >
      <button
        type="button"
        onClick={onPlay}
        className="flex-1 min-w-0 min-h-[48px] flex items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-[#1DB954] rounded-md"
      >
        {showArtwork ? (
          <ArtworkCover
            src={track.coverArt}
            alt={track.title}
            className="w-12 h-12 rounded-[4px] shrink-0"
          />
        ) : (
          <div className="w-7 text-center shrink-0 flex items-center justify-center">
            {isActive ? (
              <EqualizerBars active={isPlaying} />
            ) : (
              <span className="text-sm text-[#B3B3B3] font-mono-nums">{index + 1}</span>
            )}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            {showArtwork && isActive && <EqualizerBars active={isPlaying} />}
            <span
              className={`text-[15px] font-medium truncate ${
                isActive ? 'text-[#1DB954]' : 'text-white'
              }`}
            >
              {track.title}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-[13px] text-[#B3B3B3] truncate mt-0.5">
            <span className="truncate">{track.artist}</span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className="hidden sm:inline font-mono-nums text-xs shrink-0">
              {track.quality}
            </span>
          </div>
        </div>
      </button>

      <div className="flex items-center gap-0.5 shrink-0">
        {canReorder && (
          <>
            <button
              type="button"
              disabled={isFirst}
              onClick={onMoveUp}
              aria-label={`Move ${track.title} up`}
              className="min-w-[36px] min-h-[44px] flex items-center justify-center text-[#B3B3B3] hover:text-white disabled:opacity-25"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={isLast}
              onClick={onMoveDown}
              aria-label={`Move ${track.title} down`}
              className="min-w-[36px] min-h-[44px] flex items-center justify-center text-[#B3B3B3] hover:text-white disabled:opacity-25"
            >
              <ArrowDown className="w-4 h-4" />
            </button>
          </>
        )}

        <span className="hidden md:inline text-xs text-[#B3B3B3] font-mono-nums mr-2">
          {formatDuration(track.durationSec)}
        </span>

        <button
          type="button"
          onClick={() => toggleLike(track)}
          aria-label={isLiked ? `Unlike ${track.title}` : `Like ${track.title}`}
          className="hidden sm:flex min-w-[44px] min-h-[44px] items-center justify-center rounded-full text-[#B3B3B3] hover:text-white transition-colors"
        >
          <Heart
            className={`w-4 h-4 ${isLiked ? 'text-[#1DB954] fill-[#1DB954]' : ''}`}
          />
        </button>

        <button
          type="button"
          onClick={onOpenMenu}
          aria-label={`More options for ${track.title}`}
          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-[#B3B3B3] hover:text-white hover:bg-white/10 transition-colors"
        >
          <MoreVertical className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};
