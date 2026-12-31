import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

export const GITHUB_SPONSORS_URL = 'https://github.com/sponsors/mahabub-bd';

interface SupportModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultTab?: 'global' | 'bangladesh';
}

export const SupportModal = ({ isOpen, onClose, defaultTab = 'global' }: SupportModalProps) => {
  const [tab, setTab] = useState<'global' | 'bangladesh'>(defaultTab);

  useEffect(() => {
    if (!isOpen) return;
    setTab(defaultTab);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, defaultTab, onClose]);

  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="support-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-950"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/80 px-5 py-3.5 dark:border-zinc-800 dark:bg-zinc-900/60">
          <div>
            <h2 id="support-modal-title" className="text-sm font-bold text-slate-900 dark:text-white">
              Support Payment Workbench
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-zinc-400">
              100% free &amp; open-source · Supports paybench.dev hosting &amp; maintenance
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:text-white"
            aria-label="Close support dialog"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Segmented Tabs */}
        <div className="px-5 pt-4">
          <div className="grid grid-cols-2 rounded-xl border border-slate-200 bg-slate-100/80 p-1 text-xs dark:border-zinc-800 dark:bg-zinc-900">
            <button
              type="button"
              onClick={() => setTab('global')}
              className={`rounded-lg py-2 font-semibold transition-colors ${
                tab === 'global'
                  ? 'bg-white text-slate-900 shadow-2xs dark:bg-zinc-800 dark:text-white'
                  : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white'
              }`}
            >
              Global · GitHub Sponsors
            </button>
            <button
              type="button"
              onClick={() => setTab('bangladesh')}
              className={`rounded-lg py-2 font-semibold transition-colors ${
                tab === 'bangladesh'
                  ? 'bg-white text-slate-900 shadow-2xs dark:bg-zinc-800 dark:text-white'
                  : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white'
              }`}
            >
              Bangladesh · BanglaQR
            </button>
          </div>
        </div>

        {/* Tab Body */}
        <div className="p-5">
          {tab === 'global' ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-pink-200/80 bg-pink-50/50 p-4 dark:border-pink-900/50 dark:bg-pink-950/20">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-pink-100 text-pink-600 dark:bg-pink-950/70 dark:text-pink-400">
                    <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                    </svg>
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Sponsor via GitHub Sponsors
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-zinc-400">
                      Support one-time or monthly with any international card via GitHub Sponsors (0% platform fee for
                      open-source maintainers).
                    </p>
                  </div>
                </div>

                <a
                  href={GITHUB_SPONSORS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-slate-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
                >
                  <svg className="h-4 w-4 text-pink-500" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                  </svg>
                  Open GitHub Sponsors (@mahabub-bd)
                </a>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs dark:border-zinc-800 dark:bg-zinc-900/50">
                <span className="text-slate-600 dark:text-zinc-400">In Bangladesh? Support locally via BanglaQR</span>
                <button
                  type="button"
                  onClick={() => setTab('bangladesh')}
                  className="font-semibold text-blue-600 hover:underline dark:text-blue-400"
                >
                  Show QR →
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center text-center space-y-3">
              <span className="inline-block rounded-md bg-emerald-100 px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                BANGLA QR
              </span>

              <div className="w-60 overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-xs dark:border-zinc-700">
                <img
                  src="/images/bangla-qr-support.jpg"
                  alt="BanglaQR Support Code"
                  className="aspect-square w-full object-contain"
                />
              </div>

              <p className="max-w-xs text-xs leading-relaxed text-slate-600 dark:text-zinc-400">
                Scan using any BanglaQR-supported bank or MFS app in Bangladesh.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
