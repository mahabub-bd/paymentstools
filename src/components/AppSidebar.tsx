import { useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from './BrandLogo';

interface MenuItem {
  id: string;
  label: string;
  icon: string;
  category: string;
  group?: string;
  description: string;
  shortcut: string;
}

interface CategoryType {
  id: string;
  label: string;
  icon: string;
  color: string;
}

interface AppSidebarProps {
  isOpen: boolean;
  searchQuery: string;
  collapsedCategories: Set<string>;
  activeMenu: string;
  allMenuItems: MenuItem[];
  groupedMenuItems: Record<string, MenuItem[]>;
  toolCategories: Record<string, CategoryType>;
  favorites: string[];
  recentTools: string[];
  onToggle: () => void;
  onSearchChange: (value: string) => void;
  onToggleCategory: (id: string) => void;
  onToggleAllCategories: () => void;
  onMenuChange: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onClearRecent: () => void;
  onOpenPalette: () => void;
  onToggleDarkMode: () => void;
  onShowShortcuts: () => void;
  darkMode: boolean;
  isMobile?: boolean;
}

const CATEGORY_DOT: Record<string, string> = {
  blue: 'bg-blue-500',
  green: 'bg-emerald-500',
  cyan: 'bg-cyan-500',
  purple: 'bg-violet-500',
  amber: 'bg-amber-500',
  slate: 'bg-slate-500',
};

export const AppSidebar = ({
  isOpen,
  searchQuery,
  collapsedCategories,
  activeMenu,
  allMenuItems,
  groupedMenuItems,
  toolCategories,
  favorites,
  recentTools,
  onToggle,
  onSearchChange,
  onToggleCategory,
  onToggleAllCategories,
  onMenuChange,
  onToggleFavorite,
  onClearRecent,
  onOpenPalette,
  onToggleDarkMode,
  onShowShortcuts,
  darkMode,
  isMobile = false,
}: AppSidebarProps) => {
  const sidebarRef = useRef<HTMLElement>(null);
  const expanded = isOpen || isMobile;

  const itemMap = useMemo(() => {
    const map = new Map<string, MenuItem>();
    allMenuItems.forEach((item) => map.set(item.id, item));
    return map;
  }, [allMenuItems]);

  const totalVisibleTools = Object.values(groupedMenuItems).reduce(
    (sum, items) => sum + items.length,
    0
  );

  const activeCategoryId = itemMap.get(activeMenu)?.category;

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
        .slice(0, 4)
        .map((id) => itemMap.get(id))
        .filter((item): item is MenuItem => Boolean(item)),
    [recentTools, favorites, itemMap]
  );

  const allCollapsed =
    Object.keys(toolCategories).length > 0 &&
    Object.keys(toolCategories).every((id) => collapsedCategories.has(id));

  // Close sidebar when clicking outside on mobile
  useEffect(() => {
    if (!isMobile || !isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (sidebarRef.current && !sidebarRef.current.contains(event.target as Node)) {
        onToggle();
      }
    };

    document.body.style.overflow = 'hidden';
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.body.style.overflow = '';
    };
  }, [isMobile, isOpen, onToggle]);

  const handleMenuClick = (id: string) => {
    onMenuChange(id);
    if (isMobile) {
      onToggle();
    }
  };

  const renderMenuRow = (item: MenuItem, keyPrefix: string, accentClass: string) => {
    const isActive = activeMenu === item.id;
    const isPinned = favorites.includes(item.id);

    if (!expanded) {
      return (
        <button
          key={`${keyPrefix}-${item.id}`}
          type="button"
          onClick={() => handleMenuClick(item.id)}
          className={`relative mx-auto flex h-9 w-9 items-center justify-center rounded-md text-base transition-colors ${
            isActive
              ? 'bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
              : 'text-slate-600 hover:bg-slate-100 dark:text-zinc-400 dark:hover:bg-zinc-900'
          }`}
          title={`${item.label} (${item.shortcut}) — ${item.description}`}
          aria-label={item.label}
        >
          <span className="leading-none">{item.icon}</span>
        </button>
      );
    }

    return (
      <div
        key={`${keyPrefix}-${item.id}`}
        className={`group relative flex items-center rounded-md transition-colors ${
          isActive
            ? 'bg-slate-100 text-slate-950 dark:bg-zinc-900 dark:text-white'
            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950 dark:text-zinc-400 dark:hover:bg-zinc-900/60 dark:hover:text-zinc-100'
        }`}
      >
        {isActive && (
          <span className={`absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-r ${accentClass}`} />
        )}

        <button
          type="button"
          onClick={() => handleMenuClick(item.id)}
          className="flex min-w-0 flex-1 items-center gap-2 py-1.5 pl-2.5 pr-1 text-left"
          title={`${item.label} (${item.shortcut}) — ${item.description}`}
        >
          <span className="w-4 shrink-0 text-center text-xs leading-none">{item.icon}</span>
          <span className={`truncate text-[13px] ${isActive ? 'font-semibold' : 'font-medium'}`}>
            {item.label}
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-1 pr-1.5">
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
            <svg
              className="h-3 w-3"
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

          {!isMobile && item.shortcut && (
            <kbd
              className={`rounded border px-1 py-0.2 font-mono text-[10px] leading-4 ${
                isActive
                  ? 'border-slate-300 bg-white text-slate-700 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300'
                  : 'border-slate-200/80 bg-slate-50 text-slate-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-500'
              }`}
            >
              {item.shortcut}
            </kbd>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobile && isOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/45 lg:hidden"
          onClick={onToggle}
        />
      )}

      <aside
        ref={sidebarRef}
        className={`${
          isMobile
            ? `fixed inset-y-0 left-0 z-40 w-[272px] max-w-[85vw] transform transition-transform duration-200 ease-out ${
                isOpen ? 'translate-x-0' : '-translate-x-full'
              }`
            : `${isOpen ? 'w-64' : 'w-14'} h-full transition-[width] duration-200 ease-out`
        } flex flex-col border-r border-slate-200 bg-white dark:border-zinc-800 dark:bg-zinc-950 overflow-x-clip select-none`}
      >
        {/* Header */}
        <div className="border-b border-slate-200 px-2.5 py-2.5 dark:border-zinc-800">
          {expanded ? (
            <div className="flex items-center justify-between gap-2">
              <Link
                to="/"
                className="flex min-w-0 items-center rounded-md px-1 py-0.5 transition-opacity hover:opacity-80"
                title="Back to Home"
              >
                <BrandLogo className="h-7 w-auto max-w-[155px]" />
              </Link>

              <button
                type="button"
                onClick={onToggle}
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-slate-200 text-slate-500 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
                aria-label={isMobile ? 'Close sidebar' : 'Collapse sidebar'}
                title={isMobile ? 'Close sidebar' : 'Collapse sidebar ([)'}
              >
                {isMobile ? (
                  <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                ) : (
                  <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
                  </svg>
                )}
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <Link
                to="/"
                className="flex h-8 w-8 items-center justify-center rounded-md transition-colors hover:bg-slate-100 dark:hover:bg-zinc-900"
                title="Back to Home"
              >
                <BrandLogo className="h-7 w-7" />
              </Link>
              <button
                type="button"
                onClick={onToggle}
                className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 text-slate-500 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
                aria-label="Expand sidebar"
                title="Expand sidebar ([)"
              >
                <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          )}

          {/* Filter Input / Quick Jump */}
          {expanded ? (
            <div className="mt-2.5 flex items-center gap-1.5">
              <div className="relative flex-1">
                <svg
                  className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 dark:text-zinc-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input
                  type="text"
                  placeholder="Filter tools..."
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  className="h-8 w-full rounded-md border border-slate-200 bg-slate-50 pl-8 pr-7 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-400 dark:focus:bg-zinc-950"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded px-1 text-xs text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                    title="Clear filter"
                  >
                    ×
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={onOpenPalette}
                className="inline-flex h-8 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-white px-2 font-mono text-[10px] font-medium text-slate-500 transition-colors hover:border-slate-300 hover:text-slate-900 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-100"
                title="Command Palette (Ctrl+K)"
              >
                ⌘K
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenPalette}
              className="mx-auto mt-2 flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-500 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
              title="Quick jump (Ctrl+K)"
              aria-label="Quick jump"
            >
              <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </button>
          )}

          {expanded && searchQuery && (
            <p className="mt-1.5 font-mono text-[10px] text-slate-500 dark:text-zinc-500">
              {totalVisibleTools} result{totalVisibleTools === 1 ? '' : 's'}
            </p>
          )}
        </div>

        {/* Navigation Menu */}
        <nav className="flex-1 overflow-y-auto px-2 py-2 custom-scrollbar">
          {/* Pinned & Recent Sections (when not filtering) */}
          {!searchQuery.trim() && expanded && (
            <>
              {pinnedItems.length > 0 && (
                <div className="mb-3">
                  <div className="mb-1 flex items-center justify-between px-2">
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                      <span className="text-amber-500">★</span>
                      Pinned
                    </span>
                    <span className="font-mono text-[10px] text-slate-400 dark:text-zinc-600">
                      {pinnedItems.length}
                    </span>
                  </div>
                  <div className="space-y-0.5">
                    {pinnedItems.map((item) => {
                      const catColor = toolCategories[item.category]?.color || 'slate';
                      return renderMenuRow(item, 'pinned', CATEGORY_DOT[catColor] || CATEGORY_DOT.slate);
                    })}
                  </div>
                </div>
              )}

              {recentItems.length > 0 && (
                <div className="mb-3">
                  <div className="mb-1 flex items-center justify-between px-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                      Recent
                    </span>
                    <button
                      type="button"
                      onClick={onClearRecent}
                      className="text-[10px] text-slate-400 transition-colors hover:text-slate-700 dark:text-zinc-600 dark:hover:text-zinc-300"
                    >
                      Clear
                    </button>
                  </div>
                  <div className="space-y-0.5">
                    {recentItems.map((item) => {
                      const catColor = toolCategories[item.category]?.color || 'slate';
                      return renderMenuRow(item, 'recent', CATEGORY_DOT[catColor] || CATEGORY_DOT.slate);
                    })}
                  </div>
                </div>
              )}

              {(pinnedItems.length > 0 || recentItems.length > 0) && (
                <div className="mb-2 border-t border-slate-100 pt-2 dark:border-zinc-900">
                  <div className="flex items-center justify-between px-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                      Categories
                    </span>
                    {!isMobile && (
                      <button
                        type="button"
                        onClick={onToggleAllCategories}
                        className="text-[10px] text-slate-400 transition-colors hover:text-slate-700 dark:text-zinc-600 dark:hover:text-zinc-300"
                      >
                        {allCollapsed ? 'Expand all' : 'Collapse all'}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </>
          )}

          {/* Expand/Collapse All when no Pinned/Recent */}
          {!searchQuery.trim() && expanded && !isMobile && pinnedItems.length === 0 && recentItems.length === 0 && (
            <div className="mb-1.5 flex items-center justify-between px-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                All Tools
              </span>
              <button
                type="button"
                onClick={onToggleAllCategories}
                className="text-[10px] text-slate-400 transition-colors hover:text-slate-700 dark:text-zinc-600 dark:hover:text-zinc-300"
              >
                {allCollapsed ? 'Expand all' : 'Collapse all'}
              </button>
            </div>
          )}

          {/* Empty Filter State */}
          {totalVisibleTools === 0 ? (
            expanded && (
              <div className="px-2 py-8 text-center">
                <p className="text-xs font-medium text-slate-600 dark:text-zinc-400">No tools found</p>
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="mt-2 text-xs text-slate-500 underline hover:text-slate-900 dark:text-zinc-500 dark:hover:text-zinc-200"
                >
                  Clear filter
                </button>
              </div>
            )
          ) : (
            Object.entries(toolCategories).map(([catId, category]) => {
              const items = groupedMenuItems[catId];
              if (!items || items.length === 0) return null;

              const isCollapsed = !isMobile && !searchQuery.trim() && collapsedCategories.has(catId);
              const isActiveCategory = activeCategoryId === catId;
              const dotClass = CATEGORY_DOT[category.color] || CATEGORY_DOT.slate;

              const itemGroups = items.reduce<Record<string, MenuItem[]>>((groups, item) => {
                const groupName = item.group || 'Tools';
                if (!groups[groupName]) groups[groupName] = [];
                groups[groupName].push(item);
                return groups;
              }, {});
              const groupEntries = Object.entries(itemGroups);
              const showGroupLabels = expanded && groupEntries.length > 1;

              return (
                <div key={catId} className="mb-2.5 last:mb-0">
                  {expanded ? (
                    <button
                      type="button"
                      onClick={() => !isMobile && onToggleCategory(catId)}
                      className="flex w-full items-center gap-2 rounded-md px-2 py-1 text-left transition-colors hover:bg-slate-50 dark:hover:bg-zinc-900/60"
                    >
                      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotClass}`} />
                      <span
                        className={`flex-1 truncate text-[11px] font-semibold uppercase tracking-wider ${
                          isActiveCategory
                            ? 'text-slate-900 dark:text-zinc-100'
                            : 'text-slate-500 dark:text-zinc-500'
                        }`}
                      >
                        {category.label}
                      </span>
                      <span className="font-mono text-[10px] text-slate-400 dark:text-zinc-600">
                        {items.length}
                      </span>
                      {!isMobile && (
                        <svg
                          className={`h-3 w-3 text-slate-400 transition-transform duration-150 dark:text-zinc-600 ${
                            isCollapsed ? '-rotate-90' : ''
                          }`}
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      )}
                    </button>
                  ) : (
                    <div
                      className="mx-auto my-2 h-px w-6 bg-slate-200 first:mt-0 dark:bg-zinc-800"
                      title={category.label}
                    />
                  )}

                  {!isCollapsed && (
                    <div className={expanded ? 'mt-0.5 space-y-0.5' : 'space-y-1'}>
                      {groupEntries.map(([groupName, groupItems]) => (
                        <div key={groupName}>
                          {showGroupLabels && (
                            <div className="px-2.5 pb-0.5 pt-2 text-[10px] font-medium text-slate-400 dark:text-zinc-600">
                              {groupName}
                            </div>
                          )}
                          <div className="space-y-0.5">
                            {groupItems.map((item) => renderMenuRow(item, 'cat', dotClass))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </nav>

        {/* Minimal Footer */}
        <div className="border-t border-slate-200 p-2 dark:border-zinc-800">
          {expanded ? (
            <div className="flex items-center justify-between gap-1">
              <Link
                to="/"
                className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
                title="Home"
              >
                <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                </svg>
                Home
              </Link>

              <div className="flex items-center gap-1">
                {!isMobile && (
                  <button
                    type="button"
                    onClick={onShowShortcuts}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
                    title="Keyboard shortcuts (?)"
                    aria-label="Keyboard shortcuts"
                  >
                    <span className="font-mono text-xs font-semibold">?</span>
                  </button>
                )}

                <a
                  href="https://github.com/mahabub-bd/paymentstools"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
                  title="GitHub"
                  aria-label="GitHub"
                >
                  <svg className="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
                  </svg>
                </a>

                <button
                  type="button"
                  onClick={onToggleDarkMode}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
                  title={`Switch to ${darkMode ? 'light' : 'dark'} mode`}
                  aria-label="Toggle dark mode"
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
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-1">
              <button
                type="button"
                onClick={onShowShortcuts}
                className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
                title="Keyboard shortcuts (?)"
                aria-label="Keyboard shortcuts"
              >
                <span className="font-mono text-xs font-semibold">?</span>
              </button>
              <button
                type="button"
                onClick={onToggleDarkMode}
                className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
                title={`Switch to ${darkMode ? 'light' : 'dark'} mode`}
                aria-label="Toggle dark mode"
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
            </div>
          )}
        </div>
      </aside>
    </>
  );
};
