'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { useMemo, useState, type RefObject } from 'react';
import type { MenuItem } from '../data';
import { TOOL_CATEGORIES } from '../data';
import type { HomeCategoryFilter } from './HomePage';
import { CATEGORY_ICON_BADGE, CATEGORY_ICON_COLOR, ToolIcon } from './ToolIcon';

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
  slate: 'bg-rose-500',
};

const CATEGORY_CARD_SURFACE: Record<string, string> = {
  blue: 'bg-blue-50/50 border-blue-200/75 hover:border-blue-300 hover:bg-blue-50/80 dark:bg-blue-950/20 dark:border-blue-900/50 dark:hover:border-blue-700/70 dark:hover:bg-blue-950/35',
  green: 'bg-emerald-50/50 border-emerald-200/75 hover:border-emerald-300 hover:bg-emerald-50/80 dark:bg-emerald-950/20 dark:border-emerald-900/50 dark:hover:border-emerald-700/70 dark:hover:bg-emerald-950/35',
  cyan: 'bg-cyan-50/50 border-cyan-200/75 hover:border-cyan-300 hover:bg-cyan-50/80 dark:bg-cyan-950/20 dark:border-cyan-900/50 dark:hover:border-cyan-700/70 dark:hover:bg-cyan-950/35',
  purple: 'bg-violet-50/50 border-violet-200/75 hover:border-violet-300 hover:bg-violet-50/80 dark:bg-violet-950/20 dark:border-violet-900/50 dark:hover:border-violet-700/70 dark:hover:bg-violet-950/35',
  amber: 'bg-amber-50/50 border-amber-200/75 hover:border-amber-300 hover:bg-amber-50/80 dark:bg-amber-950/20 dark:border-amber-900/50 dark:hover:border-amber-700/70 dark:hover:bg-amber-950/35',
  slate: 'bg-rose-50/50 border-rose-200/75 hover:border-rose-300 hover:bg-rose-50/80 dark:bg-rose-950/20 dark:border-rose-900/50 dark:hover:border-rose-700/70 dark:hover:bg-rose-950/35',
};

const CATEGORY_GLOW: Record<string, string> = {
  blue: 'bg-blue-400/15 dark:bg-blue-400/15',
  green: 'bg-emerald-400/15 dark:bg-emerald-400/15',
  cyan: 'bg-cyan-400/15 dark:bg-cyan-400/15',
  purple: 'bg-violet-400/15 dark:bg-violet-400/15',
  amber: 'bg-amber-400/15 dark:bg-amber-400/15',
  slate: 'bg-rose-400/15 dark:bg-rose-400/15',
};

const CATEGORY_PILL: Record<string, string> = {
  blue: 'bg-blue-100/80 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  green: 'bg-emerald-100/80 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  cyan: 'bg-cyan-100/80 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300',
  purple: 'bg-violet-100/80 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300',
  amber: 'bg-amber-100/80 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  slate: 'bg-rose-100/80 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300',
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
      ? 'grid grid-cols-2 gap-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6'
      : 'grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6';

  const renderCard = (item: MenuItem, index = 0) => {
    const isPinned = favorites.includes(item.id);
    const cat = TOOL_CATEGORIES[item.category];
    const iconBadgeClass = CATEGORY_ICON_BADGE[cat.color] || CATEGORY_ICON_BADGE.slate;
    const cardSurface = CATEGORY_CARD_SURFACE[cat.color] || CATEGORY_CARD_SURFACE.slate;
    const glowClass = CATEGORY_GLOW[cat.color] || CATEGORY_GLOW.slate;
    const pillClass = CATEGORY_PILL[cat.color] || CATEGORY_PILL.slate;
    const cardDelay = Math.min(index * 0.022, 0.24);

    if (density === 'compact') {
      return (
        <motion.div
          key={item.id}
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.05 }}
          transition={{ duration: 0.3, delay: cardDelay, ease: [0.22, 1, 0.36, 1] }}
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.985 }}
          role="button"
          tabIndex={0}
          onClick={() => onOpenTool(item.id)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onOpenTool(item.id);
            }
          }}
          className={`group flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-2.5 py-2 transition-colors duration-150 hover:shadow-xs focus:outline-none focus:ring-2 focus:ring-blue-500/30 ${cardSurface}`}
          title={item.description}
        >
          <div className="flex min-w-0 items-center gap-2">
            <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border ${iconBadgeClass}`}>
              <ToolIcon toolId={item.id} category={item.category} className="h-3.5 w-3.5" />
            </span>
            <Link
              href={`/app/${item.id}`}
              onClick={(e) => {
                e.stopPropagation();
                onOpenTool(item.id);
              }}
              className="truncate text-xs font-bold text-slate-950 dark:text-white"
            >
              {item.label}
            </Link>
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
                  : 'text-slate-400 opacity-0 hover:text-slate-700 group-hover:opacity-100 focus:opacity-100 dark:text-zinc-500 dark:hover:text-zinc-200'
              }`}
              title={isPinned ? 'Unpin tool' : 'Pin tool'}
              aria-label={isPinned ? `Unpin ${item.label}` : `Pin ${item.label}`}
            >
              <svg className="h-3.5 w-3.5" fill={isPinned ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
              </svg>
            </button>
          </div>
        </motion.div>
      );
    }

    return (
      <motion.div
        key={item.id}
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.05 }}
        transition={{ duration: 0.32, delay: cardDelay, ease: [0.22, 1, 0.36, 1] }}
        whileHover={{ y: -3 }}
        whileTap={{ scale: 0.985 }}
        role="button"
        tabIndex={0}
        onClick={() => onOpenTool(item.id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpenTool(item.id);
          }
        }}
        className={`group relative flex min-w-0 cursor-pointer flex-col justify-between overflow-hidden rounded-xl border p-2.5 sm:p-3.5 transition-shadow duration-150 hover:shadow-md hover:shadow-slate-900/5 focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:hover:shadow-black/30 ${cardSurface}`}
      >
        {/* Subtle Ambient Corner Glow */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute -top-7 -right-7 h-20 w-20 rounded-full blur-xl transition-opacity duration-200 opacity-75 group-hover:opacity-100 ${glowClass}`}
        />

        <div className="relative min-w-0">
          <div className="flex items-start justify-between gap-1.5 sm:gap-2">
            <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
              <span className={`flex h-7 w-7 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg sm:rounded-xl border shadow-2xs transition-transform duration-150 group-hover:scale-105 ${iconBadgeClass}`}>
                <ToolIcon toolId={item.id} category={item.category} className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </span>
              <div className="min-w-0">
                <h3 className="truncate text-xs sm:text-[13.5px] font-bold tracking-tight text-slate-950 dark:text-white">
                  <Link
                    href={`/app/${item.id}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenTool(item.id);
                    }}
                    className="hover:underline focus:outline-none"
                  >
                    {item.label}
                  </Link>
                </h3>
                <span className={`mt-0.5 inline-block max-w-full truncate rounded-full px-1.5 sm:px-2 py-0.5 text-[9.5px] sm:text-[10px] font-bold ${pillClass}`}>
                  {item.group || cat.label}
                </span>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleFavorite(item.id);
                }}
                className={`rounded-md p-1 transition-colors ${
                  isPinned
                    ? 'text-amber-500 opacity-100'
                    : 'text-slate-400 opacity-0 hover:text-slate-700 group-hover:opacity-100 focus:opacity-100 dark:text-zinc-500 dark:hover:text-zinc-200'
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
            </div>
          </div>

          <div className="mt-1.5 sm:mt-2.5 flex items-end justify-between gap-1.5 sm:gap-2">
            <p className="line-clamp-1 sm:line-clamp-2 flex-1 text-[11px] sm:text-xs font-medium leading-[1.35] sm:leading-[1.45] text-slate-600 dark:text-zinc-300">
              {item.description}
            </p>
            <svg
              className="hidden sm:block h-3.5 w-3.5 shrink-0 text-slate-400 transition-all duration-150 group-hover:translate-x-0.5 group-hover:text-slate-900 dark:text-zinc-500 dark:group-hover:text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M9 5l7 7-7 7" />
            </svg>
          </div>
        </div>
      </motion.div>
    );
  };

  return (
    <div className="min-w-0 w-full">
      {/* Sticky Search & Filter Toolbar */}
      <div className="sticky top-12 sm:top-14 z-30 -mx-3 sm:-mx-6 lg:-mx-8 xl:-mx-10 mb-3.5 sm:mb-7 border-b border-slate-200/80 bg-white/95 px-3 sm:px-6 lg:px-8 xl:px-10 py-2 sm:py-3.5 backdrop-blur-xl dark:border-zinc-800/80 dark:bg-zinc-950/95">
        <div className="flex flex-col gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:justify-between">
            {/* Pill Search Input */}
            <div className="relative flex-1 sm:max-w-md">
              <svg
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 sm:h-4 sm:w-4 -translate-y-1/2 text-blue-600 dark:text-cyan-400"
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
                placeholder={`Search ${menuItems.length} tools, ISO/EMV tags...`}
                className="h-8.5 sm:h-9 w-full rounded-full border border-slate-200/90 bg-slate-50/90 pl-8.5 sm:pl-10 pr-12 sm:pr-14 text-xs sm:text-sm font-medium text-slate-950 placeholder:text-slate-500 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15 dark:border-zinc-800 dark:bg-zinc-900 dark:text-white dark:placeholder:text-zinc-400 dark:focus:border-cyan-500 dark:focus:bg-zinc-950"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full px-2 py-0.5 text-[11px] font-semibold text-slate-500 hover:bg-slate-200 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white"
                >
                  Clear
                </button>
              ) : (
                <kbd className="hidden sm:inline-block pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded-full border border-slate-200 bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-400">
                  /
                </kbd>
              )}
            </div>

            {/* Compact Mobile Density Toggle */}
            <button
              type="button"
              onClick={() => setDensity((d) => (d === 'comfortable' ? 'compact' : 'comfortable'))}
              className="inline-flex sm:hidden h-8.5 shrink-0 items-center justify-center rounded-full border border-slate-200/90 bg-slate-50 px-2.5 text-[11px] font-bold text-slate-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
              title="Toggle card density"
            >
              {density === 'comfortable' ? 'Compact' : 'Cards'}
            </button>

            {/* Right Controls: Count + Pill Density Toggle (Tablet/Desktop) */}
            <div className="hidden sm:flex items-center justify-between gap-3 sm:justify-end">
              <span className="font-mono text-xs font-semibold text-slate-600 dark:text-zinc-300">
                {filteredItems.length} of {menuItems.length} tools
              </span>

              <div className="inline-flex rounded-full border border-slate-200/90 bg-slate-100/80 p-0.5 dark:border-zinc-800 dark:bg-zinc-900">
                <button
                  type="button"
                  onClick={() => setDensity('comfortable')}
                  className={`relative rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${
                    density === 'comfortable'
                      ? 'text-slate-950 dark:text-white'
                      : 'text-slate-600 hover:text-slate-950 dark:text-zinc-400 dark:hover:text-zinc-100'
                  }`}
                  title="Card view"
                >
                  {density === 'comfortable' && (
                    <motion.span
                      layoutId="home-tools-density-pill"
                      transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-white shadow-2xs dark:bg-zinc-800"
                    />
                  )}
                  <span className="relative z-10">Cards</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDensity('compact')}
                  className={`relative rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${
                    density === 'compact'
                      ? 'text-slate-950 dark:text-white'
                      : 'text-slate-600 hover:text-slate-950 dark:text-zinc-400 dark:hover:text-zinc-100'
                  }`}
                  title="Compact view"
                >
                  {density === 'compact' && (
                    <motion.span
                      layoutId="home-tools-density-pill"
                      transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-white shadow-2xs dark:bg-zinc-800"
                    />
                  )}
                  <span className="relative z-10">Compact</span>
                </button>
              </div>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={() => onCategoryChange('all')}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-all ${
                activeCategory === 'all'
                  ? 'border-blue-600 bg-linear-to-r from-blue-600 to-cyan-600 text-white shadow-2xs dark:border-blue-500 dark:from-blue-500 dark:to-cyan-500'
                  : 'border-slate-200/90 bg-white text-slate-700 hover:border-slate-300 hover:text-slate-950 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:text-white'
              }`}
            >
              All
              <span className="font-mono text-[10px] opacity-80">{menuItems.length}</span>
            </motion.button>

            {favorites.length > 0 && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => onCategoryChange('pinned')}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-all ${
                  activeCategory === 'pinned'
                    ? 'border-amber-500 bg-amber-500 text-white shadow-2xs'
                    : 'border-slate-200/90 bg-white text-slate-700 hover:border-slate-300 hover:text-slate-950 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:text-white'
                }`}
              >
                <span className={activeCategory === 'pinned' ? 'text-white' : 'text-amber-500'}>★</span>
                Pinned
                <span className="font-mono text-[10px] opacity-80">{favorites.length}</span>
              </motion.button>
            )}

            {Object.entries(TOOL_CATEGORIES).map(([catId, category]) => {
              const isActive = activeCategory === catId;
              const dotClass = CATEGORY_DOT[category.color] || CATEGORY_DOT.slate;

              return (
                <motion.button
                  key={catId}
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  onClick={() => onCategoryChange(catId as keyof typeof TOOL_CATEGORIES)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-all ${
                    isActive
                      ? 'border-blue-600 bg-linear-to-r from-blue-600 to-cyan-600 text-white shadow-2xs dark:border-blue-500 dark:from-blue-500 dark:to-cyan-500'
                      : 'border-slate-200/90 bg-white text-slate-700 hover:border-slate-300 hover:text-slate-950 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:text-white'
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${isActive ? 'bg-white' : dotClass}`} />
                  {category.label}
                  <span className="font-mono text-[10px] opacity-80">{categoryCounts[catId] || 0}</span>
                </motion.button>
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
        <div className="space-y-5 sm:space-y-9">
          {/* Pinned Section */}
          {pinnedItems.length > 0 && (
            <div>
              <div className="mb-2 sm:mb-3 flex items-center gap-2">
                <span className="text-xs text-amber-500">★</span>
                <h2 className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-zinc-300">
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

          {/* Compact Inline Recent Bar (1-line horizontal scroll on mobile) */}
          {recentItems.length > 0 && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-2.5 py-1.5 dark:border-zinc-800/80 dark:bg-zinc-900/50">
              <div className="no-scrollbar flex flex-nowrap sm:flex-wrap items-center gap-1.5 min-w-0 overflow-x-auto">
                <span className="shrink-0 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mr-0.5">
                  Recent ({recentItems.length}):
                </span>
                {recentItems.map((item) => {
                  const cat = TOOL_CATEGORIES[item.category];
                  const iconColor = CATEGORY_ICON_COLOR[cat.color] || CATEGORY_ICON_COLOR.slate;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onOpenTool(item.id)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-full border border-slate-200/90 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-800 transition-colors hover:border-blue-400 hover:text-blue-700 dark:border-zinc-700/80 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:border-cyan-500 dark:hover:text-cyan-300"
                    >
                      <ToolIcon toolId={item.id} category={item.category} className={`h-3 w-3 shrink-0 ${iconColor}`} />
                      <span className="truncate max-w-32 sm:max-w-36">{item.label}</span>
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={onClearRecent}
                className="shrink-0 font-mono text-[10px] font-semibold text-slate-400 transition-colors hover:text-rose-600 dark:text-zinc-500 dark:hover:text-rose-400"
              >
                Clear
              </button>
            </div>
          )}

          {/* Category Sections */}
          {Object.entries(TOOL_CATEGORIES).map(([catId, category]) => {
            const catItems = menuItems.filter((item) => item.category === catId);
            if (catItems.length === 0) return null;
            const dotClass = CATEGORY_DOT[category.color] || CATEGORY_DOT.slate;

            return (
              <div key={catId}>
                <motion.div
                  initial={{ opacity: 0, x: -10 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, amount: 0.5 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className="mb-2 sm:mb-3 flex items-center gap-2"
                >
                  <span className={`h-2 w-2 rounded-full ${dotClass}`} />
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                    {category.label}
                  </h2>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700 dark:bg-zinc-800 dark:text-zinc-200">
                    {catItems.length}
                  </span>
                  <div className="h-px flex-1 bg-slate-200/80 dark:bg-zinc-800" />
                </motion.div>
                <div className={gridClass}>{catItems.map((item, idx) => renderCard(item, idx))}</div>
              </div>
            );
          })}
        </div>
      ) : (
        <motion.div
          key={`${activeCategory}-${density}`}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className={gridClass}
        >
          {filteredItems.map((item, idx) => renderCard(item, idx))}
        </motion.div>
      )}
    </div>
  );
};
