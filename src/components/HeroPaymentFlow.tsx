'use client';

interface HeroPaymentFlowProps {
  onOpenTool: (toolId: string) => void;
}

export const HeroPaymentFlow = ({ onOpenTool }: HeroPaymentFlowProps) => {
  return (
    <div className="mt-4 sm:mt-8">
      <style>{`
        @keyframes pw-float-card {
          0%, 100% { transform: translateY(0px) rotate(-1.5deg); }
          50% { transform: translateY(-4px) rotate(1deg); }
        }
        @keyframes pw-nfc-wave {
          0% { opacity: 0.2; transform: scale(0.88); }
          50% { opacity: 1; transform: scale(1.04); }
          100% { opacity: 0.2; transform: scale(0.88); }
        }
        @keyframes pw-receipt {
          0%, 100% { transform: translateY(2px); }
          50% { transform: translateY(-3px); }
        }
        @keyframes pw-atm-cash {
          0%, 100% { transform: translateY(0px); opacity: 0.85; }
          50% { transform: translateY(2.5px); opacity: 1; }
        }
        @keyframes pw-led-blink {
          0%, 100% { opacity: 0.35; }
          50% { opacity: 1; }
        }
        @keyframes pw-packet-flow {
          0% { transform: translateX(-100%); opacity: 0; }
          20% { opacity: 1; }
          80% { opacity: 1; }
          100% { transform: translateX(320%); opacity: 0; }
        }
        @keyframes pw-sheen {
          0% { transform: translateX(-140%) skewX(-20deg); }
          45%, 100% { transform: translateX(260%) skewX(-20deg); }
        }
        .pw-anim-card { animation: pw-float-card 3.4s ease-in-out infinite; }
        .pw-anim-nfc-1 { animation: pw-nfc-wave 2s ease-in-out infinite; transform-origin: center; }
        .pw-anim-nfc-2 { animation: pw-nfc-wave 2s ease-in-out 0.3s infinite; transform-origin: center; }
        .pw-anim-receipt { animation: pw-receipt 2.8s ease-in-out infinite; }
        .pw-anim-cash { animation: pw-atm-cash 2.6s ease-in-out infinite; }
        .pw-anim-led { animation: pw-led-blink 1.6s ease-in-out infinite; }
        .pw-anim-packet { animation: pw-packet-flow 2.4s linear infinite; }
        .pw-anim-sheen { animation: pw-sheen 4.5s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .pw-anim-card, .pw-anim-nfc-1, .pw-anim-nfc-2, .pw-anim-receipt,
          .pw-anim-cash, .pw-anim-led, .pw-anim-packet, .pw-anim-sheen {
            animation: none !important;
          }
        }
      `}</style>

      <div className="relative rounded-2xl border border-slate-200/85 bg-white/85 p-2 sm:p-4 shadow-xs backdrop-blur-md dark:border-zinc-800/90 dark:bg-zinc-900/60">
        <div className="grid grid-cols-2 lg:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr] items-stretch lg:items-center gap-2 sm:gap-3">
          {/* 1. EMV Smart Card */}
          <button
            type="button"
            onClick={() => onOpenTool('cardgen')}
            className="group relative flex flex-col sm:flex-row items-start sm:items-center gap-1.5 sm:gap-3 overflow-hidden rounded-xl border border-blue-200/75 bg-blue-50/55 p-2.5 sm:px-3 sm:py-2.5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-400 hover:shadow-md hover:shadow-blue-500/10 dark:border-blue-900/60 dark:bg-blue-950/30 dark:hover:border-blue-700"
          >
            <span
              aria-hidden="true"
              className="pw-anim-sheen pointer-events-none absolute inset-y-0 left-0 w-10 bg-linear-to-r from-transparent via-white/45 to-transparent dark:via-white/10"
            />
            <span className="sm:hidden absolute top-2 right-2 rounded bg-blue-100 px-1.5 py-0.5 font-mono text-[8.5px] font-bold text-blue-700 dark:bg-blue-900/60 dark:text-blue-300">
              NFC
            </span>
            <div className="pw-anim-card flex h-8 w-11 sm:h-11 sm:w-14 shrink-0 items-center justify-center">
              <svg viewBox="0 0 64 44" className="h-8 w-11 sm:h-10 sm:w-14 drop-shadow-xs" fill="none" aria-hidden="true">
                <defs>
                  <linearGradient id="pwCardGrad" x1="0" y1="0" x2="64" y2="44" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#2563EB" />
                    <stop offset="55%" stopColor="#0284C7" />
                    <stop offset="100%" stopColor="#06B6D4" />
                  </linearGradient>
                  <linearGradient id="pwChipGrad" x1="8" y1="14" x2="22" y2="25" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#FDE68A" />
                    <stop offset="100%" stopColor="#F59E0B" />
                  </linearGradient>
                </defs>
                <rect x="2" y="3" width="60" height="38" rx="6" fill="url(#pwCardGrad)" />
                <rect x="2.5" y="3.5" width="59" height="37" rx="5.5" stroke="white" strokeOpacity="0.28" />
                {/* EMV Gold Chip */}
                <rect x="9" y="14" width="13" height="10" rx="2" fill="url(#pwChipGrad)" />
                <path d="M9 19H22M15.5 14V24" stroke="#92400E" strokeWidth="0.9" strokeOpacity="0.7" />
                {/* Animated Contactless NFC Waves */}
                <path
                  d="M47 14C49.5 16.2 49.5 20.8 47 23"
                  stroke="#BAE6FD"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  className="pw-anim-nfc-1"
                />
                <path
                  d="M51 11.5C54.8 15 54.8 22 51 25.5"
                  stroke="#E0F2FE"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  className="pw-anim-nfc-2"
                />
                {/* Embossed PAN lines */}
                <rect x="9" y="30" width="10" height="2.4" rx="1.2" fill="white" fillOpacity="0.85" />
                <rect x="22" y="30" width="10" height="2.4" rx="1.2" fill="white" fillOpacity="0.85" />
                <rect x="35" y="30" width="10" height="2.4" rx="1.2" fill="white" fillOpacity="0.65" />
                <circle cx="51" cy="32" r="3.2" fill="#F97316" fillOpacity="0.9" />
                <circle cx="54.5" cy="32" r="3.2" fill="#FACC15" fillOpacity="0.85" />
              </svg>
            </div>
            <div className="min-w-0 w-full">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-xs sm:text-[13px] font-bold text-slate-950 dark:text-white">
                  EMV Card
                </span>
                <span className="hidden sm:inline-block rounded bg-blue-100 px-1.5 py-0.5 font-mono text-[9px] font-bold text-blue-700 dark:bg-blue-900/60 dark:text-blue-300">
                  NFC
                </span>
              </div>
              <p className="mt-0.5 truncate text-[10px] sm:text-[11px] font-medium text-slate-600 dark:text-zinc-400">
                PAN · Track 1/2 · DE 55
              </p>
            </div>
          </button>

          {/* Animated Flow Connector 1 */}
          <div aria-hidden="true" className="hidden lg:flex w-10 items-center justify-center">
            <div className="relative h-0.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-zinc-800">
              <span className="pw-anim-packet absolute inset-y-0 left-0 w-4 rounded-full bg-linear-to-r from-blue-500 to-cyan-400" />
            </div>
          </div>

          {/* 2. POS Terminal */}
          <button
            type="button"
            onClick={() => onOpenTool('posentry')}
            className="group relative flex flex-col sm:flex-row items-start sm:items-center gap-1.5 sm:gap-3 overflow-hidden rounded-xl border border-emerald-200/75 bg-emerald-50/55 p-2.5 sm:px-3 sm:py-2.5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-md hover:shadow-emerald-500/10 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:hover:border-emerald-700"
          >
            <span className="sm:hidden absolute top-2 right-2 rounded bg-emerald-100 px-1.5 py-0.5 font-mono text-[8.5px] font-bold text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300">
              DE 22
            </span>
            <div className="flex h-8 w-8 sm:h-11 sm:w-12 shrink-0 items-center justify-center">
              <svg viewBox="0 0 52 54" className="h-8 w-8 sm:h-11 sm:w-11 drop-shadow-xs" fill="none" aria-hidden="true">
                {/* Sliding Receipt Paper */}
                <g className="pw-anim-receipt">
                  <path d="M16 11V3L19 5L22 3L25 5L28 3L31 5L34 3V11H16Z" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1" />
                  <line x1="19" y1="7" x2="31" y2="7" stroke="#94A3B8" strokeWidth="1.2" strokeLinecap="round" />
                </g>
                {/* POS Body */}
                <rect x="9" y="10" width="32" height="41" rx="6" fill="#0F172A" />
                <rect x="9.5" y="10.5" width="31" height="40" rx="5.5" stroke="#334155" />
                {/* Glowing Screen */}
                <rect x="13" y="14" width="24" height="14" rx="2.5" fill="#059669" />
                <rect x="13" y="14" width="24" height="14" rx="2.5" fill="#34D399" fillOpacity="0.25" className="pw-anim-led" />
                {/* Tap Contactless Symbol on POS Screen */}
                <path d="M23 18.5C24.4 19.7 24.4 22.3 23 23.5" stroke="#ECFDF5" strokeWidth="1.4" strokeLinecap="round" className="pw-anim-nfc-1" />
                <path d="M26 17C28.2 19 28.2 23 26 25" stroke="#A7F3D0" strokeWidth="1.4" strokeLinecap="round" className="pw-anim-nfc-2" />
                <circle cx="19" cy="21" r="1.4" fill="#ECFDF5" />
                {/* Keypad Grid */}
                <rect x="14" y="32" width="5" height="3" rx="0.8" fill="#64748B" />
                <rect x="22.5" y="32" width="5" height="3" rx="0.8" fill="#64748B" />
                <rect x="31" y="32" width="5" height="3" rx="0.8" fill="#64748B" />
                <rect x="14" y="37" width="5" height="3" rx="0.8" fill="#64748B" />
                <rect x="22.5" y="37" width="5" height="3" rx="0.8" fill="#64748B" />
                <rect x="31" y="37" width="5" height="3" rx="0.8" fill="#64748B" />
                <rect x="14" y="42" width="5" height="3.2" rx="0.8" fill="#EF4444" />
                <rect x="22.5" y="42" width="5" height="3.2" rx="0.8" fill="#F59E0B" />
                <rect x="31" y="42" width="5" height="3.2" rx="0.8" fill="#10B981" />
              </svg>
            </div>
            <div className="min-w-0 w-full">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-xs sm:text-[13px] font-bold text-slate-950 dark:text-white">
                  POS Terminal
                </span>
                <span className="hidden sm:inline-block rounded bg-emerald-100 px-1.5 py-0.5 font-mono text-[9px] font-bold text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300">
                  DE 22
                </span>
              </div>
              <p className="mt-0.5 truncate text-[10px] sm:text-[11px] font-medium text-slate-600 dark:text-zinc-400">
                Entry Mode · QR · 9F33
              </p>
            </div>
          </button>

          {/* Animated Flow Connector 2 */}
          <div aria-hidden="true" className="hidden lg:flex w-10 items-center justify-center">
            <div className="relative h-0.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-zinc-800">
              <span
                className="pw-anim-packet absolute inset-y-0 left-0 w-4 rounded-full bg-linear-to-r from-emerald-500 to-cyan-400"
                style={{ animationDelay: '0.7s' }}
              />
            </div>
          </div>

          {/* 3. ATM Machine */}
          <button
            type="button"
            onClick={() => onOpenTool('ndcparser')}
            className="group relative flex flex-col sm:flex-row items-start sm:items-center gap-1.5 sm:gap-3 overflow-hidden rounded-xl border border-violet-200/75 bg-violet-50/55 p-2.5 sm:px-3 sm:py-2.5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-violet-400 hover:shadow-md hover:shadow-violet-500/10 dark:border-violet-900/60 dark:bg-violet-950/30 dark:hover:border-violet-700"
          >
            <span className="sm:hidden absolute top-2 right-2 rounded bg-violet-100 px-1.5 py-0.5 font-mono text-[8.5px] font-bold text-violet-700 dark:bg-violet-900/60 dark:text-violet-300">
              PIN
            </span>
            <div className="flex h-8 w-8 sm:h-11 sm:w-12 shrink-0 items-center justify-center">
              <svg viewBox="0 0 54 54" className="h-8 w-8 sm:h-11 sm:w-11 drop-shadow-xs" fill="none" aria-hidden="true">
                {/* ATM Kiosk Frame */}
                <rect x="6" y="4" width="42" height="46" rx="6" fill="#1E1B4B" />
                <rect x="6.5" y="4.5" width="41" height="45" rx="5.5" stroke="#4338CA" strokeOpacity="0.6" />
                {/* ATM Header Banner */}
                <rect x="10" y="8" width="34" height="5" rx="1.5" fill="#4F46E5" />
                <text x="27" y="12" textAnchor="middle" fill="#FFFFFF" fontSize="4.5" fontWeight="700" fontFamily="monospace">
                  ATM
                </text>
                {/* ATM Screen */}
                <rect x="10" y="16" width="22" height="15" rx="2" fill="#0EA5E9" />
                <rect x="12" y="19" width="12" height="2" rx="1" fill="#E0F2FE" />
                <rect x="12" y="23" width="16" height="1.8" rx="0.9" fill="#BAE6FD" fillOpacity="0.8" />
                <rect x="12" y="26.5" width="9" height="1.8" rx="0.9" fill="#7DD3FC" fillOpacity="0.7" />
                {/* Card Reader Slot + Blinking LED */}
                <rect x="35" y="16" width="9" height="15" rx="2" fill="#312E81" />
                <rect x="37" y="21" width="5" height="1.8" rx="0.8" fill="#0F172A" />
                <circle cx="39.5" cy="18.5" r="1.4" fill="#34D399" className="pw-anim-led" />
                {/* Cash Dispenser Slot + Animated Bill */}
                <rect x="10" y="35" width="34" height="5" rx="1.5" fill="#0F172A" />
                <g className="pw-anim-cash">
                  <rect x="16" y="37" width="22" height="10" rx="1.8" fill="#10B981" stroke="#047857" strokeWidth="0.8" />
                  <circle cx="27" cy="42" r="2.4" fill="#A7F3D0" />
                  <rect x="18.5" y="40.5" width="3" height="3" rx="0.6" fill="#6EE7B7" fillOpacity="0.65" />
                  <rect x="32.5" y="40.5" width="3" height="3" rx="0.6" fill="#6EE7B7" fillOpacity="0.65" />
                </g>
              </svg>
            </div>
            <div className="min-w-0 w-full">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-xs sm:text-[13px] font-bold text-slate-950 dark:text-white">
                  ATM / NDC+
                </span>
                <span className="hidden sm:inline-block rounded bg-violet-100 px-1.5 py-0.5 font-mono text-[9px] font-bold text-violet-700 dark:bg-violet-900/60 dark:text-violet-300">
                  PIN
                </span>
              </div>
              <p className="mt-0.5 truncate text-[10px] sm:text-[11px] font-medium text-slate-600 dark:text-zinc-400">
                NDC+ · PIN Block · PVV
              </p>
            </div>
          </button>

          {/* Animated Flow Connector 3 */}
          <div aria-hidden="true" className="hidden lg:flex w-10 items-center justify-center">
            <div className="relative h-0.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-zinc-800">
              <span
                className="pw-anim-packet absolute inset-y-0 left-0 w-4 rounded-full bg-linear-to-r from-violet-500 to-amber-400"
                style={{ animationDelay: '1.4s' }}
              />
            </div>
          </div>

          {/* 4. Switch & HSM */}
          <button
            type="button"
            onClick={() => onOpenTool('parser')}
            className="group relative flex flex-col sm:flex-row items-start sm:items-center gap-1.5 sm:gap-3 overflow-hidden rounded-xl border border-amber-200/75 bg-amber-50/55 p-2.5 sm:px-3 sm:py-2.5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-md hover:shadow-amber-500/10 dark:border-amber-900/60 dark:bg-amber-950/30 dark:hover:border-amber-700"
          >
            <span className="sm:hidden absolute top-2 right-2 rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[8.5px] font-bold text-amber-800 dark:bg-amber-900/60 dark:text-amber-300">
              0100
            </span>
            <div className="flex h-8 w-8 sm:h-11 sm:w-12 shrink-0 items-center justify-center">
              <svg viewBox="0 0 54 54" className="h-8 w-8 sm:h-11 sm:w-11 drop-shadow-xs" fill="none" aria-hidden="true">
                {/* HSM / Switch Rack Units */}
                <rect x="6" y="7" width="42" height="16" rx="4" fill="#0F172A" stroke="#334155" />
                <circle cx="13" cy="15" r="2" fill="#22C55E" className="pw-anim-led" />
                <circle cx="19" cy="15" r="2" fill="#38BDF8" className="pw-anim-led" style={{ animationDelay: '0.4s' }} />
                <rect x="26" y="13.5" width="16" height="3" rx="1.5" fill="#475569" />

                <rect x="6" y="29" width="42" height="16" rx="4" fill="#0F172A" stroke="#334155" />
                <circle cx="13" cy="37" r="2" fill="#F59E0B" className="pw-anim-led" style={{ animationDelay: '0.8s' }} />
                <rect x="20" y="35.5" width="13" height="3" rx="1.5" fill="#475569" />
                {/* Security Shield Badge */}
                <path
                  d="M40 28L47 31V37C47 41.5 44 45 40 46.5C36 45 33 41.5 33 37V31L40 28Z"
                  fill="#F59E0B"
                  stroke="#FEF3C7"
                  strokeWidth="1.2"
                />
                <path
                  d="M37.5 37.2L39.3 39L43 35"
                  stroke="#0F172A"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <div className="min-w-0 w-full">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-xs sm:text-[13px] font-bold text-slate-950 dark:text-white">
                  Switch &amp; HSM
                </span>
                <span className="hidden sm:inline-block rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[9px] font-bold text-amber-800 dark:bg-amber-900/60 dark:text-amber-300">
                  0100
                </span>
              </div>
              <p className="mt-0.5 truncate text-[10px] sm:text-[11px] font-medium text-slate-600 dark:text-zinc-400">
                ISO 8583 · DUKPT · TR-31
              </p>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};
