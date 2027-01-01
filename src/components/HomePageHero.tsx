'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { MenuItem } from '../data';
import { TOOL_CATEGORIES } from '../data';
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
  { name: 'JCB', src: '/images/jcb.png' },
  { name: 'Discover', src: '/images/discover.png' },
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
    <section className="relative overflow-hidden border-b border-slate-200/80 bg-white dark:border-zinc-800/80 dark:bg-zinc-950">
      {/* Modern Mesh Gradient Ambient Glows */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-28 -left-24 h-80 w-80 rounded-full bg-blue-400/15 blur-3xl dark:bg-blue-500/15" />
        <div className="absolute top-12 right-1/4 h-72 w-72 rounded-full bg-cyan-400/15 blur-3xl dark:bg-cyan-500/12" />
        <div className="absolute -bottom-24 right-10 h-72 w-72 rounded-full bg-emerald-400/12 blur-3xl dark:bg-emerald-500/12" />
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

      <div className="relative mx-auto w-full max-w-400 px-3 sm:px-6 lg:px-8 xl:px-10 py-5 sm:py-12">
        <div className="grid items-center gap-6 sm:gap-10 lg:gap-14 lg:grid-cols-[minmax(0,1.1fr)_minmax(420px,0.9fr)]">
          {/* Left Column */}
          <div className="min-w-0">
            <div className="inline-flex max-w-full flex-wrap items-center gap-2 rounded-full border border-blue-200/80 bg-blue-50/80 px-3 py-0.5 sm:py-1 font-mono text-[10px] sm:text-[11px] font-semibold text-blue-700 shadow-2xs backdrop-blur-xs dark:border-blue-800/60 dark:bg-blue-950/40 dark:text-blue-300">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              {totalTools} Payment Tools · 100% Local
            </div>

            <h1 className="mt-3 sm:mt-5 text-2xl font-bold leading-[1.15] tracking-tight text-slate-950 sm:text-4xl lg:text-[46px] dark:text-white">
              Modern payment card utilities for{' '}
              <span className="bg-linear-to-r from-blue-600 via-cyan-600 to-emerald-600 bg-clip-text text-transparent dark:from-cyan-400 dark:via-blue-400 dark:to-emerald-400">
                ISO 8583, EMV &amp; PIN
              </span>{' '}
              testing.
            </h1>

            <p className="mt-2.5 sm:mt-4 max-w-2xl line-clamp-2 sm:line-clamp-none text-xs sm:text-base font-medium leading-relaxed text-slate-600 dark:text-zinc-300">
              Parse and build ISO 8583 messages, decode EMV TLV tags and BanglaQR payloads, run Key Ceremonies, derive DUKPT keys, inspect TR-31 blocks, and verify PINs — directly in your browser.
            </p>

            {/* Primary Actions */}
            <div className="mt-4 sm:mt-7 flex flex-wrap items-center gap-2.5 sm:gap-3">
              <Link
                href={`/app/${primaryToolId}`}
                className="inline-flex h-9 sm:h-11 items-center gap-2 rounded-full bg-linear-to-r from-blue-600 to-cyan-600 px-4 sm:px-6 text-xs sm:text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition-all duration-150 hover:-translate-y-0.5 hover:from-blue-700 hover:to-cyan-700 hover:shadow-blue-600/30 dark:from-blue-500 dark:to-cyan-500 dark:shadow-blue-500/20"
              >
                Open Workspace
                <svg className="h-3.5 w-3.5 sm:h-4 sm:w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </Link>

              <button
                type="button"
                onClick={onOpenPalette}
                className="hidden sm:inline-flex h-11 items-center gap-2.5 rounded-full border border-slate-200/90 bg-white/90 px-5 text-sm font-semibold text-slate-800 shadow-xs backdrop-blur-xs transition-all duration-150 hover:-translate-y-0.5 hover:border-slate-300 hover:bg-white hover:shadow-sm dark:border-zinc-700/80 dark:bg-zinc-900/80 dark:text-zinc-100 dark:hover:border-zinc-600 dark:hover:bg-zinc-900"
              >
                <svg className="h-4 w-4 text-blue-600 dark:text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                Command Palette
                <kbd className="rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                  Ctrl K
                </kbd>
              </button>
            </div>

            {/* Quick Access Chips (Desktop/Tablet) */}
            {quickItems.length > 0 && (
              <div className="mt-6 hidden sm:flex flex-wrap items-center gap-2">
                <span className="mr-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                  {quickLabel}:
                </span>
                {quickItems.map((item) => {
                  const cat = TOOL_CATEGORIES[item.category];
                  const iconColor = CATEGORY_ICON_COLOR[cat.color] || CATEGORY_ICON_COLOR.slate;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onOpenTool(item.id)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white/85 px-3 py-1 text-xs font-semibold text-slate-800 shadow-2xs transition-all duration-150 hover:-translate-y-0.5 hover:border-blue-300 hover:bg-blue-50/50 hover:text-slate-950 dark:border-zinc-800 dark:bg-zinc-900/80 dark:text-zinc-200 dark:hover:border-blue-700/70 dark:hover:bg-blue-950/30 dark:hover:text-white"
                    >
                      <ToolIcon toolId={item.id} category={item.category} className={`h-3.5 w-3.5 ${iconColor}`} />
                      {item.label}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Modern Glass Metrics Pills (Desktop/Tablet) */}
            <div className="mt-7 hidden sm:flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center gap-2.5 rounded-2xl border border-blue-200/70 bg-blue-50/60 px-3.5 py-2 dark:border-blue-900/50 dark:bg-blue-950/25">
                <span className="font-mono text-base font-bold text-blue-700 dark:text-blue-300">{totalTools}</span>
                <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">Utilities</span>
              </div>
              <div className="inline-flex items-center gap-2.5 rounded-2xl border border-violet-200/70 bg-violet-50/60 px-3.5 py-2 dark:border-violet-900/50 dark:bg-violet-950/25">
                <span className="font-mono text-base font-bold text-violet-700 dark:text-violet-300">{totalCategories}</span>
                <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">Suites</span>
              </div>
              <div className="inline-flex items-center gap-2.5 rounded-2xl border border-emerald-200/70 bg-emerald-50/60 px-3.5 py-2 dark:border-emerald-900/50 dark:bg-emerald-950/25">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300">100% Client-Side</span>
              </div>
            </div>
          </div>

          {/* Right Column - Modern Live Inspector Window (Desktop) */}
          <div className="relative hidden lg:block min-w-0 w-full">
            {/* Soft Backlight Halo */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-2 rounded-3xl bg-linear-to-tr from-blue-500/15 via-cyan-400/15 to-emerald-400/15 blur-xl dark:from-blue-500/20 dark:via-cyan-500/15 dark:to-emerald-500/15"
            />

            <div className="relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 shadow-xl shadow-slate-900/8 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/95 dark:shadow-black/50">
              {/* Window Top Bar + Segmented Tabs */}
              <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 bg-slate-50/90 px-3.5 py-2.5 dark:border-zinc-800 dark:bg-zinc-900/80">
                <div className="flex items-center gap-3">
                  <div className="hidden sm:flex items-center gap-1.5" aria-hidden="true">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
                  </div>
                  <div className="no-scrollbar inline-flex max-w-full overflow-x-auto rounded-full border border-slate-200/80 bg-white p-0.5 dark:border-zinc-800 dark:bg-zinc-950">
                    {(['iso', 'emv', 'crypto'] as SpecimenTab[]).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setSpecimenTab(t)}
                        className={`shrink-0 rounded-full px-2 sm:px-2.5 py-1 text-[10.5px] sm:text-[11px] font-bold transition-all ${
                          specimenTab === t
                            ? 'bg-linear-to-r from-blue-600 to-cyan-600 text-white shadow-2xs dark:from-blue-500 dark:to-cyan-500'
                            : 'text-slate-600 hover:text-slate-950 dark:text-zinc-400 dark:hover:text-white'
                        }`}
                      >
                        {SPECIMENS[t].label}
                      </button>
                    ))}
                  </div>
                </div>
                <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  {activeSpecimen.badge}
                </span>
              </div>

              {/* Raw Hex Strip */}
              <div className="border-b border-slate-200/80 bg-[#090D16] px-4 py-3.5 font-mono text-xs dark:border-zinc-800">
                <p className="flex flex-wrap gap-x-2 gap-y-1 break-all leading-5">
                  {activeSpecimen.payloadParts.map((part, idx) => (
                    <span key={idx} className={part.tone}>
                      {part.text}
                    </span>
                  ))}
                </p>
              </div>

              {/* Clickable Decoded Rows */}
              <div className="divide-y divide-slate-100 dark:divide-zinc-800/80">
                {activeSpecimen.rows.map((row) => (
                  <button
                    key={row.tag + row.value}
                    type="button"
                    onClick={() => onOpenTool(row.toolId)}
                    className="group grid w-full grid-cols-[50px_minmax(0,1fr)_14px] sm:grid-cols-[58px_124px_minmax(0,1fr)_16px] items-center gap-2 px-3 sm:px-4 py-2.5 text-left transition-colors hover:bg-blue-50/50 dark:hover:bg-blue-950/25"
                  >
                    <span className="inline-flex w-fit rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] sm:text-[10.5px] font-bold text-slate-700 dark:bg-zinc-800 dark:text-zinc-200">
                      {row.tag}
                    </span>
                    <div className="min-w-0 sm:contents">
                      <span className="block truncate font-mono text-xs font-bold text-slate-950 dark:text-white">
                        {row.value}
                      </span>
                      <span className="block truncate text-[11px] sm:text-xs font-medium text-slate-600 dark:text-zinc-300">
                        {row.desc}
                      </span>
                    </div>
                    <svg
                      className="h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-blue-600 dark:text-zinc-500 dark:group-hover:text-cyan-400"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                ))}
              </div>

              {/* Supported Scheme Strip */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 bg-slate-50/80 px-4 py-2.5 dark:border-zinc-800 dark:bg-zinc-900/50">
                <div className="flex flex-wrap items-center gap-1.5">
                  {BRAND_LOGOS.map((logo) => (
                    <span
                      key={logo.name}
                      className="inline-flex h-6 items-center justify-center rounded-lg border border-slate-200/80 bg-white px-2 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900"
                      title={logo.name}
                    >
                      <img
                        src={logo.src}
                        alt={logo.name}
                        className="max-h-3.5 w-auto object-contain opacity-90 transition-opacity hover:opacity-100"
                      />
                    </span>
                  ))}
                </div>
                <span className="font-mono text-[10px] font-semibold text-slate-500 dark:text-zinc-400">
                  Click any row →
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
