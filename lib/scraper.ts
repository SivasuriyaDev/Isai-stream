import axios from 'axios';
import * as cheerio from 'cheerio';
import {
  COVER_IMAGES,
  getCatalogCollectionByUrl,
  getCatalogHomeData,
  getCatalogTrackByUrl,
  searchCatalog,
} from './catalog.ts';
import {
  buildBigSaavnMix,
  getSaavnAlbumById,
  getSaavnPlaylistById,
  getSaavnSongById,
  resolveOriginalTrackAudio,
  searchItunesSongs,
  searchSaavnAlbums,
  searchSaavnPlaylists,
  searchSaavnSongs,
} from './saavnSource.ts';
import { isAllowedIsaiminiUrl, normalizeMirrorBaseUrl, sanitizeSearchQuery } from './security.ts';
import type { AudioSourceMode, Collection, HomeData, SearchResult, Track } from './types.ts';

const USER_AGENTS = [
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36',
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/604.1',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
];

let activeMirrorUrl =
  normalizeMirrorBaseUrl(process.env.ISAIMINI_BASE_URL || 'https://isaimini.mobail') ||
  'https://isaimini.mobail';

let activeSourceMode: AudioSourceMode = 'auto';

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const CACHE_TTL_MS = 10 * 60 * 1000;
const responseCache = new Map<string, CacheEntry<unknown>>();

function getCached<T>(key: string): T | null {
  const entry = responseCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    responseCache.delete(key);
    return null;
  }
  return entry.data as T;
}

function setCached<T>(key: string, data: T): void {
  if (responseCache.size > 150) {
    const firstKey = responseCache.keys().next().value;
    if (firstKey) responseCache.delete(firstKey);
  }
  responseCache.set(key, {
    data,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });
}

export function getMirrorUrl(): string {
  return activeMirrorUrl;
}

export function setMirrorUrl(newUrl: string): string | null {
  const normalized = normalizeMirrorBaseUrl(newUrl);
  if (!normalized) return null;
  activeMirrorUrl = normalized;
  responseCache.clear();
  return activeMirrorUrl;
}

export function getSourceMode(): AudioSourceMode {
  return activeSourceMode;
}

export function setSourceMode(mode: AudioSourceMode): AudioSourceMode {
  activeSourceMode = mode;
  responseCache.clear();
  return activeSourceMode;
}

function resolveAbsoluteUrl(href: string, baseUrl: string): string {
  try {
    return new URL(href, baseUrl).toString();
  } catch {
    return href;
  }
}

function getFallbackCover(index: number): string {
  const covers = [
    COVER_IMAGES.latest,
    COVER_IMAGES.anirudh,
    COVER_IMAGES.rahman,
    COVER_IMAGES.ilaiyaraaja,
    COVER_IMAGES.yuvan,
  ];
  return covers[index % covers.length];
}

function getAccentForIndex(index: number): string {
  const accents = ['#1B5E3A', '#146C43', '#1E3A5F', '#6B4423', '#243447'];
  return accents[index % accents.length];
}

async function fetchHtmlWithRetry(targetUrl: string, retries = 1): Promise<string> {
  if (!isAllowedIsaiminiUrl(targetUrl, activeMirrorUrl)) {
    throw new Error('URL blocked by host validation policy');
  }

  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const ua = USER_AGENTS[attempt % USER_AGENTS.length];
      const res = await axios.get<string>(targetUrl, {
        timeout: 3000,
        headers: {
          'User-Agent': ua,
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9,ta;q=0.8',
          Referer: activeMirrorUrl,
        },
        responseType: 'text',
        maxRedirects: 3,
      });
      if (typeof res.data === 'string' && res.data.length > 100) {
        return res.data;
      }
      throw new Error('Empty or invalid HTML response');
    } catch (err) {
      lastError = err;
      if (attempt < retries) {
        await new Promise((resolve) => setTimeout(resolve, 200 * (attempt + 1)));
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Failed to fetch Isaimini page');
}

/**
 * Pure HTML parser for Isaimini homepage / directory listings.
 * Exported for deterministic unit testing.
 */
export function parseHomeHtml(html: string, baseUrl: string): Collection[] {
  const $ = cheerio.load(html);
  const collections: Collection[] = [];
  const seenUrls = new Set<string>();

  const selectors = ['.f a', '.file a', '.cat a', '.list a', 'div.dir a', 'a[href*="-songs"]'];
  let idx = 0;

  for (const sel of selectors) {
    $(sel).each((_, el) => {
      const anchor = $(el);
      const href = anchor.attr('href')?.trim();
      const rawTitle = anchor.text().replace(/\s+/g, ' ').trim();
      if (!href || !rawTitle || rawTitle.length < 3 || href.startsWith('#')) return;
      if (/home|contact|privacy|dmca|disclaimer|telegram/i.test(rawTitle)) return;

      const fullUrl = resolveAbsoluteUrl(href, baseUrl);
      if (seenUrls.has(fullUrl)) return;
      seenUrls.add(fullUrl);

      const parent = anchor.closest('div, li, tr');
      const imgSrc = parent.find('img').first().attr('src');
      const coverArt =
        imgSrc && !imgSrc.includes('icon') && !imgSrc.includes('folder')
          ? resolveAbsoluteUrl(imgSrc, baseUrl)
          : getFallbackCover(idx);

      const yearMatch = rawTitle.match(/\b(19\d{2}|20\d{2})\b/);
      collections.push({
        id: `live-col-${idx}`,
        title: rawTitle.replace(/\s*\(\d{4}\)\s*/, '').trim(),
        subtitle: 'Isaimini MP3 Collection',
        description: `Scraped Tamil MP3 album from ${new URL(baseUrl).hostname}`,
        type: 'album',
        musicDirector: 'Tamil Cinema MP3',
        year: yearMatch ? yearMatch[1] : '2025',
        coverArt,
        accentColor: getAccentForIndex(idx),
        url: fullUrl,
        tracks: [],
      });
      idx++;
    });
    if (collections.length >= 16) break;
  }

  return collections;
}

/**
 * Pure HTML parser for an Isaimini album/collection page.
 */
export function parseCollectionHtml(html: string, pageUrl: string, baseUrl: string): Collection {
  const $ = cheerio.load(html);

  const rawHeading =
    $('h1').first().text().trim() ||
    $('h2').first().text().trim() ||
    $('title').text().split('-')[0].trim() ||
    'Tamil MP3 Collection';

  const bodyText = $('body').text();
  const directorMatch = bodyText.match(/(?:Music|Starring|Composer)\s*[:\-]\s*([^\n\r|]{2,45})/i);
  const yearMatch = rawHeading.match(/\b(19\d{2}|20\d{2})\b/) || bodyText.match(/Year\s*[:\-]\s*(\d{4})/i);

  const imgCandidate =
    $('.album-art img, .poster img, .cover img, .f img, img[src*="cover"], img[src*="thumb"]')
      .first()
      .attr('src') || '';
  const coverArt = imgCandidate ? resolveAbsoluteUrl(imgCandidate, baseUrl) : COVER_IMAGES.latest;

  const tracks: Track[] = [];
  const seenUrls = new Set<string>();
  let idx = 0;

  $('.f a, .file a, .song a, a[href*=".mp3"], a[href*="-song"], a[href*="/song/"]').each((_, el) => {
    const anchor = $(el);
    const href = anchor.attr('href')?.trim();
    const rawTitle = anchor.text().replace(/\s+/g, ' ').trim();
    if (!href || !rawTitle || rawTitle.length < 2) return;
    if (/home|back|next|prev|download zip|page/i.test(rawTitle)) return;

    const fullSongUrl = resolveAbsoluteUrl(href, baseUrl);
    if (seenUrls.has(fullSongUrl)) return;
    seenUrls.add(fullSongUrl);

    const parentText = anchor.closest('div, li, tr').text().replace(/\s+/g, ' ').trim();
    const singerMatch = parentText.match(/(?:Singers?|Artist)\s*[:\-]\s*([^|(\n]{2,60})/i);
    const quality = /320\s*kbps/i.test(parentText) ? '320kbps' : '128kbps';

    tracks.push({
      id: `live-trk-${idx}-${Buffer.from(fullSongUrl).toString('base64').slice(0, 8)}`,
      title: rawTitle.replace(/\s*(320kbps|128kbps|\.mp3)\s*/gi, '').trim(),
      artist: singerMatch ? singerMatch[1].trim() : directorMatch ? directorMatch[1].trim() : 'Tamil Cinema Artists',
      album: rawHeading,
      musicDirector: directorMatch ? directorMatch[1].trim() : 'Various',
      year: yearMatch ? yearMatch[1] : '2025',
      durationSec: 215 + (idx % 5) * 18,
      coverArt,
      accentColor: getAccentForIndex(idx),
      songPageUrl: fullSongUrl,
      mp3Url320: fullSongUrl.endsWith('.mp3') ? fullSongUrl : undefined,
      quality,
    });
    idx++;
  });

  return {
    id: `col-${Buffer.from(pageUrl).toString('base64').slice(0, 10)}`,
    title: rawHeading,
    subtitle: directorMatch ? directorMatch[1].trim() : 'Isaimini MP3 Album',
    description: `MP3 tracks from ${rawHeading}`,
    type: 'album',
    musicDirector: directorMatch ? directorMatch[1].trim() : 'Various',
    year: yearMatch ? yearMatch[1] : '2025',
    coverArt,
    accentColor: '#1B5E3A',
    url: pageUrl,
    tracks,
    trackCount: tracks.length,
  };
}

/**
 * Extracts direct .mp3 download links from an Isaimini song page, prioritizing 320kbps.
 */
export function extractMp3LinksFromHtml(
  html: string,
  pageUrl: string
): { mp3Url320?: string; mp3Url128?: string; preferred?: string } {
  const $ = cheerio.load(html);
  let mp3Url320: string | undefined;
  let mp3Url128: string | undefined;
  let fallbackMp3: string | undefined;

  $('a[href]').each((_, el) => {
    const href = $(el).attr('href')?.trim();
    const label = $(el).text().replace(/\s+/g, ' ').trim().toLowerCase();
    if (!href) return;

    const absUrl = resolveAbsoluteUrl(href, pageUrl);
    const isMp3OrDownload =
      /\.mp3($|\?)/i.test(absUrl) || /download|getmp3|stream/i.test(absUrl) || label.includes('kbps');
    if (!isMp3OrDownload) return;

    if (label.includes('320') || absUrl.includes('320')) {
      mp3Url320 = absUrl;
    } else if (label.includes('128') || absUrl.includes('128')) {
      mp3Url128 = absUrl;
    } else if (/\.mp3($|\?)/i.test(absUrl) && !fallbackMp3) {
      fallbackMp3 = absUrl;
    }
  });

  return {
    mp3Url320,
    mp3Url128,
    preferred: mp3Url320 || mp3Url128 || fallbackMp3,
  };
}

/**
 * Maps curated catalog & category URLs to big 30–50 track JioSaavn playlists or multi-query mixes
 * so every playlist on IsaiStream feels like a full Spotify editorial playlist.
 */
const BIG_PLAYLIST_OVERRIDES: Record<
  string,
  { saavnPlaylistId?: string; queries: string[]; targetCount?: number }
> = {
  'isaimini-catalog://collection/daily-tamil': {
    saavnPlaylistId: '1134651042', // Tamil: India Superhits Top 50
    queries: ['Vettaiyan Anirudh', 'Amaran Tamil', 'Jailer Tamil', 'Leo Tamil'],
    targetCount: 50,
  },
  'isaimini-catalog://collection/latest-mp3': {
    saavnPlaylistId: '1133105280', // Tamil Hit Songs
    queries: ['Tamil 2024 hits', 'Tamil 2025 hits', 'Anirudh Tamil', 'GV Prakash Tamil'],
    targetCount: 40,
  },
  'isaimini-catalog://collection/90s-2000s': {
    saavnPlaylistId: '1170578779', // Tamil 1990s (50 tracks)
    queries: ['90s Tamil hits', '2000s Tamil melody', 'AR Rahman 90s Tamil'],
    targetCount: 50,
  },
  'isaimini-catalog://collection/top-directors': {
    saavnPlaylistId: '80153428', // Best Of A R Rahman
    queries: ['Anirudh Tamil', 'AR Rahman Tamil', 'Ilaiyaraaja Tamil', 'Yuvan Tamil'],
    targetCount: 50,
  },
  'isaimini-catalog://collection/anirudh': {
    saavnPlaylistId: '76293059', // Anirudh Ravichander - Party Songs - Tamil (45 tracks)
    queries: ['Anirudh Ravichander Tamil', 'Anirudh Love Tamil'],
    targetCount: 45,
  },
  'isaimini-catalog://collection/rahman': {
    saavnPlaylistId: '80153428', // Best Of A R Rahman
    queries: ['A.R. Rahman Tamil', 'AR Rahman 90s Tamil'],
    targetCount: 50,
  },
  'isaimini-catalog://collection/ilaiyaraaja': {
    saavnPlaylistId: '2841421', // Ilaiyaraaja - 90s Hits
    queries: ['Ilaiyaraaja Tamil hits', 'Ilaiyaraaja love Tamil'],
    targetCount: 50,
  },
  'isaimini-catalog://collection/yuvan': {
    saavnPlaylistId: '154637590', // Yuvan Shankar Raja - Love Songs - Tamil
    queries: ['Yuvan Shankar Raja Tamil', 'Yuvan party Tamil'],
    targetCount: 50,
  },
  'isaimini-catalog://collection/harris': {
    saavnPlaylistId: '1224055924', // Harris Jayaraj - Love Songs - Tamil
    queries: ['Harris Jayaraj Tamil', 'Harris Jayaraj 2000s Tamil'],
    targetCount: 50,
  },
  'isaimini-catalog://collection/sid-sriram': {
    queries: ['Sid Sriram Tamil', 'Sid Sriram melody Tamil', 'Sid Sriram Rahman Tamil'],
    targetCount: 35,
  },
  'isaimini-catalog://collection/spb': {
    queries: ['S.P. Balasubrahmanyam Tamil', 'SPB Ilaiyaraaja Tamil', 'SPB Rahman Tamil'],
    targetCount: 40,
  },
  'isaimini-catalog://collection/shreya': {
    queries: ['Shreya Ghoshal Tamil', 'Karthik Tamil hits', 'Shreya Ghoshal Harris Tamil'],
    targetCount: 40,
  },
  'isaimini-catalog://category/cat-love': {
    saavnPlaylistId: '742996492', // 2000s Romance - Tamil
    queries: ['Tamil Love Songs', 'Tamil Romantic Hits'],
    targetCount: 50,
  },
  'isaimini-catalog://category/cat-melody': {
    saavnPlaylistId: '896219309', // Folk & Melody - Tamil
    queries: ['Tamil Melody Songs', 'AR Rahman Tamil melody', 'Harris Jayaraj melody'],
    targetCount: 45,
  },
  'isaimini-catalog://category/cat-kuthu': {
    saavnPlaylistId: '109815423', // Top Kuthu - Tamil
    queries: ['Tamil Kuthu songs', 'Tamil Mass songs Anirudh'],
    targetCount: 40,
  },
  'isaimini-catalog://category/cat-bgm': {
    saavnPlaylistId: '1074590003', // Tamil BGM
    queries: ['Tamil BGM theme', 'Anirudh BGM', 'Yuvan BGM'],
    targetCount: 40,
  },
  'isaimini-catalog://category/cat-2000s': {
    saavnPlaylistId: '1170578783', // Tamil 2000s
    queries: ['Tamil 2000s hits', 'Harris Jayaraj 2000s', 'Yuvan 2000s'],
    targetCount: 50,
  },
  'isaimini-catalog://category/cat-latest': {
    saavnPlaylistId: '1134651042', // Tamil: India Superhits Top 50
    queries: ['Latest Tamil hits', 'Tamil 2024 songs'],
    targetCount: 50,
  },
};

export async function scrapeHome(): Promise<HomeData> {
  const cacheKey = `home:${activeSourceMode}:${activeMirrorUrl}`;
  const cached = getCached<HomeData>(cacheKey);
  if (cached) return cached;

  const baseCatalog = getCatalogHomeData(activeMirrorUrl);

  // If explicitly Isaimini or Auto, try Isaimini mirror first
  if (activeSourceMode === 'isaimini' || activeSourceMode === 'auto') {
    try {
      const html = await fetchHtmlWithRetry(activeMirrorUrl, 0);
      const liveCollections = parseHomeHtml(html, activeMirrorUrl);
      if (liveCollections.length >= 4) {
        const data: HomeData = {
          source: 'live',
          sourceMode: activeSourceMode,
          mirrorUrl: activeMirrorUrl,
          quickAccess: [...liveCollections.slice(0, 2), ...baseCatalog.quickAccess.slice(2, 4)],
          sections: [
            {
              id: 'sec-live-isaimini',
              title: 'Latest Tamil MP3 Songs',
              items: liveCollections.slice(0, 8),
            },
            ...baseCatalog.sections.slice(1),
          ],
        };
        setCached(cacheKey, data);
        return data;
      }
    } catch {
      // Fall through to JioSaavn / iTunes original audio sources
    }
  }

  // Enrich Home with big Spotify-style Tamil playlists & cinema soundtracks from JioSaavn
  if (activeSourceMode === 'auto' || activeSourceMode === 'saavn') {
    try {
      const [
        editorialPlaylists,
        directorPlaylists,
        vettaiyan,
        amaran,
        jailer,
        leo,
        vikram,
        ponniyin,
        vaaranam,
        ninetySix,
      ] = await Promise.all([
        searchSaavnPlaylists('Tamil', 20),
        searchSaavnPlaylists('Anirudh Rahman Yuvan Tamil', 8),
        searchSaavnAlbums('Vettaiyan Anirudh', 3),
        searchSaavnAlbums('Amaran Tamil', 5),
        searchSaavnAlbums('Jailer Anirudh', 3),
        searchSaavnAlbums('Leo Tamil Anirudh', 3),
        searchSaavnAlbums('Vikram Anirudh', 3),
        searchSaavnAlbums('Ponniyin Selvan Part 1 Tamil', 5),
        searchSaavnAlbums('Vaaranam Aayiram Harris', 3),
        searchSaavnAlbums('96 Govind Vasantha', 3),
      ]);

      const pickUnique = (groups: Collection[][]) => {
        const seen = new Set<string>();
        const out: Collection[] = [];
        for (const list of groups) {
          const tamilFirst = list.filter((a) => !/\(telugu\)|\(hindi\)|\(malayalam\)/i.test(a.title));
          const pool = tamilFirst.length > 0 ? tamilFirst : list;
          const match = pool.find((a) => !seen.has(a.id));
          if (match) {
            seen.add(match.id);
            out.push(match);
          }
        }
        return out;
      };

      const pickPlaylistsByPattern = (
        pool: Collection[],
        patterns: RegExp[],
        excludeIds: Set<string>
      ): Collection[] => {
        const picked: Collection[] = [];
        for (const rx of patterns) {
          const hit = pool.find((p) => !excludeIds.has(p.id) && rx.test(p.title));
          if (hit) {
            excludeIds.add(hit.id);
            picked.push(hit);
          }
        }
        return picked;
      };

      const usedPlaylistIds = new Set<string>();
      const flagshipPlaylists = pickPlaylistsByPattern(
        editorialPlaylists,
        [
          /superhits top 50/i,
          /tamil hit songs/i,
          /top kuthu/i,
          /2000s romance/i,
          /tamil 1990s/i,
        ],
        usedPlaylistIds
      );
      // Fill up to 5 if any editorial pattern wasn't matched
      for (const p of editorialPlaylists) {
        if (flagshipPlaylists.length >= 5) break;
        if (!usedPlaylistIds.has(p.id)) {
          usedPlaylistIds.add(p.id);
          flagshipPlaylists.push(p);
        }
      }

      const moodAndEraPlaylists = pickPlaylistsByPattern(
        [...editorialPlaylists, ...directorPlaylists],
        [
          /tamil 2010s/i,
          /tamil 2000s/i,
          /tamil bgm/i,
          /workout beats/i,
          /sad love/i,
        ],
        usedPlaylistIds
      );
      for (const p of [...editorialPlaylists, ...directorPlaylists]) {
        if (moodAndEraPlaylists.length >= 5) break;
        if (!usedPlaylistIds.has(p.id)) {
          usedPlaylistIds.add(p.id);
          moodAndEraPlaylists.push(p);
        }
      }

      const latestAlbums = pickUnique([vettaiyan, amaran, jailer, leo]);
      const trendingAlbums = pickUnique([vikram, ponniyin, vaaranam, ninetySix]);

      const sections = [];

      if (flagshipPlaylists.length >= 2) {
        sections.push({
          id: 'sec-big-playlists',
          title: 'Big Tamil Playlists',
          items: flagshipPlaylists,
        });
      }

      sections.push({
        id: 'sec-latest',
        title: 'Latest Tamil MP3 Songs',
        items:
          latestAlbums.length >= 2
            ? [...latestAlbums.slice(0, 4), ...baseCatalog.sections[0].items.slice(0, 1)]
            : baseCatalog.sections[0].items,
      });

      if (moodAndEraPlaylists.length >= 2) {
        sections.push({
          id: 'sec-moods-eras',
          title: 'Moods, Eras & Workout Mixes',
          items: moodAndEraPlaylists,
        });
      }

      sections.push({
        id: 'sec-trending',
        title: 'Trending Hits',
        items:
          trendingAlbums.length >= 2
            ? [...trendingAlbums.slice(0, 4), ...baseCatalog.sections[1].items.slice(0, 1)]
            : baseCatalog.sections[1].items,
      });

      sections.push(...baseCatalog.sections.slice(2));

      const data: HomeData = {
        source: 'saavn',
        sourceMode: activeSourceMode,
        mirrorUrl: activeMirrorUrl,
        quickAccess:
          flagshipPlaylists.length >= 3
            ? [
                flagshipPlaylists[0],
                flagshipPlaylists[1],
                baseCatalog.quickAccess[2],
                baseCatalog.quickAccess[3],
              ]
            : baseCatalog.quickAccess,
        sections,
      };
      setCached(cacheKey, data);
      return data;
    } catch {
      // Fallback to curated catalog (tracks still resolve to original audio on play)
    }
  }

  const catalogResult: HomeData = {
    ...baseCatalog,
    source: activeSourceMode === 'itunes' ? 'itunes' : 'saavn',
    sourceMode: activeSourceMode,
  };
  setCached(cacheKey, catalogResult);
  return catalogResult;
}

export async function scrapeCollection(url: string): Promise<Collection> {
  if (url.startsWith('saavn://playlist/')) {
    const playlistId = url.replace('saavn://playlist/', '');
    const cacheKey = `saavn-playlist:${playlistId}`;
    const cached = getCached<Collection>(cacheKey);
    if (cached) return cached;
    const playlist = await getSaavnPlaylistById(playlistId, 50);
    if (playlist) {
      setCached(cacheKey, playlist);
      return playlist;
    }
    throw new Error('Could not load playlist from JioSaavn');
  }

  if (url.startsWith('saavn://album/')) {
    const albumId = url.replace('saavn://album/', '');
    const cacheKey = `saavn-album:${albumId}`;
    const cached = getCached<Collection>(cacheKey);
    if (cached) return cached;
    const album = await getSaavnAlbumById(albumId);
    if (album) {
      setCached(cacheKey, album);
      return album;
    }
    throw new Error('Could not load album from JioSaavn');
  }

  const catalogMatch = getCatalogCollectionByUrl(url);
  if (catalogMatch) {
    // Expand curated/category collections into big 30–50 track Spotify-style playlists when using original sources
    if (activeSourceMode !== 'isaimini') {
      const cacheKey = `big-catalog:${url}`;
      const cached = getCached<Collection>(cacheKey);
      if (cached) return cached;

      const override = BIG_PLAYLIST_OVERRIDES[catalogMatch.url];
      if (override) {
        if (override.saavnPlaylistId) {
          const livePl = await getSaavnPlaylistById(override.saavnPlaylistId, 50);
          if (livePl && livePl.tracks.length >= 15) {
            const merged: Collection = {
              ...catalogMatch,
              subtitle: `${catalogMatch.subtitle} · ${livePl.tracks.length} songs`,
              coverArt: catalogMatch.coverArt.startsWith('svg:')
                ? livePl.coverArt
                : catalogMatch.coverArt,
              tracks: livePl.tracks,
              trackCount: livePl.tracks.length,
            };
            setCached(cacheKey, merged);
            return merged;
          }
        }
        const built = await buildBigSaavnMix({
          id: catalogMatch.id,
          title: catalogMatch.title,
          subtitle: catalogMatch.subtitle,
          description: catalogMatch.description,
          musicDirector: catalogMatch.musicDirector,
          year: catalogMatch.year,
          coverArt: catalogMatch.coverArt,
          accentColor: catalogMatch.accentColor,
          url: catalogMatch.url,
          queries: override.queries,
          targetCount: override.targetCount ?? 40,
          fallbackTracks: catalogMatch.tracks,
        });
        if (built.tracks.length > catalogMatch.tracks.length) {
          setCached(cacheKey, built);
          return built;
        }
      }
    }
    return catalogMatch;
  }

  const cacheKey = `col:${url}`;
  const cached = getCached<Collection>(cacheKey);
  if (cached) return cached;

  if (!isAllowedIsaiminiUrl(url, activeMirrorUrl)) {
    throw new Error('Invalid or unauthorized collection URL');
  }

  const html = await fetchHtmlWithRetry(url, 1);
  const parsed = parseCollectionHtml(html, url, activeMirrorUrl);
  setCached(cacheKey, parsed);
  return parsed;
}

export async function searchIsaimini(rawQuery: string, category?: string): Promise<SearchResult> {
  const query = sanitizeSearchQuery(rawQuery);
  const cacheKey = `search:${activeSourceMode}:${activeMirrorUrl}:${query}:${category || ''}`;
  const cached = getCached<SearchResult>(cacheKey);
  if (cached) return cached;

  const localResults = searchCatalog(query, category);

  if (query.length >= 2) {
    if (activeSourceMode === 'isaimini') {
      try {
        const searchUrl = `${activeMirrorUrl}/search.php?q=${encodeURIComponent(query)}`;
        const html = await fetchHtmlWithRetry(searchUrl, 1);
        const parsedCollections = parseHomeHtml(html, activeMirrorUrl);
        if (parsedCollections.length > 0) {
          const merged: SearchResult = {
            query,
            source: 'live',
            tracks: localResults.tracks,
            collections: [...parsedCollections, ...localResults.collections],
          };
          setCached(cacheKey, merged);
          return merged;
        }
      } catch {
        // Fall through to Saavn/catalog
      }
    }

    if (activeSourceMode === 'itunes') {
      const itunesTracks = await searchItunesSongs(`${query} Tamil`, 20);
      if (itunesTracks.length > 0) {
        const merged: SearchResult = {
          query,
          source: 'itunes',
          tracks: itunesTracks,
          collections: localResults.collections,
        };
        setCached(cacheKey, merged);
        return merged;
      }
    }

    // Default / Auto / Saavn: search real full-length original Tamil songs + big playlists + albums
    const [saavnTracks, saavnPlaylists, saavnAlbums] = await Promise.all([
      searchSaavnSongs(query, 25),
      searchSaavnPlaylists(`${query} Tamil`, 6),
      searchSaavnAlbums(query, 5),
    ]);

    if (saavnTracks.length > 0 || saavnPlaylists.length > 0 || saavnAlbums.length > 0) {
      const merged: SearchResult = {
        query,
        source: 'saavn',
        tracks: saavnTracks.length > 0 ? saavnTracks : localResults.tracks,
        collections: [...saavnPlaylists, ...saavnAlbums, ...localResults.collections],
      };
      setCached(cacheKey, merged);
      return merged;
    }
  }

  const result: SearchResult = {
    query,
    source: 'catalog',
    tracks: localResults.tracks,
    collections: localResults.collections,
  };
  setCached(cacheKey, result);
  return result;
}

export async function resolveStreamSource(
  songPageUrl: string,
  requestedQuality: '320' | '128' = '320',
  titleHint?: string,
  artistHint?: string
): Promise<{ type: 'remote'; mp3Url: string } | { type: 'catalog'; track: Track }> {
  // 1. Direct trusted CDN audio URL (e.g. aac.saavncdn.com or audio-ssl.itunes.apple.com)
  if (
    /^https?:\/\//i.test(songPageUrl) &&
    isAllowedIsaiminiUrl(songPageUrl, activeMirrorUrl) &&
    /\.(mp3|mp4|m4a)($|\?)/i.test(songPageUrl)
  ) {
    let adjusted = songPageUrl;
    if (adjusted.includes('saavncdn.com')) {
      adjusted =
        requestedQuality === '128'
          ? adjusted.replace(/_320\.mp4/i, '_160.mp4')
          : adjusted.replace(/_(160|96)\.mp4/i, '_320.mp4');
    }
    return { type: 'remote', mp3Url: adjusted };
  }

  // 2. Saavn song ID reference
  if (songPageUrl.startsWith('saavn://song/')) {
    const id = songPageUrl.replace('saavn://song/', '');
    const song = await getSaavnSongById(id);
    const url = requestedQuality === '128' ? song?.mp3Url128 : song?.mp3Url320;
    if (url) return { type: 'remote', mp3Url: url };
  }

  // 3. Curated catalog track -> resolve original full-length song from JioSaavn / iTunes!
  const catalogTrack = getCatalogTrackByUrl(songPageUrl);
  if (catalogTrack) {
    if (activeSourceMode !== 'isaimini') {
      const originalUrl = await resolveOriginalTrackAudio(
        catalogTrack.title,
        catalogTrack.artist,
        requestedQuality,
        activeSourceMode === 'itunes'
      );
      if (originalUrl && isAllowedIsaiminiUrl(originalUrl, activeMirrorUrl)) {
        return { type: 'remote', mp3Url: originalUrl };
      }
    }
    return { type: 'catalog', track: catalogTrack };
  }

  if (!isAllowedIsaiminiUrl(songPageUrl, activeMirrorUrl)) {
    throw new Error('Blocked stream URL');
  }

  // 4. Live Isaimini song page scrape
  const cacheKey = `stream:${songPageUrl}:${requestedQuality}`;
  const cachedUrl = getCached<string>(cacheKey);
  if (cachedUrl) {
    return { type: 'remote', mp3Url: cachedUrl };
  }

  try {
    const html = await fetchHtmlWithRetry(songPageUrl, 1);
    const links = extractMp3LinksFromHtml(html, songPageUrl);
    const chosen =
      requestedQuality === '128'
        ? links.mp3Url128 || links.preferred
        : links.mp3Url320 || links.preferred;

    if (chosen && isAllowedIsaiminiUrl(chosen, activeMirrorUrl)) {
      setCached(cacheKey, chosen);
      return { type: 'remote', mp3Url: chosen };
    }
  } catch {
    // Fallback to original track resolution if title/artist provided
  }

  if (titleHint) {
    const originalUrl = await resolveOriginalTrackAudio(
      titleHint,
      artistHint,
      requestedQuality,
      activeSourceMode === 'itunes'
    );
    if (originalUrl && isAllowedIsaiminiUrl(originalUrl, activeMirrorUrl)) {
      return { type: 'remote', mp3Url: originalUrl };
    }
  }

  throw new Error('No playable audio stream found');
}
