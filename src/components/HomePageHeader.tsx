'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { useTheme } from '../contexts/ThemeContext';
import { TOOL_CATEGORIES } from '../data';
import { BrandLogo } from './BrandLogo';
import type { HomeCategoryFilter } from './HomePage';

interface HomePageHeaderProps {
  totalTools: number;
  primaryToolId: string;
  activeCategory: HomeCategoryFilter;
  onSelectCategory: (category: HomeCategoryFilter) => void;
  onOpenPalette: () => void;
}

export const HomePageHeader = ({
  totalTools,
  primaryToolId,
  activeCategory,
  onSelectCategory,
  onOpenPalette,
}: HomePageHeaderProps) => {
  const { theme, toggleTheme } = useTheme();

  return (
    <motion.header
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="sticky top-0 z-40 border-b border-slate-200/75 bg-white/85 backdrop-blur-xl dark:border-zinc-800/80 dark:bg-zinc-950/85"
    >
      <div className="mx-auto flex h-12 sm:h-14 w-full max-w-400 items-center justify-between gap-2 lg:gap-3 px-3 sm:px-6 lg:px-8 xl:px-10">
        {/* Left: Brand & Tool Count */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <Link href="/" className="flex items-center shrink-0">
            <BrandLogo className="h-7 sm:h-7.5 w-auto" />
          </Link>
          <span className="hidden h-4 w-px bg-slate-200 sm:inline-block xl:hidden 2xl:inline-block dark:bg-zinc-800" />
          <span className="hidden rounded-full border border-blue-200/80 bg-blue-50/80 px-2.5 py-0.5 font-mono text-[11px] font-semibold whitespace-nowrap text-blue-700 sm:inline-block xl:hidden 2xl:inline-block dark:border-blue-800/60 dark:bg-blue-950/40 dark:text-blue-300">
            {totalTools} tools
          </span>
        </div>

        {/* Center: Quick Category Navigation (xl+) */}
        <nav
          className="hidden xl:flex min-w-0 items-center gap-0.5 rounded-full border border-slate-200/80 bg-slate-50/80 p-1 overflow-x-auto dark:border-zinc-800 dark:bg-zinc-900/70"
          aria-label="Tool categories"
        >
          <button
            type="button"
            onClick={() => onSelectCategory('all')}
            className={`relative shrink-0 whitespace-nowrap rounded-full px-2.5 2xl:px-3 py-1 text-[11.5px] 2xl:text-xs font-semibold transition-colors ${
              activeCategory === 'all'
                ? 'text-slate-950 dark:text-white'
                : 'text-slate-600 hover:text-slate-950 dark:text-zinc-300 dark:hover:text-white'
            }`}
          >
            {activeCategory === 'all' && (
              <motion.span
                layoutId="home-header-category-pill"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-full bg-white shadow-2xs dark:bg-zinc-800"
              />
            )}
            <span className="relative z-10">All</span>
          </button>
          {Object.entries(TOOL_CATEGORIES).map(([catId, cat]) => (
            <button
              key={catId}
              type="button"
              onClick={() => onSelectCategory(catId as keyof typeof TOOL_CATEGORIES)}
              className={`relative shrink-0 whitespace-nowrap rounded-full px-2.5 2xl:px-3 py-1 text-[11.5px] 2xl:text-xs font-semibold transition-colors ${
                activeCategory === catId
                  ? 'text-slate-950 dark:text-white'
                  : 'text-slate-600 hover:text-slate-950 dark:text-zinc-300 dark:hover:text-white'
              }`}
            >
              {activeCategory === catId && (
                <motion.span
                  layoutId="home-header-category-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-full bg-white shadow-2xs dark:bg-zinc-800"
                />
              )}
              <span className="relative z-10">{cat.label}</span>
            </button>
          ))}
        </nav>

        {/* Right: Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenPalette}
            className="inline-flex h-8 w-8 sm:w-auto items-center justify-center sm:justify-start gap-1.5 rounded-full border border-slate-200/90 bg-slate-50/90 sm:px-2.5 text-xs font-medium whitespace-nowrap text-slate-600 transition-colors hover:border-slate-300 hover:bg-white hover:text-slate-950 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:bg-zinc-950 dark:hover:text-white"
            title="Quick jump (Ctrl+K)"
            aria-label="Quick jump"
          >
            <svg className="h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <span className="hidden md:inline xl:hidden 2xl:inline">Quick jump...</span>
            <kbd className="hidden sm:inline-block rounded-full border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-600 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300">
              Ctrl K
            </kbd>
          </button>

          <Link
            href={`/app/${primaryToolId}`}
            className="inline-flex h-7.5 sm:h-8 items-center gap-1 sm:gap-1.5 whitespace-nowrap rounded-full bg-linear-to-r from-blue-600 to-cyan-600 px-2.5 sm:px-3 text-[11px] sm:text-xs font-bold text-white shadow-xs transition-all hover:from-blue-700 hover:to-cyan-700 dark:from-blue-500 dark:to-cyan-500"
          >
            <span className="sm:hidden">Tools</span>
            <span className="hidden sm:inline">Workspace</span>
            <svg className="h-3 w-3 sm:h-3.5 sm:w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200/90 text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-950 dark:border-zinc-800 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:bg-zinc-900 dark:hover:text-white"
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? (
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            ) : (
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
              </svg>
            )}
          </button>
        </div>
      </div>
    </motion.header>
  );
};
