import { Link } from 'react-router-dom';
import type { MenuItem } from '../data';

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

const DEFAULT_QUICK_IDS = ['bitmap', 'parser', 'tlv', 'pinblock', 'visapvv'];

const SPECIMEN_ROWS = [
  { tag: 'MTI', value: '0200', desc: 'Authorization request', toolId: 'parser' },
  { tag: '9F10', value: '06011203A02000', desc: 'Issuer Application Data', toolId: 'iad' },
  { tag: 'PVV', value: '2460', desc: 'Visa PIN Verification Value', toolId: 'visapvv' },
  { tag: '95', value: '8000048000', desc: 'Terminal Verification Results', toolId: 'tvr' },
];

const NETWORKS = ['Visa', 'Mastercard', 'TakaPay', 'UnionPay', 'Amex'];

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
      ? favorites.slice(0, 5)
      : recentTools.length > 0
        ? recentTools.slice(0, 5)
        : DEFAULT_QUICK_IDS;

  const quickItems = quickIds
    .map((id) => itemMap.get(id))
    .filter((item): item is MenuItem => Boolean(item));

  const quickLabel =
    favorites.length > 0 ? 'Pinned' : recentTools.length > 0 ? 'Recent' : 'Popular';

  return (
    <section className="border-b border-slate-200 bg-slate-50/60 dark:border-zinc-800 dark:bg-zinc-900/30">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 sm:py-10">
        <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(340px,0.9fr)]">
          {/* Left Column */}
          <div>
            <div className="inline-flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              ISO 8583 · EMV · PIN · HSM · Client-Side
            </div>

            <h1 className="mt-2.5 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
              Payment Tools
            </h1>

            <p className="mt-2.5 max-w-xl text-sm leading-6 text-slate-600 sm:text-base dark:text-zinc-400">
              Fast, local-only utilities to parse ISO 8583 messages, decode EMV TLV structures, and calculate PIN blocks, PVV, CVV, and cryptograms.
            </p>

            {/* Primary Actions */}
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <Link
                to={`/app/${primaryToolId}`}
                className="inline-flex h-9 items-center gap-2 rounded-md bg-slate-900 px-4 text-sm font-medium text-white transition-colors hover:bg-slate-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white"
              >
                Open Workspace
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </Link>

              <button
                type="button"
                onClick={onOpenPalette}
                className="inline-flex h-9 items-center gap-2 rounded-md border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:bg-zinc-900"
              >
                Quick Jump
                <kbd className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] text-slate-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400">
                  Ctrl K
                </kbd>
              </button>
            </div>

            {/* Quick Access Row */}
            {quickItems.length > 0 && (
              <div className="mt-5 flex flex-wrap items-center gap-1.5">
                <span className="mr-1 font-mono text-[11px] uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                  {quickLabel}:
                </span>
                {quickItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onOpenTool(item.id)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-slate-900 hover:text-slate-950 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-zinc-400 dark:hover:text-white"
                  >
                    <span className="text-xs leading-none">{item.icon}</span>
                    {item.label}
                  </button>
                ))}
              </div>
            )}

            {/* Minimal Stats Line */}
            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs text-slate-500 dark:text-zinc-500">
              <span>{totalTools} tools</span>
              <span aria-hidden="true">·</span>
              <span>{totalCategories} categories</span>
              <span aria-hidden="true">·</span>
              <span>Zero server calls</span>
            </div>
          </div>

          {/* Right Column - Minimal Technical Specimen */}
          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-3.5 py-2 dark:border-zinc-800 dark:bg-zinc-900/70">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400">
                Packet Specimen
              </span>
              <span className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400">
                ISO 8583 / EMV
              </span>
            </div>

            <div className="border-b border-slate-200 bg-slate-950 px-3.5 py-2.5 font-mono text-xs text-slate-200 dark:border-zinc-800 dark:bg-black">
              <p className="break-all leading-5 text-slate-300">
                <span className="text-white font-semibold">0200</span>{' '}
                <span className="text-sky-400">7234874168E08B02</span>{' '}
                <span className="text-emerald-400">9F100706011203A02000</span>
              </p>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-zinc-900">
              {SPECIMEN_ROWS.map((row) => (
                <button
                  key={row.tag}
                  type="button"
                  onClick={() => onOpenTool(row.toolId)}
                  className="grid w-full grid-cols-[52px_118px_minmax(0,1fr)_16px] items-center gap-2 px-3.5 py-2 text-left transition-colors hover:bg-slate-50 dark:hover:bg-zinc-900/70"
                >
                  <span className="font-mono text-[11px] font-semibold text-slate-500 dark:text-zinc-500">
                    {row.tag}
                  </span>
                  <span className="truncate font-mono text-xs font-semibold text-slate-900 dark:text-zinc-100">
                    {row.value}
                  </span>
                  <span className="truncate text-xs text-slate-500 dark:text-zinc-400">
                    {row.desc}
                  </span>
                  <svg
                    className="h-3.5 w-3.5 text-slate-300 dark:text-zinc-700"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50/70 px-3.5 py-2 dark:border-zinc-800 dark:bg-zinc-900/40">
              <div className="flex flex-wrap items-center gap-2">
                {NETWORKS.map((name) => (
                  <span
                    key={name}
                    className="font-mono text-[10px] font-medium text-slate-500 dark:text-zinc-500"
                  >
                    {name}
                  </span>
                ))}
              </div>
              <span className="font-mono text-[10px] text-slate-400 dark:text-zinc-600">
                Click row to open
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
