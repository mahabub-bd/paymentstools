'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import type { MenuItem } from '../data';
import { TOOL_CATEGORIES } from '../data';
import { HeroPaymentFlow } from './HeroPaymentFlow';
import { HeroTransactionLifecycle } from './HeroTransactionLifecycle';
import { CATEGORY_ICON_COLOR, ToolIcon } from './ToolIcon';

interface HomePageHeroProps {
  totalTools: number;
  totalCategories: number;
  primaryToolId: string;
  favorites: string[];
  recentTools: string[];
  menuItems: MenuItem[];
  onOpenPalette: () => void;
  onOpenTool: (toolId: string) => void;
}

const DEFAULT_QUICK_IDS = ['parser', 'tlv', 'keyceremony', 'visapvv', 'dukpt', 'tr31'];

const HERO_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const heroContainerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.075,
      delayChildren: 0.04,
    },
  },
};

const heroItemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: HERO_EASE },
  },
};

export const HomePageHero = ({
  totalTools,
  totalCategories,
  primaryToolId,
  favorites,
  recentTools,
  menuItems,
  onOpenPalette,
  onOpenTool,
}: HomePageHeroProps) => {
  const itemMap = new Map(menuItems.map((item) => [item.id, item]));

  const quickIds =
    favorites.length > 0
      ? favorites.slice(0, 6)
      : recentTools.length > 0
        ? recentTools.slice(0, 6)
        : DEFAULT_QUICK_IDS;

  const quickItems = quickIds
    .map((id) => itemMap.get(id))
    .filter((item): item is MenuItem => Boolean(item));

  const quickLabel =
    favorites.length > 0 ? 'Pinned' : recentTools.length > 0 ? 'Recent' : 'Quick Access';

  return (
    <section className="relative overflow-hidden border-b border-slate-200/80 bg-white dark:border-zinc-800/80 dark:bg-zinc-950">
      {/* Modern Mesh Gradient Ambient Glows */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="paybench-orb absolute -top-28 -left-24 h-80 w-80 rounded-full bg-blue-400/15 blur-3xl dark:bg-blue-500/15" />
        <div className="paybench-orb-slow absolute top-12 right-1/4 h-72 w-72 rounded-full bg-cyan-400/15 blur-3xl dark:bg-cyan-500/12" />
        <div className="paybench-orb-delayed absolute -bottom-24 right-10 h-72 w-72 rounded-full bg-emerald-400/12 blur-3xl dark:bg-emerald-500/12" />
        <div
          className="absolute inset-0 opacity-25 dark:opacity-15"
          style={{
            backgroundImage: 'radial-gradient(rgba(100, 116, 139, 0.35) 1px, transparent 1px)',
            backgroundSize: '24px 24px',
            maskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.85), transparent)',
            WebkitMaskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.85), transparent)',
          }}
        />
      </div>

      <div className="relative mx-auto w-full max-w-400 px-3 sm:px-6 lg:px-8 xl:px-10 py-4 sm:py-9">
        <div className="grid items-center gap-4 sm:gap-8 lg:gap-10 xl:gap-12 lg:grid-cols-[minmax(0,0.95fr)_minmax(490px,1.05fr)] xl:grid-cols-[minmax(0,0.92fr)_minmax(560px,1.08fr)]">
          {/* Left Column */}
          <motion.div
            className="min-w-0"
            variants={heroContainerVariants}
            initial="hidden"
            animate="visible"
          >
            <motion.div
              variants={heroItemVariants}
              className="inline-flex max-w-full flex-wrap items-center gap-2 rounded-full border border-blue-200/80 bg-blue-50/80 px-3 py-0.5 sm:py-1 font-mono text-[10px] sm:text-[11px] font-semibold text-blue-700 shadow-2xs backdrop-blur-xs dark:border-blue-800/60 dark:bg-blue-950/40 dark:text-blue-300"
            >
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              {totalTools} Payment Tools · 100% Local
            </motion.div>

            <motion.h1
              variants={heroItemVariants}
              className="mt-3 sm:mt-4 text-2xl font-bold leading-[1.15] tracking-tight text-slate-950 sm:text-3xl lg:text-[32px] xl:text-[36px] 2xl:text-[42px] dark:text-white"
            >
              Modern payment card utilities for{' '}
              <span className="paybench-gradient-text bg-linear-to-r from-blue-600 via-cyan-500 to-emerald-600 bg-clip-text text-transparent dark:from-cyan-400 dark:via-blue-400 dark:to-emerald-400">
                ISO 8583, EMV &amp; PIN
              </span>{' '}
              testing.
            </motion.h1>

            <motion.p
              variants={heroItemVariants}
              className="mt-2.5 sm:mt-3.5 max-w-2xl line-clamp-2 sm:line-clamp-none text-xs sm:text-sm xl:text-[15px] font-medium leading-relaxed text-slate-600 dark:text-zinc-300"
            >
              Parse and build ISO 8583 messages, decode EMV TLV tags and BanglaQR payloads, run Key Ceremonies, derive DUKPT keys, inspect TR-31 blocks, and verify PINs — directly in your browser.
            </motion.p>

            {/* Primary Actions (2-button mobile grid, inline on sm+) */}
            <motion.div
              variants={heroItemVariants}
              className="mt-3.5 sm:mt-6 grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-3"
            >
              <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }} className="w-full sm:w-auto">
                <Link
                  href={`/app/${primaryToolId}`}
                  className="inline-flex h-9 sm:h-11 w-full sm:w-auto items-center justify-center gap-1.5 sm:gap-2 rounded-full bg-linear-to-r from-blue-600 to-cyan-600 px-3.5 sm:px-6 text-xs sm:text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition-all duration-150 hover:from-blue-700 hover:to-cyan-700 hover:shadow-blue-600/30 dark:from-blue-500 dark:to-cyan-500 dark:shadow-blue-500/20"
                >
                  Open Workspace
                  <svg className="h-3.5 w-3.5 sm:h-4 sm:w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </Link>
              </motion.div>

              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                onClick={onOpenPalette}
                className="inline-flex h-9 sm:h-11 items-center justify-center gap-1.5 sm:gap-2.5 rounded-full border border-slate-200/90 bg-white/90 px-3.5 sm:px-5 text-xs sm:text-sm font-semibold text-slate-800 shadow-xs backdrop-blur-xs transition-all duration-150 hover:border-slate-300 hover:bg-white hover:shadow-sm dark:border-zinc-700/80 dark:bg-zinc-900/80 dark:text-zinc-100 dark:hover:border-zinc-600 dark:hover:bg-zinc-900"
              >
                <svg className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-blue-600 dark:text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <span className="sm:hidden">Quick Search</span>
                <span className="hidden sm:inline">Command Palette</span>
                <kbd className="hidden sm:inline-block rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                  Ctrl K
                </kbd>
              </motion.button>
            </motion.div>

            {/* Quick Access / Recent Chips (Horizontal scroll on mobile, wrapped on sm+) */}
            {quickItems.length > 0 && (
              <motion.div
                variants={heroItemVariants}
                className="no-scrollbar mt-3 sm:mt-4 flex flex-nowrap sm:flex-wrap items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0"
              >
                <span className="shrink-0 mr-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                  {quickLabel}:
                </span>
                {quickItems.map((item) => {
                  const cat = TOOL_CATEGORIES[item.category];
                  const iconColor = CATEGORY_ICON_COLOR[cat.color] || CATEGORY_ICON_COLOR.slate;
                  return (
                    <motion.button
                      key={item.id}
                      type="button"
                      whileHover={{ y: -1.5, scale: 1.02 }}
                      whileTap={{ scale: 0.96 }}
                      onClick={() => onOpenTool(item.id)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-full border border-slate-200/90 bg-white/85 px-2.5 py-0.5 text-[11px] font-semibold text-slate-800 shadow-2xs transition-colors duration-150 hover:border-blue-300 hover:bg-blue-50/50 hover:text-slate-950 dark:border-zinc-800 dark:bg-zinc-900/80 dark:text-zinc-200 dark:hover:border-blue-700/70 dark:hover:bg-blue-950/30 dark:hover:text-white"
                    >
                      <ToolIcon toolId={item.id} category={item.category} className={`h-3 w-3 ${iconColor}`} />
                      {item.label}
                    </motion.button>
                  );
                })}
              </motion.div>
            )}

            {/* Modern Glass Metrics Pills (Desktop/Tablet) */}
            <motion.div
              variants={heroItemVariants}
              className="mt-7 hidden sm:flex flex-wrap items-center gap-2.5"
            >
              <motion.div
                whileHover={{ y: -2 }}
                className="inline-flex items-center gap-2.5 rounded-2xl border border-blue-200/70 bg-blue-50/60 px-3.5 py-2 dark:border-blue-900/50 dark:bg-blue-950/25"
              >
                <span className="font-mono text-base font-bold text-blue-700 dark:text-blue-300">{totalTools}</span>
                <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">Utilities</span>
              </motion.div>
              <motion.div
                whileHover={{ y: -2 }}
                className="inline-flex items-center gap-2.5 rounded-2xl border border-violet-200/70 bg-violet-50/60 px-3.5 py-2 dark:border-violet-900/50 dark:bg-violet-950/25"
              >
                <span className="font-mono text-base font-bold text-violet-700 dark:text-violet-300">{totalCategories}</span>
                <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">Suites</span>
              </motion.div>
              <motion.div
                whileHover={{ y: -2 }}
                className="inline-flex items-center gap-2.5 rounded-2xl border border-emerald-200/70 bg-emerald-50/60 px-3.5 py-2 dark:border-emerald-900/50 dark:bg-emerald-950/25"
              >
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300">100% Client-Side</span>
              </motion.div>
            </motion.div>
          </motion.div>

          {/* Right Column - Animated Full Payment Transaction Lifecycle */}
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.55, delay: 0.14, ease: HERO_EASE }}
            className="min-w-0"
          >
            <HeroTransactionLifecycle onOpenTool={onOpenTool} />
          </motion.div>
        </div>

        {/* Animated Payment Flow Strip: EMV Card -> POS Terminal -> ATM -> Switch & HSM */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.24, ease: HERO_EASE }}
        >
          <HeroPaymentFlow onOpenTool={onOpenTool} />
        </motion.div>
      </div>
    </section>
  );
};
