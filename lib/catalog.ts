import type { Collection, HomeData, Track } from './types.ts';

export const COVER_IMAGES = {
  latest: '/src/assets/images/cover_latest_tamil_1797393790279.jpg',
  anirudh: '/src/assets/images/cover_anirudh_hits_1797393791844.jpg',
  rahman: '/src/assets/images/cover_rahman_melody_1797393790187.jpg',
  ilaiyaraaja: '/src/assets/images/cover_ilaiyaraaja_90s_1797393792752.jpg',
  yuvan: '/src/assets/images/cover_yuvan_night_1797393792937.jpg',
  brand: '/src/assets/images/isaistream_app_icon_1797393789336.jpg',
};

const ALL_TRACKS: Track[] = [
  {
    id: 'trk-manasilayo',
    title: 'Manasilayo',
    artist: 'Anirudh Ravichander, Malaysia Vasudevan, Yugendran',
    album: 'Vettaiyan (Original Motion Picture Soundtrack)',
    musicDirector: 'Anirudh Ravichander',
    year: '2024',
    durationSec: 234,
    coverArt: COVER_IMAGES.latest,
    accentColor: '#1B5E3A',
    songPageUrl: 'isaimini-catalog://song/manasilayo',
    quality: '320kbps',
    category: 'Latest Hits',
  },
  {
    id: 'trk-hunter-vantaar',
    title: 'Hunter Vantaar',
    artist: 'Siddharth Basrur, Anirudh Ravichander',
    album: 'Vettaiyan (Original Motion Picture Soundtrack)',
    musicDirector: 'Anirudh Ravichander',
    year: '2024',
    durationSec: 198,
    coverArt: COVER_IMAGES.anirudh,
    accentColor: '#146C43',
    songPageUrl: 'isaimini-catalog://song/hunter-vantaar',
    quality: '320kbps',
    category: 'Kuthu / Mass',
  },
  {
    id: 'trk-minikki-minikki',
    title: 'Minikki Minikki',
    artist: 'Sindhuri Vishal, G.V. Prakash Kumar',
    album: 'Thangalaan',
    musicDirector: 'G.V. Prakash Kumar',
    year: '2024',
    durationSec: 221,
    coverArt: COVER_IMAGES.latest,
    accentColor: '#7C4D1E',
    songPageUrl: 'isaimini-catalog://song/minikki-minikki',
    quality: '320kbps',
    category: 'Latest Hits',
  },
  {
    id: 'trk-hey-minnale',
    title: 'Hey Minnale',
    artist: 'Haricharan, Shweta Mohan, G.V. Prakash Kumar',
    album: 'Amaran (Tamil)',
    musicDirector: 'G.V. Prakash Kumar',
    year: '2024',
    durationSec: 229,
    coverArt: COVER_IMAGES.rahman,
    accentColor: '#254E70',
    songPageUrl: 'isaimini-catalog://song/hey-minnale',
    quality: '320kbps',
    category: 'Love Songs',
  },
  {
    id: 'trk-venmathiye',
    title: 'Venmathiye',
    artist: 'Roop Kumar Rathod, Tippu, Harris Jayaraj',
    album: 'Minnale',
    musicDirector: 'Harris Jayaraj',
    year: '2001',
    durationSec: 278,
    coverArt: COVER_IMAGES.yuvan,
    accentColor: '#283B5B',
    songPageUrl: 'isaimini-catalog://song/venmathiye',
    quality: '320kbps',
    category: '2000s Hits',
  },
  {
    id: 'trk-munbe-vaa',
    title: 'Munbe Vaa',
    artist: 'Shreya Ghoshal, Naresh Iyer, A.R. Rahman',
    album: 'Sillunu Oru Kaadhal',
    musicDirector: 'A.R. Rahman',
    year: '2006',
    durationSec: 356,
    coverArt: COVER_IMAGES.rahman,
    accentColor: '#1E3A5F',
    songPageUrl: 'isaimini-catalog://song/munbe-vaa',
    quality: '320kbps',
    category: 'Melody',
  },
  {
    id: 'trk-new-york-nagaram',
    title: 'New York Nagaram',
    artist: 'A.R. Rahman',
    album: 'Sillunu Oru Kaadhal',
    musicDirector: 'A.R. Rahman',
    year: '2006',
    durationSec: 372,
    coverArt: COVER_IMAGES.rahman,
    accentColor: '#1E3A5F',
    songPageUrl: 'isaimini-catalog://song/new-york-nagaram',
    quality: '320kbps',
    category: 'Love Songs',
  },
  {
    id: 'trk-kanmani-anbodu',
    title: 'Kanmani Anbodu Kadhalan',
    artist: 'Kamal Haasan, S. Janaki, Ilaiyaraaja',
    album: 'Guna (1991)',
    musicDirector: 'Ilaiyaraaja',
    year: '1991',
    durationSec: 332,
    coverArt: COVER_IMAGES.ilaiyaraaja,
    accentColor: '#6B4423',
    songPageUrl: 'isaimini-catalog://song/kanmani-anbodu',
    quality: '320kbps',
    category: 'Melody',
  },
  {
    id: 'trk-thendral-vanthu',
    title: 'Thendral Vanthu Theendum Pothu',
    artist: 'Ilaiyaraaja, S. Janaki',
    album: 'Avatharam',
    musicDirector: 'Ilaiyaraaja',
    year: '1995',
    durationSec: 318,
    coverArt: COVER_IMAGES.ilaiyaraaja,
    accentColor: '#7A4E24',
    songPageUrl: 'isaimini-catalog://song/thendral-vanthu',
    quality: '128kbps',
    category: 'Melody',
  },
  {
    id: 'trk-oru-kal',
    title: 'Oru Kal Oru Kannadi',
    artist: 'Adnan Sami, Yuvan Shankar Raja',
    album: 'Siva Manasula Sakthi',
    musicDirector: 'Yuvan Shankar Raja',
    year: '2009',
    durationSec: 312,
    coverArt: COVER_IMAGES.yuvan,
    accentColor: '#2B3A4A',
    songPageUrl: 'isaimini-catalog://song/oru-kal',
    quality: '320kbps',
    category: '2000s Hits',
  },
  {
    id: 'trk-pogathey',
    title: 'Pogathey Pogathey',
    artist: 'Yuvan Shankar Raja',
    album: 'Deepavali',
    musicDirector: 'Yuvan Shankar Raja',
    year: '2007',
    durationSec: 295,
    coverArt: COVER_IMAGES.yuvan,
    accentColor: '#243447',
    songPageUrl: 'isaimini-catalog://song/pogathey',
    quality: '320kbps',
    category: 'Love Songs',
  },
  {
    id: 'trk-hukum',
    title: 'Hukum — Thalaivar Alappara',
    artist: 'Anirudh Ravichander, Super Subu',
    album: 'Jailer',
    musicDirector: 'Anirudh Ravichander',
    year: '2023',
    durationSec: 207,
    coverArt: COVER_IMAGES.anirudh,
    accentColor: '#166534',
    songPageUrl: 'isaimini-catalog://song/hukum',
    quality: '320kbps',
    category: 'Kuthu / Mass',
  },
  {
    id: 'trk-naa-ready',
    title: 'Naa Ready',
    artist: 'Vijay, Anirudh Ravichander, Asal Kolaar',
    album: 'Leo',
    musicDirector: 'Anirudh Ravichander',
    year: '2023',
    durationSec: 248,
    coverArt: COVER_IMAGES.anirudh,
    accentColor: '#1F5132',
    songPageUrl: 'isaimini-catalog://song/naa-ready',
    quality: '320kbps',
    category: 'Kuthu / Mass',
  },
  {
    id: 'trk-thalapathy-bgm',
    title: 'Vikram Title Track & BGM',
    artist: 'Anirudh Ravichander',
    album: 'Vikram (Original Background Score)',
    musicDirector: 'Anirudh Ravichander',
    year: '2022',
    durationSec: 189,
    coverArt: COVER_IMAGES.anirudh,
    accentColor: '#1D4D33',
    songPageUrl: 'isaimini-catalog://song/vikram-bgm',
    quality: '320kbps',
    category: 'BGM',
  },
  {
    id: 'trk-thalli-pogathey',
    title: 'Thalli Pogathey',
    artist: 'Sid Sriram, A.R. Rahman',
    album: 'Achcham Yenbadhu Madamaiyada',
    musicDirector: 'A.R. Rahman',
    year: '2016',
    durationSec: 265,
    coverArt: COVER_IMAGES.rahman,
    accentColor: '#2A4365',
    songPageUrl: 'isaimini-catalog://song/thalli-pogathey',
    quality: '320kbps',
    category: 'Love Songs',
  },
  {
    id: 'trk-vaseegara',
    title: 'Vaseegara',
    artist: 'Bombay Jayashri, Harris Jayaraj',
    album: 'Minnale',
    musicDirector: 'Harris Jayaraj',
    year: '2001',
    durationSec: 299,
    coverArt: 'svg:rose',
    accentColor: '#6D283E',
    songPageUrl: 'isaimini-catalog://song/vaseegara',
    quality: '320kbps',
    category: 'Melody',
  },
  {
    id: 'trk-kadhal-rojavae',
    title: 'Kadhal Rojave',
    artist: 'S.P. Balasubrahmanyam, Sujatha, A.R. Rahman',
    album: 'Roja',
    musicDirector: 'A.R. Rahman',
    year: '1992',
    durationSec: 304,
    coverArt: COVER_IMAGES.ilaiyaraaja,
    accentColor: '#5B3A29',
    songPageUrl: 'isaimini-catalog://song/kadhal-rojave',
    quality: '320kbps',
    category: 'Melody',
  },
  {
    id: 'trk-mun-andhi',
    title: 'Mun Andhi',
    artist: 'Karthik, Megha, Harris Jayaraj',
    album: '7 Aum Arivu',
    musicDirector: 'Harris Jayaraj',
    year: '2011',
    durationSec: 286,
    coverArt: 'svg:ocean',
    accentColor: '#1E4E5F',
    songPageUrl: 'isaimini-catalog://song/mun-andhi',
    quality: '320kbps',
    category: 'Love Songs',
  },
  {
    id: 'trk-mankatha-bgm',
    title: 'Mankatha Theme Music',
    artist: 'Yuvan Shankar Raja',
    album: 'Mankatha BGM Suite',
    musicDirector: 'Yuvan Shankar Raja',
    year: '2011',
    durationSec: 175,
    coverArt: 'svg:amber',
    accentColor: '#78350F',
    songPageUrl: 'isaimini-catalog://song/mankatha-bgm',
    quality: '320kbps',
    category: 'BGM',
  },
  {
    id: 'trk-ennodu-nee-irundhaal',
    title: 'Ennodu Nee Irundhaal',
    artist: 'Sid Sriram, Sunitha Sarathy, A.R. Rahman',
    album: 'I (Original Soundtrack)',
    musicDirector: 'A.R. Rahman',
    year: '2015',
    durationSec: 342,
    coverArt: 'svg:indigo',
    accentColor: '#312E81',
    songPageUrl: 'isaimini-catalog://song/ennodu-nee-irundhaal',
    quality: '320kbps',
    category: 'Melody',
  },
];

function pickTracks(ids: string[]): Track[] {
  return ids
    .map((id) => ALL_TRACKS.find((t) => t.id === id))
    .filter((t): t is Track => Boolean(t));
}

export const CATALOG_COLLECTIONS: Collection[] = [
  {
    id: 'col-daily-tamil',
    title: 'Daily Tamil Hits',
    subtitle: 'Updated daily from Isaimini',
    description: 'Fresh Kollywood chart-toppers and high-bitrate 320kbps Tamil MP3 releases.',
    type: 'playlist',
    musicDirector: 'Various Music Directors',
    year: '2025',
    coverArt: COVER_IMAGES.latest,
    accentColor: '#1B5E3A',
    url: 'isaimini-catalog://collection/daily-tamil',
    tracks: pickTracks([
      'trk-manasilayo',
      'trk-hey-minnale',
      'trk-minikki-minikki',
      'trk-hukum',
      'trk-naa-ready',
      'trk-hunter-vantaar',
    ]),
  },
  {
    id: 'col-latest-mp3',
    title: 'Latest MP3 Uploads',
    subtitle: '320kbps Tamil Cinema Releases',
    description: 'Newest movie soundtracks, singles, and theme BGMs ripped in studio quality.',
    type: 'album',
    musicDirector: 'Anirudh, G.V. Prakash & More',
    year: '2024–2025',
    coverArt: COVER_IMAGES.anirudh,
    accentColor: '#146C43',
    url: 'isaimini-catalog://collection/latest-mp3',
    tracks: pickTracks([
      'trk-hey-minnale',
      'trk-manasilayo',
      'trk-minikki-minikki',
      'trk-hunter-vantaar',
      'trk-naa-ready',
      'trk-thalapathy-bgm',
    ]),
  },
  {
    id: 'col-90s-2000s',
    title: '90s & 2000s Hits',
    subtitle: 'Golden Era Tamil Classics',
    description: 'Timeless cassettes & CDs from Ilaiyaraaja, A.R. Rahman, Harris Jayaraj, and Yuvan.',
    type: 'playlist',
    musicDirector: 'Ilaiyaraaja, Rahman, Harris, Yuvan',
    year: '1991–2009',
    coverArt: COVER_IMAGES.ilaiyaraaja,
    accentColor: '#6B4423',
    url: 'isaimini-catalog://collection/90s-2000s',
    tracks: pickTracks([
      'trk-munbe-vaa',
      'trk-venmathiye',
      'trk-kanmani-anbodu',
      'trk-vaseegara',
      'trk-oru-kal',
      'trk-kadhal-rojavae',
      'trk-pogathey',
      'trk-thendral-vanthu',
    ]),
  },
  {
    id: 'col-top-directors',
    title: 'Top Music Directors',
    subtitle: 'Essential Kollywood Composers',
    description: 'Signature anthems and orchestral melodies from Tamil cinema’s finest composers.',
    type: 'playlist',
    musicDirector: 'Anirudh, Rahman, Ilaiyaraaja, Yuvan',
    year: 'All Eras',
    coverArt: COVER_IMAGES.rahman,
    accentColor: '#1E3A5F',
    url: 'isaimini-catalog://collection/top-directors',
    tracks: pickTracks([
      'trk-munbe-vaa',
      'trk-hukum',
      'trk-kanmani-anbodu',
      'trk-pogathey',
      'trk-thalli-pogathey',
      'trk-ennodu-nee-irundhaal',
    ]),
  },
  {
    id: 'col-anirudh',
    title: 'Anirudh Ravichander',
    subtitle: 'Rockstar Mass & Melodies',
    description: 'High-voltage theatre bangers and infectious chartbusters by Anirudh.',
    type: 'director',
    musicDirector: 'Anirudh Ravichander',
    year: '2012–2025',
    coverArt: COVER_IMAGES.anirudh,
    accentColor: '#166534',
    url: 'isaimini-catalog://collection/anirudh',
    tracks: pickTracks(['trk-manasilayo', 'trk-hunter-vantaar', 'trk-hukum', 'trk-naa-ready', 'trk-thalapathy-bgm']),
  },
  {
    id: 'col-rahman',
    title: 'A.R. Rahman Essentials',
    subtitle: 'Isai Puyal Masterpieces',
    description: 'Lush orchestral arrangements, soulful vocals, and sonic milestones.',
    type: 'director',
    musicDirector: 'A.R. Rahman',
    year: '1992–2024',
    coverArt: COVER_IMAGES.rahman,
    accentColor: '#1E3A5F',
    url: 'isaimini-catalog://collection/rahman',
    tracks: pickTracks(['trk-munbe-vaa', 'trk-new-york-nagaram', 'trk-thalli-pogathey', 'trk-kadhal-rojavae', 'trk-ennodu-nee-irundhaal']),
  },
  {
    id: 'col-ilaiyaraaja',
    title: 'Ilaiyaraaja Classics',
    subtitle: 'Isaignani Analog Gold',
    description: 'Orchestral symphonies, folk rhythms, and evergreen melodies from the Maestro.',
    type: 'director',
    musicDirector: 'Ilaiyaraaja',
    year: '1980–2000',
    coverArt: COVER_IMAGES.ilaiyaraaja,
    accentColor: '#7A4E24',
    url: 'isaimini-catalog://collection/ilaiyaraaja',
    tracks: pickTracks(['trk-kanmani-anbodu', 'trk-thendral-vanthu', 'trk-kadhal-rojavae']),
  },
  {
    id: 'col-yuvan',
    title: 'Yuvan Shankar Raja',
    subtitle: 'Late Night Melodies & BGM',
    description: 'Atmospheric acoustic ballads, heartbreak anthems, and signature theme scores.',
    type: 'director',
    musicDirector: 'Yuvan Shankar Raja',
    year: '2001–2024',
    coverArt: COVER_IMAGES.yuvan,
    accentColor: '#243447',
    url: 'isaimini-catalog://collection/yuvan',
    tracks: pickTracks(['trk-oru-kal', 'trk-pogathey', 'trk-mankatha-bgm']),
  },
  {
    id: 'col-harris',
    title: 'Harris Jayaraj Melodies',
    subtitle: 'Acoustic Breeze & Romance',
    description: 'Crystal-clear acoustic guitars and lush vocal harmonies.',
    type: 'director',
    musicDirector: 'Harris Jayaraj',
    year: '2001–2016',
    coverArt: 'svg:ocean',
    accentColor: '#1E4E5F',
    url: 'isaimini-catalog://collection/harris',
    tracks: pickTracks(['trk-venmathiye', 'trk-vaseegara', 'trk-mun-andhi']),
  },
  {
    id: 'col-sid-sriram',
    title: 'Sid Sriram Hits',
    subtitle: 'Singer Spotlight',
    description: 'Soul-stirring vocal performances and modern Tamil romantic ballads.',
    type: 'singer',
    musicDirector: 'Sid Sriram',
    year: '2013–2024',
    coverArt: 'svg:indigo',
    accentColor: '#312E81',
    url: 'isaimini-catalog://collection/sid-sriram',
    tracks: pickTracks(['trk-thalli-pogathey', 'trk-ennodu-nee-irundhaal', 'trk-hey-minnale']),
  },
  {
    id: 'col-spb',
    title: 'S.P. Balasubrahmanyam',
    subtitle: 'Evergreen Voice of Tamil Cinema',
    description: 'Timeless classics sung by the legendary SPB.',
    type: 'singer',
    musicDirector: 'S.P. Balasubrahmanyam',
    year: '1970–2020',
    coverArt: COVER_IMAGES.ilaiyaraaja,
    accentColor: '#5B3A29',
    url: 'isaimini-catalog://collection/spb',
    tracks: pickTracks(['trk-kadhal-rojavae', 'trk-kanmani-anbodu', 'trk-thendral-vanthu']),
  },
  {
    id: 'col-shreya',
    title: 'Shreya Ghoshal & Karthik',
    subtitle: 'Golden Melody Duets',
    description: 'Romantic duets and soothing late-evening Tamil melodies.',
    type: 'singer',
    musicDirector: 'Shreya Ghoshal · Karthik',
    year: '2003–2024',
    coverArt: 'svg:rose',
    accentColor: '#6D283E',
    url: 'isaimini-catalog://collection/shreya',
    tracks: pickTracks(['trk-munbe-vaa', 'trk-mun-andhi', 'trk-vaseegara']),
  },
];

export const SEARCH_CATEGORIES: Array<{
  id: string;
  title: string;
  color: string;
  accentColor: string;
  coverArt: string;
}> = [
  { id: 'cat-love', title: 'Love Songs', color: '#E11D48', accentColor: '#881337', coverArt: 'svg:rose' },
  { id: 'cat-melody', title: 'Melody', color: '#0284C7', accentColor: '#0C4A6E', coverArt: COVER_IMAGES.rahman },
  { id: 'cat-kuthu', title: 'Kuthu / Mass', color: '#EA580C', accentColor: '#7C2D12', coverArt: COVER_IMAGES.anirudh },
  { id: 'cat-bgm', title: 'BGM', color: '#7C3AED', accentColor: '#4C1D95', coverArt: 'svg:amber' },
  { id: 'cat-2000s', title: '2000s Hits', color: '#0D9488', accentColor: '#134E4A', coverArt: COVER_IMAGES.yuvan },
  { id: 'cat-latest', title: 'Latest Hits', color: '#1DB954', accentColor: '#14532D', coverArt: COVER_IMAGES.latest },
];

export function getCatalogHomeData(mirrorUrl: string): HomeData {
  const byId = (id: string) => CATALOG_COLLECTIONS.find((c) => c.id === id)!;

  return {
    source: 'catalog',
    sourceMode: 'auto',
    mirrorUrl,
    quickAccess: [
      byId('col-daily-tamil'),
      byId('col-latest-mp3'),
      byId('col-90s-2000s'),
      byId('col-top-directors'),
    ],
    sections: [
      {
        id: 'sec-latest',
        title: 'Latest Tamil MP3 Songs',
        items: [byId('col-latest-mp3'), byId('col-daily-tamil'), byId('col-anirudh'), byId('col-harris')],
      },
      {
        id: 'sec-trending',
        title: 'Trending Hits',
        items: [byId('col-anirudh'), byId('col-rahman'), byId('col-yuvan'), byId('col-90s-2000s')],
      },
      {
        id: 'sec-directors',
        title: 'Music Director Collections',
        items: [byId('col-anirudh'), byId('col-rahman'), byId('col-ilaiyaraaja'), byId('col-yuvan'), byId('col-harris')],
      },
      {
        id: 'sec-singers',
        title: 'Singer Hits',
        items: [byId('col-sid-sriram'), byId('col-spb'), byId('col-shreya')],
      },
    ],
  };
}

export function getCatalogCollectionByUrl(url: string): Collection | null {
  const direct = CATALOG_COLLECTIONS.find((c) => c.url === url || c.id === url);
  if (direct) return direct;

  // Handle category pseudo-collections
  const cat = SEARCH_CATEGORIES.find((c) => `isaimini-catalog://category/${c.id}` === url || c.id === url);
  if (cat) {
    const matchingTracks = ALL_TRACKS.filter(
      (t) => t.category?.toLowerCase() === cat.title.toLowerCase()
    );
    return {
      id: cat.id,
      title: cat.title,
      subtitle: `${cat.title} · Tamil MP3 Collection`,
      description: `Curated ${cat.title} MP3 tracks from Isaimini & Tamil Cinema archives.`,
      type: 'category',
      musicDirector: 'Various Composers',
      year: 'Curated Mix',
      coverArt: cat.coverArt,
      accentColor: cat.accentColor,
      url: `isaimini-catalog://category/${cat.id}`,
      tracks: matchingTracks.length > 0 ? matchingTracks : ALL_TRACKS.slice(0, 6),
    };
  }

  return null;
}

export function getCatalogTrackByUrl(url: string): Track | null {
  return ALL_TRACKS.find((t) => t.songPageUrl === url || t.id === url) ?? null;
}

export function searchCatalog(query: string, category?: string): { tracks: Track[]; collections: Collection[] } {
  const q = query.trim().toLowerCase();
  const catFilter = category?.trim().toLowerCase();

  let tracks = ALL_TRACKS;
  if (catFilter) {
    tracks = tracks.filter((t) => t.category?.toLowerCase().includes(catFilter));
  }
  if (q) {
    tracks = tracks.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.album.toLowerCase().includes(q) ||
        (t.musicDirector?.toLowerCase().includes(q) ?? false) ||
        (t.category?.toLowerCase().includes(q) ?? false)
    );
  }

  const collections = q
    ? CATALOG_COLLECTIONS.filter(
        (c) =>
          c.title.toLowerCase().includes(q) ||
          c.subtitle.toLowerCase().includes(q) ||
          c.musicDirector.toLowerCase().includes(q)
      )
    : [];

  return { tracks, collections };
}

export function getAllCatalogTracks(): Track[] {
  return ALL_TRACKS;
}
