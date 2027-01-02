'use client';

import { motion } from 'framer-motion';

interface HomePageSchemesProps {
  onOpenTool: (toolId: string) => void;
}

const PAYMENT_SCHEMES = [
  {
    id: 'visa',
    name: 'Visa',
    src: '/images/visa.png',
    bin: 'BIN 4xxx',
    tag: 'Global · EMV / 3DS',
    accent: 'border-blue-200/80 hover:border-blue-400 dark:border-blue-900/60 dark:hover:border-blue-600',
    badge: 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300',
  },
  {
    id: 'mastercard',
    name: 'Mastercard',
    src: '/images/mastercard.png',
    bin: 'BIN 51–55 / 2221',
    tag: 'Global · M/Chip',
    accent: 'border-orange-200/80 hover:border-orange-400 dark:border-orange-900/60 dark:hover:border-orange-600',
    badge: 'bg-orange-50 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300',
  },
  {
    id: 'takapay',
    name: 'TakaPay',
    src: '/images/takapay.png',
    bin: 'BIN 6400',
    tag: 'Bangladesh · NPSB',
    accent: 'border-emerald-200/80 hover:border-emerald-400 dark:border-emerald-900/60 dark:hover:border-emerald-600',
    badge: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
  },
  {
    id: 'unionpay',
    name: 'UnionPay',
    src: '/images/unionpay.png',
    bin: 'BIN 62xx',
    tag: 'Global · QuickPass',
    accent: 'border-cyan-200/80 hover:border-cyan-400 dark:border-cyan-900/60 dark:hover:border-cyan-600',
    badge: 'bg-cyan-50 text-cyan-700 dark:bg-cyan-950/60 dark:text-cyan-300',
  },
  {
    id: 'amex',
    name: 'American Express',
    src: '/images/amex.png',
    bin: 'BIN 34 / 37',
    tag: 'Global · ExpressPay',
    accent: 'border-sky-200/80 hover:border-sky-400 dark:border-sky-900/60 dark:hover:border-sky-600',
    badge: 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300',
  },
  {
    id: 'jcb',
    name: 'JCB',
    src: '/images/jcb.png',
    bin: 'BIN 3528–3589',
    tag: 'Global · J/Speedy',
    accent: 'border-violet-200/80 hover:border-violet-400 dark:border-violet-900/60 dark:hover:border-violet-600',
    badge: 'bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300',
  },
  {
    id: 'discover',
    name: 'Discover',
    src: '/images/discover.png',
    bin: 'BIN 6011 / 65',
    tag: 'Global · D-PAS',
    accent: 'border-amber-200/80 hover:border-amber-400 dark:border-amber-900/60 dark:hover:border-amber-600',
    badge: 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
  },
];

export const HomePageSchemes = ({ onOpenTool }: HomePageSchemesProps) => {
  // Duplicate array for seamless infinite marquee loop
  const marqueeItems = [...PAYMENT_SCHEMES, ...PAYMENT_SCHEMES];

  return (
    <section
      aria-label="Supported Payment Schemes"
      className="border-b border-slate-200/80 bg-slate-50/70 dark:border-zinc-800/80 dark:bg-zinc-950/70 overflow-hidden"
    >
      <style>{`
        @keyframes pw-scheme-marquee {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        @keyframes pw-scheme-float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-2.5px); }
        }
        .pw-marquee-track {
          display: flex;
          width: max-content;
          animation: pw-scheme-marquee 30s linear infinite;
        }
        .pw-marquee-wrap:hover .pw-marquee-track {
          animation-play-state: paused;
        }
        .pw-scheme-logo {
          animation: pw-scheme-float 3.6s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .pw-marquee-track, .pw-scheme-logo {
            animation: none !important;
          }
        }
      `}</style>

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto w-full max-w-400 px-3 sm:px-6 lg:px-8 xl:px-10 py-3 sm:py-5"
      >
        <div className="mb-2 sm:mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <span className="h-1.5 w-1.5 sm:h-2 sm:w-2 shrink-0 rounded-full bg-blue-500 animate-pulse" />
            <h2 className="truncate text-[10.5px] sm:text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-zinc-300">
              Payment Schemes ({PAYMENT_SCHEMES.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onOpenTool('cardgen')}
            className="shrink-0 text-[10.5px] sm:text-[11px] font-bold text-blue-600 hover:underline dark:text-cyan-400"
          >
            Card Tools →
          </button>
        </div>

        {/* Animated Marquee with Smooth Edge Masks */}
        <div
          className="pw-marquee-wrap relative overflow-hidden py-1"
          style={{
            maskImage: 'linear-gradient(to right, transparent, black 4%, black 96%, transparent)',
            WebkitMaskImage: 'linear-gradient(to right, transparent, black 4%, black 96%, transparent)',
          }}
        >
          <div className="pw-marquee-track gap-2 sm:gap-3">
            {marqueeItems.map((scheme, idx) => (
              <button
                key={`${scheme.id}-${idx}`}
                type="button"
                onClick={() => onOpenTool('cardgen')}
                className={`group flex shrink-0 items-center gap-2 sm:gap-3 rounded-xl sm:rounded-2xl border bg-white px-2.5 py-1.5 sm:px-3.5 sm:py-2.5 shadow-2xs transition-all duration-200 hover:-translate-y-1 hover:shadow-md dark:bg-zinc-900/90 ${scheme.accent}`}
                title={`Open ${scheme.name} test card tools`}
              >
                <div
                  className="pw-scheme-logo flex h-8 w-12 sm:h-10 sm:w-16 shrink-0 items-center justify-center rounded-lg sm:rounded-xl border border-slate-200/80 bg-white px-1.5 py-1 sm:px-2 sm:py-1.5 shadow-2xs dark:border-zinc-700/80 dark:bg-slate-100"
                  style={{ animationDelay: `${(idx % PAYMENT_SCHEMES.length) * 0.35}s` }}
                >
                  <img
                    src={scheme.src}
                    alt={`${scheme.name} payment network logo`}
                    className="max-h-5 sm:max-h-7 w-auto max-w-full object-contain transition-transform duration-200 group-hover:scale-110"
                    draggable={false}
                  />
                </div>
                <div className="text-left min-w-0 pr-0.5 sm:pr-1">
                  <div className="text-[11.5px] sm:text-[13px] font-extrabold text-slate-950 dark:text-white whitespace-nowrap">
                    {scheme.name}
                  </div>
                  <div className="mt-0.5 text-[9.5px] sm:text-[10.5px] font-semibold text-slate-500 dark:text-zinc-400 whitespace-nowrap">
                    {scheme.tag}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </motion.div>
    </section>
  );
};
