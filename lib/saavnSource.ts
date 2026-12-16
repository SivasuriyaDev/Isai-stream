import axios from 'axios';
import { COVER_IMAGES } from './catalog.ts';
import type { Collection, Track } from './types.ts';

const SAAVN_API_BASES = [
  process.env.SAAVN_API_URL || 'https://saavn.sumit.co/api',
  'https://saavn.dev/api',
];

interface SaavnImage {
  quality: string;
  url: string;
}

interface SaavnDownloadUrl {
  quality: string;
  url: string;
}

export interface SaavnSongRaw {
  id: string;
  name: string;
  year?: string | null;
  duration?: number | null;
  language?: string;
  album?: { id?: string; name?: string } | null;
  artists?: {
    primary?: Array<{ name?: string }>;
  };
  image?: SaavnImage[];
  downloadUrl?: SaavnDownloadUrl[];
}

export interface SaavnAlbumRaw {
  id: string;
  name: string;
  year?: string | null;
  language?: string;
  description?: string;
  artists?: {
    primary?: Array<{ name?: string }>;
  };
  image?: SaavnImage[];
  songs?: SaavnSongRaw[];
}

export interface SaavnPlaylistRaw {
  id: string;
  name: string;
  description?: string;
  songCount?: number | null;
  language?: string;
  image?: SaavnImage[];
  songs?: SaavnSongRaw[];
}

export interface ItunesTrackRaw {
  trackId: number;
  trackName: string;
  artistName: string;
  collectionName?: string;
  releaseDate?: string;
  trackTimeMillis?: number;
  artworkUrl100?: string;
  previewUrl?: string;
}

export function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();
}

export function mapSaavnSongToTrack(raw: SaavnSongRaw, fallbackCover = COVER_IMAGES.latest): Track {
  const images = raw.image || [];
  const bestImage =
    images.find((i) => i.quality === '500x500')?.url ||
    images[images.length - 1]?.url ||
    fallbackCover;

  const downloads = raw.downloadUrl || [];
  const url320 =
    downloads.find((d) => d.quality === '320kbps')?.url ||
    downloads[downloads.length - 1]?.url;
  const url128 =
    downloads.find((d) => d.quality === '160kbps')?.url ||
    downloads.find((d) => d.quality === '96kbps')?.url ||
    url320;

  const artistNames =
    raw.artists?.primary
      ?.map((a) => a.name)
      .filter((n): n is string => Boolean(n))
      .join(', ') || 'Tamil Cinema Artists';

  return {
    id: `saavn-${raw.id}`,
    title: decodeHtmlEntities(raw.name || 'Untitled Song'),
    artist: decodeHtmlEntities(artistNames),
    album: decodeHtmlEntities(raw.album?.name || 'Tamil Single'),
    musicDirector: decodeHtmlEntities(artistNames.split(',')[0] || 'Tamil Cinema'),
    year: raw.year || '2024',
    durationSec: typeof raw.duration === 'number' && raw.duration > 0 ? raw.duration : 210,
    coverArt: bestImage,
    accentColor: '#1B5E3A',
    songPageUrl: url320 || `saavn://song/${raw.id}`,
    mp3Url320: url320,
    mp3Url128: url128,
    quality: url320 ? '320kbps' : '128kbps',
    category: 'Tamil Original',
  };
}

export function mapItunesResultToTrack(raw: ItunesTrackRaw): Track {
  const artwork = raw.artworkUrl100
    ? raw.artworkUrl100.replace('100x100bb', '500x500bb')
    : COVER_IMAGES.latest;

  return {
    id: `itunes-${raw.trackId}`,
    title: raw.trackName || 'Untitled Track',
    artist: raw.artistName || 'Tamil Cinema Artists',
    album: raw.collectionName || 'Tamil Soundtrack',
    year: raw.releaseDate ? raw.releaseDate.slice(0, 4) : '2024',
    durationSec: raw.trackTimeMillis ? Math.round(raw.trackTimeMillis / 1000) : 30,
    coverArt: artwork,
    accentColor: '#1E3A5F',
    songPageUrl: raw.previewUrl || `itunes://track/${raw.trackId}`,
    mp3Url320: raw.previewUrl,
    mp3Url128: raw.previewUrl,
    quality: '128kbps',
    category: 'iTunes Preview',
  };
}

async function fetchSaavnJson<T>(path: string, params: Record<string, string | number>): Promise<T> {
  let lastErr: unknown;
  for (const base of SAAVN_API_BASES) {
    try {
      const res = await axios.get<{ success?: boolean; data?: T }>(`${base}${path}`, {
        params,
        timeout: 4500,
        headers: {
          'User-Agent': 'IsaiStream/1.0',
          Accept: 'application/json',
        },
      });
      if (res.data && res.data.data) {
        return res.data.data;
      }
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('Saavn API unavailable');
}

export async function searchSaavnSongs(query: string, limit = 15): Promise<Track[]> {
  try {
    const data = await fetchSaavnJson<{ results?: SaavnSongRaw[] }>('/search/songs', {
      query,
      limit,
    });
    const list = data.results || [];
    return list
      .filter((s) => (s.downloadUrl?.length ?? 0) > 0)
      .map((s) => mapSaavnSongToTrack(s));
  } catch {
    return [];
  }
}

export async function searchSaavnAlbums(query: string, limit = 8): Promise<Collection[]> {
  try {
    const data = await fetchSaavnJson<{ results?: SaavnAlbumRaw[] }>('/search/albums', {
      query,
      limit,
    });
    const list = data.results || [];
    return list.map((a) => {
      const bestImage =
        a.image?.find((i) => i.quality === '500x500')?.url ||
        a.image?.[a.image.length - 1]?.url ||
        COVER_IMAGES.latest;
      const artist =
        a.artists?.primary?.map((p) => p.name).filter(Boolean).join(', ') ||
        'Tamil Cinema';
      return {
        id: `saavn-album-${a.id}`,
        title: decodeHtmlEntities(a.name),
        subtitle: decodeHtmlEntities(artist),
        description: decodeHtmlEntities(a.description || `${a.name} Official Tamil Soundtrack`),
        type: 'album',
        musicDirector: decodeHtmlEntities(artist),
        year: a.year || '2024',
        coverArt: bestImage,
        accentColor: '#1B5E3A',
        url: `saavn://album/${a.id}`,
        tracks: [],
      };
    });
  } catch {
    return [];
  }
}

export async function getSaavnAlbumById(albumId: string): Promise<Collection | null> {
  try {
    const data = await fetchSaavnJson<SaavnAlbumRaw>('/albums', { id: albumId });
    const bestImage =
      data.image?.find((i) => i.quality === '500x500')?.url ||
      data.image?.[data.image.length - 1]?.url ||
      COVER_IMAGES.latest;
    const artist =
      data.artists?.primary?.map((p) => p.name).filter(Boolean).join(', ') ||
      'Tamil Cinema';
    const tracks = (data.songs || [])
      .filter((s) => (s.downloadUrl?.length ?? 0) > 0)
      .map((s) => mapSaavnSongToTrack(s, bestImage));

    return {
      id: `saavn-album-${data.id}`,
      title: decodeHtmlEntities(data.name),
      subtitle: decodeHtmlEntities(artist),
      description: decodeHtmlEntities(data.description || `${data.name} Soundtrack`),
      type: 'album',
      musicDirector: decodeHtmlEntities(artist),
      year: data.year || '2024',
      coverArt: bestImage,
      accentColor: '#1B5E3A',
      url: `saavn://album/${data.id}`,
      tracks,
      trackCount: tracks.length,
    };
  } catch {
    return null;
  }
}

export async function getSaavnSongById(songId: string): Promise<Track | null> {
  try {
    const res = await axios.get<{ success?: boolean; data?: SaavnSongRaw[] }>(
      `${SAAVN_API_BASES[0]}/songs/${encodeURIComponent(songId)}`,
      { timeout: 4500 }
    );
    const first = res.data?.data?.[0];
    return first ? mapSaavnSongToTrack(first) : null;
  } catch {
    return null;
  }
}

export function mapSaavnPlaylistSummary(raw: SaavnPlaylistRaw): Collection {
  const bestImage =
    raw.image?.find((i) => i.quality === '500x500')?.url ||
    raw.image?.[raw.image.length - 1]?.url ||
    COVER_IMAGES.latest;
  const count = typeof raw.songCount === 'number' && raw.songCount > 0 ? raw.songCount : undefined;
  const title = decodeHtmlEntities(raw.name || 'Tamil Playlist');

  return {
    id: `saavn-pl-${raw.id}`,
    title,
    subtitle: count ? `Playlist · ${count} songs` : 'Tamil Editorial Playlist',
    description: decodeHtmlEntities(raw.description || `${title} — Curated Tamil hits playlist`),
    type: 'playlist',
    musicDirector: count ? `IsaiStream Editorial · ${count} tracks` : 'IsaiStream Editorial',
    year: '2025',
    coverArt: bestImage,
    accentColor: '#1B5E3A',
    url: `saavn://playlist/${raw.id}`,
    tracks: [],
    trackCount: count,
  };
}

export async function searchSaavnPlaylists(query: string, limit = 10): Promise<Collection[]> {
  try {
    const data = await fetchSaavnJson<{ results?: SaavnPlaylistRaw[] }>('/search/playlists', {
      query,
      limit,
    });
    const list = data.results || [];
    const mapped = list
      .filter((p) => (p.songCount ?? 0) >= 10 || (p.songs?.length ?? 0) >= 10)
      .map(mapSaavnPlaylistSummary);

    // Prefer Tamil language / non-dubbed playlists first
    const tamilFirst = mapped.filter(
      (p) => !/\((telugu|hindi|malayalam|kannada)\)|- telugu|- hindi/i.test(p.title)
    );
    return tamilFirst.length > 0 ? tamilFirst : mapped;
  } catch {
    return [];
  }
}

export async function getSaavnPlaylistById(
  playlistId: string,
  limit = 50
): Promise<Collection | null> {
  try {
    const data = await fetchSaavnJson<SaavnPlaylistRaw>('/playlists', {
      id: playlistId,
      page: 0,
      limit,
    });
    const bestImage =
      data.image?.find((i) => i.quality === '500x500')?.url ||
      data.image?.[data.image.length - 1]?.url ||
      COVER_IMAGES.latest;

    const seenIds = new Set<string>();
    const tracks: Track[] = [];
    for (const s of data.songs || []) {
      if ((s.downloadUrl?.length ?? 0) === 0) continue;
      const mapped = mapSaavnSongToTrack(s, bestImage);
      if (!seenIds.has(mapped.id)) {
        seenIds.add(mapped.id);
        tracks.push(mapped);
      }
    }

    if (tracks.length === 0) return null;

    const title = decodeHtmlEntities(data.name || 'Tamil Playlist');
    return {
      id: `saavn-pl-${data.id}`,
      title,
      subtitle: `Playlist · ${tracks.length} songs`,
      description: decodeHtmlEntities(data.description || `${title} — Full Tamil playlist`),
      type: 'playlist',
      musicDirector: 'IsaiStream Editorial · Original Audio',
      year: '2025',
      coverArt: bestImage,
      accentColor: '#1B5E3A',
      url: `saavn://playlist/${data.id}`,
      tracks,
      trackCount: tracks.length,
    };
  } catch {
    return null;
  }
}

export async function buildBigSaavnMix(options: {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  musicDirector: string;
  year: string;
  coverArt: string;
  accentColor: string;
  url: string;
  queries: string[];
  targetCount?: number;
  fallbackTracks?: Track[];
}): Promise<Collection> {
  const target = options.targetCount ?? 40;
  const perQuery = Math.max(12, Math.ceil(target / Math.max(1, options.queries.length)) + 6);
  const batches = await Promise.all(
    options.queries.map((q) => searchSaavnSongs(q, perQuery))
  );

  const seenTitleKeys = new Set<string>();
  const tracks: Track[] = [];
  for (const batch of batches) {
    for (const trk of batch) {
      const normKey = trk.title.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 24);
      if (!seenTitleKeys.has(normKey)) {
        seenTitleKeys.add(normKey);
        tracks.push(trk);
        if (tracks.length >= target) break;
      }
    }
    if (tracks.length >= target) break;
  }

  const finalTracks =
    tracks.length > 0 ? tracks : options.fallbackTracks || [];

  return {
    id: options.id,
    title: options.title,
    subtitle: `${options.subtitle} · ${finalTracks.length} songs`,
    description: options.description,
    type: 'playlist',
    musicDirector: options.musicDirector,
    year: options.year,
    coverArt: options.coverArt,
    accentColor: options.accentColor,
    url: options.url,
    tracks: finalTracks,
    trackCount: finalTracks.length,
  };
}

export async function searchItunesSongs(query: string, limit = 12): Promise<Track[]> {
  try {
    const res = await axios.get<{ results?: ItunesTrackRaw[] }>(
      'https://itunes.apple.com/search',
      {
        params: {
          term: query,
          entity: 'song',
          country: 'in',
          limit,
        },
        timeout: 4500,
      }
    );
    return (res.data?.results || [])
      .filter((r) => Boolean(r.previewUrl))
      .map(mapItunesResultToTrack);
  } catch {
    return [];
  }
}

const resolvedStreamCache = new Map<string, { url: string; expiresAt: number }>();

/**
 * Resolves a real original song stream URL from JioSaavn (full track, up to 320kbps)
 * or Apple iTunes (30s official preview fallback) given a song title and optional artist.
 */
export async function resolveOriginalTrackAudio(
  title: string,
  artist?: string,
  preferredQuality: '320' | '128' = '320',
  preferItunesOnly = false
): Promise<string | null> {
  const cleanTitle = title.replace(/\(.*?\)|\[.*?\]/g, '').trim();
  const firstArtist = artist ? artist.split(',')[0].trim() : '';
  const query = `${cleanTitle} ${firstArtist}`.trim();
  const cacheKey = `${preferItunesOnly ? 'itunes' : 'saavn'}:${preferredQuality}:${query.toLowerCase()}`;

  const cached = resolvedStreamCache.get(cacheKey);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.url;
  }

  if (!preferItunesOnly) {
    const saavnTracks = await searchSaavnSongs(query, 5);
    const fallbackTracks =
      saavnTracks.length > 0 ? saavnTracks : await searchSaavnSongs(cleanTitle, 5);

    const best = fallbackTracks[0];
    if (best) {
      const chosen =
        preferredQuality === '128'
          ? best.mp3Url128 || best.mp3Url320
          : best.mp3Url320 || best.mp3Url128;
      if (chosen) {
        resolvedStreamCache.set(cacheKey, {
          url: chosen,
          expiresAt: Date.now() + 30 * 60 * 1000,
        });
        return chosen;
      }
    }
  }

  const itunesTracks = await searchItunesSongs(query, 3);
  const itunesBest = itunesTracks[0]?.mp3Url320;
  if (itunesBest) {
    resolvedStreamCache.set(cacheKey, {
      url: itunesBest,
      expiresAt: Date.now() + 30 * 60 * 1000,
    });
    return itunesBest;
  }

  return null;
}
