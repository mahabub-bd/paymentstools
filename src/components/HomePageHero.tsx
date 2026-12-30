import { useState } from 'react';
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

type SpecimenTab = 'iso' | 'emv' | 'crypto';

const DEFAULT_QUICK_IDS = ['parser', 'tlv', 'keyceremony', 'visapvv', 'dukpt', 'tr31'];

const SPECIMENS: Record<
  SpecimenTab,
  {
    label: string;
    badge: string;
    payloadParts: { text: string; tone: string }[];
    rows: { tag: string; value: string; desc: string; toolId: string }[];
  }
> = {
  iso: {
    label: 'ISO 8583',
    badge: 'BCD / MSB Bitmap',
    payloadParts: [
      { text: '0068', tone: 'text-purple-400' },
      { text: '0000000000', tone: 'text-amber-300' },
      { text: '0800', tone: 'text-white font-semibold' },
      { text: '2220000000C10002', tone: 'text-sky-400' },
      { text: '960000 0701095827 ...', tone: 'text-emerald-400' },
    ],
    rows: [
      { tag: 'MTI', value: '0800', desc: 'Network Management Request', toolId: 'parser' },
      { tag: 'DE 3', value: '960000', desc: 'Processing Code Decoder', toolId: 'isoresponse' },
      { tag: 'DE 41', value: 'ITCLPOS9', desc: 'Card Acceptor Terminal ID', toolId: 'isobuilder' },
      { tag: 'DE 39', value: '00 / 55', desc: 'Response Code Reference', toolId: 'isoresponse' },
    ],
  },
  emv: {
    label: 'EMV / QR',
    badge: 'Chip & BanglaQR',
    payloadParts: [
      { text: '9F26', tone: 'text-sky-400' },
      { text: '08BD06C566B23DB5D3', tone: 'text-slate-200' },
      { text: '9F10', tone: 'text-emerald-400' },
      { text: '0706011203A02000', tone: 'text-amber-300' },
      { text: '95 05 8000048000', tone: 'text-purple-400' },
    ],
    rows: [
      { tag: '9F10', value: '06011203A02000', desc: 'Issuer Application Data (IAD)', toolId: 'iad' },
      { tag: '8E', value: '4203 4403 1E03', desc: 'CVM List & Rules Decoder', toolId: 'emvdecoders' },
      { tag: '95', value: '8000048000', desc: 'Terminal Verification Results', toolId: 'tvr' },
      { tag: 'QR', value: 'CRC-16 CCITT', desc: 'EMVCo / BanglaQR Decoder', toolId: 'emvqr' },
    ],
  },
  crypto: {
    label: 'Crypto & PIN',
    badge: 'HSM / ANSI X9',
    payloadParts: [
      { text: 'PVK', tone: 'text-sky-400' },
      { text: '15EA4CA20131C2FD...', tone: 'text-slate-200' },
      { text: 'KCV', tone: 'text-emerald-400' },
      { text: '066D03', tone: 'text-white font-semibold' },
      { text: 'TR-31 D0112P0AE00E...', tone: 'text-amber-300' },
    ],
    rows: [
      { tag: 'PVV', value: '2460', desc: 'Visa PVV (TSP + 3DES ECB)', toolId: 'visapvv' },
      { tag: 'KCV', value: '066D03', desc: 'Key Ceremony XOR & Parity', toolId: 'keyceremony' },
      { tag: 'DUKPT', value: '6AC292FA...', desc: 'ANSI X9.24-1 IPEK & PEK', toolId: 'dukpt' },
      { tag: 'TR-31', value: 'P0 / K0 / B0', desc: 'ANSI X9.143 Key Block Header', toolId: 'tr31' },
    ],
  },
};

const BRAND_LOGOS = [
  { name: 'Visa', src: '/images/visa.png' },
  { name: 'Mastercard', src: '/images/mastercard.png' },
  { name: 'TakaPay', src: '/images/takapay.png' },
  { name: 'UnionPay', src: '/images/unionpay.png' },
  { name: 'Amex', src: '/images/amex.png' },
];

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
  const [specimenTab, setSpecimenTab] = useState<SpecimenTab>('iso');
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

  const activeSpecimen = SPECIMENS[specimenTab];

  return (
    <section className="relative overflow-hidden border-b border-slate-200 bg-slate-50/70 dark:border-zinc-800 dark:bg-zinc-900/25">
      {/* Subtle architectural dot grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-60 dark:opacity-35"
        style={{
          backgroundImage: 'radial-gradient(rgba(148, 163, 184, 0.35) 1px, transparent 1px)',
          backgroundSize: '22px 22px',
          maskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.9), transparent)',
          WebkitMaskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.9), transparent)',
        }}
      />

      <div className="relative mx-auto w-full max-w-[1600px] px-4 sm:px-6 lg:px-8 xl:px-10 py-8 sm:py-11">
        <div className="grid items-center gap-8 lg:gap-12 lg:grid-cols-[minmax(0,1.15fr)_minmax(400px,0.85fr)]">
          {/* Left Column */}
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 font-mono text-[11px] font-medium text-slate-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Payment Engineering Workbench · 100% Client-Side
            </div>

            <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl lg:text-5xl dark:text-white">
              ISO 8583, EMV & HSM tools built for daily switch work.
            </h1>

            <p className="mt-3.5 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base dark:text-zinc-400">
              Parse and build ISO 8583 messages, decode EMV TLV tags and BanglaQR payloads, run Key Ceremonies, derive DUKPT keys, inspect TR-31 blocks, and verify PINs — locally in your browser.
            </p>

            {/* Primary Actions */}
            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <Link
                to={`/app/${primaryToolId}`}
                className="inline-flex h-10 items-center gap-2 rounded-md bg-slate-900 px-4 text-sm font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white"
              >
                Open Workspace
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </Link>

              <button
                type="button"
                onClick={onOpenPalette}
                className="inline-flex h-10 items-center gap-2 rounded-md border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:bg-zinc-900"
              >
                Command Palette
                <kbd className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] text-slate-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400">
                  Ctrl K
                </kbd>
              </button>
            </div>

            {/* Quick Access Chips */}
            {quickItems.length > 0 && (
              <div className="mt-5 flex flex-wrap items-center gap-1.5">
                <span className="mr-1 font-mono text-[11px] font-medium uppercase tracking-wider text-slate-400 dark:text-zinc-500">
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

            {/* Compact Metrics Row */}
            <div className="mt-6 grid max-w-md grid-cols-3 divide-x divide-slate-200 rounded-lg border border-slate-200 bg-white/90 py-2.5 dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-950/90">
              <div className="px-3.5">
                <div className="font-mono text-lg font-bold text-slate-950 dark:text-white">{totalTools}</div>
                <div className="text-[11px] text-slate-500 dark:text-zinc-500">Utilities</div>
              </div>
              <div className="px-3.5">
                <div className="font-mono text-lg font-bold text-slate-950 dark:text-white">{totalCategories}</div>
                <div className="text-[11px] text-slate-500 dark:text-zinc-500">Domains</div>
              </div>
              <div className="px-3.5">
                <div className="font-mono text-lg font-bold text-emerald-600 dark:text-emerald-400">Local</div>
                <div className="text-[11px] text-slate-500 dark:text-zinc-500">Zero uploads</div>
              </div>
            </div>
          </div>

          {/* Right Column - Interactive Technical Specimen */}
          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
            {/* Tabs Header */}
            <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900/70">
              <div className="flex items-center gap-1">
                {(['iso', 'emv', 'crypto'] as SpecimenTab[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setSpecimenTab(t)}
                    className={`rounded px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      specimenTab === t
                        ? 'bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                        : 'text-slate-500 hover:bg-slate-200/60 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100'
                    }`}
                  >
                    {SPECIMENS[t].label}
                  </button>
                ))}
              </div>
              <span className="hidden sm:inline font-mono text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                {activeSpecimen.badge}
              </span>
            </div>

            {/* Raw Hex Strip */}
            <div className="border-b border-slate-200 bg-slate-950 px-4 py-3 font-mono text-xs dark:border-zinc-800 dark:bg-black">
              <p className="flex flex-wrap gap-x-2 gap-y-1 break-all leading-5">
                {activeSpecimen.payloadParts.map((part, idx) => (
                  <span key={idx} className={part.tone}>
                    {part.text}
                  </span>
                ))}
              </p>
            </div>

            {/* Clickable Decoded Rows */}
            <div className="divide-y divide-slate-100 dark:divide-zinc-900">
              {activeSpecimen.rows.map((row) => (
                <button
                  key={row.tag + row.value}
                  type="button"
                  onClick={() => onOpenTool(row.toolId)}
                  className="group grid w-full grid-cols-[54px_124px_minmax(0,1fr)_16px] items-center gap-2 px-4 py-2.5 text-left transition-colors hover:bg-slate-50 dark:hover:bg-zinc-900/70"
                >
                  <span className="font-mono text-[11px] font-semibold text-slate-400 dark:text-zinc-500">
                    {row.tag}
                  </span>
                  <span className="truncate font-mono text-xs font-semibold text-slate-900 dark:text-zinc-100">
                    {row.value}
                  </span>
                  <span className="truncate text-xs text-slate-500 dark:text-zinc-400">
                    {row.desc}
                  </span>
                  <svg
                    className="h-3.5 w-3.5 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-700 dark:text-zinc-700 dark:group-hover:text-zinc-300"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              ))}
            </div>

            {/* Supported Scheme Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50/70 px-4 py-2.5 dark:border-zinc-800 dark:bg-zinc-900/40">
              <div className="flex flex-wrap items-center gap-2">
                {BRAND_LOGOS.map((logo) => (
                  <span
                    key={logo.name}
                    className="inline-flex h-6 items-center justify-center rounded border border-slate-200/80 bg-white px-2 dark:border-zinc-800 dark:bg-zinc-900"
                    title={logo.name}
                  >
                    <img
                      src={logo.src}
                      alt={logo.name}
                      className="max-h-3.5 w-auto object-contain opacity-85 transition-opacity hover:opacity-100"
                    />
                  </span>
                ))}
              </div>
              <span className="font-mono text-[10px] text-slate-400 dark:text-zinc-600">
                Click any row to open
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
