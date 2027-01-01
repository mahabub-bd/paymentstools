'use client';

import { motion } from 'framer-motion';
import type { ReactNode } from 'react';

export type AdminTabId =
  | 'overview'
  | 'reports'
  | 'subscribers'
  | 'visitors'
  | 'announcements'
  | 'emails'
  | 'team'
  | 'audit';

export interface AdminTabCounts {
  reports: number;
  subscribers: number;
  visitors: number;
  announcements: number;
  emails: number;
  team: number;
  audit: number;
}

interface AdminTabMenuProps {
  activeTab: AdminTabId;
  counts: AdminTabCounts;
  onChange: (tab: AdminTabId) => void;
  onOpenMobileMenu?: () => void;
  actions?: ReactNode;
}

interface TabDef {
  id: AdminTabId;
  label: string;
  countKey?: keyof AdminTabCounts;
}

const TAB_ITEMS: TabDef[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'reports', label: 'Reports', countKey: 'reports' },
  { id: 'subscribers', label: 'Subscribers', countKey: 'subscribers' },
  { id: 'visitors', label: 'Visitors', countKey: 'visitors' },
  { id: 'announcements', label: 'Banners', countKey: 'announcements' },
  { id: 'emails', label: 'Emails', countKey: 'emails' },
  { id: 'team', label: 'Team', countKey: 'team' },
  { id: 'audit', label: 'Audit Log', countKey: 'audit' },
];

export function AdminTabIcon({ id, className = 'h-4 w-4 shrink-0' }: { id: AdminTabId; className?: string }) {
  const cls = className;
  switch (id) {
    case 'overview':
      return (
        <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z"
          />
        </svg>
      );
    case 'reports':
      return (
        <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
          />
        </svg>
      );
    case 'subscribers':
      return (
        <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z"
          />
        </svg>
      );
    case 'visitors':
      return (
        <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 013 12c0-1.605.42-3.113 1.157-4.418"
          />
        </svg>
      );
    case 'announcements':
      return (
        <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M10.34 15.84c-.688-.06-1.386-.09-2.09-.09H7.5a4.5 4.5 0 110-9h.75c.704 0 1.402-.03 2.09-.09m0 9.18c.253.962.584 1.892.985 2.783.247.55.06 1.21-.463 1.511l-.657.38c-.551.318-1.26.117-1.527-.461a20.845 20.845 0 01-1.44-4.282m3.102.069a18.03 18.03 0 01-.59-4.59c0-1.586.205-3.124.59-4.59m0 9.18a23.848 23.848 0 018.835 2.535M10.34 6.66a23.847 23.847 0 008.835-2.535m0 0A23.74 23.74 0 0018.795 3m.38 1.125a23.91 23.91 0 011.014 5.395m-1.014 8.855c-.118.38-.245.754-.38 1.125m.38-1.125a23.91 23.91 0 001.014-5.395m0-3.46c.495.413.811 1.035.811 1.73 0 .695-.316 1.317-.811 1.73m0-3.46a24.347 24.347 0 010 3.46"
          />
        </svg>
      );
    case 'emails':
      return (
        <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75"
          />
        </svg>
      );
    case 'team':
      return (
        <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z"
          />
        </svg>
      );
    case 'audit':
      return (
        <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25z"
          />
        </svg>
      );
  }
}

export const ADMIN_TAB_ITEMS = TAB_ITEMS;

export function AdminTabMenu({ activeTab, counts, onChange, onOpenMobileMenu, actions }: AdminTabMenuProps) {
  const activeMeta = TAB_ITEMS.find((t) => t.id === activeTab) || TAB_ITEMS[0];
  const activeCount = activeMeta.countKey ? counts[activeMeta.countKey] : undefined;

  return (
    <div className="space-y-3">
      {/* Mobile Active Section Header (under md — paired with Bottom Bar + Slide-over Drawer) */}
      <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-2xs md:hidden dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
            <AdminTabIcon id={activeMeta.id} className="h-4.5 w-4.5" />
          </span>
          <div className="flex items-center gap-2 min-w-0">
            <span className="truncate text-sm font-extrabold text-slate-950 dark:text-white">
              {activeMeta.label}
            </span>
            {activeCount !== undefined && (
              <span className="rounded-full bg-blue-100 px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums text-blue-700 dark:bg-blue-950/80 dark:text-blue-300">
                {activeCount}
              </span>
            )}
          </div>
        </div>

        {onOpenMobileMenu && (
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
          >
            <span>All Tabs</span>
            <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
            </svg>
          </button>
        )}
      </div>

      {/* Desktop / Tablet Full-Width Tab Menu with Animated Underline */}
      <div className="hidden md:block border-b border-slate-200 dark:border-zinc-800">
        <div
          role="tablist"
          aria-label="Admin Console Sections"
          className="no-scrollbar -mb-px flex items-center gap-1 overflow-x-auto"
        >
          {TAB_ITEMS.map((tab) => {
            const isActive = activeTab === tab.id;
            const count = tab.countKey ? counts[tab.countKey] : undefined;

            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onChange(tab.id)}
                className={`group relative inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-t-lg px-3.5 py-2.5 text-xs font-bold transition-colors focus:outline-none ${
                  isActive
                    ? 'text-blue-600 dark:text-blue-400'
                    : 'text-slate-600 hover:bg-slate-100/70 hover:text-slate-950 dark:text-zinc-400 dark:hover:bg-zinc-900/70 dark:hover:text-zinc-100'
                }`}
              >
                <span
                  className={`transition-colors ${
                    isActive
                      ? 'text-blue-600 dark:text-blue-400'
                      : 'text-slate-400 group-hover:text-slate-700 dark:text-zinc-500 dark:group-hover:text-zinc-200'
                  }`}
                >
                  <AdminTabIcon id={tab.id} />
                </span>

                <span>{tab.label}</span>

                {count !== undefined && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[10.5px] font-bold leading-none tabular-nums transition-colors ${
                      isActive
                        ? 'bg-blue-100 text-blue-700 dark:bg-blue-950/80 dark:text-blue-300'
                        : 'bg-slate-100 text-slate-600 group-hover:bg-slate-200/80 dark:bg-zinc-800/90 dark:text-zinc-400 dark:group-hover:bg-zinc-800'
                    }`}
                  >
                    {count}
                  </span>
                )}

                {isActive && (
                  <motion.span
                    layoutId="admin-tab-menu-underline"
                    transition={{ type: 'spring', stiffness: 500, damping: 38 }}
                    className="absolute inset-x-1.5 bottom-0 h-0.5 rounded-full bg-blue-600 dark:bg-blue-400"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Contextual Actions Strip for Active Tab */}
      {actions && (
        <div className="flex flex-wrap items-center justify-start md:justify-end gap-2">
          {actions}
        </div>
      )}
    </div>
  );
}
