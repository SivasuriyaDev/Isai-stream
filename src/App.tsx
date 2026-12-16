import { useCallback, useEffect, useState } from 'react';
import type { Collection, HomeData, UserPlaylist } from '../lib/types.ts';
import { BottomNav, type NavTab } from './components/BottomNav.tsx';
import { CollectionView } from './components/CollectionView.tsx';
import { DesktopSidebar } from './components/DesktopSidebar.tsx';
import { HomeView } from './components/HomeView.tsx';
import { LibraryView } from './components/LibraryView.tsx';
import { MiniPlayer } from './components/MiniPlayer.tsx';
import { MirrorSettingsModal } from './components/MirrorSettingsModal.tsx';
import { NowPlayingSheet } from './components/NowPlayingSheet.tsx';
import { OfflineIndicator } from './components/PWAInstallButton.tsx';
import { SearchView } from './components/SearchView.tsx';
import { useAudioEngine } from './hooks/useAudioEngine.ts';
import { usePlayerStore } from './store/usePlayerStore.ts';
import { apiUrl } from './utils/api.ts';

export default function App() {
  useAudioEngine();

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [homeData, setHomeData] = useState<HomeData | null>(null);
  const [homeLoading, setHomeLoading] = useState(true);
  const [homeError, setHomeError] = useState<string | null>(null);

  const [activeCollection, setActiveCollection] = useState<Collection | null>(null);
  const [collectionLoading, setCollectionLoading] = useState(false);
  const [activeLibraryViewId, setActiveLibraryViewId] = useState<string | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const likedSongs = usePlayerStore((s) => s.likedSongs);
  const recentlyPlayed = usePlayerStore((s) => s.recentlyPlayed);
  const playlists = usePlayerStore((s) => s.playlists);
  const deletePlaylist = usePlayerStore((s) => s.deletePlaylist);

  const fetchHome = useCallback(async () => {
    setHomeLoading(true);
    setHomeError(null);
    try {
      const res = await fetch(apiUrl('/api/isaimini/home'));
      if (!res.ok) throw new Error('Failed to load Isaimini feed');
      const data = (await res.json()) as HomeData;
      setHomeData(data);
    } catch {
      setHomeError('Could not load home feed. Check your connection or mirror URL.');
    } finally {
      setHomeLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHome();
  }, [fetchHome]);

  const handleOpenCollection = async (col: Collection) => {
    setActiveLibraryViewId(null);
    setActiveCollection(col);

    const shouldExpand =
      !col.tracks ||
      col.tracks.length === 0 ||
      (col.url.startsWith('isaimini-catalog://') && col.tracks.length < 15);

    if (shouldExpand) {
      setCollectionLoading(true);
      try {
        const res = await fetch(
          apiUrl(`/api/isaimini/collection?url=${encodeURIComponent(col.url)}`)
        );
        if (res.ok) {
          const full = (await res.json()) as Collection;
          setActiveCollection(full);
        }
      } catch {
        // Keep preview metadata on error
      } finally {
        setCollectionLoading(false);
      }
    }
  };

  const handleOpenCategory = async (
    categoryId: string,
    title: string,
    coverArt: string,
    accentColor: string
  ) => {
    const pseudoUrl = `isaimini-catalog://category/${categoryId}`;
    setActiveLibraryViewId(null);
    setActiveCollection({
      id: categoryId,
      title,
      subtitle: `${title} · Tamil MP3`,
      description: `Curated ${title} MP3 collection`,
      type: 'category',
      musicDirector: 'Various Composers',
      year: 'Curated Mix',
      coverArt,
      accentColor,
      url: pseudoUrl,
      tracks: [],
    });
    setCollectionLoading(true);
    try {
      const res = await fetch(
        apiUrl(`/api/isaimini/collection?url=${encodeURIComponent(pseudoUrl)}`)
      );
      if (res.ok) {
        const full = (await res.json()) as Collection;
        setActiveCollection(full);
      }
    } finally {
      setCollectionLoading(false);
    }
  };

  const handleSelectTab = (tab: NavTab) => {
    setActiveTab(tab);
    setActiveCollection(null);
    setActiveLibraryViewId(null);
  };

  const handleOpenLikedSongs = () => {
    setActiveCollection(null);
    setActiveLibraryViewId('pl-liked');
  };

  const handleOpenRecentlyPlayed = () => {
    setActiveCollection(null);
    setActiveLibraryViewId('pl-recent');
  };

  const handleOpenUserPlaylist = (pl: UserPlaylist) => {
    setActiveCollection(null);
    setActiveLibraryViewId(pl.id);
  };

  const handleCreateQuickPlaylist = () => {
    setActiveCollection(null);
    setActiveLibraryViewId(null);
    setActiveTab('library');
  };

  // Build reactive collection object when viewing Liked Songs, Recently Played, or User Playlist
  let resolvedLibraryCollection: Collection | null = null;
  if (activeLibraryViewId === 'pl-liked') {
    resolvedLibraryCollection = {
      id: 'pl-liked',
      title: 'Liked Songs',
      subtitle: 'Your favorite Tamil MP3 tracks',
      description: 'Saved tracks stored locally on your device.',
      type: 'playlist',
      musicDirector: 'Personal Collection',
      year: 'Saved Offline',
      coverArt: 'svg:liked',
      accentColor: '#450AF5',
      url: 'local://liked',
      tracks: likedSongs,
    };
  } else if (activeLibraryViewId === 'pl-recent') {
    resolvedLibraryCollection = {
      id: 'pl-recent',
      title: 'Recently Played',
      subtitle: 'Your listening history',
      description: 'Recently streamed MP3 songs.',
      type: 'playlist',
      musicDirector: 'Listening History',
      year: 'Recent',
      coverArt: 'svg:recent',
      accentColor: '#065F46',
      url: 'local://recent',
      tracks: recentlyPlayed,
    };
  } else if (activeLibraryViewId) {
    const found = playlists.find((p) => p.id === activeLibraryViewId);
    if (found) {
      resolvedLibraryCollection = {
        id: found.id,
        title: found.name,
        subtitle: found.description,
        description: found.description,
        type: 'playlist',
        musicDirector: 'Custom Playlist',
        year: new Date(found.createdAt).getFullYear().toString(),
        coverArt: found.coverArt || found.tracks[0]?.coverArt || 'svg:indigo',
        accentColor: found.accentColor || '#1B5E3A',
        url: `local://playlist/${found.id}`,
        tracks: found.tracks,
      };
    }
  }

  return (
    <div className="min-h-screen bg-[#121212] text-white flex">
      <OfflineIndicator />

      <DesktopSidebar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onOpenLikedSongs={handleOpenLikedSongs}
        onOpenUserPlaylist={handleOpenUserPlaylist}
        onCreateQuickPlaylist={handleCreateQuickPlaylist}
      />

      <main className="flex-1 min-w-0 overflow-x-hidden bg-[#121212]">
        {resolvedLibraryCollection ? (
          <CollectionView
            collection={resolvedLibraryCollection}
            isUserPlaylist
            onBack={() => setActiveLibraryViewId(null)}
            onDeletePlaylist={(id) => {
              deletePlaylist(id);
              setActiveLibraryViewId(null);
            }}
          />
        ) : activeCollection ? (
          <CollectionView
            collection={activeCollection}
            loading={collectionLoading}
            onBack={() => setActiveCollection(null)}
          />
        ) : activeTab === 'home' ? (
          <HomeView
            homeData={homeData}
            loading={homeLoading}
            error={homeError}
            onRetry={fetchHome}
            onOpenCollection={handleOpenCollection}
            onOpenLikedSongs={handleOpenLikedSongs}
            onOpenRecentlyPlayed={handleOpenRecentlyPlayed}
            onOpenSettings={() => setIsSettingsOpen(true)}
          />
        ) : activeTab === 'search' ? (
          <SearchView
            onOpenCollection={handleOpenCollection}
            onOpenCategory={handleOpenCategory}
          />
        ) : (
          <LibraryView
            onOpenLikedSongs={handleOpenLikedSongs}
            onOpenRecentlyPlayed={handleOpenRecentlyPlayed}
            onOpenUserPlaylist={handleOpenUserPlaylist}
            onOpenSettings={() => setIsSettingsOpen(true)}
          />
        )}
      </main>

      <MiniPlayer />
      <BottomNav activeTab={activeTab} onSelectTab={handleSelectTab} />
      <NowPlayingSheet />

      <MirrorSettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onMirrorUpdated={fetchHome}
      />
    </div>
  );
}
