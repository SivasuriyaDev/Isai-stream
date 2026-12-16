export type AudioQuality = '320kbps' | '128kbps';

export type AudioSourceMode = 'auto' | 'saavn' | 'isaimini' | 'itunes';

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  musicDirector?: string;
  year?: string;
  durationSec: number;
  coverArt: string;
  accentColor: string;
  songPageUrl: string;
  mp3Url320?: string;
  mp3Url128?: string;
  quality: AudioQuality;
  category?: string;
}

export interface Collection {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  type: 'album' | 'playlist' | 'director' | 'singer' | 'category';
  musicDirector: string;
  year: string;
  coverArt: string;
  accentColor: string;
  url: string;
  tracks: Track[];
  trackCount?: number;
}

export interface HomeSection {
  id: string;
  title: string;
  items: Collection[];
}

export interface HomeData {
  source: 'live' | 'saavn' | 'itunes' | 'catalog';
  sourceMode: AudioSourceMode;
  mirrorUrl: string;
  quickAccess: Collection[];
  sections: HomeSection[];
}

export interface SearchResult {
  query: string;
  source: 'live' | 'saavn' | 'itunes' | 'catalog';
  tracks: Track[];
  collections: Collection[];
}

export interface UserPlaylist {
  id: string;
  name: string;
  description: string;
  createdAt: number;
  tracks: Track[];
  coverArt?: string;
  accentColor?: string;
}

export type RepeatMode = 'off' | 'all' | 'one';
