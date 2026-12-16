import test from 'node:test';
import assert from 'node:assert/strict';
import {
  decodeHtmlEntities,
  mapItunesResultToTrack,
  mapSaavnPlaylistSummary,
  mapSaavnSongToTrack,
} from './saavnSource.ts';
import {
  extractMp3LinksFromHtml,
  parseCollectionHtml,
  parseHomeHtml,
} from './scraper.ts';
import {
  isAllowedIsaiminiUrl,
  normalizeMirrorBaseUrl,
  validateExternalHttpUrl,
} from './security.ts';

test('parseHomeHtml extracts Tamil MP3 collections and skips nav links', () => {
  const html = `
    <html><body>
      <div class="f"><a href="/home">Home</a></div>
      <div class="f"><img src="/thumbs/vettaiyan.jpg" /><a href="/vettaiyan-2024-songs">Vettaiyan (2024)</a></div>
      <div class="f"><a href="/amaran-2024-songs">Amaran (2024)</a></div>
      <div class="cat"><a href="/contact">Contact Us</a></div>
    </body></html>
  `;
  const cols = parseHomeHtml(html, 'https://isaimini.mobail');
  assert.equal(cols.length, 2);
  assert.equal(cols[0].title, 'Vettaiyan');
  assert.equal(cols[0].year, '2024');
  assert.equal(cols[0].url, 'https://isaimini.mobail/vettaiyan-2024-songs');
  assert.equal(cols[0].coverArt, 'https://isaimini.mobail/thumbs/vettaiyan.jpg');
  assert.equal(cols[1].title, 'Amaran');
});

test('parseCollectionHtml extracts album metadata and track list', () => {
  const html = `
    <html>
      <head><title>Vettaiyan Songs - Isaimini</title></head>
      <body>
        <h1>Vettaiyan (2024)</h1>
        <p>Music: Anirudh Ravichander | Year: 2024</p>
        <div class="album-art"><img src="/covers/vettaiyan.jpg" /></div>
        <div class="f"><a href="/song/manasilayo-320.html">Manasilayo</a> Singers: Anirudh, Malaysia Vasudevan (320kbps)</div>
        <div class="f"><a href="/song/hunter-128.html">Hunter Vantaar</a> Singers: Siddharth Basrur (128kbps)</div>
      </body>
    </html>
  `;
  const col = parseCollectionHtml(
    html,
    'https://isaimini.mobail/vettaiyan-2024-songs',
    'https://isaimini.mobail'
  );
  assert.equal(col.title, 'Vettaiyan (2024)');
  assert.equal(col.musicDirector, 'Anirudh Ravichander');
  assert.equal(col.year, '2024');
  assert.equal(col.tracks.length, 2);
  assert.equal(col.tracks[0].title, 'Manasilayo');
  assert.equal(col.tracks[0].quality, '320kbps');
  assert.equal(col.tracks[1].quality, '128kbps');
});

test('extractMp3LinksFromHtml prioritizes 320kbps over 128kbps', () => {
  const html = `
    <html><body>
      <a href="/dl/song-128kbps.mp3">Download 128kbps</a>
      <a href="/dl/song-320kbps.mp3">Download 320kbps</a>
    </body></html>
  `;
  const links = extractMp3LinksFromHtml(html, 'https://isaimini.mobail/song/test');
  assert.equal(links.mp3Url128, 'https://isaimini.mobail/dl/song-128kbps.mp3');
  assert.equal(links.mp3Url320, 'https://isaimini.mobail/dl/song-320kbps.mp3');
  assert.equal(links.preferred, 'https://isaimini.mobail/dl/song-320kbps.mp3');
});

test('security validators block SSRF private/loopback hosts and allow Isaimini origins', () => {
  assert.equal(validateExternalHttpUrl('http://127.0.0.1:8080/secret'), null);
  assert.equal(validateExternalHttpUrl('http://localhost/admin'), null);
  assert.equal(validateExternalHttpUrl('http://169.254.169.254/latest/meta-data'), null);
  assert.equal(validateExternalHttpUrl('http://192.168.1.5/file.mp3'), null);
  assert.equal(validateExternalHttpUrl('javascript:alert(1)'), null);

  assert.equal(normalizeMirrorBaseUrl('https://isaimini.mobail/songs/'), 'https://isaimini.mobail');
  assert.equal(
    isAllowedIsaiminiUrl('https://isaimini.mobail/song/1.mp3', 'https://isaimini.mobail'),
    true
  );
  assert.equal(
    isAllowedIsaiminiUrl('https://evil.example.com/song.mp3', 'https://isaimini.mobail'),
    false
  );
  assert.equal(
    isAllowedIsaiminiUrl('isaimini-catalog://song/manasilayo', 'https://isaimini.mobail'),
    true
  );
  assert.equal(
    isAllowedIsaiminiUrl(
      'https://aac.saavncdn.com/803/54aa7ee23bad8894b04c1250a64a2f0a_320.mp4',
      'https://isaimini.mobail'
    ),
    true
  );
  assert.equal(
    isAllowedIsaiminiUrl(
      'https://audio-ssl.itunes.apple.com/itunes-assets/test.m4a',
      'https://isaimini.mobail'
    ),
    true
  );
});

test('mapSaavnSongToTrack and mapItunesResultToTrack map original audio metadata cleanly', () => {
  assert.equal(decodeHtmlEntities('Vettaiyan &amp; Jailer &#039;Hits&#039;'), "Vettaiyan & Jailer 'Hits'");

  const saavnTrack = mapSaavnSongToTrack({
    id: 'I6jncR_O',
    name: 'Manasilaayo',
    year: '2024',
    duration: 235,
    album: { name: 'Vettaiyan' },
    artists: { primary: [{ name: 'Anirudh Ravichander' }, { name: 'Malaysia Vasudevan' }] },
    image: [
      { quality: '150x150', url: 'https://c.saavncdn.com/test-150x150.jpg' },
      { quality: '500x500', url: 'https://c.saavncdn.com/test-500x500.jpg' },
    ],
    downloadUrl: [
      { quality: '160kbps', url: 'https://aac.saavncdn.com/test_160.mp4' },
      { quality: '320kbps', url: 'https://aac.saavncdn.com/test_320.mp4' },
    ],
  });

  assert.equal(saavnTrack.id, 'saavn-I6jncR_O');
  assert.equal(saavnTrack.durationSec, 235);
  assert.equal(saavnTrack.quality, '320kbps');
  assert.equal(saavnTrack.coverArt, 'https://c.saavncdn.com/test-500x500.jpg');
  assert.equal(saavnTrack.mp3Url320, 'https://aac.saavncdn.com/test_320.mp4');
  assert.equal(saavnTrack.mp3Url128, 'https://aac.saavncdn.com/test_160.mp4');

  const itunesTrack = mapItunesResultToTrack({
    trackId: 1773747984,
    trackName: 'Manasilaayo',
    artistName: 'Anirudh Ravichander',
    collectionName: 'Vettaiyan',
    trackTimeMillis: 30000,
    artworkUrl100: 'https://is1-ssl.mzstatic.com/image/thumb/100x100bb.jpg',
    previewUrl: 'https://audio-ssl.itunes.apple.com/test.m4a',
  });

  assert.equal(itunesTrack.id, 'itunes-1773747984');
  assert.equal(itunesTrack.coverArt, 'https://is1-ssl.mzstatic.com/image/thumb/500x500bb.jpg');
  assert.equal(itunesTrack.songPageUrl, 'https://audio-ssl.itunes.apple.com/test.m4a');
});

test('mapSaavnPlaylistSummary maps big editorial playlist metadata cleanly', () => {
  const pl = mapSaavnPlaylistSummary({
    id: '1134651042',
    name: 'Tamil: India Superhits Top 50',
    description: 'Biggest Tamil hits',
    songCount: 50,
    language: 'tamil',
    image: [
      { quality: '150x150', url: 'https://c.saavncdn.com/editorial/top50-150.jpg' },
      { quality: '500x500', url: 'https://c.saavncdn.com/editorial/top50-500.jpg' },
    ],
  });

  assert.equal(pl.id, 'saavn-pl-1134651042');
  assert.equal(pl.type, 'playlist');
  assert.equal(pl.url, 'saavn://playlist/1134651042');
  assert.equal(pl.trackCount, 50);
  assert.equal(pl.subtitle, 'Playlist · 50 songs');
  assert.equal(pl.coverArt, 'https://c.saavncdn.com/editorial/top50-500.jpg');
});
