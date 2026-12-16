import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type {
  AudioQuality,
  AudioSourceMode,
  RepeatMode,
  Track,
  UserPlaylist,
} from '../../lib/types.ts';
import { computeNextIndex, computePrevIndex, reorderList } from '../utils/playerLogic.ts';

interface PlayerState {
  // Active playback state
  currentTrack: Track | null;
  queue: Track[];
  currentIndex: number;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  shuffle: boolean;
  repeatMode: RepeatMode;
  preferredQuality: AudioQuality;
  seekRequestSec: number | null;

  // UI overlays
  isNowPlayingOpen: boolean;
  isQueueOpen: boolean;

  // Persisted user library
  likedSongs: Track[];
  recentlyPlayed: Track[];
  playlists: UserPlaylist[];
  mirrorUrl: string;
  sourceMode: AudioSourceMode;

  // Actions
  playTrack: (track: Track, newQueue?: Track[], startIndex?: number) => void;
  setIsPlaying: (playing: boolean) => void;
  togglePlay: () => void;
  setCurrentTime: (time: number) => void;
  setDuration: (duration: number) => void;
  requestSeek: (seconds: number) => void;
  clearSeekRequest: () => void;
  playNext: (autoAdvance?: boolean) => void;
  playPrev: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  setPreferredQuality: (quality: AudioQuality) => void;

  // Queue management
  addToQueue: (track: Track) => void;
  removeFromQueue: (index: number) => void;
  reorderQueue: (fromIndex: number, toIndex: number) => void;
  clearUpcomingQueue: () => void;

  // Overlays
  openNowPlaying: () => void;
  closeNowPlaying: () => void;
  setQueueOpen: (open: boolean) => void;

  // Library persistence
  toggleLike: (track: Track) => void;
  isLiked: (trackId: string) => boolean;
  createPlaylist: (name: string, description?: string) => UserPlaylist;
  saveCollectionAsPlaylist: (
    name: string,
    description: string,
    tracks: Track[],
    coverArt?: string,
    accentColor?: string
  ) => UserPlaylist;
  renamePlaylist: (id: string, name: string) => void;
  deletePlaylist: (id: string) => void;
  addTrackToPlaylist: (playlistId: string, track: Track) => void;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => void;
  reorderPlaylistTracks: (playlistId: string, fromIndex: number, toIndex: number) => void;
  setMirrorUrlState: (url: string) => void;
  setSourceModeState: (mode: AudioSourceMode) => void;
}

function recordRecent(list: Track[], track: Track): Track[] {
  const filtered = list.filter((t) => t.id !== track.id);
  return [track, ...filtered].slice(0, 20);
}

export const usePlayerStore = create<PlayerState>()(
  persist(
    (set, get) => ({
      currentTrack: null,
      queue: [],
      currentIndex: -1,
      isPlaying: false,
      currentTime: 0,
      duration: 0,
      shuffle: false,
      repeatMode: 'off',
      preferredQuality: '320kbps',
      seekRequestSec: null,

      isNowPlayingOpen: false,
      isQueueOpen: false,

      likedSongs: [],
      recentlyPlayed: [],
      playlists: [
        {
          id: 'pl-tamil-night-drive',
          name: 'Chennai Night Drive',
          description: 'My personal Tamil late-night MP3 favorites',
          createdAt: Date.now(),
          accentColor: '#1E3A5F',
          tracks: [],
        },
      ],
      mirrorUrl: 'https://isaimini.mobail',
      sourceMode: 'auto',

      playTrack: (track, newQueue, startIndex) => {
        const state = get();
        let nextQueue = state.queue;
        let nextIndex = state.currentIndex;

        if (newQueue && newQueue.length > 0) {
          nextQueue = newQueue;
          nextIndex =
            typeof startIndex === 'number'
              ? startIndex
              : newQueue.findIndex((t) => t.id === track.id);
          if (nextIndex === -1) {
            nextQueue = [track, ...newQueue];
            nextIndex = 0;
          }
        } else {
          const existingIdx = state.queue.findIndex((t) => t.id === track.id);
          if (existingIdx >= 0) {
            nextIndex = existingIdx;
          } else {
            nextQueue = [track, ...state.queue];
            nextIndex = 0;
          }
        }

        set({
          currentTrack: track,
          queue: nextQueue,
          currentIndex: nextIndex,
          isPlaying: true,
          currentTime: 0,
          duration: track.durationSec || 0,
          recentlyPlayed: recordRecent(state.recentlyPlayed, track),
        });
      },

      setIsPlaying: (playing) => set({ isPlaying: playing }),

      togglePlay: () => {
        const { currentTrack, isPlaying } = get();
        if (!currentTrack) return;
        set({ isPlaying: !isPlaying });
      },

      setCurrentTime: (currentTime) => set({ currentTime }),
      setDuration: (duration) => set({ duration }),
      requestSeek: (seconds) => set({ seekRequestSec: seconds, currentTime: seconds }),
      clearSeekRequest: () => set({ seekRequestSec: null }),

      playNext: (autoAdvance = false) => {
        const { queue, currentIndex, repeatMode, shuffle, recentlyPlayed } = get();
        if (queue.length === 0) return;

        // If user manually taps Next during repeat-one, advance normally
        const effectiveRepeat = !autoAdvance && repeatMode === 'one' ? 'all' : repeatMode;
        const nextIdx = computeNextIndex(currentIndex, queue.length, effectiveRepeat, shuffle);

        if (nextIdx === -1) {
          set({ isPlaying: false, currentTime: 0 });
          return;
        }

        const nextTrack = queue[nextIdx];
        set({
          currentTrack: nextTrack,
          currentIndex: nextIdx,
          isPlaying: true,
          currentTime: 0,
          duration: nextTrack.durationSec || 0,
          seekRequestSec: effectiveRepeat === 'one' && autoAdvance ? 0 : null,
          recentlyPlayed: recordRecent(recentlyPlayed, nextTrack),
        });
      },

      playPrev: () => {
        const { queue, currentIndex, currentTime, repeatMode, recentlyPlayed } = get();
        if (queue.length === 0) return;

        if (currentTime > 3) {
          set({ seekRequestSec: 0, currentTime: 0 });
          return;
        }

        const prevIdx = computePrevIndex(currentIndex, queue.length, repeatMode);
        if (prevIdx === -1) return;
        const prevTrack = queue[prevIdx];
        set({
          currentTrack: prevTrack,
          currentIndex: prevIdx,
          isPlaying: true,
          currentTime: 0,
          duration: prevTrack.durationSec || 0,
          recentlyPlayed: recordRecent(recentlyPlayed, prevTrack),
        });
      },

      toggleShuffle: () => set((s) => ({ shuffle: !s.shuffle })),

      cycleRepeat: () =>
        set((s) => ({
          repeatMode:
            s.repeatMode === 'off' ? 'all' : s.repeatMode === 'all' ? 'one' : 'off',
        })),

      setPreferredQuality: (preferredQuality) => set({ preferredQuality }),

      addToQueue: (track) =>
        set((s) => {
          if (!s.currentTrack) {
            return {
              currentTrack: track,
              queue: [track],
              currentIndex: 0,
              isPlaying: true,
              recentlyPlayed: recordRecent(s.recentlyPlayed, track),
            };
          }
          return { queue: [...s.queue, track] };
        }),

      removeFromQueue: (index) =>
        set((s) => {
          if (index < 0 || index >= s.queue.length) return s;
          const nextQueue = s.queue.filter((_, i) => i !== index);
          if (nextQueue.length === 0) {
            return { queue: [], currentIndex: -1, currentTrack: null, isPlaying: false };
          }
          let nextIdx = s.currentIndex;
          if (index < s.currentIndex) {
            nextIdx = s.currentIndex - 1;
          } else if (index === s.currentIndex) {
            nextIdx = Math.min(s.currentIndex, nextQueue.length - 1);
          }
          return {
            queue: nextQueue,
            currentIndex: nextIdx,
            currentTrack: nextQueue[nextIdx] || null,
          };
        }),

      reorderQueue: (fromIndex, toIndex) =>
        set((s) => {
          const activeId = s.currentTrack?.id;
          const nextQueue = reorderList(s.queue, fromIndex, toIndex);
          const nextIndex = activeId ? nextQueue.findIndex((t) => t.id === activeId) : s.currentIndex;
          return { queue: nextQueue, currentIndex: nextIndex };
        }),

      clearUpcomingQueue: () =>
        set((s) => {
          if (!s.currentTrack) return { queue: [], currentIndex: -1 };
          return { queue: [s.currentTrack], currentIndex: 0 };
        }),

      openNowPlaying: () => set({ isNowPlayingOpen: true }),
      closeNowPlaying: () => set({ isNowPlayingOpen: false, isQueueOpen: false }),
      setQueueOpen: (isQueueOpen) => set({ isQueueOpen }),

      toggleLike: (track) =>
        set((s) => {
          const exists = s.likedSongs.some((t) => t.id === track.id);
          return {
            likedSongs: exists
              ? s.likedSongs.filter((t) => t.id !== track.id)
              : [track, ...s.likedSongs],
          };
        }),

      isLiked: (trackId) => get().likedSongs.some((t) => t.id === trackId),

      createPlaylist: (name, description = 'Personal Tamil MP3 playlist') => {
        const cleanName = name.trim() || 'Untitled Playlist';
        const pl: UserPlaylist = {
          id: `pl-${Date.now().toString(36)}`,
          name: cleanName,
          description,
          createdAt: Date.now(),
          accentColor: '#1B5E3A',
          tracks: [],
        };
        set((s) => ({ playlists: [pl, ...s.playlists] }));
        return pl;
      },

      saveCollectionAsPlaylist: (name, description, tracks, coverArt, accentColor) => {
        const cleanName = name.trim() || 'Saved Tamil Playlist';
        const existing = get().playlists.find(
          (p) => p.name.toLowerCase() === cleanName.toLowerCase()
        );
        if (existing) return existing;

        const pl: UserPlaylist = {
          id: `pl-${Date.now().toString(36)}`,
          name: cleanName,
          description,
          createdAt: Date.now(),
          coverArt: coverArt || tracks[0]?.coverArt,
          accentColor: accentColor || '#1B5E3A',
          tracks: [...tracks],
        };
        set((s) => ({ playlists: [pl, ...s.playlists] }));
        return pl;
      },

      renamePlaylist: (id, name) =>
        set((s) => ({
          playlists: s.playlists.map((p) =>
            p.id === id ? { ...p, name: name.trim() || p.name } : p
          ),
        })),

      deletePlaylist: (id) =>
        set((s) => ({
          playlists: s.playlists.filter((p) => p.id !== id),
        })),

      addTrackToPlaylist: (playlistId, track) =>
        set((s) => ({
          playlists: s.playlists.map((p) => {
            if (p.id !== playlistId) return p;
            if (p.tracks.some((t) => t.id === track.id)) return p;
            return {
              ...p,
              coverArt: p.coverArt || track.coverArt,
              accentColor: p.accentColor || track.accentColor,
              tracks: [...p.tracks, track],
            };
          }),
        })),

      removeTrackFromPlaylist: (playlistId, trackId) =>
        set((s) => ({
          playlists: s.playlists.map((p) =>
            p.id === playlistId
              ? { ...p, tracks: p.tracks.filter((t) => t.id !== trackId) }
              : p
          ),
        })),

      reorderPlaylistTracks: (playlistId, fromIndex, toIndex) =>
        set((s) => ({
          playlists: s.playlists.map((p) =>
            p.id === playlistId
              ? { ...p, tracks: reorderList(p.tracks, fromIndex, toIndex) }
              : p
          ),
        })),

      setMirrorUrlState: (mirrorUrl) => set({ mirrorUrl }),
      setSourceModeState: (sourceMode) => set({ sourceMode }),
    }),
    {
      name: 'isaistream-storage-v1',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        likedSongs: state.likedSongs,
        recentlyPlayed: state.recentlyPlayed,
        playlists: state.playlists,
        preferredQuality: state.preferredQuality,
        mirrorUrl: state.mirrorUrl,
        sourceMode: state.sourceMode,
      }),
    }
  )
);
