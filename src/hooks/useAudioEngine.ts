import { useEffect, useRef } from 'react';
import { usePlayerStore } from '../store/usePlayerStore.ts';
import { getStreamUrl } from '../utils/format.ts';

export function useAudioEngine() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const preferredQuality = usePlayerStore((s) => s.preferredQuality);
  const seekRequestSec = usePlayerStore((s) => s.seekRequestSec);

  const setIsPlaying = usePlayerStore((s) => s.setIsPlaying);
  const setCurrentTime = usePlayerStore((s) => s.setCurrentTime);
  const setDuration = usePlayerStore((s) => s.setDuration);
  const clearSeekRequest = usePlayerStore((s) => s.clearSeekRequest);
  const playNext = usePlayerStore((s) => s.playNext);
  const playPrev = usePlayerStore((s) => s.playPrev);

  const loadedKeyRef = useRef<string>('');

  // Create persistent audio element once
  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'metadata';
    audioRef.current = audio;

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime || 0);
    };

    const handleLoadedMetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    };

    const handleEnded = () => {
      playNext(true);
    };

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);

    return () => {
      audio.pause();
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audioRef.current = null;
    };
  }, [playNext, setCurrentTime, setDuration, setIsPlaying]);

  // Load new track when track or quality changes
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;

    const trackKey = `${currentTrack.id}:${preferredQuality}`;
    if (loadedKeyRef.current !== trackKey) {
      loadedKeyRef.current = trackKey;
      audio.src = getStreamUrl(currentTrack, preferredQuality, false);
      audio.load();
    }

    if (isPlaying) {
      audio.play().catch(() => {
        // Browser autoplay policy fallback: keep UI consistent if user hasn't interacted
      });
    } else {
      audio.pause();
    }
  }, [currentTrack, isPlaying, preferredQuality]);

  // Handle explicit seek requests
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || seekRequestSec === null) return;
    if (Number.isFinite(seekRequestSec)) {
      audio.currentTime = Math.max(0, seekRequestSec);
      if (usePlayerStore.getState().isPlaying) {
        audio.play().catch(() => {});
      }
    }
    clearSeekRequest();
  }, [seekRequestSec, clearSeekRequest]);

  // Media Session API integration (lock-screen controls + artwork)
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator) || !currentTrack) {
      return;
    }

    const artworkUrl = currentTrack.coverArt.startsWith('svg:')
      ? `${window.location.origin}/pwa-512x512.png`
      : currentTrack.coverArt.startsWith('/')
      ? `${window.location.origin}${currentTrack.coverArt}`
      : currentTrack.coverArt;

    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentTrack.title,
        artist: currentTrack.artist,
        album: currentTrack.album,
        artwork: [
          { src: artworkUrl, sizes: '512x512', type: 'image/jpeg' },
          { src: `${window.location.origin}/pwa-192x192.png`, sizes: '192x192', type: 'image/png' },
        ],
      });

      navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';

      navigator.mediaSession.setActionHandler('play', () => {
        usePlayerStore.getState().setIsPlaying(true);
      });
      navigator.mediaSession.setActionHandler('pause', () => {
        usePlayerStore.getState().setIsPlaying(false);
      });
      navigator.mediaSession.setActionHandler('nexttrack', () => {
        playNext(false);
      });
      navigator.mediaSession.setActionHandler('previoustrack', () => {
        playPrev();
      });
      navigator.mediaSession.setActionHandler('seekto', (details) => {
        if (typeof details.seekTime === 'number') {
          usePlayerStore.getState().requestSeek(details.seekTime);
        }
      });
    } catch {
      // Ignore MediaSession errors in unsupported browsers
    }
  }, [currentTrack, isPlaying, playNext, playPrev]);
}
