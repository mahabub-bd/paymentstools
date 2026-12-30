import { useEffect, useMemo, useRef, useState } from 'react';
import type { MenuItem } from '../data';
import { TOOL_CATEGORIES } from '../data';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  menuItems: MenuItem[];
  favorites: string[];
  recentTools: string[];
  onSelectTool: (toolId: string) => void;
  onToggleFavorite: (toolId: string) => void;
}

const CATEGORY_DOT: Record<string, string> = {
  blue: 'bg-blue-500',
  green: 'bg-emerald-500',
  cyan: 'bg-cyan-500',
  purple: 'bg-violet-500',
  amber: 'bg-amber-500',
  slate: 'bg-slate-500',
};

export const CommandPalette = ({
  isOpen,
  onClose,
  menuItems,
  favorites,
  recentTools,
  onSelectTool,
  onToggleFavorite,
}: CommandPaletteProps) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const itemMap = useMemo(() => {
    const map = new Map<string, MenuItem>();
    menuItems.forEach((item) => map.set(item.id, item));
    return map;
  }, [menuItems]);

  const sections = useMemo(() => {
    const trimmed = query.trim().toLowerCase();

    if (trimmed) {
      const matched = menuItems.filter((item) => {
        const categoryLabel = TOOL_CATEGORIES[item.category].label.toLowerCase();
        return (
          item.label.toLowerCase().includes(trimmed) ||
          item.description.toLowerCase().includes(trimmed) ||
          item.id.toLowerCase().includes(trimmed) ||
          categoryLabel.includes(trimmed) ||
          (item.group && item.group.toLowerCase().includes(trimmed))
        );
      });
      return matched.length > 0 ? [{ title: 'Results', items: matched }] : [];
    }

    const result: { title: string; items: MenuItem[] }[] = [];

    const pinnedItems = favorites
      .map((id) => itemMap.get(id))
      .filter((item): item is MenuItem => Boolean(item));
    if (pinnedItems.length > 0) {
      result.push({ title: 'Pinned', items: pinnedItems });
    }

    const recentItems = recentTools
      .filter((id) => !favorites.includes(id))
      .map((id) => itemMap.get(id))
      .filter((item): item is MenuItem => Boolean(item));
    if (recentItems.length > 0) {
      result.push({ title: 'Recent', items: recentItems });
    }

    Object.entries(TOOL_CATEGORIES).forEach(([catId, category]) => {
      const catItems = menuItems.filter((item) => item.category === catId);
      if (catItems.length > 0) {
        result.push({ title: category.label, items: catItems });
      }
    });

    return result;
  }, [query, menuItems, favorites, recentTools, itemMap]);

  const flatItems = useMemo(
    () => sections.flatMap((section) => section.items),
    [sections]
  );

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [isOpen]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (flatItems.length === 0 ? 0 : (prev + 1) % flatItems.length));
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) =>
          flatItems.length === 0 ? 0 : (prev - 1 + flatItems.length) % flatItems.length
        );
        return;
      }
      if (e.key === 'Enter' && flatItems[selectedIndex]) {
        e.preventDefault();
        onSelectTool(flatItems[selectedIndex].id);
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, flatItems, selectedIndex, onSelectTool, onClose]);

  useEffect(() => {
    if (!listRef.current) return;
    const activeEl = listRef.current.querySelector<HTMLElement>(`[data-palette-index="${selectedIndex}"]`);
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [selectedIndex]);

  if (!isOpen) return null;

  let runningIndex = 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 px-3 pt-[12vh] backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-lg border border-slate-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-950"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input */}
        <div className="flex items-center gap-2.5 border-b border-slate-200 px-3.5 py-2.5 dark:border-zinc-800">
          <svg
            className="h-4 w-4 shrink-0 text-slate-400 dark:text-zinc-500"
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
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to tool, tag, or category..."
            className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-zinc-100 dark:placeholder:text-zinc-500"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="rounded px-1.5 py-0.5 text-xs text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
            >
              Clear
            </button>
          )}
          <kbd className="hidden rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] text-slate-500 sm:inline-block dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
            ESC
          </kbd>
        </div>

        {/* Results List */}
        <div ref={listRef} className="max-h-[55vh] overflow-y-auto p-1.5 custom-scrollbar">
          {sections.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-zinc-300">No tools matched "{query}"</p>
              <p className="mt-1 text-xs text-slate-500 dark:text-zinc-500">
                Try searching by name, ISO/EMV tag, or category.
              </p>
            </div>
          ) : (
            sections.map((section) => (
              <div key={section.title} className="mb-1.5 last:mb-0">
                <div className="px-2.5 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                  {section.title}
                </div>
                <div className="space-y-0.5">
                  {section.items.map((item) => {
                    const currentIndex = runningIndex++;
                    const isSelected = currentIndex === selectedIndex;
                    const isPinned = favorites.includes(item.id);
                    const cat = TOOL_CATEGORIES[item.category];
                    const dotClass = CATEGORY_DOT[cat.color] || CATEGORY_DOT.slate;

                    return (
                      <div
                        key={`${section.title}-${item.id}`}
                        data-palette-index={currentIndex}
                        onMouseEnter={() => setSelectedIndex(currentIndex)}
                        onClick={() => {
                          onSelectTool(item.id);
                          onClose();
                        }}
                        className={`flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 transition-colors ${
                          isSelected
                            ? 'bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                            : 'text-slate-700 hover:bg-slate-100 dark:text-zinc-300 dark:hover:bg-zinc-900'
                        }`}
                      >
                        <span className="shrink-0 text-sm leading-none">{item.icon}</span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-sm font-medium">{item.label}</span>
                            <span
                              className={`inline-flex items-center gap-1 text-[10px] font-medium ${
                                isSelected
                                  ? 'text-slate-300 dark:text-zinc-600'
                                  : 'text-slate-400 dark:text-zinc-500'
                              }`}
                            >
                              <span className={`h-1.5 w-1.5 rounded-full ${dotClass}`} />
                              {cat.label}
                            </span>
                          </div>
                          <p
                            className={`truncate text-xs ${
                              isSelected
                                ? 'text-slate-300 dark:text-zinc-600'
                                : 'text-slate-500 dark:text-zinc-500'
                            }`}
                          >
                            {item.description}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleFavorite(item.id);
                            }}
                            className={`rounded p-1 transition-colors ${
                              isPinned
                                ? isSelected
                                  ? 'text-amber-300 dark:text-amber-600'
                                  : 'text-amber-500'
                                : isSelected
                                  ? 'text-slate-400 hover:text-white dark:text-zinc-500 dark:hover:text-zinc-950'
                                  : 'text-slate-300 hover:text-slate-600 dark:text-zinc-600 dark:hover:text-zinc-300'
                            }`}
                            title={isPinned ? 'Unpin tool' : 'Pin tool'}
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
                            <kbd
                              className={`rounded border px-1.5 py-0.5 font-mono text-[10px] ${
                                isSelected
                                  ? 'border-slate-700 bg-slate-800 text-slate-200 dark:border-zinc-300 dark:bg-zinc-200 dark:text-zinc-800'
                                  : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400'
                              }`}
                            >
                              {item.shortcut}
                            </kbd>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Hints */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-3.5 py-2 text-[11px] text-slate-500 dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-500">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-slate-200 bg-white px-1 font-mono text-[10px] dark:border-zinc-700 dark:bg-zinc-900">↑</kbd>
              <kbd className="rounded border border-slate-200 bg-white px-1 font-mono text-[10px] dark:border-zinc-700 dark:bg-zinc-900">↓</kbd>
              Navigate
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-slate-200 bg-white px-1 font-mono text-[10px] dark:border-zinc-700 dark:bg-zinc-900">↵</kbd>
              Open
            </span>
          </div>
          <span className="font-mono">{flatItems.length} tools</span>
        </div>
      </div>
    </div>
  );
};
