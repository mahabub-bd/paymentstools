'use client';

import { MotionConfig } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useToast } from '../contexts/ToastContext';
import { menuItems, TOOL_CATEGORIES } from '../data';
import { useToolPreferences } from '../hooks/useToolPreferences';
import { AboutModal } from './AboutModal';
import { AnnouncementBanner } from './AnnouncementBanner';
import { CommandPalette } from './CommandPalette';
import { FeedbackBugModal } from './FeedbackBugModal';
import { HomePageFooter } from './HomePageFooter';
import { HomePageHeader } from './HomePageHeader';
import { HomePageHero } from './HomePageHero';
import { HomePageSchemes } from './HomePageSchemes';
import { HomePageTools } from './HomePageTools';

export type HomeCategoryFilter = 'all' | 'pinned' | keyof typeof TOOL_CATEGORIES;

const HomePage = () => {
  const router = useRouter();
  const toast = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<HomeCategoryFilter>('all');
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackTab, setFeedbackTab] = useState<'bug' | 'feedback'>('bug');
  const searchInputRef = useRef<HTMLInputElement>(null);
  const toolsSectionRef = useRef<HTMLElement>(null);

  const { favorites, recentTools, toggleFavorite, recordRecent, clearRecent } = useToolPreferences();

  const handleToggleFavorite = useCallback(
    (toolId: string) => {
      const item = menuItems.find((m) => m.id === toolId);
      const isCurrentlyFav = favorites.includes(toolId);
      toggleFavorite(toolId);
      const label = item?.label || toolId;
      if (isCurrentlyFav) {
        toast.info('Removed from favorites', label);
      } else {
        toast.success('Added to favorites', label);
      }
    },
    [favorites, toggleFavorite, toast]
  );

  const handleClearRecent = useCallback(() => {
    clearRecent();
    toast.info('Cleared recent tools');
  }, [clearRecent, toast]);

  // Global keyboard shortcuts: Ctrl+K / Cmd+K for Command Palette, '/' for inline search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
        return;
      }

      if (
        e.key === '/' &&
        !paletteOpen &&
        !(e.target instanceof HTMLInputElement) &&
        !(e.target instanceof HTMLTextAreaElement)
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [paletteOpen]);

  const handleOpenTool = (toolId: string) => {
    recordRecent(toolId);
    router.push(`/app/${toolId}`);
  };

  const handleJumpCategory = (category: HomeCategoryFilter) => {
    setActiveCategory(category);
    setSearchQuery('');
    toolsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const primaryToolId = recentTools[0] || favorites[0] || 'bitmap';

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen w-full overflow-x-clip flex flex-col bg-white text-slate-900 dark:bg-zinc-950 dark:text-zinc-100 transition-colors duration-150">
      <HomePageHeader
        totalTools={menuItems.length}
        primaryToolId={primaryToolId}
        activeCategory={activeCategory}
        onSelectCategory={handleJumpCategory}
        onOpenPalette={() => setPaletteOpen(true)}
      />

      <AnnouncementBanner />

      <main className="flex-1">
        <HomePageHero
          totalTools={menuItems.length}
          totalCategories={Object.keys(TOOL_CATEGORIES).length}
          primaryToolId={primaryToolId}
          favorites={favorites}
          recentTools={recentTools}
          menuItems={menuItems}
          onOpenPalette={() => setPaletteOpen(true)}
          onOpenTool={handleOpenTool}
        />

        <HomePageSchemes onOpenTool={handleOpenTool} />

        <section
          ref={toolsSectionRef}
          className="mx-auto w-full max-w-400 px-3 sm:px-6 lg:px-8 xl:px-10 py-3 sm:py-8 scroll-mt-12 sm:scroll-mt-14"
        >
          <HomePageTools
            menuItems={menuItems}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            activeCategory={activeCategory}
            onCategoryChange={setActiveCategory}
            favorites={favorites}
            recentTools={recentTools}
            onToggleFavorite={handleToggleFavorite}
            onClearRecent={handleClearRecent}
            onOpenTool={handleOpenTool}
            searchInputRef={searchInputRef}
          />
        </section>
      </main>

      <HomePageFooter
        primaryToolId={primaryToolId}
        onOpenPalette={() => setPaletteOpen(true)}
        onOpenAbout={() => setAboutOpen(true)}
        onOpenFeedback={(tab = 'bug') => {
          setFeedbackTab(tab);
          setFeedbackOpen(true);
        }}
      />

      <FeedbackBugModal
        isOpen={feedbackOpen}
        onClose={() => setFeedbackOpen(false)}
        defaultTab={feedbackTab}
      />

      <AboutModal
        isOpen={aboutOpen}
        onClose={() => setAboutOpen(false)}
        totalTools={menuItems.length}
      />

      <CommandPalette
        isOpen={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        menuItems={menuItems}
        favorites={favorites}
        recentTools={recentTools}
        onSelectTool={handleOpenTool}
        onToggleFavorite={handleToggleFavorite}
      />
      </div>
    </MotionConfig>
  );
};

export default HomePage;
