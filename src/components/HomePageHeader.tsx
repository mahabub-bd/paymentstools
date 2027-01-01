'use client';

import Link from 'next/link';
import { useTheme } from '../contexts/ThemeContext';
import { TOOL_CATEGORIES } from '../data';
import { BrandLogo } from './BrandLogo';
import { BuyMeCoffeeButton } from './BuyMeCoffeeButton';
import type { HomeCategoryFilter } from './HomePage';

interface HomePageHeaderProps {
  totalTools: number;
  primaryToolId: string;
  activeCategory: HomeCategoryFilter;
  onSelectCategory: (category: HomeCategoryFilter) => void;
  onOpenPalette: () => void;
  onOpenAbout: () => void;
}

export const HomePageHeader = ({
  totalTools,
  primaryToolId,
  activeCategory,
  onSelectCategory,
  onOpenPalette,
  onOpenAbout,
}: HomePageHeaderProps) => {
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/75 bg-white/85 backdrop-blur-xl dark:border-zinc-800/80 dark:bg-zinc-950/85">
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
            className={`shrink-0 whitespace-nowrap rounded-full px-2.5 2xl:px-3 py-1 text-[11.5px] 2xl:text-xs font-semibold transition-all ${
              activeCategory === 'all'
                ? 'bg-white text-slate-950 shadow-2xs dark:bg-zinc-800 dark:text-white'
                : 'text-slate-600 hover:text-slate-950 dark:text-zinc-300 dark:hover:text-white'
            }`}
          >
            All
          </button>
          {Object.entries(TOOL_CATEGORIES).map(([catId, cat]) => (
            <button
              key={catId}
              type="button"
              onClick={() => onSelectCategory(catId as keyof typeof TOOL_CATEGORIES)}
              className={`shrink-0 whitespace-nowrap rounded-full px-2.5 2xl:px-3 py-1 text-[11.5px] 2xl:text-xs font-semibold transition-all ${
                activeCategory === catId
                  ? 'bg-white text-slate-950 shadow-2xs dark:bg-zinc-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-950 dark:text-zinc-300 dark:hover:text-white'
              }`}
            >
              {cat.label}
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

          <BuyMeCoffeeButton variant="pill" label="Support" className="hidden md:inline-flex xl:hidden 2xl:inline-flex h-8 px-3 text-xs whitespace-nowrap" />

          <a
            href="https://github.com/mahabub-bd/paymentstools"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200/90 text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-950 dark:border-zinc-800 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:bg-zinc-900 dark:hover:text-white"
            title="GitHub Repository"
            aria-label="GitHub Repository"
          >
            <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
            </svg>
          </a>

          <button
            type="button"
            onClick={onOpenAbout}
            className="hidden sm:inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200/90 text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-950 dark:border-zinc-800 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:bg-zinc-900 dark:hover:text-white"
            title="About Payment Workbench"
            aria-label="About Payment Workbench"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </button>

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
    </header>
  );
};
