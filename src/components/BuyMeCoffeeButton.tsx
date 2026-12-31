import { useState } from 'react';
import { SupportModal } from './SupportModal';

interface BuyMeCoffeeButtonProps {
  variant?: 'pill' | 'compact' | 'card';
  label?: string;
  defaultTab?: 'global' | 'bangladesh';
  className?: string;
}

const HeartIcon = ({ className = 'h-3.5 w-3.5' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
  </svg>
);

export const BuyMeCoffeeButton = ({
  variant = 'pill',
  label = 'Sponsor / Support',
  defaultTab = 'global',
  className = '',
}: BuyMeCoffeeButtonProps) => {
  const [open, setOpen] = useState(false);

  return (
    <>
      {variant === 'compact' ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          title="Support Payment Workbench via GitHub Sponsors or BanglaQR"
          className={`inline-flex h-8 items-center gap-1.5 rounded-lg border border-pink-200/90 bg-pink-50 px-2.5 text-xs font-semibold text-pink-700 transition-colors hover:border-pink-300 hover:bg-pink-100 dark:border-pink-900/60 dark:bg-pink-950/35 dark:text-pink-300 dark:hover:bg-pink-900/45 ${className}`}
        >
          <HeartIcon className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden lg:inline">{label}</span>
        </button>
      ) : variant === 'card' ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={`inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white shadow-2xs transition-colors hover:bg-slate-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 ${className}`}
        >
          <HeartIcon className="h-3.5 w-3.5 shrink-0 text-pink-500" />
          <span>{label}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          title="Support Payment Workbench via GitHub Sponsors or BanglaQR"
          className={`inline-flex items-center gap-1.5 rounded-full border border-pink-200/90 bg-pink-50 px-2.5 py-1 text-[11px] font-semibold text-pink-700 transition-colors hover:border-pink-300 hover:bg-pink-100 dark:border-pink-900/60 dark:bg-pink-950/35 dark:text-pink-300 dark:hover:bg-pink-900/45 ${className}`}
        >
          <HeartIcon className="h-3 w-3 shrink-0" />
          <span>{label}</span>
        </button>
      )}

      <SupportModal isOpen={open} onClose={() => setOpen(false)} defaultTab={defaultTab} />
    </>
  );
};
