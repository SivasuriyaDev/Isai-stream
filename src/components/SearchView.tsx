import React, { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
import { SEARCH_CATEGORIES } from '../../lib/catalog.ts';
import type { Collection, SearchResult, Track } from '../../lib/types.ts';
import { usePlayerStore } from '../store/usePlayerStore.ts';
import { ArtworkCover } from './ArtworkCover.tsx';
import { TrackActionSheet } from './TrackActionSheet.tsx';
import { TrackRow } from './TrackRow.tsx';
import { apiUrl } from '../utils/api.ts';

interface SearchViewProps {
  onOpenCollection: (collection: Collection) => void;
  onOpenCategory: (categoryId: string, title: string, coverArt: string, accentColor: string) => void;
}

export const SearchView: React.FC<SearchViewProps> = ({
  onOpenCollection,
  onOpenCategory,
}) => {
  const playTrack = usePlayerStore((s) => s.playTrack);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [menuTrack, setMenuTrack] = useState<Track | null>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults(null);
      setLoading(false);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          apiUrl(`/api/isaimini/search?q=${encodeURIComponent(trimmed)}`)
        );
        if (res.ok) {
          const data = (await res.json()) as SearchResult;
          setResults(data);
        }
      } catch {
        // Ignore transient errors
      } finally {
        setLoading(false);
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [query]);

  return (
    <div className="pb-36 md:pb-24 px-4 sm:px-6 pt-5">
      <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white mb-4">
        Search
      </h1>

      {/* Search Bar */}
      <div className="sticky top-3 z-20 mb-6">
        <div className="relative flex items-center">
          <Search
            aria-hidden="true"
            className="w-5 h-5 text-[#121212] absolute left-3.5 pointer-events-none"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Songs, albums, singers, music directors"
            aria-label="Search MP3 songs, albums, singers, and music directors"
            className="w-full h-12 pl-11 pr-11 rounded-md bg-white text-[#121212] placeholder-[#525252] text-sm font-medium shadow-md focus:outline-none focus:ring-2 focus:ring-[#1DB954]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-1 min-w-[44px] min-h-[44px] flex items-center justify-center text-[#525252] hover:text-black"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Browse Categories or Instant Search Results */}
      {!query.trim() ? (
        <section aria-labelledby="browse-all-heading">
          <h2 id="browse-all-heading" className="text-base font-bold text-white mb-3.5">
            Browse all
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {SEARCH_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() =>
                  onOpenCategory(cat.id, cat.title, cat.coverArt, cat.accentColor)
                }
                style={{ backgroundColor: cat.color }}
                className="relative h-24 sm:h-28 rounded-lg p-3.5 text-left overflow-hidden hover:brightness-110 active:scale-[0.98] transition-all shadow-md"
              >
                <span className="relative z-10 text-base font-bold text-white leading-tight block max-w-[70%]">
                  {cat.title}
                </span>
                <div className="absolute -bottom-2 -right-3 w-16 h-16 sm:w-20 sm:h-20 rotate-[24deg] rounded-md overflow-hidden shadow-xl">
                  <ArtworkCover
                    src={cat.coverArt}
                    alt={cat.title}
                    className="w-full h-full"
                  />
                </div>
              </button>
            ))}
          </div>
        </section>
      ) : loading && !results ? (
        <div className="space-y-2.5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-14 rounded-lg bg-[#181818] animate-pulse" />
          ))}
        </div>
      ) : results && (results.tracks.length > 0 || results.collections.length > 0) ? (
        <div className="space-y-6">
          {results.collections.length > 0 && (
            <section>
              <h2 className="text-base font-bold text-white mb-3">
                Playlists & Albums
              </h2>
              <div className="flex gap-3.5 overflow-x-auto no-scrollbar md:grid md:grid-cols-4 lg:grid-cols-5">
                {results.collections.map((col) => (
                  <button
                    key={col.id}
                    type="button"
                    onClick={() => onOpenCollection(col)}
                    className="w-[144px] md:w-auto shrink-0 text-left rounded-lg md:p-3 md:bg-[#181818]/80 md:hover:bg-[#242424] transition-colors"
                  >
                    <ArtworkCover
                      src={col.coverArt}
                      alt={col.title}
                      className="w-full aspect-square rounded-md shadow-md"
                    />
                    <p className="mt-2 text-sm font-semibold text-white truncate">
                      {col.title}
                    </p>
                    <p className="text-xs text-[#B3B3B3] truncate mt-0.5">
                      {col.musicDirector}
                    </p>
                  </button>
                ))}
              </div>
            </section>
          )}

          {results.tracks.length > 0 && (
            <section>
              <h2 className="text-base font-bold text-white mb-2">MP3 Songs</h2>
              <div className="-mx-3 sm:-mx-4 space-y-0.5">
                {results.tracks.map((track, idx) => (
                  <TrackRow
                    key={track.id}
                    track={track}
                    index={idx}
                    showArtwork
                    onPlay={() => playTrack(track, results.tracks, idx)}
                    onOpenMenu={() => setMenuTrack(track)}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      ) : (
        <div className="py-16 text-center">
          <p className="text-base font-semibold text-white">
            No MP3 matches for &ldquo;{query}&rdquo;
          </p>
          <p className="text-sm text-[#B3B3B3] mt-1">
            Try searching Anirudh, Rahman, Ilaiyaraaja, Yuvan, or a Tamil song title.
          </p>
        </div>
      )}

      <TrackActionSheet track={menuTrack} onClose={() => setMenuTrack(null)} />
    </div>
  );
};
