import type { AudioQuality, Track } from '../../lib/types.ts';
import { apiUrl } from './api.ts';

export function formatDuration(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return '0:00';
  const rounded = Math.floor(totalSeconds);
  const mins = Math.floor(rounded / 60);
  const secs = rounded % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatCollectionDuration(tracks: Track[]): string {
  const totalSec = tracks.reduce((acc, t) => acc + (t.durationSec || 0), 0);
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  if (hours > 0) {
    return `${hours} hr ${mins} min`;
  }
  return `${Math.max(1, mins)} min`;
}

export function getGreeting(date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function getStreamUrl(
  track: Track,
  quality: AudioQuality,
  download = false
): string {
  const q = quality === '128kbps' ? '128' : '320';
  const params = new URLSearchParams({
    url: track.songPageUrl,
    trackId: track.id,
    quality: q,
    title: track.title,
    artist: track.artist,
  });
  if (download) {
    params.set('download', '1');
  }
  return apiUrl(`/api/isaimini/stream?${params.toString()}`);
}
