import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  Download,
  Heart,
  ListPlus,
  Pause,
  Pencil,
  Play,
  Search,
  Shuffle,
  Trash2,
  X,
} from 'lucide-react';
import type { Collection, Track } from '../../lib/types.ts';
import { usePlayerStore } from '../store/usePlayerStore.ts';
import { formatCollectionDuration, getStreamUrl } from '../utils/format.ts';
import { ArtworkCover, useDominantColor } from './ArtworkCover.tsx';
import { TrackActionSheet } from './TrackActionSheet.tsx';
import { TrackRow } from './TrackRow.tsx';

interface CollectionViewProps {
  collection: Collection;
  loading?: boolean;
  isUserPlaylist?: boolean;
  onBack: () => void;
  onDeletePlaylist?: (id: string) => void;
}

export const CollectionView: React.FC<CollectionViewProps> = ({
  collection,
  loading = false,
  isUserPlaylist = false,
  onBack,
  onDeletePlaylist,
}) => {
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const shuffle = usePlayerStore((s) => s.shuffle);
  const likedSongs = usePlayerStore((s) => s.likedSongs);
  const playlists = usePlayerStore((s) => s.playlists);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
  const toggleLike = usePlayerStore((s) => s.toggleLike);
  const saveCollectionAsPlaylist = usePlayerStore((s) => s.saveCollectionAsPlaylist);
  const renamePlaylist = usePlayerStore((s) => s.renamePlaylist);
  const reorderPlaylistTracks = usePlayerStore((s) => s.reorderPlaylistTracks);

  const [menuTrack, setMenuTrack] = useState<Track | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(collection.title);
  const [filterQuery, setFilterQuery] = useState('');

  const dominantColor = useDominantColor(collection.coverArt, collection.accentColor || '#1B5E3A');
  const tracks = collection.tracks || [];

  const filteredEntries = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    return tracks
      .map((track, originalIndex) => ({ track, originalIndex }))
      .filter(({ track }) => {
        if (!q) return true;
        return (
          track.title.toLowerCase().includes(q) ||
          track.artist.toLowerCase().includes(q) ||
          track.album.toLowerCase().includes(q)
        );
      });
  }, [tracks, filterQuery]);

  const isPlayingThisCollection =
    isPlaying &&
    currentTrack !== null &&
    tracks.some((t) => t.id === currentTrack.id);

  const allLiked =
    tracks.length > 0 && tracks.every((t) => likedSongs.some((l) => l.id === t.id));

  const isSavedInLibrary =
    !isUserPlaylist &&
    playlists.some((p) => p.name.toLowerCase() === collection.title.toLowerCase());

  const handlePrimaryPlay = () => {
    if (tracks.length === 0) return;
    if (isPlayingThisCollection) {
      togglePlay();
      return;
    }
    const startIdx = shuffle ? Math.floor(Math.random() * tracks.length) : 0;
    playTrack(tracks[startIdx], tracks, startIdx);
  };

  const handleLikeAllOrFirst = () => {
    if (tracks.length === 0) return;
    if (allLiked) {
      tracks.forEach((t) => {
        if (likedSongs.some((l) => l.id === t.id)) toggleLike(t);
      });
    } else {
      tracks.forEach((t) => {
        if (!likedSongs.some((l) => l.id === t.id)) toggleLike(t);
      });
    }
  };

  const handleSaveToLibrary = () => {
    if (tracks.length === 0 || isUserPlaylist || isSavedInLibrary) return;
    saveCollectionAsPlaylist(
      collection.title,
      collection.description || collection.subtitle,
      tracks,
      collection.coverArt,
      collection.accentColor
    );
  };

  const handleDownloadCollection = () => {
    const target = tracks[0];
    if (!target) return;
    const url = getStreamUrl(target, target.quality || '320kbps', true);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${target.title}.mp3`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleRenameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (nameInput.trim()) {
      renamePlaylist(collection.id, nameInput.trim());
    }
    setEditingName(false);
  };

  const badgeLabel =
    collection.type === 'album'
      ? 'Album'
      : collection.type === 'director'
      ? 'Composer Mix'
      : collection.type === 'singer'
      ? 'Artist Spotlight'
      : isUserPlaylist
      ? 'Personal Playlist'
      : 'Public Playlist';

  return (
    <div className="min-h-screen pb-36 md:pb-24">
      {/* Dynamic extracted gradient header */}
      <div
        style={{
          background: `linear-gradient(180deg, ${dominantColor} 0%, rgba(18,18,18,0.88) 78%, #121212 100%)`,
        }}
        className="px-4 sm:px-6 pt-4 pb-6"
      >
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-full bg-black/30 text-white hover:bg-black/50 transition-colors"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>

          {isUserPlaylist && collection.id !== 'pl-liked' && collection.id !== 'pl-recent' && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setNameInput(collection.title);
                  setEditingName(true);
                }}
                aria-label="Rename playlist"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-black/30 text-white hover:bg-black/50"
              >
                <Pencil className="w-4 h-4" />
              </button>
              {onDeletePlaylist && (
                <button
                  type="button"
                  onClick={() => onDeletePlaylist(collection.id)}
                  aria-label="Delete playlist"
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-black/30 text-rose-300 hover:bg-black/50"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Centered Square Cover Art */}
        <div className="mt-2 flex flex-col items-center sm:flex-row sm:items-end gap-5 sm:gap-7">
          <ArtworkCover
            src={collection.coverArt}
            alt={collection.title}
            className="w-52 h-52 sm:w-56 sm:h-56 rounded-lg shadow-[0_18px_48px_rgba(0,0,0,0.65)] shrink-0"
          />

          <div className="w-full sm:flex-1 text-left">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/80 mb-1">
              {badgeLabel}
            </p>
            {editingName ? (
              <form onSubmit={handleRenameSubmit} className="flex items-center gap-2 mb-2">
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  aria-label="Edit playlist title"
                  autoFocus
                  className="flex-1 bg-black/40 border border-white/25 rounded-lg px-3 py-1.5 text-xl font-bold text-white focus:outline-none focus:border-[#1DB954]"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-full bg-[#1DB954] text-black text-xs font-bold"
                >
                  Save
                </button>
              </form>
            ) : (
              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white">
                {collection.title}
              </h1>
            )}

            <p className="text-sm text-[#E5E5E5] mt-1.5 font-medium">
              {collection.musicDirector}
            </p>
            <div className="flex items-center flex-wrap gap-1.5 text-xs text-[#B3B3B3] mt-1.5 font-mono-nums">
              <span>{collection.year}</span>
              <span aria-hidden="true">·</span>
              <span>
                {tracks.length > 0
                  ? `${tracks.length} ${tracks.length === 1 ? 'song' : 'songs'}`
                  : collection.trackCount
                  ? `${collection.trackCount} songs`
                  : '0 songs'}
              </span>
              {tracks.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{formatCollectionDuration(tracks)}</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Action Row: Like, Save to Library, Download MP3, Shuffle, Large Green Play/Pause */}
        <div className="mt-6 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleLikeAllOrFirst}
              aria-label={allLiked ? 'Remove collection from Liked Songs' : 'Like all songs'}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-[#B3B3B3] hover:text-white transition-colors"
            >
              <Heart
                className={`w-6 h-6 ${allLiked ? 'text-[#1DB954] fill-[#1DB954]' : ''}`}
              />
            </button>

            {!isUserPlaylist && (
              <button
                type="button"
                onClick={handleSaveToLibrary}
                disabled={tracks.length === 0 || isSavedInLibrary}
                aria-label={isSavedInLibrary ? 'Saved in Your Library' : 'Save playlist to Your Library'}
                title={isSavedInLibrary ? 'Saved in Your Library' : 'Save to Your Library'}
                className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full transition-colors disabled:opacity-60 ${
                  isSavedInLibrary ? 'text-[#1DB954]' : 'text-[#B3B3B3] hover:text-white'
                }`}
              >
                {isSavedInLibrary ? <Check className="w-6 h-6" /> : <ListPlus className="w-6 h-6" />}
              </button>
            )}

            <button
              type="button"
              onClick={handleDownloadCollection}
              disabled={tracks.length === 0}
              aria-label="Download MP3"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-[#B3B3B3] hover:text-white disabled:opacity-35 transition-colors"
            >
              <Download className="w-6 h-6" />
            </button>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleShuffle}
              aria-label={shuffle ? 'Disable shuffle' : 'Enable shuffle'}
              aria-pressed={shuffle}
              className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full transition-colors ${
                shuffle ? 'text-[#1DB954]' : 'text-[#B3B3B3] hover:text-white'
              }`}
            >
              <Shuffle className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={handlePrimaryPlay}
              disabled={tracks.length === 0}
              aria-label={isPlayingThisCollection ? 'Pause collection' : 'Play collection'}
              className="w-14 h-14 rounded-full bg-[#1DB954] hover:bg-[#1ED760] active:scale-95 text-black flex items-center justify-center shadow-xl transition-all disabled:opacity-40"
            >
              {isPlayingThisCollection ? (
                <Pause className="w-6 h-6 fill-black" />
              ) : (
                <Play className="w-6 h-6 fill-black ml-0.5" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Find in playlist filter for large playlists */}
      {!loading && tracks.length >= 10 && (
        <div className="px-4 sm:px-6 pb-3">
          <div className="relative flex items-center">
            <Search
              aria-hidden="true"
              className="w-4 h-4 text-[#B3B3B3] absolute left-3 pointer-events-none"
            />
            <input
              type="search"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder={`Find in ${collection.title} (${tracks.length} songs)`}
              aria-label="Find in playlist"
              className="w-full h-10 pl-9 pr-9 rounded-md bg-[#242424] text-sm text-white placeholder-[#A7A7A7] border border-white/5 focus:outline-none focus:border-[#1DB954]"
            />
            {filterQuery && (
              <button
                type="button"
                onClick={() => setFilterQuery('')}
                aria-label="Clear playlist filter"
                className="absolute right-1 min-w-[36px] min-h-[36px] flex items-center justify-center text-[#B3B3B3] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Track List */}
      <div className="px-1 sm:px-3 pt-1">
        {loading ? (
          <div className="space-y-2.5 px-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-14 rounded-lg bg-[#181818] animate-pulse" />
            ))}
          </div>
        ) : tracks.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-base font-semibold text-white">No MP3 tracks yet</p>
            <p className="text-sm text-[#B3B3B3] mt-1">
              Use the three-dot menu on any song to add tracks here.
            </p>
          </div>
        ) : filteredEntries.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <p className="text-sm font-semibold text-white">
              No songs matching &ldquo;{filterQuery}&rdquo;
            </p>
          </div>
        ) : (
          <div className="space-y-0.5">
            {filteredEntries.map(({ track, originalIndex }) => (
              <TrackRow
                key={`${track.id}-${originalIndex}`}
                track={track}
                index={originalIndex}
                showArtwork={collection.type !== 'album'}
                onPlay={() => playTrack(track, tracks, originalIndex)}
                onOpenMenu={() => setMenuTrack(track)}
                canReorder={isUserPlaylist && collection.id !== 'pl-liked' && collection.id !== 'pl-recent'}
                isFirst={originalIndex === 0}
                isLast={originalIndex === tracks.length - 1}
                onMoveUp={() => reorderPlaylistTracks(collection.id, originalIndex, originalIndex - 1)}
                onMoveDown={() => reorderPlaylistTracks(collection.id, originalIndex, originalIndex + 1)}
              />
            ))}
          </div>
        )}
      </div>

      <TrackActionSheet
        track={menuTrack}
        onClose={() => setMenuTrack(null)}
        playlistContextId={
          isUserPlaylist && collection.id !== 'pl-liked' && collection.id !== 'pl-recent'
            ? collection.id
            : undefined
        }
      />
    </div>
  );
};
