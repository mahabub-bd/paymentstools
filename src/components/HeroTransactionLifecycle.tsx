'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';

interface HeroTransactionLifecycleProps {
  onOpenTool: (toolId: string) => void;
}

type NodeKey = 'pos' | 'acquirer' | 'network' | 'issuer';
type HsmKey = 'acquirerHsm' | 'issuerHsm';

interface PurchaseStep {
  id: number;
  shortLabel: string;
  title: string;
  badge: string;
  packetLabel: string;
  direction: 'forward' | 'verify' | 'return';
  activeNodes: NodeKey[];
  activeHsm?: HsmKey;
  packetProgress: number;
  summary: string;
  wireLabel: string;
  wireTokens: { text: string; tone: string }[];
  chips: { k: string; v: string }[];
  haloClass: string;
  badgeClass: string;
  packetClass: string;
  toolId: string;
  toolName: string;
}

const STEP_DURATION_MS = 2900;

const POS_PURCHASE_STEPS: PurchaseStep[] = [
  {
    id: 0,
    shortLabel: 'Tap',
    title: 'POS Chip / NFC Purchase Tap',
    badge: 'POS · EMV',
    packetLabel: 'ARQC · DE 55',
    direction: 'forward',
    activeNodes: ['pos'],
    packetProgress: 0,
    summary: 'Card tapped for 250.00; EMV chip generates Tag 9F26 ARQC & encrypted PIN block (DE 52).',
    wireLabel: 'EMV',
    wireTokens: [
      { text: 'POS:PURCHASE', tone: 'text-sky-400 font-bold' },
      { text: 'AMT:250.00', tone: 'text-amber-300 font-bold' },
      { text: '9F26:BD06C566B2...', tone: 'text-slate-200' },
      { text: 'DE52:4E8F1A9C...', tone: 'text-emerald-400' },
    ],
    chips: [
      { k: 'DE 22', v: '051 Chip' },
      { k: '9F27', v: '80 ARQC' },
      { k: 'PIN', v: 'ISO-0 / AES-4' },
    ],
    haloClass: 'from-sky-500/25 via-blue-500/18 to-cyan-400/20',
    badgeClass: 'bg-sky-500/12 text-sky-700 border-sky-300/70 dark:text-sky-300 dark:border-sky-500/40',
    packetClass: 'from-sky-500 to-blue-600 shadow-sky-500/40',
    toolId: 'de55inspector',
    toolName: 'DE 55 Inspector',
  },
  {
    id: 1,
    shortLabel: '0200',
    title: 'Acquirer Host + HSM Packs ISO 0200',
    badge: '0200 · HSM CA →',
    packetLabel: '0200 · ZPK',
    direction: 'forward',
    activeNodes: ['pos', 'acquirer'],
    activeHsm: 'acquirerHsm',
    packetProgress: 34,
    summary: 'Acquirer Host calls HSM (Thales CA) to translate TPK → ZPK PIN, signs DE 64 MAC & sends 0200.',
    wireLabel: 'ISO',
    wireTokens: [
      { text: '0200', tone: 'text-white font-bold' },
      { text: 'HSM:CA(TPK→ZPK)', tone: 'text-amber-300 font-bold' },
      { text: 'DE3:000000', tone: 'text-emerald-400' },
      { text: 'DE22:051', tone: 'text-purple-300' },
      { text: 'DE64:MAC_OK', tone: 'text-sky-400' },
    ],
    chips: [
      { k: 'HSM Cmd', v: 'CA / MS MAC' },
      { k: 'Key Hop', v: 'TPK → ZPK' },
      { k: 'MTI', v: '0200 Req' },
    ],
    haloClass: 'from-blue-500/25 via-cyan-500/20 to-indigo-400/20',
    badgeClass: 'bg-blue-500/12 text-blue-700 border-blue-300/70 dark:text-blue-300 dark:border-blue-500/40',
    packetClass: 'from-blue-600 to-cyan-500 shadow-blue-500/40',
    toolId: 'parser',
    toolName: 'ISO Parser',
  },
  {
    id: 2,
    shortLabel: 'Route',
    title: 'Card Network BIN Routing',
    badge: 'NETWORK →',
    packetLabel: 'BIN · STAN',
    direction: 'forward',
    activeNodes: ['acquirer', 'network'],
    packetProgress: 68,
    summary: 'Visa / MC / NPSB validates BIN, runs velocity & fraud scoring, and routes 0200 to Issuer.',
    wireLabel: 'NET',
    wireTokens: [
      { text: 'DE32:421901', tone: 'text-sky-400' },
      { text: 'DE11:048291', tone: 'text-slate-200' },
      { text: 'DE37:700111948201', tone: 'text-emerald-400' },
      { text: 'ROUTE→ISSUER', tone: 'text-amber-300 font-bold' },
    ],
    chips: [
      { k: 'STAN', v: '048291' },
      { k: 'Routing', v: 'BIN Table' },
      { k: 'Hop', v: '38 ms' },
    ],
    haloClass: 'from-cyan-500/25 via-teal-400/20 to-emerald-400/20',
    badgeClass: 'bg-cyan-500/12 text-cyan-700 border-cyan-300/70 dark:text-cyan-300 dark:border-cyan-500/40',
    packetClass: 'from-cyan-500 to-teal-500 shadow-cyan-500/40',
    toolId: 'panbin',
    toolName: 'PAN / BIN',
  },
  {
    id: 3,
    shortLabel: 'HSM',
    title: 'Issuer Host & Issuer HSM Crypto Verify',
    badge: 'HSM · KQ/CY',
    packetLabel: 'KQ · ARPC',
    direction: 'verify',
    activeNodes: ['network', 'issuer'],
    activeHsm: 'issuerHsm',
    packetProgress: 100,
    summary: 'Issuer HSM derives UDK/SK-AC from IMK, verifies PIN (CY PVV) & ARQC (KQ), and builds Tag 91 ARPC.',
    wireLabel: 'HSM',
    wireTokens: [
      { text: 'HSM:KQ', tone: 'text-violet-400 font-bold' },
      { text: 'PVV:OK', tone: 'text-emerald-400 font-bold' },
      { text: 'ARQC:VALID', tone: 'text-emerald-300' },
      { text: '910A:7F4A92C1...', tone: 'text-amber-300' },
    ],
    chips: [
      { k: 'Thales', v: 'KQ / CY 00' },
      { k: 'ARQC', v: 'Verified ✓' },
      { k: 'Tag 91', v: 'ARPC Built' },
    ],
    haloClass: 'from-violet-500/25 via-fuchsia-500/18 to-blue-500/20',
    badgeClass: 'bg-violet-500/12 text-violet-700 border-violet-300/70 dark:text-violet-300 dark:border-violet-500/40',
    packetClass: 'from-violet-600 to-fuchsia-500 shadow-violet-500/40',
    toolId: 'emvkeyscript',
    toolName: 'UDK & Scripts',
  },
  {
    id: 4,
    shortLabel: '0210',
    title: '0210 Approved & POS Receipt Printed',
    badge: '← 0210 · 00',
    packetLabel: '0210 · APPROVED ✓',
    direction: 'return',
    activeNodes: ['issuer', 'network', 'acquirer', 'pos'],
    packetProgress: 0,
    summary: 'Returns 0210 (DE 39: 00 Approved, DE 38: 849201, Tag 91 ARPC); card issues TC & prints slip.',
    wireLabel: 'RES',
    wireTokens: [
      { text: '0210', tone: 'text-emerald-400 font-bold' },
      { text: 'DE39:00', tone: 'text-emerald-300 font-bold' },
      { text: 'DE38:849201', tone: 'text-sky-400' },
      { text: '2ND-AC:TC(40)', tone: 'text-amber-300' },
      { text: 'APPROVED ✓', tone: 'text-white font-bold' },
    ],
    chips: [
      { k: 'DE 39', v: '00 Approved' },
      { k: 'Auth ID', v: '849201' },
      { k: '2nd AC', v: 'TC (40)' },
    ],
    haloClass: 'from-emerald-500/25 via-teal-400/20 to-cyan-400/20',
    badgeClass: 'bg-emerald-500/15 text-emerald-700 border-emerald-300/80 dark:text-emerald-300 dark:border-emerald-500/40',
    packetClass: 'from-emerald-500 to-teal-500 shadow-emerald-500/40',
    toolId: 'isoresponse',
    toolName: 'DE 39 Ref',
  },
];

const NODES: {
  key: NodeKey;
  num: string;
  label: string;
  sub: string;
  stepTarget: number;
  activeBorder: string;
  activeBg: string;
  iconBg: string;
  iconColor: string;
}[] = [
  {
    key: 'pos',
    num: '01',
    label: 'POS',
    sub: 'EMV / NFC',
    stepTarget: 0,
    activeBorder: 'border-sky-400/55 dark:border-sky-400/50',
    activeBg: 'bg-sky-50/90 dark:bg-sky-950/50',
    iconBg: 'bg-sky-100/90 dark:bg-sky-900/50',
    iconColor: 'text-sky-600 dark:text-sky-400',
  },
  {
    key: 'acquirer',
    num: '02',
    label: 'Acquirer Host',
    sub: 'ISO 8583',
    stepTarget: 1,
    activeBorder: 'border-blue-400/55 dark:border-blue-400/50',
    activeBg: 'bg-blue-50/90 dark:bg-blue-950/50',
    iconBg: 'bg-blue-100/90 dark:bg-blue-900/50',
    iconColor: 'text-blue-600 dark:text-blue-400',
  },
  {
    key: 'network',
    num: '03',
    label: 'Network',
    sub: 'Visa / NPSB',
    stepTarget: 2,
    activeBorder: 'border-cyan-400/55 dark:border-cyan-400/50',
    activeBg: 'bg-cyan-50/90 dark:bg-cyan-950/50',
    iconBg: 'bg-cyan-100/90 dark:bg-cyan-900/50',
    iconColor: 'text-cyan-600 dark:text-cyan-400',
  },
  {
    key: 'issuer',
    num: '04',
    label: 'Issuer Host',
    sub: 'Auth Engine',
    stepTarget: 3,
    activeBorder: 'border-violet-400/55 dark:border-violet-400/50',
    activeBg: 'bg-violet-50/90 dark:bg-violet-950/50',
    iconBg: 'bg-violet-100/90 dark:bg-violet-900/50',
    iconColor: 'text-violet-600 dark:text-violet-400',
  },
];

const HSM_NODES: {
  key: HsmKey;
  label: string;
  cmd: string;
  detail: string;
  stepTarget: number;
  activeBorder: string;
  activeBg: string;
  badgeClass: string;
  lineStroke: string;
}[] = [
  {
    key: 'acquirerHsm',
    label: 'Acquirer HSM',
    cmd: 'CA · MS',
    detail: 'TPK→ZPK · DE 64 MAC',
    stepTarget: 1,
    activeBorder: 'border-amber-400/65 dark:border-amber-500/55',
    activeBg: 'bg-amber-50/90 dark:bg-amber-950/45',
    badgeClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
    lineStroke: '#F59E0B',
  },
  {
    key: 'issuerHsm',
    label: 'Issuer HSM',
    cmd: 'CY · KQ',
    detail: 'PVV · UDK/ARQC · ARPC',
    stepTarget: 3,
    activeBorder: 'border-violet-400/65 dark:border-violet-500/55',
    activeBg: 'bg-violet-50/90 dark:bg-violet-950/45',
    badgeClass: 'bg-violet-500/15 text-violet-700 dark:text-violet-300',
    lineStroke: '#8B5CF6',
  },
];

function NodeIcon({ nodeKey, className }: { nodeKey: NodeKey; className: string }) {
  if (nodeKey === 'pos') {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85">
        <rect x="6" y="2.8" width="12" height="18.4" rx="2.4" />
        <rect x="8.5" y="5.5" width="7" height="5" rx="0.9" />
        <path d="M9 14h1.5M13.5 14H15M9 17.2h1.5M13.5 17.2H15" strokeLinecap="round" />
      </svg>
    );
  }
  if (nodeKey === 'acquirer') {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85">
        <rect x="3" y="4.2" width="18" height="6.4" rx="1.8" />
        <rect x="3" y="13.4" width="18" height="6.4" rx="1.8" />
        <circle cx="7" cy="7.4" r="1" fill="currentColor" />
        <circle cx="7" cy="16.6" r="1" fill="currentColor" />
        <path d="M11 7.4h6M11 16.6h6" strokeLinecap="round" />
      </svg>
    );
  }
  if (nodeKey === 'network') {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85">
        <circle cx="12" cy="12" r="8.2" />
        <path d="M3.8 12h16.4M12 3.8a12.5 12.5 0 0 1 0 16.4M12 3.8a12.5 12.5 0 0 0 0 16.4" />
      </svg>
    );
  }
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85">
      <path d="M12 2.8l7.2 3v5.2c0 4.4-3 8.2-7.2 10-4.2-1.8-7.2-5.6-7.2-10V5.8l7.2-3z" />
      <path d="M9.3 12.2l1.8 1.8 3.7-3.8" strokeLinecap="round" strokeLinejoin="round" />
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
          to { stroke-dashoffset: -32; }
        }
        @keyframes pw-dash-rev {
          to { stroke-dashoffset: 32; }
        }
        @keyframes pw-dash-v {
          to { stroke-dashoffset: -16; }
        }
        .pw-svg-dash-fwd {
          stroke-dasharray: 7 9;
          animation: pw-dash-fwd 0.85s linear infinite;
        }
        .pw-svg-dash-rev {
          stroke-dasharray: 7 9;
          animation: pw-dash-rev 0.8s linear infinite;
        }
        .pw-svg-dash-v {
          stroke-dasharray: 3 5;
          animation: pw-dash-v 0.65s linear infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .pw-svg-dash-fwd, .pw-svg-dash-rev, .pw-svg-dash-v { animation: none !important; }
        }
      `}</style>

      {/* Dynamic Ambient Halo */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-2 rounded-3xl bg-linear-to-tr blur-xl transition-all duration-700 ${step.haloClass}`}
      />

      <div className="relative overflow-hidden rounded-2xl border border-slate-200/55 bg-white/95 shadow-lg shadow-slate-900/6 backdrop-blur-xl dark:border-zinc-800/60 dark:bg-zinc-950/95 dark:shadow-black/50">
        {/* Top Live Progress Hairline */}
        <div className="h-[1.5px] w-full bg-slate-100/80 dark:bg-zinc-900/80 overflow-hidden">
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
        <div className="flex items-center justify-between gap-2 border-b border-slate-200/50 bg-slate-50/75 px-3.5 sm:px-4 py-2.5 dark:border-zinc-800/50 dark:bg-zinc-900/65">
          <div className="flex items-center gap-2 min-w-0">
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span
                className={`absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping ${
                  isApproved ? 'bg-emerald-400' : 'bg-blue-400'
                }`}
              />
              <span
                className={`relative inline-flex h-2.5 w-2.5 rounded-full ${
                  isApproved ? 'bg-emerald-500' : 'bg-blue-500'
                }`}
              />
            </span>
            <span className="truncate text-xs sm:text-[13px] font-extrabold tracking-tight text-slate-900 dark:text-white">
              POS Purchase Flow
            </span>
            <span className="hidden xs:inline-flex items-center rounded-md border border-slate-200/55 bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700 dark:border-zinc-700/55 dark:bg-zinc-950 dark:text-zinc-300">
              250.00
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <motion.span
              key={step.badge}
              initial={{ opacity: 0, y: -4, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.2 }}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold ${step.badgeClass}`}
            >
              {step.badge}
            </motion.span>
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="inline-flex h-6.5 w-6.5 items-center justify-center rounded-full border border-slate-200/60 bg-white text-[9.5px] font-bold text-slate-600 transition-colors hover:border-slate-300 hover:text-slate-950 dark:border-zinc-700/60 dark:bg-zinc-900 dark:text-zinc-300"
              title={playing ? 'Pause animation' : 'Play animation'}
              aria-label={playing ? 'Pause animation' : 'Play animation'}
            >
              {playing ? '❚❚' : '▶'}
            </button>
          </div>
        </div>

        {/* Animated Circuit Stage */}
        <div className="relative px-3.5 sm:px-4 pt-3.5 sm:pt-4 pb-3 bg-[radial-gradient(circle_at_top,rgba(59,130,246,0.07),transparent_70%)] dark:bg-[radial-gradient(circle_at_top,rgba(56,189,248,0.09),transparent_70%)]">
          {/* Dual-Track Animated SVG Circuit Lines (sm+ horizontal layout) */}
          <svg
            aria-hidden="true"
            viewBox="0 0 460 96"
            preserveAspectRatio="none"
            className="pointer-events-none hidden sm:block absolute inset-x-4 top-4 h-24 w-[calc(100%-32px)]"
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
            <line x1="56" y1="38" x2="404" y2="38" stroke="currentColor" className="text-slate-200/75 dark:text-zinc-800/75" strokeWidth="1.25" />
            <line x1="56" y1="58" x2="404" y2="58" stroke="currentColor" className="text-slate-200/55 dark:text-zinc-800/55" strokeWidth="1.1" />

            {!isApproved && (
              <line
                x1="56"
                y1="38"
                x2="404"
                y2="38"
                stroke="url(#pwFwdGrad)"
                strokeWidth="1.75"
                strokeLinecap="round"
                className="pw-svg-dash-fwd"
              />
            )}

            {isApproved && (
              <line
                x1="56"
                y1="58"
                x2="404"
                y2="58"
                stroke="url(#pwRevGrad)"
                strokeWidth="1.85"
                strokeLinecap="round"
                className="pw-svg-dash-rev"
              />
            )}
          </svg>

          {/* Responsive Nodes: 2x2 roomy horizontal cards on mobile, 4-col vertical circuit nodes on sm+ */}
          <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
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
                    scale: active ? 1.02 : 1,
                  }}
                  transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                  className={`relative flex sm:flex-col items-center gap-2.5 sm:gap-1.5 rounded-xl border px-2.5 py-2 sm:px-2 sm:py-3 text-left sm:text-center backdrop-blur-md transition-colors ${
                    isPosApproved
                      ? 'border-emerald-400/70 bg-emerald-50/90 shadow-sm shadow-emerald-500/15 dark:border-emerald-500/55 dark:bg-emerald-950/55'
                      : active
                        ? `${node.activeBorder} ${node.activeBg} shadow-sm shadow-blue-500/10`
                        : 'border-slate-200/55 bg-white/90 opacity-80 hover:opacity-100 dark:border-zinc-800/60 dark:bg-zinc-900/85'
                  }`}
                >
                  {/* Step Number Badge on Mobile */}
                  <span className="sm:hidden absolute top-1.5 right-2 font-mono text-[9px] font-bold text-slate-400 dark:text-zinc-500">
                    {node.num}
                  </span>

                  {/* Subtle Thin Active Highlight Ring */}
                  {active && (
                    <motion.span
                      layoutId={
                        node.key === step.activeNodes[step.activeNodes.length - 1]
                          ? 'activeNodeGlow'
                          : undefined
                      }
                      className={`pointer-events-none absolute -inset-px rounded-xl border ${
                        isPosApproved
                          ? 'border-emerald-400/55'
                          : 'border-blue-400/40 dark:border-cyan-400/35'
                      }`}
                    />
                  )}

                  {/* Approved Checkmark Pop on POS */}
                  {isPosApproved && (
                    <motion.span
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 20 }}
                      className="absolute -top-1.5 -right-1.5 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-emerald-500 text-[10px] font-black text-white shadow-sm"
                    >
                      ✓
                    </motion.span>
                  )}

                  <span
                    className={`flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl ${
                      isPosApproved
                        ? 'bg-emerald-100 dark:bg-emerald-900/60'
                        : node.iconBg
                    }`}
                  >
                    <NodeIcon
                      nodeKey={node.key}
                      className={`h-5 w-5 sm:h-5.5 sm:w-5.5 ${
                        isPosApproved ? 'text-emerald-600 dark:text-emerald-400' : node.iconColor
                      }`}
                    />
                  </span>

                  <div className="min-w-0">
                    <div className="text-[11px] sm:text-xs font-extrabold text-slate-900 dark:text-white leading-tight truncate">
                      {node.label}
                    </div>
                    <div className="mt-0.5 font-mono text-[9.5px] sm:text-[10px] font-semibold text-slate-500 dark:text-zinc-400 leading-tight truncate">
                      {node.sub}
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </div>

          {/* Dedicated HSM Crypto Sub-Layer (Acquirer HSM ↔ Acquirer Host, Issuer HSM ↔ Issuer Host) */}
          <div className="relative z-10 mt-2 sm:mt-0 grid grid-cols-2 gap-2 sm:gap-3">
            {HSM_NODES.map((hsm) => {
              const active = step.activeHsm === hsm.key;
              return (
                <div key={hsm.key} className="relative sm:pt-4">
                  {/* Animated Vertical Bi-Directional Host ↔ HSM Crypto Link (aligned under Col 2 & Col 4 on sm+) */}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 20 18"
                    className="pointer-events-none hidden sm:block absolute top-0 left-[75%] -translate-x-1/2 h-4 w-5"
                  >
                    <line
                      x1="6"
                      y1="0"
                      x2="6"
                      y2="18"
                      stroke={active ? hsm.lineStroke : 'currentColor'}
                      className={active ? 'pw-svg-dash-v' : 'text-slate-300/75 dark:text-zinc-700/75'}
                      strokeWidth={active ? '1.5' : '1'}
                      strokeLinecap="round"
                    />
                    <line
                      x1="14"
                      y1="18"
                      x2="14"
                      y2="0"
                      stroke={active ? hsm.lineStroke : 'currentColor'}
                      className={active ? 'pw-svg-dash-v' : 'text-slate-300/60 dark:text-zinc-700/60'}
                      strokeWidth={active ? '1.5' : '1'}
                      strokeLinecap="round"
                    />
                  </svg>

                  <motion.button
                    type="button"
                    onClick={() => {
                      setPlaying(false);
                      setStepIndex(hsm.stepTarget);
                    }}
                    animate={{ scale: active ? 1.015 : 1 }}
                    transition={{ type: 'spring', stiffness: 360, damping: 26 }}
                    className={`w-full flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left transition-colors ${
                      active
                        ? `${hsm.activeBorder} ${hsm.activeBg} shadow-xs`
                        : 'border-slate-200/55 bg-white/80 opacity-80 hover:opacity-100 dark:border-zinc-800/60 dark:bg-zinc-900/75'
                    }`}
                  >
                    <span
                      className={`flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-lg ${
                        active
                          ? hsm.badgeClass
                          : 'bg-slate-100 text-slate-500 dark:bg-zinc-800 dark:text-zinc-400'
                      }`}
                    >
                      <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="3" y="11" width="18" height="10" rx="2" />
                        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                        <circle cx="12" cy="16" r="1.2" fill="currentColor" />
                      </svg>
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-[10.5px] sm:text-[11px] font-extrabold text-slate-900 dark:text-white leading-tight">
                          {hsm.label}
                        </span>
                        <span
                          className={`shrink-0 rounded px-1 py-0.5 font-mono text-[8.5px] font-bold leading-none ${
                            active
                              ? hsm.badgeClass
                              : 'bg-slate-100 text-slate-500 dark:bg-zinc-800 dark:text-zinc-400'
                          }`}
                        >
                          {hsm.cmd}
                        </span>
                      </div>
                      <div className="mt-0.5 truncate font-mono text-[9px] sm:text-[9.5px] font-semibold text-slate-500 dark:text-zinc-400 leading-tight">
                        {hsm.detail}
                      </div>
                    </div>
                  </motion.button>
                </div>
              );
            })}
          </div>

          {/* Gliding Animated Packet Pill Track (strictly clamped between POS and HSM, zero overflow) */}
          <div className="mt-3 flex h-8 sm:h-9 items-center gap-2 rounded-full border border-slate-200/55 bg-slate-100/85 px-2.5 sm:px-3 dark:border-zinc-800/60 dark:bg-zinc-900/80 overflow-hidden">
            <span className="shrink-0 font-mono text-[9px] font-bold tracking-wider text-slate-400 dark:text-zinc-500">
              POS
            </span>

            {/* Clamped Inner Rail: left: p% + x: -p% mathematically prevents clipping at 0% and 100% */}
            <div className="relative h-6 flex-1 min-w-0 overflow-hidden">
              {/* Subtle center guide line */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-slate-200/90 dark:bg-zinc-800"
              />

              {/* Animated direction tint bar */}
              <motion.div
                aria-hidden="true"
                animate={{
                  width: isApproved ? '100%' : `${Math.max(step.packetProgress, 12)}%`,
                }}
                transition={{ type: 'spring', stiffness: 220, damping: 30 }}
                className={`pointer-events-none absolute left-0 top-1/2 h-0.5 -translate-y-1/2 rounded-full opacity-55 bg-linear-to-r ${step.packetClass}`}
              />

              <motion.div
                animate={{
                  left: `${step.packetProgress}%`,
                  x: `-${step.packetProgress}%`,
                }}
                transition={{ type: 'spring', stiffness: 220, damping: 30, mass: 0.9 }}
                className={`absolute inset-y-0 my-auto inline-flex h-5.5 sm:h-6 max-w-full items-center gap-1.5 rounded-full bg-linear-to-r px-2.5 sm:px-3 font-mono text-[9.5px] sm:text-[10.5px] font-extrabold text-white shadow-sm whitespace-nowrap ${step.packetClass}`}
              >
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-white animate-pulse" />
                <span className="truncate">{step.packetLabel}</span>
              </motion.div>
            </div>

            <span className="shrink-0 font-mono text-[9px] font-bold tracking-wider text-slate-400 dark:text-zinc-500">
              HSM
            </span>
          </div>
        </div>

        {/* Live Wire Payload Terminal */}
        <div className="border-y border-slate-200/50 bg-[#080C15] px-3.5 sm:px-4 py-2.5 font-mono text-[11px] sm:text-xs dark:border-zinc-800/55 overflow-hidden">
          <div className="flex items-start gap-2 min-w-0">
            <span className="mt-0.5 shrink-0 rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-slate-300">
              {step.wireLabel}
            </span>
            <div className="min-w-0 flex-1 overflow-hidden">
              <AnimatePresence mode="wait">
                <motion.div
                  key={step.id}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18 }}
                  className="flex flex-wrap gap-x-2 gap-y-0.5 leading-5"
                >
                  {step.wireTokens.map((t, i) => (
                    <span key={i} className={`${t.tone} break-all sm:break-normal`}>
                      {t.text}
                    </span>
                  ))}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Stage Details, Inline Chips & Responsive Tool CTA */}
        <div className="px-3.5 sm:px-4 py-3">
          <AnimatePresence mode="wait">
            <motion.div
              key={step.id}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              className="space-y-2.5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-xs sm:text-[13.5px] font-extrabold text-slate-950 dark:text-white">
                    {step.title}
                  </h3>
                  <p className="mt-0.5 text-[11.5px] sm:text-xs font-medium leading-relaxed text-slate-600 dark:text-zinc-400">
                    {step.summary}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenTool(step.toolId)}
                  className="inline-flex sm:shrink-0 items-center justify-center rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-[11px] font-bold text-blue-700 transition-all hover:bg-blue-100 dark:border-blue-900/60 dark:bg-blue-950/50 dark:text-blue-300"
                >
                  {step.toolName} →
                </button>
              </div>

              {/* Compact Protocol Telemetry Chips */}
              <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                {step.chips.map((c) => (
                  <div
                    key={c.k}
                    className="rounded-lg border border-slate-200/50 bg-slate-50/75 px-2 sm:px-2.5 py-1.5 dark:border-zinc-800/55 dark:bg-zinc-900/55"
                  >
                    <div className="text-[9px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                      {c.k}
                    </div>
                    <div className="mt-0.5 truncate font-mono text-[10.5px] sm:text-[11px] font-bold text-slate-900 dark:text-white">
                      {c.v}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Sleek Sliding-Pill 5-Step Footer */}
        <div className="grid grid-cols-5 gap-1 border-t border-slate-200/50 bg-slate-50/75 p-1.5 sm:p-2 dark:border-zinc-800/55 dark:bg-zinc-900/55">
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
                className="relative rounded-lg px-1 py-1.5 text-center font-mono text-[10px] sm:text-[10.5px] font-bold transition-colors truncate"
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
                  <span className="hidden sm:inline">{idx + 1}. </span>
                  {s.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
