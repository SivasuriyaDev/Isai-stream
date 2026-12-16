import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  Download,
  Heart,
  ListMusic,
  MoreVertical,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Trash2,
  X,
} from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore.ts';
import { formatDuration, getStreamUrl } from '../utils/format.ts';
import { ArtworkCover, useDominantColor } from './ArtworkCover.tsx';
import { TrackActionSheet } from './TrackActionSheet.tsx';

export const NowPlayingSheet: React.FC = () => {
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const queue = usePlayerStore((s) => s.queue);
  const currentIndex = usePlayerStore((s) => s.currentIndex);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const shuffle = usePlayerStore((s) => s.shuffle);
  const repeatMode = usePlayerStore((s) => s.repeatMode);
  const preferredQuality = usePlayerStore((s) => s.preferredQuality);
  const isNowPlayingOpen = usePlayerStore((s) => s.isNowPlayingOpen);
  const isQueueOpen = usePlayerStore((s) => s.isQueueOpen);
  const likedSongs = usePlayerStore((s) => s.likedSongs);

  const closeNowPlaying = usePlayerStore((s) => s.closeNowPlaying);
  const setQueueOpen = usePlayerStore((s) => s.setQueueOpen);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const playNext = usePlayerStore((s) => s.playNext);
  const playPrev = usePlayerStore((s) => s.playPrev);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
  const cycleRepeat = usePlayerStore((s) => s.cycleRepeat);
  const toggleLike = usePlayerStore((s) => s.toggleLike);
  const requestSeek = usePlayerStore((s) => s.requestSeek);
  const setPreferredQuality = usePlayerStore((s) => s.setPreferredQuality);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const removeFromQueue = usePlayerStore((s) => s.removeFromQueue);
  const reorderQueue = usePlayerStore((s) => s.reorderQueue);
  const clearUpcomingQueue = usePlayerStore((s) => s.clearUpcomingQueue);

  const [showMenu, setShowMenu] = useState(false);

  const dominantColor = useDominantColor(
    currentTrack?.coverArt,
    currentTrack?.accentColor || '#1B5E3A'
  );

  if (!currentTrack) return null;

  const isLiked = likedSongs.some((t) => t.id === currentTrack.id);
  const effectiveDuration = duration > 0 ? duration : currentTrack.durationSec || 42;
  const progressPct = Math.min(100, Math.max(0, (currentTime / effectiveDuration) * 100));

  const handleDownload = () => {
    const url = getStreamUrl(currentTrack, preferredQuality, true);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${currentTrack.title}-${preferredQuality}.mp3`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <AnimatePresence>
      {isNowPlayingOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Now Playing"
          data-testid="now-playing-sheet"
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ type: 'spring', damping: 32, stiffness: 320 }}
          style={{
            background: `linear-gradient(180deg, ${dominantColor} 0%, #161616 55%, #0D0D0D 100%)`,
          }}
          className="fixed inset-0 z-50 flex flex-col overflow-hidden"
        >
          {/* Top Header */}
          <div className="flex items-center justify-between px-4 sm:px-6 pt-4 pb-2 shrink-0">
            <button
              type="button"
              onClick={closeNowPlaying}
              aria-label="Minimize player"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-white hover:bg-white/10 transition-colors"
            >
              <ChevronDown className="w-7 h-7" />
            </button>

            <div className="text-center min-w-0 px-3">
              <p className="text-[11px] font-semibold tracking-wider text-white/75 uppercase">
                Playing Original Audio
              </p>
              <p className="text-xs font-bold text-white truncate max-w-[200px] sm:max-w-xs">
                {currentTrack.album}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowMenu(true)}
              aria-label="Track options"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-white hover:bg-white/10 transition-colors"
            >
              <MoreVertical className="w-5 h-5" />
            </button>
          </div>

          {/* Main Player Body */}
          <div className="flex-1 flex flex-col justify-between px-6 sm:px-10 py-4 max-w-xl w-full mx-auto overflow-y-auto">
            {/* Artwork */}
            <div className="flex items-center justify-center my-auto py-3">
              <ArtworkCover
                src={currentTrack.coverArt}
                alt={currentTrack.title}
                className="w-full max-w-[300px] sm:max-w-[350px] aspect-square rounded-xl shadow-[0_24px_64px_rgba(0,0,0,0.65)]"
              />
            </div>

            {/* Song Info + Controls */}
            <div className="space-y-5 pb-4">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h2 className="text-xl sm:text-2xl font-bold text-white truncate">
                    {currentTrack.title}
                  </h2>
                  <p className="text-sm sm:text-base text-[#D4D4D4] truncate mt-0.5">
                    {currentTrack.artist}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => toggleLike(currentTrack)}
                  aria-label={isLiked ? 'Remove from Liked Songs' : 'Add to Liked Songs'}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-white/10 transition-colors shrink-0"
                >
                  <Heart
                    className={`w-6 h-6 ${
                      isLiked ? 'text-[#1DB954] fill-[#1DB954]' : 'text-white'
                    }`}
                  />
                </button>
              </div>

              {/* Seek Bar */}
              <div>
                <div className="relative flex items-center h-5">
                  <div className="absolute left-0 right-0 h-1 rounded-full bg-white/25 overflow-hidden pointer-events-none">
                    <div
                      className="h-full bg-white rounded-full"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={effectiveDuration}
                    step={0.5}
                    value={Math.min(currentTime, effectiveDuration)}
                    onChange={(e) => requestSeek(Number(e.target.value))}
                    aria-label="Seek audio position"
                    className="spotify-slider relative z-10 w-full"
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-[#B3B3B3] font-mono-nums mt-1">
                  <span>{formatDuration(currentTime)}</span>
                  <span>{formatDuration(effectiveDuration)}</span>
                </div>
              </div>

              {/* Transport Controls */}
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={toggleShuffle}
                  aria-label={shuffle ? 'Disable shuffle' : 'Enable shuffle'}
                  aria-pressed={shuffle}
                  className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full transition-colors ${
                    shuffle ? 'text-[#1DB954]' : 'text-[#B3B3B3] hover:text-white'
                  }`}
                >
                  <Shuffle className="w-5 h-5" />
                </button>

                <button
                  type="button"
                  onClick={playPrev}
                  aria-label="Previous track"
                  className="min-w-[48px] min-h-[48px] flex items-center justify-center rounded-full text-white hover:bg-white/10 transition-colors"
                >
                  <SkipBack className="w-7 h-7 fill-white" />
                </button>

                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  className="w-16 h-16 rounded-full bg-white text-black flex items-center justify-center hover:scale-105 active:scale-95 transition-transform shadow-xl"
                >
                  {isPlaying ? (
                    <Pause className="w-7 h-7 fill-black" />
                  ) : (
                    <Play className="w-7 h-7 fill-black ml-1" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => playNext(false)}
                  aria-label="Next track"
                  className="min-w-[48px] min-h-[48px] flex items-center justify-center rounded-full text-white hover:bg-white/10 transition-colors"
                >
                  <SkipForward className="w-7 h-7 fill-white" />
                </button>

                <button
                  type="button"
                  onClick={cycleRepeat}
                  aria-label={`Repeat mode: ${repeatMode}`}
                  className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full transition-colors ${
                    repeatMode !== 'off' ? 'text-[#1DB954]' : 'text-[#B3B3B3] hover:text-white'
                  }`}
                >
                  {repeatMode === 'one' ? (
                    <Repeat1 className="w-5 h-5" />
                  ) : (
                    <Repeat className="w-5 h-5" />
                  )}
                </button>
              </div>

              {/* Bottom Utility Row: Quality selector, Download, Queue Drawer */}
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() =>
                    setPreferredQuality(preferredQuality === '320kbps' ? '128kbps' : '320kbps')
                  }
                  aria-label="Switch MP3 audio quality"
                  className="min-h-[40px] px-3 rounded-md bg-white/10 hover:bg-white/15 text-xs font-semibold text-white font-mono-nums transition-colors"
                >
                  MP3 · {preferredQuality}
                </button>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handleDownload}
                    aria-label="Download current MP3"
                    className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-[#B3B3B3] hover:text-white hover:bg-white/10 transition-colors"
                  >
                    <Download className="w-5 h-5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setQueueOpen(!isQueueOpen)}
                    aria-label="Open playback queue"
                    aria-expanded={isQueueOpen}
                    className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full transition-colors ${
                      isQueueOpen
                        ? 'text-[#1DB954] bg-white/10'
                        : 'text-[#B3B3B3] hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <ListMusic className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Queue Drawer Overlay */}
          <AnimatePresence>
            {isQueueOpen && (
              <motion.div
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={{ type: 'spring', damping: 30, stiffness: 320 }}
                className="absolute inset-x-0 bottom-0 top-16 z-20 bg-[#121212] rounded-t-3xl border-t border-white/10 flex flex-col"
              >
                <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
                  <div>
                    <h3 className="text-base font-bold text-white">Playback Queue</h3>
                    <p className="text-xs text-[#B3B3B3] font-mono-nums">
                      {queue.length} {queue.length === 1 ? 'track' : 'tracks'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {queue.length > 1 && (
                      <button
                        type="button"
                        onClick={clearUpcomingQueue}
                        className="text-xs font-semibold text-[#B3B3B3] hover:text-white px-2.5 py-1.5"
                      >
                        Clear upcoming
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setQueueOpen(false)}
                      aria-label="Close queue"
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-[#B3B3B3] hover:text-white"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
                  {queue.map((item, idx) => {
                    const active = idx === currentIndex;
                    return (
                      <div
                        key={`${item.id}-${idx}`}
                        className={`flex items-center gap-2 p-2 rounded-lg ${
                          active ? 'bg-white/10' : 'hover:bg-white/[0.05]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => playTrack(item, queue, idx)}
                          className="flex-1 min-w-0 flex items-center gap-3 text-left"
                        >
                          <ArtworkCover
                            src={item.coverArt}
                            alt={item.title}
                            className="w-11 h-11 rounded shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-sm font-medium truncate ${
                                active ? 'text-[#1DB954]' : 'text-white'
                              }`}
                            >
                              {item.title}
                            </p>
                            <p className="text-xs text-[#B3B3B3] truncate">{item.artist}</p>
                          </div>
                        </button>

                        <div className="flex items-center shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => reorderQueue(idx, idx - 1)}
                            aria-label={`Move ${item.title} up in queue`}
                            className="min-w-[36px] min-h-[40px] flex items-center justify-center text-[#B3B3B3] hover:text-white disabled:opacity-25"
                          >
                            <ArrowUp className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === queue.length - 1}
                            onClick={() => reorderQueue(idx, idx + 1)}
                            aria-label={`Move ${item.title} down in queue`}
                            className="min-w-[36px] min-h-[40px] flex items-center justify-center text-[#B3B3B3] hover:text-white disabled:opacity-25"
                          >
                            <ArrowDown className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeFromQueue(idx)}
                            aria-label={`Remove ${item.title} from queue`}
                            className="min-w-[36px] min-h-[40px] flex items-center justify-center text-[#B3B3B3] hover:text-rose-400"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {showMenu && (
            <TrackActionSheet
              track={currentTrack}
              onClose={() => setShowMenu(false)}
            />
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
