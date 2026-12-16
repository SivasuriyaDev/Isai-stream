import 'dotenv/config';
import axios from 'axios';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateSynthWavBuffer } from './lib/audioSynth.ts';
import { getCatalogTrackByUrl } from './lib/catalog.ts';
import {
  getMirrorUrl,
  getSourceMode,
  resolveStreamSource,
  scrapeCollection,
  scrapeHome,
  searchIsaimini,
  setMirrorUrl,
  setSourceMode,
} from './lib/scraper.ts';
import { isAllowedIsaiminiUrl } from './lib/security.ts';
import type { AudioSourceMode } from './lib/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.set('trust proxy', 1);
app.use(express.json({ limit: '256kb' }));

app.use('/api', (req, res, next) => {
  const origin = req.headers.origin;
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  } else {
    res.setHeader('Access-Control-Allow-Origin', '*');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Range');
  res.setHeader(
    'Access-Control-Expose-Headers',
    'Accept-Ranges, Content-Length, Content-Range, Content-Disposition'
  );
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  next();
});

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', mirrorUrl: getMirrorUrl(), sourceMode: getSourceMode() });
});

app.get('/api/isaimini/config', (_req, res) => {
  res.json({ mirrorUrl: getMirrorUrl(), sourceMode: getSourceMode() });
});

app.post('/api/isaimini/config', (req, res) => {
  const { mirrorUrl, sourceMode } = req.body as {
    mirrorUrl?: unknown;
    sourceMode?: unknown;
  };

  let updatedMirror = getMirrorUrl();
  if (typeof mirrorUrl === 'string' && mirrorUrl.trim()) {
    const normalized = setMirrorUrl(mirrorUrl);
    if (!normalized) {
      res.status(400).json({ error: 'Mirror URL must be a valid public http/https origin.' });
      return;
    }
    updatedMirror = normalized;
  }

  let updatedMode = getSourceMode();
  if (
    sourceMode === 'auto' ||
    sourceMode === 'saavn' ||
    sourceMode === 'isaimini' ||
    sourceMode === 'itunes'
  ) {
    updatedMode = setSourceMode(sourceMode as AudioSourceMode);
  }

  res.json({ mirrorUrl: updatedMirror, sourceMode: updatedMode });
});

app.get('/api/isaimini/home', async (_req, res) => {
  try {
    const data = await scrapeHome();
    res.json(data);
  } catch (err) {
    console.error('Home scrape error:', err instanceof Error ? err.message : err);
    res.status(500).json({ error: 'Failed to load home feed.' });
  }
});

app.get('/api/isaimini/collection', async (req, res) => {
  const url = typeof req.query.url === 'string' ? req.query.url.trim() : '';
  if (!url) {
    res.status(400).json({ error: 'Missing collection url parameter.' });
    return;
  }
  try {
    const collection = await scrapeCollection(url);
    res.json(collection);
  } catch (err) {
    console.error('Collection scrape error:', err instanceof Error ? err.message : err);
    res.status(400).json({ error: 'Failed to load collection.' });
  }
});

app.get('/api/isaimini/search', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q : '';
  const category = typeof req.query.category === 'string' ? req.query.category : undefined;
  try {
    const results = await searchIsaimini(q, category);
    res.json(results);
  } catch (err) {
    console.error('Search error:', err instanceof Error ? err.message : err);
    res.status(500).json({ error: 'Search failed.' });
  }
});

function serveBufferWithRange(
  req: express.Request,
  res: express.Response,
  buffer: Buffer,
  contentType: string,
  filename: string,
  asDownload: boolean
) {
  const total = buffer.length;
  const rangeHeader = req.headers.range;

  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Content-Type', contentType);
  res.setHeader('Cache-Control', 'public, max-age=3600');
  if (asDownload) {
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  }

  if (rangeHeader) {
    const match = rangeHeader.match(/bytes=(\d*)-(\d*)/);
    if (!match) {
      res.status(416).setHeader('Content-Range', `bytes */${total}`).end();
      return;
    }
    const start = match[1] ? Number.parseInt(match[1], 10) : 0;
    const end = match[2] ? Math.min(Number.parseInt(match[2], 10), total - 1) : total - 1;
    if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= total) {
      res.status(416).setHeader('Content-Range', `bytes */${total}`).end();
      return;
    }
    const chunk = buffer.subarray(start, end + 1);
    res.status(206);
    res.setHeader('Content-Range', `bytes ${start}-${end}/${total}`);
    res.setHeader('Content-Length', chunk.length);
    res.end(chunk);
    return;
  }

  res.status(200);
  res.setHeader('Content-Length', total);
  res.end(buffer);
}

app.get('/api/isaimini/stream', async (req, res) => {
  const url = typeof req.query.url === 'string' ? req.query.url.trim() : '';
  const trackId = typeof req.query.trackId === 'string' ? req.query.trackId.trim() : 'default';
  const titleHint = typeof req.query.title === 'string' ? req.query.title.trim() : undefined;
  const artistHint = typeof req.query.artist === 'string' ? req.query.artist.trim() : undefined;
  const quality = req.query.quality === '128' ? '128' : '320';
  const asDownload = req.query.download === '1';

  if (!url) {
    res.status(400).json({ error: 'Missing url parameter.' });
    return;
  }

  try {
    const resolved = await resolveStreamSource(url, quality, titleHint, artistHint);

    if (resolved.type === 'catalog') {
      const safeName =
        resolved.track.title.replace(/[^a-z0-9\-_ ]/gi, '').trim() || 'IsaiStream-Track';
      const audioBuffer = generateSynthWavBuffer(resolved.track.id, 42);
      serveBufferWithRange(
        req,
        res,
        audioBuffer,
        'audio/wav',
        `${safeName}-${quality}kbps.wav`,
        asDownload
      );
      return;
    }

    if (!isAllowedIsaiminiUrl(resolved.mp3Url, getMirrorUrl())) {
      res.status(403).json({ error: 'Resolved audio URL is outside allowed domains.' });
      return;
    }

    const headers: Record<string, string> = {
      'User-Agent':
        'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36',
    };
    if (resolved.mp3Url.includes('isaimini')) {
      headers.Referer = getMirrorUrl();
    }
    if (req.headers.range) {
      headers.Range = req.headers.range;
    }

    const upstream = await axios.get(resolved.mp3Url, {
      responseType: 'stream',
      headers,
      timeout: 12000,
      validateStatus: (s) => s >= 200 && s < 400,
    });

    res.status(upstream.status);
    const acceptRanges = upstream.headers['accept-ranges'];
    const contentType = upstream.headers['content-type'];
    const contentLength = upstream.headers['content-length'];
    const contentRange = upstream.headers['content-range'];

    const isMp4Audio = resolved.mp3Url.includes('.mp4') || resolved.mp3Url.includes('.m4a');
    res.setHeader('Accept-Ranges', typeof acceptRanges === 'string' ? acceptRanges : 'bytes');
    res.setHeader(
      'Content-Type',
      typeof contentType === 'string' ? contentType : isMp4Audio ? 'audio/mp4' : 'audio/mpeg'
    );
    if (typeof contentLength === 'string' || typeof contentLength === 'number') {
      res.setHeader('Content-Length', String(contentLength));
    }
    if (typeof contentRange === 'string') {
      res.setHeader('Content-Range', contentRange);
    }
    if (asDownload) {
      const ext = resolved.mp3Url.includes('.m4a')
        ? 'm4a'
        : resolved.mp3Url.includes('.mp4')
        ? 'm4a'
        : 'mp3';
      const safeTitle = (titleHint || trackId).replace(/[^a-z0-9\-_ ]/gi, '').trim() || trackId;
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${safeTitle}-${quality}kbps.${ext}"`
      );
    }

    upstream.data.pipe(res);
  } catch (err) {
    const fallbackTrack = getCatalogTrackByUrl(url);
    if (fallbackTrack) {
      const audioBuffer = generateSynthWavBuffer(fallbackTrack.id, 42);
      serveBufferWithRange(req, res, audioBuffer, 'audio/wav', `${fallbackTrack.id}.wav`, asDownload);
      return;
    }
    console.error('Stream proxy error:', err instanceof Error ? err.message : err);
    res.status(502).json({ error: 'Unable to proxy audio stream.' });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`IsaiStream server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
