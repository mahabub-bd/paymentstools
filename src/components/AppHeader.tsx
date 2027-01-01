'use client';

import Link from 'next/link';
import { BuyMeCoffeeButton } from './BuyMeCoffeeButton';

interface CategoryType {
  id: string;
  label: string;
  icon: string;
  color: string;
}

interface ToolCategories {
  [key: string]: CategoryType;
}

interface AppHeaderProps {
  activeItem?: { id: string; label: string; description: string; category: string; icon: string } | null;
  getCategoryColor: (color: string) => string;
  toolCategories: ToolCategories;
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
  darkMode?: boolean;
  onToggleDarkMode?: () => void;
  onOpenPalette: () => void;
  onShortcutsClick: () => void;
  onAboutClick?: () => void;
  onMobileMenuClick?: () => void;
  showMobileMenu?: boolean;
}

export const AppHeader = ({
  activeItem,
  getCategoryColor,
  toolCategories,
  isFavorite = false,
  onToggleFavorite,
  darkMode = false,
  onToggleDarkMode,
  onOpenPalette,
  onShortcutsClick,
  onAboutClick,
  onMobileMenuClick,
  showMobileMenu,
}: AppHeaderProps) => {
  const category = activeItem ? toolCategories[activeItem.category] : undefined;

  return (
    <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 backdrop-blur-sm dark:border-zinc-800 dark:bg-zinc-950/95">
      <div className="flex h-12 items-center justify-between gap-3 px-3 sm:px-4">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          {/* Mobile Menu Button */}
          {onMobileMenuClick && (
            <button
              type="button"
              onClick={onMobileMenuClick}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 lg:hidden dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-900"
              aria-label="Toggle menu"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {showMobileMenu ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          )}

          <span className="shrink-0 text-base leading-none">{activeItem?.icon || '🛠️'}</span>

          <div className="min-w-0 flex-1 flex items-center gap-2">
            <h1 className="truncate text-sm font-bold text-slate-900 dark:text-white">
              {activeItem?.label || 'Payment Workbench'}
            </h1>
            {category && (
              <Link
                href={`/category/${category.id}`}
                className="hidden items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 transition-colors hover:border-blue-300 hover:text-blue-600 sm:inline-flex shrink-0 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-blue-700 dark:hover:text-cyan-400"
                title={`View all ${category.label} tools`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${getCategoryColor(category.color)}`} />
                {category.label}
              </Link>
            )}
            {activeItem?.description && (
              <span className="hidden truncate text-xs text-slate-400 xl:inline dark:text-zinc-500">
                — {activeItem.description}
              </span>
            )}
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex shrink-0 items-center gap-1.5">
          {activeItem && onToggleFavorite && (
            <button
              type="button"
              onClick={onToggleFavorite}
              className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
                isFavorite
                  ? 'border-amber-200 bg-amber-50 text-amber-500 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-400'
                  : 'border-slate-200 bg-white text-slate-400 hover:border-slate-300 hover:text-slate-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-500 dark:hover:border-zinc-700 dark:hover:text-zinc-200'
              }`}
              title={isFavorite ? 'Unpin tool' : 'Pin tool to sidebar'}
              aria-label={isFavorite ? 'Unpin tool' : 'Pin tool'}
            >
              <svg
                className="h-3.5 w-3.5"
                fill={isFavorite ? 'currentColor' : 'none'}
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
          )}

          <BuyMeCoffeeButton variant="compact" label="Support" className="hidden xs:inline-flex" />

          <button
            type="button"
            onClick={onOpenPalette}
            className="inline-flex h-8 w-8 sm:w-auto items-center justify-center sm:justify-start gap-2 rounded-lg border border-slate-200 bg-slate-50 sm:px-2.5 text-xs text-slate-500 transition-colors hover:border-slate-300 hover:text-slate-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-100"
            title="Quick jump (Ctrl+K)"
            aria-label="Quick jump"
          >
            <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <span className="hidden md:inline">Jump...</span>
            <kbd className="hidden rounded border border-slate-200 bg-white px-1 py-0.5 font-mono text-[10px] sm:inline-block dark:border-zinc-700 dark:bg-zinc-950">
              Ctrl K
            </kbd>
          </button>

          {onToggleDarkMode && (
            <button
              type="button"
              onClick={onToggleDarkMode}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
              title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label="Toggle theme"
            >
              {darkMode ? (
                <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              ) : (
                <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                </svg>
              )}
            </button>
          )}

          {onAboutClick && (
            <button
              type="button"
              onClick={onAboutClick}
              className="hidden sm:inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
              title="About Payment Workbench"
              aria-label="About Payment Workbench"
            >
              <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </button>
          )}

          <button
            type="button"
            onClick={onShortcutsClick}
            className="hidden sm:inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
            title="Keyboard shortcuts (?)"
            aria-label="Keyboard shortcuts"
          >
            <span className="font-mono text-xs font-semibold">?</span>
          </button>
        </div>
      </div>
    </header>
  );
};
