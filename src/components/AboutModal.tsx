import { useEffect, useState } from 'react';
import packageJson from '../../package.json';
import { useToast } from '../contexts/ToastContext';
import { BrandLogo } from './BrandLogo';
import { GITHUB_SPONSORS_URL, SupportModal } from './SupportModal';

export const APP_VERSION = packageJson.version || '1.0.0';
export const APP_AUTHOR = 'Mahabub Hossain';
export const APP_EMAIL = 'contact@mahabub.bd';
export const APP_URL = 'https://paybench.dev';
export { GITHUB_SPONSORS_URL };

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
  totalTools: number;
}

export const AboutModal = ({ isOpen, onClose, totalTools }: AboutModalProps) => {
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [supportTab, setSupportTab] = useState<'global' | 'bangladesh'>('global');

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(APP_EMAIL);
      setCopied(true);
      toast.success('Email copied to clipboard', APP_EMAIL);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error('Copy failed', 'Unable to access clipboard');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-950"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Soft Pastel Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-blue-50/70 px-5 py-4 dark:border-zinc-800 dark:bg-blue-950/25">
          <div className="flex items-center gap-3 min-w-0">
            <BrandLogo className="h-7 w-auto" />
            <span className="rounded-full border border-blue-200 bg-blue-100/80 px-2.5 py-0.5 font-mono text-xs font-semibold text-blue-700 dark:border-blue-800/60 dark:bg-blue-900/40 dark:text-blue-300">
              v{APP_VERSION}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:text-white"
            aria-label="Close About dialog"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 p-5">
          <div>
            <h2 id="about-modal-title" className="text-base font-bold text-slate-900 dark:text-white">
              About Payment Workbench
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-zinc-400">
              Client-side ISO 8583, EMV, HSM, and PIN engineering workbench with {totalTools} utilities running
              locally in your browser.
            </p>
          </div>

          <div className="divide-y divide-slate-200/80 rounded-xl border border-slate-200 bg-slate-50/70 px-4 dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900/60">
            <div className="flex items-center justify-between py-2.5 text-xs">
              <span className="font-medium text-slate-500 dark:text-zinc-400">Version</span>
              <span className="font-mono font-semibold text-slate-900 dark:text-zinc-100">{APP_VERSION}</span>
            </div>

            <div className="flex items-center justify-between py-2.5 text-xs">
              <span className="font-medium text-slate-500 dark:text-zinc-400">Website</span>
              <a
                href={APP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono font-semibold text-blue-600 transition-colors hover:underline dark:text-blue-400"
              >
                paybench.dev
              </a>
            </div>

            <div className="flex items-center justify-between py-2.5 text-xs">
              <span className="font-medium text-slate-500 dark:text-zinc-400">Author</span>
              <span className="font-bold text-slate-900 dark:text-zinc-100">{APP_AUTHOR}</span>
            </div>

            <div className="flex items-center justify-between gap-2 py-2.5 text-xs">
              <span className="font-medium text-slate-500 dark:text-zinc-400">Email</span>
              <div className="flex items-center gap-2">
                <a
                  href={`mailto:${APP_EMAIL}`}
                  className="font-semibold text-blue-600 transition-colors hover:underline dark:text-blue-400"
                >
                  {APP_EMAIL}
                </a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 transition-colors hover:bg-blue-100 dark:border-blue-800/60 dark:bg-blue-950/40 dark:text-blue-300"
                >
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>
          </div>

          {/* Open-Source Support Box */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 dark:border-zinc-800 dark:bg-zinc-900/60 space-y-2.5">
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                Support This Open-Source Project
              </div>
              <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600 dark:text-zinc-400">
                Free forever with zero ads. Help cover paybench.dev domain, hosting, and ongoing maintenance.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <a
                href={GITHUB_SPONSORS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-slate-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
              >
                <span className="text-pink-500">♥</span> GitHub Sponsors
              </a>
              <button
                type="button"
                onClick={() => {
                  setSupportTab('bangladesh');
                  setSupportOpen(true);
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 transition-colors hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-900/50"
              >
                BanglaQR (BD)
              </button>
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white"
            >
              Close
            </button>
          </div>
        </div>
      </div>

      <SupportModal
        isOpen={supportOpen}
        onClose={() => setSupportOpen(false)}
        defaultTab={supportTab}
      />
    </div>
  );
};
