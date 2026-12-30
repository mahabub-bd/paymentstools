import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { menuItems, TOOL_CATEGORIES } from '../data';
import { useToolPreferences } from '../hooks/useToolPreferences';
import { CommandPalette } from './CommandPalette';
import { HomePageFooter } from './HomePageFooter';
import { HomePageHeader } from './HomePageHeader';
import { HomePageHero } from './HomePageHero';
import { HomePageTools } from './HomePageTools';

export type HomeCategoryFilter = 'all' | 'pinned' | keyof typeof TOOL_CATEGORIES;

const HomePage = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<HomeCategoryFilter>('all');
  const [paletteOpen, setPaletteOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const { favorites, recentTools, toggleFavorite, recordRecent } = useToolPreferences();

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
    navigate(`/app/${toolId}`);
  };

  const primaryToolId = recentTools[0] || favorites[0] || 'bitmap';

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900 dark:bg-zinc-950 dark:text-zinc-100 transition-colors duration-150">
      <HomePageHeader
        totalTools={menuItems.length}
        primaryToolId={primaryToolId}
        onOpenPalette={() => setPaletteOpen(true)}
      />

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

        <section className="mx-auto max-w-7xl px-4 sm:px-6 py-8">
          <HomePageTools
            menuItems={menuItems}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            activeCategory={activeCategory}
            onCategoryChange={setActiveCategory}
            favorites={favorites}
            onToggleFavorite={toggleFavorite}
            onOpenTool={handleOpenTool}
            searchInputRef={searchInputRef}
          />
        </section>
      </main>

      <HomePageFooter />

      <CommandPalette
        isOpen={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        menuItems={menuItems}
        favorites={favorites}
        recentTools={recentTools}
        onSelectTool={handleOpenTool}
        onToggleFavorite={toggleFavorite}
      />
    </div>
  );
};

export default HomePage;
