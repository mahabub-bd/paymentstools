'use client';

import Link from 'next/link';
import { TOOL_CATEGORIES } from '../data';
import { APP_VERSION } from './AboutModal';
import { BrandLogo } from './BrandLogo';
import { BuyMeCoffeeButton } from './BuyMeCoffeeButton';
import { SubscribeBox } from './SubscribeBox';
import { VisitorCounter } from './VisitorCounter';

interface HomePageFooterProps {
  primaryToolId: string;
  onOpenPalette: () => void;
  onOpenAbout: () => void;
  onOpenFeedback: (tab?: 'bug' | 'feedback') => void;
}

export const HomePageFooter = ({ primaryToolId, onOpenPalette, onOpenAbout, onOpenFeedback }: HomePageFooterProps) => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-slate-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
      {/* Newsletter / Updates Subscribe Strip */}
      <SubscribeBox />

      {/* Open-Source Support Strip */}
      <div className="border-b border-slate-200/80 bg-slate-50/80 dark:border-zinc-800/80 dark:bg-zinc-900/40">
        <div className="mx-auto flex w-full max-w-400 flex-col items-center justify-between gap-3 px-4 py-3 sm:flex-row sm:px-6 lg:px-8 xl:px-10">
          <div className="text-center sm:text-left">
            <span className="text-xs font-bold text-slate-900 dark:text-white">
              Open-Source &amp; Free Forever
            </span>
            <span className="mx-2 hidden text-slate-300 sm:inline dark:text-zinc-700">·</span>
            <span className="hidden text-xs text-slate-600 sm:inline dark:text-zinc-400">
              Enjoying Payment Workbench? Support paybench.dev hosting via GitHub Sponsors or BanglaQR (BD).
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <BuyMeCoffeeButton variant="card" label="GitHub Sponsors" defaultTab="global" />
            <BuyMeCoffeeButton
              variant="pill"
              label="BanglaQR (BD)"
              defaultTab="bangladesh"
              className="h-8 rounded-lg border-emerald-300 bg-emerald-50 px-3 text-xs text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
            />
          </div>
        </div>
      </div>

      {/* Category Hubs Navigation Strip (SEO + Quick Directory) */}
      <nav
        aria-label="Payment tool categories"
        className="border-b border-slate-200/70 bg-white dark:border-zinc-800/70 dark:bg-zinc-950"
      >
        <div className="mx-auto flex w-full max-w-400 flex-wrap items-center justify-center sm:justify-between gap-2 px-4 py-2.5 sm:px-6 lg:px-8 xl:px-10 text-xs">
          <span className="font-bold text-slate-500 dark:text-zinc-400">Tool Categories:</span>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5">
            {Object.entries(TOOL_CATEGORIES).map(([catId, cat]) => (
              <Link
                key={catId}
                href={`/category/${catId}`}
                className="font-semibold text-slate-600 transition-colors hover:text-blue-600 dark:text-zinc-300 dark:hover:text-cyan-400"
              >
                {cat.label}
              </Link>
            ))}
          </div>
        </div>
      </nav>

      <div className="mx-auto flex w-full max-w-400 flex-col items-center justify-between gap-3 px-4 py-5 sm:flex-row sm:px-6 lg:px-8 xl:px-10">
        <div className="flex flex-wrap items-center justify-center gap-2.5 sm:justify-start">
          <BrandLogo className="h-7 w-auto" />
          <span className="rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300">
            v{APP_VERSION}
          </span>
          <VisitorCounter />
          <span className="hidden h-3.5 w-px bg-slate-200 sm:inline-block dark:bg-zinc-800" />
          <p className="hidden text-xs font-medium text-slate-600 sm:inline-block dark:text-zinc-300">
            All ISO 8583, EMV, and cryptographic operations execute locally in your browser.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-medium text-slate-600 dark:text-zinc-300">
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
