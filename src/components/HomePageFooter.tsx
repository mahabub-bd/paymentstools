'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { useState } from 'react';
import { TOOL_CATEGORIES } from '../data';
import { APP_VERSION } from './AboutModal';
import { BrandLogo } from './BrandLogo';
import { SubscribeBox } from './SubscribeBox';
import { SupportModal } from './SupportModal';
import { VisitorCounter } from './VisitorCounter';

interface HomePageFooterProps {
  primaryToolId: string;
  onOpenPalette: () => void;
  onOpenAbout: () => void;
  onOpenFeedback: (tab?: 'bug' | 'feedback') => void;
}

export const HomePageFooter = ({ primaryToolId, onOpenPalette, onOpenAbout, onOpenFeedback }: HomePageFooterProps) => {
  const currentYear = new Date().getFullYear();
  const [supportOpen, setSupportOpen] = useState(false);
  const [supportTab, setSupportTab] = useState<'global' | 'bangladesh'>('global');

  const openSupport = (tab: 'global' | 'bangladesh') => {
    setSupportTab(tab);
    setSupportOpen(true);
  };

  return (
    <footer className="border-t border-slate-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
      {/* Newsletter / Updates Subscribe Strip */}
      <SubscribeBox />

      {/* Open-Source Support Showcase */}
      <div className="border-b border-slate-200/75 bg-slate-50/55 dark:border-zinc-800/75 dark:bg-zinc-950">
        <div className="mx-auto w-full max-w-400 px-3 py-2.5 sm:px-6 sm:py-5 lg:px-8 xl:px-10">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="relative overflow-hidden rounded-xl sm:rounded-2xl border border-slate-200/75 bg-white/95 p-3 sm:px-6 sm:py-5 shadow-xs dark:border-zinc-800/80 dark:bg-zinc-900/75"
          >
            {/* Subtle Ambient Corner Glows */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-12 -left-10 h-32 w-56 rounded-full bg-pink-500/8 blur-2xl dark:bg-pink-500/12"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-12 -right-10 h-32 w-56 rounded-full bg-emerald-500/8 blur-2xl dark:bg-emerald-500/12"
            />

            <div className="relative flex flex-col gap-2.5 sm:gap-4 lg:flex-row lg:items-center lg:justify-between">
              {/* Left: Emblem + Copy + Trust Pills */}
              <div className="flex items-center sm:items-start gap-2.5 sm:gap-3.5 min-w-0">
                <div className="flex h-8 w-8 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-lg sm:rounded-xl border border-pink-200/70 bg-linear-to-br from-pink-50 to-rose-100/80 text-pink-600 shadow-2xs dark:border-pink-900/50 dark:from-pink-950/60 dark:to-rose-950/40 dark:text-pink-400">
                  <svg className="h-4 w-4 sm:h-5 sm:w-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                  </svg>
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full border border-pink-200/80 bg-pink-50 px-1.5 sm:px-2 py-0.5 text-[9.5px] sm:text-[10px] font-bold tracking-tight text-pink-700 dark:border-pink-900/60 dark:bg-pink-950/40 dark:text-pink-300">
                      <span className="h-1.5 w-1.5 rounded-full bg-pink-500" />
                      Open-Source &amp; Free
                      <span className="hidden sm:inline">Forever</span>
                    </span>
                    <span className="inline-flex items-center rounded-full border border-emerald-200/80 bg-emerald-50 px-1.5 sm:px-2 py-0.5 text-[9.5px] sm:text-[10px] font-semibold text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
                      Zero Ads
                    </span>
                    <span className="hidden sm:inline-flex items-center rounded-full border border-slate-200/80 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:border-zinc-700/70 dark:bg-zinc-800/80 dark:text-zinc-300">
                      100% Client-Side Crypto
                    </span>
                  </div>

                  <p className="mt-1 sm:mt-1.5 text-[11px] sm:text-[13px] font-medium leading-snug sm:leading-relaxed text-slate-600 dark:text-zinc-300">
                    <span className="sm:hidden">
                      Help keep <span className="font-mono font-semibold text-blue-600 dark:text-cyan-400">paybench.dev</span> hosted &amp; maintained.
                    </span>
                    <span className="hidden sm:inline">
                      Enjoying <strong className="font-bold text-slate-900 dark:text-white">Payment Workbench</strong>? Help keep{' '}
                      <span className="font-mono text-[11.5px] font-semibold text-blue-600 dark:text-cyan-400">paybench.dev</span>{' '}
                      hosted and maintained via GitHub Sponsors or BanglaQR (BD).
                    </span>
                  </p>
                </div>
              </div>

              {/* Right: Equal-width 3-column CTAs */}
              <div className="grid grid-cols-3 items-center gap-1.5 sm:gap-2 shrink-0">
                <motion.button
                  type="button"
                  whileHover={{ y: -1.5 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => openSupport('global')}
                  className="inline-flex h-8 sm:h-9.5 w-full items-center justify-center gap-1 sm:gap-1.5 whitespace-nowrap rounded-lg sm:rounded-xl bg-slate-900 px-2 sm:px-4 text-[11px] sm:text-xs font-bold text-white shadow-xs transition-colors hover:bg-slate-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
                >
                  <svg className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0 text-pink-500" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                  </svg>
                  <span className="sm:hidden truncate">Sponsor</span>
                  <span className="hidden sm:inline truncate">GitHub Sponsors</span>
                </motion.button>

                <motion.button
                  type="button"
                  whileHover={{ y: -1.5 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => openSupport('bangladesh')}
                  className="inline-flex h-8 sm:h-9.5 w-full items-center justify-center gap-1 sm:gap-1.5 whitespace-nowrap rounded-lg sm:rounded-xl border border-emerald-300/80 bg-emerald-50 px-2 sm:px-4 text-[11px] sm:text-xs font-bold text-emerald-800 transition-colors hover:border-emerald-400 hover:bg-emerald-100 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-900/60"
                >
                  <svg className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <rect x="3" y="3" width="7" height="7" rx="1.2" />
                    <rect x="14" y="3" width="7" height="7" rx="1.2" />
                    <rect x="3" y="14" width="7" height="7" rx="1.2" />
                    <path d="M14 14h3v3h-3zM19 14h2v2h-2zM14 19h2v2h-2zM18 18h3v3h-3z" fill="currentColor" stroke="none" />
                  </svg>
                  <span className="sm:hidden truncate">BanglaQR</span>
                  <span className="hidden sm:inline truncate">BanglaQR (BD)</span>
                </motion.button>

                <motion.a
                  href="https://github.com/mahabub-bd/paymentstools"
                  target="_blank"
                  rel="noopener noreferrer"
                  whileHover={{ y: -1.5 }}
                  whileTap={{ scale: 0.97 }}
                  className="inline-flex h-8 sm:h-9.5 w-full items-center justify-center gap-1 sm:gap-1.5 whitespace-nowrap rounded-lg sm:rounded-xl border border-slate-200/85 bg-slate-50/80 px-2 sm:px-4 text-[11px] sm:text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100 hover:text-slate-950 dark:border-zinc-700/80 dark:bg-zinc-800/60 dark:text-zinc-200 dark:hover:bg-zinc-800"
                  aria-label="Star on GitHub"
                >
                  <svg className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0 text-amber-500" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                  </svg>
                  <span className="sm:hidden truncate">Star</span>
                  <span className="hidden sm:inline truncate">Star on GitHub</span>
                </motion.a>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      <SupportModal isOpen={supportOpen} onClose={() => setSupportOpen(false)} defaultTab={supportTab} />

      {/* Category Hubs Navigation Strip (1-row scroll on mobile) */}
      <nav
        aria-label="Payment tool categories"
        className="border-b border-slate-200/70 bg-white dark:border-zinc-800/70 dark:bg-zinc-950"
      >
        <div className="mx-auto flex w-full max-w-400 items-center justify-between gap-2.5 px-3 py-2 sm:px-6 sm:py-2.5 lg:px-8 xl:px-10 text-[11px] sm:text-xs">
          <span className="shrink-0 font-bold text-slate-500 dark:text-zinc-400">Categories:</span>
          <div className="no-scrollbar flex flex-nowrap sm:flex-wrap items-center gap-x-3.5 sm:gap-x-4 gap-y-1 overflow-x-auto">
            {Object.entries(TOOL_CATEGORIES).map(([catId, cat]) => (
              <Link
                key={catId}
                href={`/category/${catId}`}
                className="shrink-0 whitespace-nowrap font-semibold text-slate-600 transition-colors hover:text-blue-600 dark:text-zinc-300 dark:hover:text-cyan-400"
              >
                {cat.label}
              </Link>
            ))}
          </div>
        </div>
      </nav>

      <div className="mx-auto flex w-full max-w-400 flex-col items-center justify-between gap-3 px-3 py-4 sm:flex-row sm:px-6 sm:py-5 lg:px-8 xl:px-10">
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 sm:justify-start">
          <BrandLogo className="h-6.5 sm:h-7 w-auto" />
          <span className="rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300">
            v{APP_VERSION}
          </span>
          <VisitorCounter />
          <span className="hidden h-3.5 w-px bg-slate-200 sm:inline-block dark:bg-zinc-800" />
          <p className="hidden text-xs font-medium text-slate-600 sm:inline-block dark:text-zinc-300">
            All ISO 8583, EMV, and cryptographic operations execute locally in your browser.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5 sm:gap-3 text-[11px] sm:text-xs font-medium text-slate-600 dark:text-zinc-300">
          <Link
            href={`/app/${primaryToolId}`}
            className="transition-colors hover:text-slate-900 dark:hover:text-zinc-100"
          >
            Workspace
          </Link>
          <span className="hidden sm:inline" aria-hidden="true">·</span>
          <button
            type="button"
            onClick={onOpenPalette}
            className="hidden sm:inline transition-colors hover:text-slate-900 dark:hover:text-zinc-100"
          >
            Quick Jump
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => onOpenFeedback('bug')}
            className="transition-colors hover:text-rose-600 dark:hover:text-rose-400"
          >
            Report Bug
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => onOpenFeedback('feedback')}
            className="transition-colors hover:text-blue-600 dark:hover:text-blue-400"
          >
            Feedback
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={onOpenAbout}
            className="transition-colors hover:text-slate-900 dark:hover:text-zinc-100"
          >
            About
          </button>
          <span aria-hidden="true">·</span>
          <Link
            href="/admin"
            className="transition-colors hover:text-slate-900 dark:hover:text-zinc-100"
          >
            Admin
          </Link>
          <span aria-hidden="true">·</span>
          <a
            href="https://github.com/mahabub-bd/paymentstools"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 transition-colors hover:text-slate-900 dark:hover:text-zinc-100"
          >
            <svg className="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
            </svg>
            GitHub
          </a>
          <span aria-hidden="true">·</span>
          <span className="font-mono">© {currentYear}</span>
        </div>
      </div>
    </footer>
  );
};
