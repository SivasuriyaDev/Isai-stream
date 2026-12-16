import React from 'react';
import { Play, Settings2 } from 'lucide-react';
import type { Collection, HomeData, Track } from '../../lib/types.ts';
import { usePlayerStore } from '../store/usePlayerStore.ts';
import { getGreeting } from '../utils/format.ts';
import { ArtworkCover } from './ArtworkCover.tsx';
import { PWAInstallButton } from './PWAInstallButton.tsx';

interface HomeViewProps {
  homeData: HomeData | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onOpenCollection: (collection: Collection) => void;
  onOpenLikedSongs: () => void;
  onOpenRecentlyPlayed: () => void;
  onOpenSettings: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  homeData,
  loading,
  error,
  onRetry,
  onOpenCollection,
  onOpenLikedSongs,
  onOpenRecentlyPlayed,
  onOpenSettings,
}) => {
  const recentlyPlayed = usePlayerStore((s) => s.recentlyPlayed);
  const likedSongs = usePlayerStore((s) => s.likedSongs);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const greeting = getGreeting();

  // 6 Spotify-style compact tiles in 2-column grid (3 cols on lg desktop)
  const quickTiles: Array<{
    id: string;
    title: string;
    coverArt: string;
    onClick: () => void;
  }> = [
    {
      id: 'tile-liked',
      title: 'Liked Songs',
      coverArt: 'svg:liked',
      onClick: onOpenLikedSongs,
    },
    {
      id: 'tile-recent',
      title: 'Recently Played',
      coverArt: 'svg:recent',
      onClick: onOpenRecentlyPlayed,
    },
    ...(homeData?.quickAccess || []).slice(0, 4).map((col) => ({
      id: col.id,
      title: col.title,
      coverArt: col.coverArt,
      onClick: () => onOpenCollection(col),
    })),
  ];

  const handlePlayRecentTrack = (track: Track, index: number) => {
    playTrack(track, recentlyPlayed, index);
  };

  return (
    <div className="pb-36 md:pb-24">
      {/* Subtle Spotify-style top ambient gradient */}
      <div className="bg-gradient-to-b from-[#1DB954]/20 via-[#121212]/70 to-[#121212] px-4 sm:px-6 pt-5 pb-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              {greeting}
            </h1>
            <p className="text-xs text-[#B3B3B3] mt-0.5">
              IsaiStream · {likedSongs.length} liked ·{' '}
              {homeData?.source === 'live'
                ? 'Isaimini Live'
                : homeData?.source === 'itunes'
                ? 'iTunes Previews'
                : 'Original Tamil Audio'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton />
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Configure Isaimini mirror source"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-[#B3B3B3] hover:text-white hover:bg-white/10 transition-colors"
            >
              <Settings2 className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 6 Quick-Access Compact Tiles (2 columns on mobile, 3 on desktop) */}
        {loading && !homeData ? (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 mt-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-14 rounded-md bg-[#242424] animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 mt-5">
            {quickTiles.map((tile) => (
              <button
                key={tile.id}
                type="button"
                onClick={tile.onClick}
                className="group h-14 flex items-center gap-3 bg-[#262626]/90 hover:bg-[#333333] active:bg-[#3E3E3E] rounded-[6px] overflow-hidden text-left transition-colors focus-visible:outline-2 focus-visible:outline-[#1DB954]"
              >
                <ArtworkCover
                  src={tile.coverArt}
                  alt={tile.title}
                  className="w-14 h-14 shrink-0"
                />
                <span className="text-[13px] sm:text-sm font-semibold text-white line-clamp-2 pr-2 leading-tight">
                  {tile.title}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {error && !homeData && (
        <div className="mx-4 sm:mx-6 my-4 p-4 rounded-xl bg-[#181818] border border-white/10 flex items-center justify-between gap-4">
          <p className="text-sm text-[#B3B3B3]">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="px-4 py-2 rounded-full bg-[#1DB954] text-black text-xs font-bold shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* Carousels */}
      <div className="space-y-7 mt-3">
        {homeData?.sections.map((section) => (
          <section key={section.id} aria-labelledby={`heading-${section.id}`}>
            <div className="px-4 sm:px-6 mb-3 flex items-baseline justify-between">
              <h2
                id={`heading-${section.id}`}
                className="text-lg sm:text-xl font-bold tracking-tight text-white"
              >
                {section.title}
              </h2>
            </div>

            <div className="flex gap-3.5 overflow-x-auto no-scrollbar px-4 sm:px-6 snap-x md:grid md:grid-cols-4 lg:grid-cols-5 md:overflow-visible">
              {section.items.map((col) => (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => onOpenCollection(col)}
                  className="group w-[148px] sm:w-[164px] md:w-auto shrink-0 snap-start text-left rounded-lg md:p-3 md:bg-[#181818]/80 md:hover:bg-[#242424] transition-colors focus-visible:outline-2 focus-visible:outline-[#1DB954]"
                >
                  <div className="relative aspect-square w-full rounded-[6px] overflow-hidden bg-[#282828] shadow-lg">
                    <ArtworkCover
                      src={col.coverArt}
                      alt={col.title}
                      className="w-full h-full group-hover:scale-[1.03] transition-transform duration-300"
                    />
                    <span
                      aria-hidden="true"
                      className="hidden md:flex absolute bottom-2 right-2 w-10 h-10 rounded-full bg-[#1DB954] text-black items-center justify-center shadow-xl opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all"
                    >
                      <Play className="w-5 h-5 fill-black ml-0.5" />
                    </span>
                  </div>
                  <p className="mt-2.5 text-sm font-semibold text-white truncate">
                    {col.title}
                  </p>
                  <p className="text-xs text-[#B3B3B3] line-clamp-2 mt-0.5 leading-snug">
                    {col.subtitle}
                  </p>
                </button>
              ))}
            </div>
          </section>
        ))}

        {/* Recently Played Carousel */}
        {recentlyPlayed.length > 0 && (
          <section aria-labelledby="heading-recently-played">
            <div className="px-4 sm:px-6 mb-3 flex items-baseline justify-between">
              <h2
                id="heading-recently-played"
                className="text-lg sm:text-xl font-bold tracking-tight text-white"
              >
                Recently Played
              </h2>
              <button
                type="button"
                onClick={onOpenRecentlyPlayed}
                className="text-xs font-semibold text-[#B3B3B3] hover:text-white"
              >
                See all
              </button>
            </div>
            <div className="flex gap-3.5 overflow-x-auto no-scrollbar px-4 sm:px-6 snap-x md:grid md:grid-cols-4 lg:grid-cols-5 md:overflow-visible">
              {recentlyPlayed.slice(0, 10).map((track, idx) => (
                <button
                  key={`${track.id}-${idx}`}
                  type="button"
                  onClick={() => handlePlayRecentTrack(track, idx)}
                  className="group w-[140px] md:w-auto shrink-0 snap-start text-left rounded-lg md:p-3 md:bg-[#181818]/80 md:hover:bg-[#242424] transition-colors"
                >
                  <div className="aspect-square w-full rounded-[6px] overflow-hidden bg-[#282828] shadow-md">
                    <ArtworkCover
                      src={track.coverArt}
                      alt={track.title}
                      className="w-full h-full"
                    />
                  </div>
                  <p className="mt-2 text-sm font-semibold text-white truncate">
                    {track.title}
                  </p>
                  <p className="text-xs text-[#B3B3B3] truncate mt-0.5">{track.artist}</p>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
