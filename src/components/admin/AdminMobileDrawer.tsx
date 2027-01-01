'use client';

import { AnimatePresence, motion } from 'framer-motion';
import Link from 'next/link';
import { useEffect } from 'react';
import { BrandLogo } from '../BrandLogo';
import {
  ADMIN_TAB_ITEMS,
  AdminTabIcon,
  type AdminTabCounts,
  type AdminTabId,
} from './AdminTabMenu';

interface AdminMobileDrawerProps {
  isOpen: boolean;
  activeTab: AdminTabId;
  counts: AdminTabCounts;
  adminName?: string;
  adminEmail?: string;
  dbName?: string;
  mailConfigured?: boolean;
  autoRefresh: boolean;
  theme: 'light' | 'dark';
  onClose: () => void;
  onSelectTab: (tab: AdminTabId) => void;
  onOpenAccount: () => void;
  onToggleAutoRefresh: () => void;
  onToggleTheme: () => void;
  onLogout: () => void;
}

export function AdminMobileDrawer({
  isOpen,
  activeTab,
  counts,
  adminName,
  adminEmail,
  dbName,
  mailConfigured,
  autoRefresh,
  theme,
  onClose,
  onSelectTab,
  onOpenAccount,
  onToggleAutoRefresh,
  onToggleTheme,
  onLogout,
}: AdminMobileDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  const initials = (adminName || adminEmail || 'AD')
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Admin navigation menu">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
          />

          {/* Slide-over Panel */}
          <motion.aside
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', stiffness: 420, damping: 36 }}
            className="fixed inset-y-0 left-0 flex w-[84vw] max-w-xs flex-col border-r border-slate-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-950"
          >
            {/* Drawer Header */}
            <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-3.5 dark:border-zinc-800">
              <div className="flex items-center gap-2 min-w-0">
                <BrandLogo className="h-6 w-auto shrink-0" />
                <span className="rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 font-mono text-[10px] font-bold text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/50 dark:text-blue-300">
                  ADMIN
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-white"
                aria-label="Close navigation menu"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Signed-in Account Card */}
            <div className="border-b border-slate-100 px-4 py-3 dark:border-zinc-800/80">
              <button
                type="button"
                onClick={() => {
                  onOpenAccount();
                  onClose();
                }}
                className="flex w-full items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/80 p-2.5 text-left transition-colors hover:border-blue-300 hover:bg-blue-50/50 dark:border-zinc-800 dark:bg-zinc-900/70 dark:hover:border-blue-800"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-blue-600 to-cyan-500 font-mono text-xs font-extrabold text-white">
                  {initials}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-bold text-slate-950 dark:text-white">
                    {adminName || 'Administrator'}
                  </div>
                  <div className="truncate font-mono text-[11px] text-slate-500 dark:text-zinc-400">
                    {adminEmail}
                  </div>
                </div>
                <svg
                  className="h-4 w-4 shrink-0 text-slate-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  strokeWidth={2}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                </svg>
              </button>

              {(dbName || mailConfigured !== undefined) && (
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  {dbName && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      PG: {dbName}
                    </span>
                  )}
                  {mailConfigured !== undefined && (
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold ${
                        mailConfigured
                          ? 'border-cyan-200 bg-cyan-50 text-cyan-700 dark:border-cyan-900/60 dark:bg-cyan-950/40 dark:text-cyan-300'
                          : 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${mailConfigured ? 'bg-cyan-500' : 'bg-amber-500'}`}
                      />
                      ZeptoMail: {mailConfigured ? 'Ready' : 'Not Set'}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Navigation List */}
            <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1" aria-label="Admin sections">
              <div className="px-2.5 pb-1 text-[10.5px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                Sections
              </div>
              {ADMIN_TAB_ITEMS.map((tab) => {
                const isActive = activeTab === tab.id;
                const count = tab.countKey ? counts[tab.countKey] : undefined;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      onSelectTab(tab.id);
                      onClose();
                    }}
                    className={`flex min-h-11 w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-sm font-bold transition-colors ${
                      isActive
                        ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-zinc-300 dark:hover:bg-zinc-900'
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <AdminTabIcon
                        id={tab.id}
                        className={`h-4.5 w-4.5 shrink-0 ${
                          isActive ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-zinc-500'
                        }`}
                      />
                      <span className="truncate">{tab.label}</span>
                    </span>
                    {count !== undefined && (
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono text-xs font-bold tabular-nums ${
                          isActive
                            ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/70 dark:text-blue-200'
                            : 'bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-400'
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Drawer Footer Quick Controls */}
            <div className="border-t border-slate-200 p-3 space-y-2 dark:border-zinc-800">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onToggleAutoRefresh}
                  className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border px-2.5 text-xs font-bold transition-colors ${
                    autoRefresh
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                      : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${autoRefresh ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`}
                  />
                  {autoRefresh ? 'Live 30s' : 'Auto Off'}
                </button>
                <button
                  type="button"
                  onClick={onToggleTheme}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-bold text-slate-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
                >
                  {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/"
                  onClick={onClose}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
                >
                  Homepage
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onLogout();
                  }}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 text-xs font-bold text-rose-700 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
                >
                  Sign Out
                </button>
              </div>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

const PRIMARY_MOBILE_TABS: { id: AdminTabId; label: string; countKey?: keyof AdminTabCounts }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'reports', label: 'Reports', countKey: 'reports' },
  { id: 'subscribers', label: 'Subs', countKey: 'subscribers' },
  { id: 'visitors', label: 'Visits' },
];

const SECONDARY_MOBILE_TABS: AdminTabId[] = ['announcements', 'emails', 'team', 'audit'];

interface AdminMobileBottomBarProps {
  activeTab: AdminTabId;
  counts: AdminTabCounts;
  drawerOpen: boolean;
  onSelectTab: (tab: AdminTabId) => void;
  onOpenMenu: () => void;
}

export function AdminMobileBottomBar({
  activeTab,
  counts,
  drawerOpen,
  onSelectTab,
  onOpenMenu,
}: AdminMobileBottomBarProps) {
  const isSecondaryActive = SECONDARY_MOBILE_TABS.includes(activeTab);

  return (
    <nav
      aria-label="Mobile admin navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/90 bg-white/95 backdrop-blur-lg md:hidden dark:border-zinc-800 dark:bg-zinc-950/95 pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 h-15 px-1">
        {PRIMARY_MOBILE_TABS.map((item) => {
          const isActive = !drawerOpen && activeTab === item.id;
          const count = item.countKey ? counts[item.countKey] : undefined;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`relative flex flex-col items-center justify-center gap-0.5 rounded-lg text-[10.5px] font-bold transition-colors ${
                isActive
                  ? 'text-blue-600 dark:text-blue-400'
                  : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              <span className="relative">
                <AdminTabIcon id={item.id} className="h-5 w-5" />
                {count !== undefined && count > 0 && (
                  <span className="absolute -right-2.5 -top-1.5 min-w-4 rounded-full bg-blue-600 px-1 text-center font-mono text-[9px] font-bold leading-4 text-white dark:bg-blue-500">
                    {count > 99 ? '99+' : count}
                  </span>
                )}
              </span>
              <span className="leading-none">{item.label}</span>
              {isActive && (
                <span className="absolute top-0 h-0.5 w-8 rounded-full bg-blue-600 dark:bg-blue-400" />
              )}
            </button>
          );
        })}

        {/* Menu / More Button */}
        <button
          type="button"
          onClick={onOpenMenu}
          className={`relative flex flex-col items-center justify-center gap-0.5 rounded-lg text-[10.5px] font-bold transition-colors ${
            drawerOpen || isSecondaryActive
              ? 'text-blue-600 dark:text-blue-400'
              : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200'
          }`}
          aria-label="Open full admin menu"
          aria-expanded={drawerOpen}
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
          </svg>
          <span className="leading-none">Menu</span>
          {(drawerOpen || isSecondaryActive) && (
            <span className="absolute top-0 h-0.5 w-8 rounded-full bg-blue-600 dark:bg-blue-400" />
          )}
        </button>
      </div>
    </nav>
  );
}
