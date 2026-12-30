import { useMemo, useState, type RefObject } from 'react';
import type { MenuItem } from '../data';
import { TOOL_CATEGORIES } from '../data';
import type { HomeCategoryFilter } from './HomePage';

interface HomePageToolsProps {
  menuItems: MenuItem[];
  searchQuery: string;
  onSearchChange: (value: string) => void;
  activeCategory: HomeCategoryFilter;
  onCategoryChange: (category: HomeCategoryFilter) => void;
  favorites: string[];
  recentTools: string[];
  onToggleFavorite: (toolId: string) => void;
  onClearRecent: () => void;
  onOpenTool: (toolId: string) => void;
  searchInputRef: RefObject<HTMLInputElement | null>;
}

const CATEGORY_DOT: Record<string, string> = {
  blue: 'bg-blue-500',
  green: 'bg-emerald-500',
  cyan: 'bg-cyan-500',
  purple: 'bg-violet-500',
  amber: 'bg-amber-500',
  slate: 'bg-slate-500',
};

const CATEGORY_HOVER_BORDER: Record<string, string> = {
  blue: 'hover:border-blue-500/70 dark:hover:border-blue-500/60',
  green: 'hover:border-emerald-500/70 dark:hover:border-emerald-500/60',
  cyan: 'hover:border-cyan-500/70 dark:hover:border-cyan-500/60',
  purple: 'hover:border-violet-500/70 dark:hover:border-violet-500/60',
  amber: 'hover:border-amber-500/70 dark:hover:border-amber-500/60',
  slate: 'hover:border-slate-500/70 dark:hover:border-zinc-500',
};

export const HomePageTools = ({
  menuItems,
  searchQuery,
  onSearchChange,
  activeCategory,
  onCategoryChange,
  favorites,
  recentTools,
  onToggleFavorite,
  onClearRecent,
  onOpenTool,
  searchInputRef,
}: HomePageToolsProps) => {
  const [density, setDensity] = useState<'comfortable' | 'compact'>('comfortable');

  const itemMap = useMemo(() => {
    const map = new Map<string, MenuItem>();
    menuItems.forEach((item) => map.set(item.id, item));
    return map;
  }, [menuItems]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    menuItems.forEach((item) => {
      counts[item.category] = (counts[item.category] || 0) + 1;
    });
    return counts;
  }, [menuItems]);

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return menuItems.filter((item) => {
      if (activeCategory === 'pinned' && !favorites.includes(item.id)) {
        return false;
      }
      if (activeCategory !== 'all' && activeCategory !== 'pinned' && item.category !== activeCategory) {
        return false;
      }
      if (!query) return true;

      const catLabel = TOOL_CATEGORIES[item.category].label.toLowerCase();
      return (
        item.label.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        item.id.toLowerCase().includes(query) ||
        catLabel.includes(query) ||
        (item.group && item.group.toLowerCase().includes(query))
      );
    });
  }, [menuItems, searchQuery, activeCategory, favorites]);

  const pinnedItems = useMemo(
    () =>
      favorites
        .map((id) => itemMap.get(id))
        .filter((item): item is MenuItem => Boolean(item)),
    [favorites, itemMap]
  );

  const recentItems = useMemo(
    () =>
      recentTools
        .filter((id) => !favorites.includes(id))
        .map((id) => itemMap.get(id))
        .filter((item): item is MenuItem => Boolean(item)),
    [recentTools, favorites, itemMap]
  );

  const showGroupedSections = activeCategory === 'all' && !searchQuery.trim();

  const gridClass =
    density === 'compact'
      ? 'grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5'
      : 'grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5';

  const renderCard = (item: MenuItem) => {
    const isPinned = favorites.includes(item.id);
    const cat = TOOL_CATEGORIES[item.category];
    const dotClass = CATEGORY_DOT[cat.color] || CATEGORY_DOT.slate;
    const hoverBorder = CATEGORY_HOVER_BORDER[cat.color] || CATEGORY_HOVER_BORDER.slate;

    if (density === 'compact') {
      return (
        <div
          key={item.id}
          role="button"
          tabIndex={0}
          onClick={() => onOpenTool(item.id)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onOpenTool(item.id);
            }
          }}
          className={`group flex cursor-pointer items-center justify-between gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 transition-all hover:bg-slate-50/70 focus:outline-none focus:ring-2 focus:ring-slate-900/20 dark:border-zinc-800 dark:bg-zinc-950 dark:hover:bg-zinc-900/60 dark:focus:ring-zinc-400/20 ${hoverBorder}`}
          title={item.description}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotClass}`} />
            <span className="shrink-0 text-sm leading-none">{item.icon}</span>
            <span className="truncate text-xs font-semibold text-slate-900 dark:text-zinc-100">
              {item.label}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleFavorite(item.id);
              }}
              className={`rounded p-0.5 transition-colors ${
                isPinned
                  ? 'text-amber-500 opacity-100'
                  : 'text-slate-300 opacity-0 hover:text-slate-600 group-hover:opacity-100 focus:opacity-100 dark:text-zinc-600 dark:hover:text-zinc-300'
              }`}
              title={isPinned ? 'Unpin tool' : 'Pin tool'}
              aria-label={isPinned ? `Unpin ${item.label}` : `Pin ${item.label}`}
            >
              <svg className="h-3.5 w-3.5" fill={isPinned ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
              </svg>
            </button>
            {item.shortcut && (
              <kbd className="rounded border border-slate-200 bg-slate-50 px-1 py-0.5 font-mono text-[10px] leading-none text-slate-400 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-500">
                {item.shortcut}
              </kbd>
            )}
          </div>
        </div>
      );
    }

    return (
      <div
        key={item.id}
        role="button"
        tabIndex={0}
        onClick={() => onOpenTool(item.id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpenTool(item.id);
          }
        }}
        className={`group relative flex cursor-pointer flex-col justify-between rounded-lg border border-slate-200 bg-white p-3.5 transition-all hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-slate-900/20 dark:border-zinc-800 dark:bg-zinc-950 dark:hover:bg-zinc-900/40 dark:focus:ring-zinc-400/20 ${hoverBorder}`}
      >
        <div>
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-slate-200/80 bg-slate-50 text-base leading-none dark:border-zinc-800 dark:bg-zinc-900">
                {item.icon}
              </span>
              <div className="min-w-0">
                <h3 className="truncate text-sm font-semibold text-slate-900 dark:text-zinc-100">
                  {item.label}
                </h3>
                <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-400 dark:text-zinc-500">
                  <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotClass}`} />
                  <span className="truncate">{item.group || cat.label}</span>
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleFavorite(item.id);
                }}
                className={`rounded p-1 transition-colors ${
                  isPinned
                    ? 'text-amber-500 opacity-100'
                    : 'text-slate-300 opacity-0 hover:text-slate-600 group-hover:opacity-100 focus:opacity-100 dark:text-zinc-600 dark:hover:text-zinc-300'
                }`}
                title={isPinned ? 'Unpin tool' : 'Pin tool'}
                aria-label={isPinned ? `Unpin ${item.label}` : `Pin ${item.label}`}
              >
                <svg
                  className="h-3.5 w-3.5"
                  fill={isPinned ? 'currentColor' : 'none'}
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"
                  />
                </svg>
              </button>
              {item.shortcut && (
                <kbd className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] text-slate-400 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-500">
                  {item.shortcut}
                </kbd>
              )}
            </div>
          </div>

          <p className="mt-2.5 line-clamp-2 text-xs leading-5 text-slate-500 dark:text-zinc-400">
            {item.description}
          </p>
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2 dark:border-zinc-900">
          <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400 dark:text-zinc-600">
            {cat.label}
          </span>
          <span className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-slate-400 transition-colors group-hover:text-slate-900 dark:text-zinc-500 dark:group-hover:text-zinc-100">
            Open
            <svg className="h-3 w-3 transition-transform group-hover:translate-x-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </span>
        </div>
      </div>
    );
  };

  return (
    <div>
      {/* Sticky Search & Filter Toolbar */}
      <div className="sticky top-14 z-30 -mx-4 sm:-mx-6 lg:-mx-8 xl:-mx-10 mb-7 border-b border-slate-200 bg-white/95 px-4 sm:px-6 lg:px-8 xl:px-10 py-3.5 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/95">
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            {/* Search Input */}
            <div className="relative w-full sm:max-w-md">
              <svg
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-zinc-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search 46 utilities by name, ISO/EMV tag, or protocol..."
                className="h-9 w-full rounded-md border border-slate-200 bg-slate-50 pl-9 pr-14 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-400 dark:focus:bg-zinc-950"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded px-1.5 py-0.5 text-xs text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                >
                  Clear
                </button>
              ) : (
                <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-400 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-500">
                  /
                </kbd>
              )}
            </div>

            {/* Right Controls: Count + Density Toggle */}
            <div className="flex items-center justify-between gap-3 sm:justify-end">
              <span className="font-mono text-xs text-slate-500 dark:text-zinc-500">
                {filteredItems.length} of {menuItems.length} tools
              </span>

              <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5 dark:border-zinc-800 dark:bg-zinc-900">
                <button
                  type="button"
                  onClick={() => setDensity('comfortable')}
                  className={`rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                    density === 'comfortable'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-zinc-800 dark:text-white'
                      : 'text-slate-500 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-zinc-200'
                  }`}
                  title="Card view"
                >
                  Cards
                </button>
                <button
                  type="button"
                  onClick={() => setDensity('compact')}
                  className={`rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                    density === 'compact'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-zinc-800 dark:text-white'
                      : 'text-slate-500 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-zinc-200'
                  }`}
                  title="Compact view"
                >
                  Compact
                </button>
              </div>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => onCategoryChange('all')}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                activeCategory === 'all'
                  ? 'border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-100'
              }`}
            >
              All
              <span className="font-mono text-[10px] opacity-75">{menuItems.length}</span>
            </button>

            {favorites.length > 0 && (
              <button
                type="button"
                onClick={() => onCategoryChange('pinned')}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                  activeCategory === 'pinned'
                    ? 'border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-100'
                }`}
              >
                <span className="text-amber-500">★</span>
                Pinned
                <span className="font-mono text-[10px] opacity-75">{favorites.length}</span>
              </button>
            )}

            {Object.entries(TOOL_CATEGORIES).map(([catId, category]) => {
              const isActive = activeCategory === catId;
              const dotClass = CATEGORY_DOT[category.color] || CATEGORY_DOT.slate;

              return (
                <button
                  key={catId}
                  type="button"
                  onClick={() => onCategoryChange(catId as keyof typeof TOOL_CATEGORIES)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                    isActive
                      ? 'border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-100'
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${dotClass}`} />
                  {category.label}
                  <span className="font-mono text-[10px] opacity-75">{categoryCounts[catId] || 0}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Tools Grid / Grouped Sections */}
      {filteredItems.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-200 py-16 text-center dark:border-zinc-800">
          <p className="text-sm font-medium text-slate-800 dark:text-zinc-200">
            No matching tools found
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-zinc-500">
            Try clearing your search query or switching categories.
          </p>
          <button
            type="button"
            onClick={() => {
              onSearchChange('');
              onCategoryChange('all');
            }}
            className="mt-4 inline-flex h-8 items-center rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:border-slate-900 hover:text-slate-950 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-zinc-400 dark:hover:text-white"
          >
            Reset filters
          </button>
        </div>
      ) : showGroupedSections ? (
        <div className="space-y-9">
          {/* Pinned Section */}
          {pinnedItems.length > 0 && (
            <div>
              <div className="mb-3 flex items-center gap-2">
                <span className="text-xs text-amber-500">★</span>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-zinc-300">
                  Pinned Tools
                </h2>
                <span className="font-mono text-[11px] text-slate-400 dark:text-zinc-600">
                  {pinnedItems.length}
                </span>
                <div className="h-px flex-1 bg-slate-100 dark:bg-zinc-900" />
              </div>
              <div className={gridClass}>{pinnedItems.map(renderCard)}</div>
            </div>
          )}

          {/* Recent Strip */}
          {recentItems.length > 0 && (
            <div>
              <div className="mb-3 flex items-center gap-2">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                  Recently Opened
                </h2>
                <span className="font-mono text-[11px] text-slate-400 dark:text-zinc-600">
                  {recentItems.length}
                </span>
                <div className="h-px flex-1 bg-slate-100 dark:bg-zinc-900" />
                <button
                  type="button"
                  onClick={onClearRecent}
                  className="text-[11px] text-slate-400 transition-colors hover:text-slate-700 dark:text-zinc-600 dark:hover:text-zinc-300"
                >
                  Clear
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {recentItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onOpenTool(item.id)}
                    className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-900 hover:bg-white hover:text-slate-950 dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-300 dark:hover:border-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-white"
                  >
                    <span className="text-sm leading-none">{item.icon}</span>
                    <span>{item.label}</span>
                    <span className="font-mono text-[10px] text-slate-400 dark:text-zinc-500">→</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Category Sections */}
          {Object.entries(TOOL_CATEGORIES).map(([catId, category]) => {
            const catItems = menuItems.filter((item) => item.category === catId);
            if (catItems.length === 0) return null;
            const dotClass = CATEGORY_DOT[category.color] || CATEGORY_DOT.slate;

            return (
              <div key={catId}>
                <div className="mb-3 flex items-center gap-2">
                  <span className={`h-2 w-2 rounded-full ${dotClass}`} />
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-800 dark:text-zinc-200">
                    {category.label}
                  </h2>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-500 dark:bg-zinc-900 dark:text-zinc-500">
                    {catItems.length}
                  </span>
                  <div className="h-px flex-1 bg-slate-100 dark:bg-zinc-900" />
                </div>
                <div className={gridClass}>{catItems.map(renderCard)}</div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className={gridClass}>{filteredItems.map(renderCard)}</div>
      )}
    </div>
  );
};
