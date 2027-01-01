'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';

interface HeroTransactionLifecycleProps {
  onOpenTool: (toolId: string) => void;
}

type NodeKey = 'pos' | 'acquirer' | 'network' | 'issuer';

interface PurchaseStep {
  id: number;
  shortLabel: string;
  title: string;
  badge: string;
  packetLabel: string;
  direction: 'forward' | 'verify' | 'return';
  activeNodes: NodeKey[];
  packetProgress: number; // 0..100% horizontal position across the 4 nodes
  summary: string;
  wireTokens: { text: string; tone: string }[];
  haloClass: string;
  badgeClass: string;
  packetClass: string;
  toolId: string;
  toolName: string;
}

const STEP_DURATION_MS = 2800;

const POS_PURCHASE_STEPS: PurchaseStep[] = [
  {
    id: 0,
    shortLabel: 'Tap',
    title: 'POS Chip / NFC Purchase Tap',
    badge: 'POS · EMV',
    packetLabel: 'ARQC · DE 55',
    direction: 'forward',
    activeNodes: ['pos'],
    packetProgress: 12,
    summary: 'Card tapped for 250.00; chip generates Tag 9F26 ARQC & encrypted PIN block (DE 52).',
    wireTokens: [
      { text: 'POS:PURCHASE', tone: 'text-sky-400 font-bold' },
      { text: 'AMT:250.00', tone: 'text-amber-300 font-bold' },
      { text: '9F26:BD06C566...', tone: 'text-slate-200' },
      { text: 'DE52:4E8F1A...', tone: 'text-emerald-400' },
    ],
    haloClass: 'from-sky-500/25 via-blue-500/15 to-cyan-400/20',
    badgeClass: 'bg-sky-500/12 text-sky-700 border-sky-300/70 dark:text-sky-300 dark:border-sky-500/40',
    packetClass: 'from-sky-500 to-blue-600 shadow-sky-500/40',
    toolId: 'de55inspector',
    toolName: 'DE 55',
  },
  {
    id: 1,
    shortLabel: '0200',
    title: 'Acquirer Packs ISO 8583 0200',
    badge: 'MTI 0200 →',
    packetLabel: '0200 · ZPK',
    direction: 'forward',
    activeNodes: ['pos', 'acquirer'],
    packetProgress: 38,
    summary: 'Switch packs 0200 Purchase (DE 3: 000000, DE 22: 051), translates TPK → ZPK & signs MAC.',
    wireTokens: [
      { text: '0200', tone: 'text-white font-bold' },
      { text: '723C400108E08000', tone: 'text-sky-400' },
      { text: 'DE3:000000', tone: 'text-emerald-400' },
      { text: 'DE22:051', tone: 'text-purple-300' },
      { text: 'TPK→ZPK', tone: 'text-amber-300' },
    ],
    haloClass: 'from-blue-500/25 via-cyan-500/20 to-indigo-400/20',
    badgeClass: 'bg-blue-500/12 text-blue-700 border-blue-300/70 dark:text-blue-300 dark:border-blue-500/40',
    packetClass: 'from-blue-600 to-cyan-500 shadow-blue-500/40',
    toolId: 'parser',
    toolName: 'Parser',
  },
  {
    id: 2,
    shortLabel: 'Route',
    title: 'Card Network BIN Routing',
    badge: 'NETWORK →',
    packetLabel: 'BIN · STAN',
    direction: 'forward',
    activeNodes: ['acquirer', 'network'],
    packetProgress: 64,
    summary: 'Visa / MC / NPSB validates BIN, runs velocity checks, and routes 0200 to Issuer Host.',
    wireTokens: [
      { text: 'DE32:421901', tone: 'text-sky-400' },
      { text: 'DE11:048291', tone: 'text-slate-200' },
      { text: 'DE37:700111948201', tone: 'text-emerald-400' },
      { text: 'ROUTE→ISSUER', tone: 'text-amber-300 font-bold' },
    ],
    haloClass: 'from-cyan-500/25 via-teal-400/20 to-emerald-400/20',
    badgeClass: 'bg-cyan-500/12 text-cyan-700 border-cyan-300/70 dark:text-cyan-300 dark:border-cyan-500/40',
    packetClass: 'from-cyan-500 to-teal-500 shadow-cyan-500/40',
    toolId: 'panbin',
    toolName: 'PAN/BIN',
  },
  {
    id: 3,
    shortLabel: 'HSM',
    title: 'Issuer Host & HSM Verification',
    badge: 'HSM · ARPC',
    packetLabel: 'KQ · ARPC',
    direction: 'verify',
    activeNodes: ['network', 'issuer'],
    packetProgress: 88,
    summary: 'HSM verifies PIN (PVV) & ARQC with derived SK-AC, checks funds & builds Tag 91 ARPC.',
    wireTokens: [
      { text: 'HSM:KQ', tone: 'text-violet-400 font-bold' },
      { text: 'PVV:OK', tone: 'text-emerald-400 font-bold' },
      { text: 'ARQC:VALID', tone: 'text-emerald-300' },
      { text: '910A:7F4A92C1...', tone: 'text-amber-300' },
    ],
    haloClass: 'from-violet-500/25 via-fuchsia-500/15 to-blue-500/20',
    badgeClass: 'bg-violet-500/12 text-violet-700 border-violet-300/70 dark:text-violet-300 dark:border-violet-500/40',
    packetClass: 'from-violet-600 to-fuchsia-500 shadow-violet-500/40',
    toolId: 'emvkeyscript',
    toolName: 'UDK/ARPC',
  },
  {
    id: 4,
    shortLabel: '0210',
    title: '0210 Approved & POS Receipt Printed',
    badge: '← 0210 · 00',
    packetLabel: '0210 · APPROVED ✓',
    direction: 'return',
    activeNodes: ['issuer', 'network', 'acquirer', 'pos'],
    packetProgress: 12,
    summary: 'Issuer returns 0210 (DE 39: 00, DE 38: 849201, Tag 91 ARPC); card issues TC & prints slip.',
    wireTokens: [
      { text: '0210', tone: 'text-emerald-400 font-bold' },
      { text: 'DE39:00', tone: 'text-emerald-300 font-bold' },
      { text: 'DE38:849201', tone: 'text-sky-400' },
      { text: '2ND-AC:TC(40)', tone: 'text-amber-300' },
      { text: 'APPROVED ✓', tone: 'text-white font-bold' },
    ],
    haloClass: 'from-emerald-500/25 via-teal-400/20 to-cyan-400/20',
    badgeClass: 'bg-emerald-500/15 text-emerald-700 border-emerald-300/80 dark:text-emerald-300 dark:border-emerald-500/40',
    packetClass: 'from-emerald-500 to-teal-500 shadow-emerald-500/40',
    toolId: 'isoresponse',
    toolName: 'DE 39',
  },
];

const NODES: {
  key: NodeKey;
  label: string;
  sub: string;
  stepTarget: number;
  activeBorder: string;
  activeBg: string;
  iconColor: string;
}[] = [
  {
    key: 'pos',
    label: 'POS',
    sub: 'EMV / NFC',
    stepTarget: 0,
    activeBorder: 'border-sky-500/80 dark:border-sky-400',
    activeBg: 'bg-sky-50/90 dark:bg-sky-950/50',
    iconColor: 'text-sky-600 dark:text-sky-400',
  },
  {
    key: 'acquirer',
    label: 'Acquirer',
    sub: 'Switch',
    stepTarget: 1,
    activeBorder: 'border-blue-500/80 dark:border-blue-400',
    activeBg: 'bg-blue-50/90 dark:bg-blue-950/50',
    iconColor: 'text-blue-600 dark:text-blue-400',
  },
  {
    key: 'network',
    label: 'Network',
    sub: 'Scheme',
    stepTarget: 2,
    activeBorder: 'border-cyan-500/80 dark:border-cyan-400',
    activeBg: 'bg-cyan-50/90 dark:bg-cyan-950/50',
    iconColor: 'text-cyan-600 dark:text-cyan-400',
  },
  {
    key: 'issuer',
    label: 'Issuer',
    sub: 'Host + HSM',
    stepTarget: 3,
    activeBorder: 'border-violet-500/80 dark:border-violet-400',
    activeBg: 'bg-violet-50/90 dark:bg-violet-950/50',
    iconColor: 'text-violet-600 dark:text-violet-400',
  },
];

function NodeIcon({ nodeKey, className }: { nodeKey: NodeKey; className: string }) {
  if (nodeKey === 'pos') {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect x="6" y="3" width="12" height="18" rx="2.2" />
        <rect x="8.5" y="5.5" width="7" height="5" rx="0.8" />
        <path d="M9 14h1.5M13.5 14H15M9 17h1.5M13.5 17H15" strokeLinecap="round" />
      </svg>
    );
  }
  if (nodeKey === 'acquirer') {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect x="3" y="4.5" width="18" height="6" rx="1.6" />
        <rect x="3" y="13.5" width="18" height="6" rx="1.6" />
        <circle cx="7" cy="7.5" r="0.9" fill="currentColor" />
        <circle cx="7" cy="16.5" r="0.9" fill="currentColor" />
        <path d="M11 7.5h6M11 16.5h6" strokeLinecap="round" />
      </svg>
    );
  }
  if (nodeKey === 'network') {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <circle cx="12" cy="12" r="8" />
        <path d="M4 12h16M12 4a12 12 0 0 1 0 16M12 4a12 12 0 0 0 0 16" />
      </svg>
    );
  }
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M12 3l7 3v5c0 4.2-2.8 7.8-7 9.5-4.2-1.7-7-5.3-7-9.5V6l7-3z" />
      <path d="M9.5 12l1.7 1.7 3.5-3.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export const HeroTransactionLifecycle = ({ onOpenTool }: HeroTransactionLifecycleProps) => {
  const [stepIndex, setStepIndex] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      setStepIndex((prev) => (prev + 1) % POS_PURCHASE_STEPS.length);
    }, STEP_DURATION_MS);
    return () => clearInterval(timer);
  }, [playing]);

  const step = POS_PURCHASE_STEPS[stepIndex];
  const isApproved = step.direction === 'return';

  return (
    <div className="relative min-w-0 w-full">
      <style>{`
        @keyframes pw-dash-fwd {
          to { stroke-dashoffset: -28; }
        }
        @keyframes pw-dash-rev {
          to { stroke-dashoffset: 28; }
        }
        .pw-svg-dash-fwd {
          stroke-dasharray: 6 8;
          animation: pw-dash-fwd 0.9s linear infinite;
        }
        .pw-svg-dash-rev {
          stroke-dasharray: 6 8;
          animation: pw-dash-rev 0.85s linear infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .pw-svg-dash-fwd, .pw-svg-dash-rev { animation: none !important; }
        }
      `}</style>

      {/* Dynamic Ambient Halo that shifts color per lifecycle phase */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-2 rounded-3xl bg-linear-to-tr blur-xl transition-all duration-700 ${step.haloClass}`}
      />

      <div className="relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 shadow-xl shadow-slate-900/10 backdrop-blur-xl dark:border-zinc-800/90 dark:bg-zinc-950/95 dark:shadow-black/60">
        {/* Top Live Progress Hairline */}
        <div className="h-0.5 w-full bg-slate-100 dark:bg-zinc-900 overflow-hidden">
          {playing && (
            <motion.div
              key={stepIndex}
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: STEP_DURATION_MS / 1000, ease: 'linear' }}
              style={{ transformOrigin: '0% 50%' }}
              className={`h-full w-full bg-linear-to-r ${step.packetClass}`}
            />
          )}
        </div>

        {/* Sleek Header */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-200/75 bg-slate-50/80 px-3 py-2 dark:border-zinc-800/80 dark:bg-zinc-900/70">
          <div className="flex items-center gap-2 min-w-0">
            <span className="relative flex h-2 w-2 shrink-0">
              <span
                className={`absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping ${
                  isApproved ? 'bg-emerald-400' : 'bg-blue-400'
                }`}
              />
              <span
                className={`relative inline-flex h-2 w-2 rounded-full ${
                  isApproved ? 'bg-emerald-500' : 'bg-blue-500'
                }`}
              />
            </span>
            <span className="truncate text-[11.5px] font-extrabold tracking-tight text-slate-900 dark:text-white">
              POS Purchase Flow
            </span>
            <span className="hidden sm:inline rounded-md bg-slate-200/70 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-slate-600 dark:bg-zinc-800 dark:text-zinc-300">
              250.00
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <motion.span
              key={step.badge}
              initial={{ opacity: 0, y: -4, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.2 }}
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[9.5px] font-bold ${step.badgeClass}`}
            >
              {step.badge}
            </motion.span>
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-slate-200/90 bg-white text-[9px] font-bold text-slate-600 transition-colors hover:border-slate-300 hover:text-slate-950 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
              title={playing ? 'Pause animation' : 'Play animation'}
              aria-label={playing ? 'Pause animation' : 'Play animation'}
            >
              {playing ? '❚❚' : '▶'}
            </button>
          </div>
        </div>

        {/* Modern Animated Circuit Stage */}
        <div className="relative px-3 pt-3 pb-2.5 bg-[radial-gradient(circle_at_top,rgba(59,130,246,0.06),transparent_65%)] dark:bg-[radial-gradient(circle_at_top,rgba(56,189,248,0.08),transparent_65%)]">
          {/* Animated Dual-Track SVG Circuit Lines behind nodes */}
          <svg
            aria-hidden="true"
            viewBox="0 0 400 76"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-x-3 top-3 h-[76px] w-[calc(100%-24px)]"
          >
            <defs>
              <linearGradient id="pwFwdGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#0EA5E9" />
                <stop offset="50%" stopColor="#3B82F6" />
                <stop offset="100%" stopColor="#8B5CF6" />
              </linearGradient>
              <linearGradient id="pwRevGrad" x1="100%" y1="0%" x2="0%" y2="0%">
                <stop offset="0%" stopColor="#10B981" />
                <stop offset="100%" stopColor="#06B6D4" />
              </linearGradient>
            </defs>
            {/* Base rails */}
            <line x1="48" y1="30" x2="352" y2="30" stroke="currentColor" className="text-slate-200 dark:text-zinc-800" strokeWidth="2" />
            <line x1="48" y1="46" x2="352" y2="46" stroke="currentColor" className="text-slate-200/70 dark:text-zinc-800/70" strokeWidth="1.5" />

            {/* Animated Forward 0200 Beam */}
            {!isApproved && (
              <line
                x1="48"
                y1="30"
                x2="352"
                y2="30"
                stroke="url(#pwFwdGrad)"
                strokeWidth="2.5"
                strokeLinecap="round"
                className="pw-svg-dash-fwd"
              />
            )}

            {/* Animated Return 0210 Approved Beam */}
            {isApproved && (
              <line
                x1="48"
                y1="46"
                x2="352"
                y2="46"
                stroke="url(#pwRevGrad)"
                strokeWidth="2.8"
                strokeLinecap="round"
                className="pw-svg-dash-rev"
              />
            )}
          </svg>

          {/* 4 Glassmorphic Network Nodes */}
          <div className="relative z-10 grid grid-cols-4 gap-2 sm:gap-2.5">
            {NODES.map((node) => {
              const active = step.activeNodes.includes(node.key);
              const isPosApproved = node.key === 'pos' && isApproved;
              return (
                <motion.button
                  key={node.key}
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setStepIndex(node.stepTarget);
                  }}
                  animate={{
                    y: active ? -2 : 0,
                    scale: active ? 1.03 : 1,
                  }}
                  transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                  className={`relative flex flex-col items-center rounded-xl border px-1.5 py-2 backdrop-blur-md transition-colors ${
                    isPosApproved
                      ? 'border-emerald-500 bg-emerald-50/95 shadow-md shadow-emerald-500/20 dark:border-emerald-400 dark:bg-emerald-950/60'
                      : active
                        ? `${node.activeBorder} ${node.activeBg} shadow-md shadow-blue-500/10`
                        : 'border-slate-200/90 bg-white/90 opacity-75 hover:opacity-100 dark:border-zinc-800 dark:bg-zinc-900/85'
                  }`}
                >
                  {/* Active Pulse Halo */}
                  {active && (
                    <motion.span
                      layoutId={node.key === step.activeNodes[step.activeNodes.length - 1] ? 'activeNodeGlow' : undefined}
                      className={`pointer-events-none absolute -inset-px rounded-xl border-2 ${
                        isPosApproved ? 'border-emerald-400/60' : 'border-blue-400/40 dark:border-cyan-400/40'
                      }`}
                    />
                  )}

                  {/* Approved Checkmark Pop on POS */}
                  {isPosApproved && (
                    <motion.span
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 20 }}
                      className="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-[9px] font-black text-white shadow-sm"
                    >
                      ✓
                    </motion.span>
                  )}

                  <NodeIcon
                    nodeKey={node.key}
                    className={`h-5 w-5 ${isPosApproved ? 'text-emerald-600 dark:text-emerald-400' : node.iconColor}`}
                  />
                  <span className="mt-1 text-[10px] font-extrabold text-slate-900 dark:text-white leading-none">
                    {node.label}
                  </span>
                  <span className="mt-0.5 font-mono text-[8.5px] font-semibold text-slate-500 dark:text-zinc-400 leading-none">
                    {node.sub}
                  </span>
                </motion.button>
              );
            })}
          </div>

          {/* Gliding Animated Packet Pill Track */}
          <div className="relative mt-2.5 h-6 rounded-full border border-slate-200/80 bg-slate-100/80 px-2 dark:border-zinc-800 dark:bg-zinc-900/80 flex items-center overflow-hidden">
            <div className="flex w-full items-center justify-between font-mono text-[8.5px] font-bold text-slate-400 dark:text-zinc-500 px-1">
              <span>POS</span>
              <span>0200 REQ →</span>
              <span>← 0210 RES</span>
              <span>HSM</span>
            </div>
            <motion.div
              animate={{ left: `${step.packetProgress}%` }}
              transition={{ type: 'spring', stiffness: 170, damping: 22 }}
              style={{ x: '-50%' }}
              className={`absolute top-1/2 -translate-y-1/2 inline-flex items-center gap-1 rounded-full bg-linear-to-r px-2.5 py-0.5 font-mono text-[9.5px] font-extrabold text-white shadow-md whitespace-nowrap ${step.packetClass}`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
              {step.packetLabel}
            </motion.div>
          </div>
        </div>

        {/* Animated Wire Payload Terminal */}
        <div className="border-y border-slate-200/80 bg-[#080C15] px-3 py-2 font-mono text-[11px] dark:border-zinc-800 min-h-[34px] flex items-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={step.id}
              initial={{ opacity: 0, x: isApproved ? 10 : -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: isApproved ? -10 : 10 }}
              transition={{ duration: 0.2 }}
              className="flex flex-wrap gap-x-2 gap-y-0.5 leading-4"
            >
              {step.wireTokens.map((t, i) => (
                <span key={i} className={t.tone}>
                  {t.text}
                </span>
              ))}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Animated Stage Description + Quick Launch Tool */}
        <div className="px-3 py-2.5 min-h-[56px] flex items-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={step.id}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              className="flex w-full items-center justify-between gap-2.5"
            >
              <div className="min-w-0">
                <h3 className="text-xs font-extrabold text-slate-950 dark:text-white truncate">
                  {step.title}
                </h3>
                <p className="mt-0.5 text-[11px] font-medium leading-snug text-slate-600 dark:text-zinc-400 line-clamp-2">
                  {step.summary}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenTool(step.toolId)}
                className="shrink-0 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-[10.5px] font-bold text-blue-700 transition-transform hover:scale-105 hover:bg-blue-100 dark:border-blue-900/60 dark:bg-blue-950/50 dark:text-blue-300"
              >
                {step.toolName} →
              </button>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Sleek Sliding-Pill 5-Step Footer */}
        <div className="grid grid-cols-5 gap-1 border-t border-slate-200/80 bg-slate-50/80 p-1.5 dark:border-zinc-800 dark:bg-zinc-900/60">
          {POS_PURCHASE_STEPS.map((s, idx) => {
            const active = idx === stepIndex;
            const passed = idx < stepIndex;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setStepIndex(idx);
                }}
                className="relative rounded-lg px-1 py-1 text-center font-mono text-[9.5px] font-bold transition-colors truncate"
              >
                {active && (
                  <motion.span
                    layoutId="posFlowActivePill"
                    transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                    className={`absolute inset-0 rounded-lg bg-linear-to-r shadow-xs ${step.packetClass}`}
                  />
                )}
                <span
                  className={`relative z-10 ${
                    active
                      ? 'text-white'
                      : passed
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white'
                  }`}
                >
                  {idx + 1}. {s.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
