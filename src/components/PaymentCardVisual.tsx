import { useEffect, useState } from 'react';

export type CardNetworkId =
  | 'visa'
  | 'mastercard'
  | 'amex'
  | 'discover'
  | 'jcb'
  | 'unionpay'
  | 'takapay';

export interface CardNetworkTheme {
  id: CardNetworkId;
  name: string;
  shortName: string;
  logo: string | null;
  surfaceStyle: string;
  accentGlow: string;
  chipTone: 'gold' | 'silver';
}

export const CARD_NETWORK_THEMES: Record<CardNetworkId, CardNetworkTheme> = {
  visa: {
    id: 'visa',
    name: 'Visa',
    shortName: 'VISA',
    logo: '/images/visa.png',
    surfaceStyle: 'linear-gradient(135deg, #0b1437 0%, #172b69 52%, #0a122e 100%)',
    accentGlow: 'radial-gradient(circle at 85% 15%, rgba(56, 189, 248, 0.28), transparent 55%)',
    chipTone: 'gold',
  },
  mastercard: {
    id: 'mastercard',
    name: 'Mastercard',
    shortName: 'MASTERCARD',
    logo: '/images/mastercard.png',
    surfaceStyle: 'linear-gradient(135deg, #111318 0%, #22252e 55%, #0d0e12 100%)',
    accentGlow: 'radial-gradient(circle at 85% 20%, rgba(235, 0, 27, 0.24), transparent 55%)',
    chipTone: 'gold',
  },
  amex: {
    id: 'amex',
    name: 'American Express',
    shortName: 'AMEX',
    logo: '/images/amex.png',
    surfaceStyle: 'linear-gradient(135deg, #0c2238 0%, #154b7a 52%, #0a1d30 100%)',
    accentGlow: 'radial-gradient(circle at 85% 18%, rgba(125, 211, 252, 0.26), transparent 55%)',
    chipTone: 'silver',
  },
  discover: {
    id: 'discover',
    name: 'Discover',
    shortName: 'DISCOVER',
    logo: '/images/discover.png',
    surfaceStyle: 'linear-gradient(135deg, #1f140d 0%, #432512 52%, #180f09 100%)',
    accentGlow: 'radial-gradient(circle at 85% 18%, rgba(251, 146, 60, 0.28), transparent 55%)',
    chipTone: 'gold',
  },
  jcb: {
    id: 'jcb',
    name: 'JCB',
    shortName: 'JCB',
    logo: '/images/jcb.png',
    surfaceStyle: 'linear-gradient(135deg, #181333 0%, #2d2261 52%, #120e26 100%)',
    accentGlow: 'radial-gradient(circle at 85% 18%, rgba(167, 139, 250, 0.26), transparent 55%)',
    chipTone: 'silver',
  },
  unionpay: {
    id: 'unionpay',
    name: 'UnionPay',
    shortName: 'UNIONPAY',
    logo: '/images/unionpay.png',
    surfaceStyle: 'linear-gradient(135deg, #082930 0%, #0f4c59 52%, #062026 100%)',
    accentGlow: 'radial-gradient(circle at 85% 18%, rgba(45, 212, 191, 0.25), transparent 55%)',
    chipTone: 'silver',
  },
  takapay: {
    id: 'takapay',
    name: 'TakaPay',
    shortName: 'TAKAPAY',
    logo: '/images/takapay.png',
    surfaceStyle: 'linear-gradient(135deg, #06291c 0%, #0c4d35 52%, #041f15 100%)',
    accentGlow: 'radial-gradient(circle at 85% 18%, rgba(239, 68, 68, 0.24), transparent 55%)',
    chipTone: 'gold',
  },
};

export function formatCardPan(rawPan: string, network?: CardNetworkId): string {
  const digits = rawPan.replace(/\D/g, '');
  if (!digits) return '•••• •••• •••• ••••';
  if (network === 'amex' && digits.length === 15) {
    return `${digits.slice(0, 4)} ${digits.slice(4, 10)} ${digits.slice(10, 15)}`;
  }
  return digits.replace(/(.{4})/g, '$1 ').trim();
}

interface PaymentCardVisualProps {
  network: CardNetworkId;
  pan: string;
  cardholderName: string;
  expiryDisplay: string; // MM/YY
  cvv: string;
  pvv?: string;
  serviceCode?: string;
  luhnValid?: boolean;
  flipped?: boolean;
  onToggleFlip?: () => void;
  className?: string;
}

const EmvChipSvg = ({ tone = 'gold' }: { tone?: 'gold' | 'silver' }) => (
  <svg viewBox="0 0 48 36" className="h-[28px] w-[38px]" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id={`chip-${tone}`} x1="0" y1="0" x2="48" y2="36" gradientUnits="userSpaceOnUse">
        {tone === 'gold' ? (
          <>
            <stop offset="0%" stopColor="#fde68a" />
            <stop offset="48%" stopColor="#eab308" />
            <stop offset="100%" stopColor="#a16207" />
          </>
        ) : (
          <>
            <stop offset="0%" stopColor="#f1f5f9" />
            <stop offset="50%" stopColor="#cbd5e1" />
            <stop offset="100%" stopColor="#64748b" />
          </>
        )}
      </linearGradient>
    </defs>
    <rect x="0.75" y="0.75" width="46.5" height="34.5" rx="6" fill={`url(#chip-${tone})`} stroke="rgba(255,255,255,0.35)" strokeWidth="1.2" />
    <path d="M16 1V35M32 1V35M1 12H16M32 12H47M1 24H16M32 24H47M16 18H32" stroke="rgba(15,23,42,0.42)" strokeWidth="1.2" />
    <rect x="19" y="13" width="10" height="10" rx="2" fill="none" stroke="rgba(15,23,42,0.38)" strokeWidth="1.1" />
  </svg>
);

const ContactlessSvg = () => (
  <svg
    viewBox="0 0 24 24"
    className="h-4 w-4 text-white/70"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <path d="M8.5 14.5a4 4 0 0 0 0-5" />
    <path d="M11.5 17a7.5 7.5 0 0 0 0-10" />
    <path d="M14.5 19.5a11 11 0 0 0 0-15" />
  </svg>
);

/**
 * ISO/IEC 7810 ID-1 Actual Physical Card Size:
 * 85.60 mm × 53.98 mm (~323.5px × 204px at CSS 96 DPI), corner radius 3.18 mm
 */
export const PaymentCardVisual = ({
  network,
  pan,
  cardholderName,
  expiryDisplay,
  cvv,
  pvv,
  serviceCode,
  luhnValid = true,
  flipped: controlledFlipped,
  onToggleFlip,
  className = '',
}: PaymentCardVisualProps) => {
  const [internalFlipped, setInternalFlipped] = useState(false);
  const [logoError, setLogoError] = useState(false);
  useEffect(() => {
    setLogoError(false);
  }, [network]);
  const isFlipped = controlledFlipped !== undefined ? controlledFlipped : internalFlipped;
  const theme = CARD_NETWORK_THEMES[network] || CARD_NETWORK_THEMES.visa;
  const formattedPan = formatCardPan(pan, network);
  const isLongPan = pan.replace(/\D/g, '').length > 16;

  const handleFlip = () => {
    if (onToggleFlip) {
      onToggleFlip();
    } else {
      setInternalFlipped((prev) => !prev);
    }
  };

  return (
    <div
      className={`mx-auto select-none ${className}`}
      style={{
        width: 'min(85.6mm, 100%)',
        perspective: '1200px',
      }}
    >
      <div
        className="relative w-full transition-transform duration-500 ease-out"
        style={{
          aspectRatio: '85.6 / 53.98',
          transformStyle: 'preserve-3d',
          transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
        }}
      >
        {/* ================= FRONT FACE ================= */}
        <div
          className="absolute inset-0 overflow-hidden border border-white/15 shadow-lg"
          style={{
            borderRadius: '3.18mm',
            background: theme.surfaceStyle,
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
          }}
        >
          <div className="pointer-events-none absolute inset-0" style={{ background: theme.accentGlow }} />
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.07]"
            style={{
              backgroundImage:
                'linear-gradient(120deg, transparent 30%, rgba(255,255,255,0.5) 50%, transparent 70%)',
            }}
          />

          <div className="relative flex h-full flex-col justify-between p-3.5">
            {/* Top Row */}
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="rounded border border-white/15 bg-white/10 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-widest text-white/85">
                  TEST
                </span>
                {serviceCode && (
                  <span className="rounded border border-white/10 bg-black/25 px-1.5 py-0.5 font-mono text-[9px] text-white/70">
                    SC {serviceCode}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                {theme.logo && !logoError ? (
                  ['visa', 'discover', 'takapay'].includes(network) ? (
                    <div className="flex h-6 items-center rounded-md bg-white/95 px-1.5 py-0.5 shadow-xs">
                      <img
                        src={theme.logo}
                        alt={theme.name}
                        onError={() => setLogoError(true)}
                        className="h-3.5 w-auto max-w-[54px] object-contain"
                      />
                    </div>
                  ) : (
                    <img
                      src={theme.logo}
                      alt={theme.name}
                      onError={() => setLogoError(true)}
                      className="h-6 w-auto max-w-[52px] object-contain drop-shadow-xs"
                    />
                  )
                ) : (
                  <span className="font-mono text-[11px] font-bold tracking-widest text-white">
                    {theme.shortName}
                  </span>
                )}

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleFlip();
                  }}
                  className="inline-flex h-6 w-6 items-center justify-center rounded border border-white/15 bg-white/10 text-white/80 transition-colors hover:bg-white/20 hover:text-white"
                  title="Flip to card back"
                  aria-label="Flip to card back"
                >
                  <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Middle Row: EMV Chip + Contactless */}
            <div className="flex items-center gap-2.5">
              <EmvChipSvg tone={theme.chipTone} />
              <ContactlessSvg />
              {luhnValid && pan.replace(/\D/g, '').length >= 13 && (
                <span className="ml-auto inline-flex items-center gap-1 rounded-full border border-emerald-400/25 bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[8px] font-semibold uppercase tracking-wider text-emerald-300">
                  <span className="h-1 w-1 rounded-full bg-emerald-400" />
                  Luhn OK
                </span>
              )}
            </div>

            {/* Bottom: PAN + Metadata */}
            <div>
              <p
                className={`font-mono font-semibold whitespace-nowrap text-white ${
                  isLongPan ? 'text-[13px] tracking-[0.08em]' : 'text-[15px] tracking-[0.12em]'
                }`}
                style={{ textShadow: '0 1px 4px rgba(0,0,0,0.4)' }}
              >
                {formattedPan}
              </p>

              <div className="mt-2 flex items-end justify-between gap-2 border-t border-white/10 pt-2">
                <div className="min-w-0 flex-1">
                  <div className="font-mono text-[7px] uppercase tracking-[0.16em] text-white/55">
                    Card Holder
                  </div>
                  <div className="mt-0.5 truncate text-[11px] font-semibold uppercase tracking-wide text-white">
                    {cardholderName || 'TEST CARDHOLDER'}
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <div className="font-mono text-[7px] uppercase tracking-[0.16em] text-white/55">
                    Valid Thru
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] font-semibold text-white">
                    {expiryDisplay || '12/28'}
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <div className="font-mono text-[7px] uppercase tracking-[0.16em] text-white/55">
                    CVV
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] font-semibold text-white">
                    {cvv || '•••'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ================= BACK FACE ================= */}
        <div
          className="absolute inset-0 overflow-hidden border border-white/15 shadow-lg"
          style={{
            borderRadius: '3.18mm',
            background: theme.surfaceStyle,
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
          }}
        >
          <div className="relative flex h-full flex-col pt-4 pb-3">
            {/* Magnetic Stripe — ISO/IEC 7811-2 Top Position (~5.54 mm from top edge) */}
            <div className="flex h-10 w-full items-center justify-between border-y border-white/10 bg-zinc-950/95 px-3.5">
              <span className="font-mono text-[7.5px] uppercase tracking-widest text-zinc-500">
                ISO 7813
              </span>
              <span className="font-mono text-[8px] tracking-widest text-zinc-400">
                TRACK 1 · TRACK 2
              </span>
            </div>

            {/* Signature Panel + CVV Box */}
            <div className="mt-3 px-3.5">
              <div className="flex items-stretch overflow-hidden rounded border border-white/20 bg-white">
                <div
                  className="flex flex-1 items-center truncate px-2.5 py-1.5 text-[11px] italic text-slate-600"
                  style={{
                    backgroundImage:
                      'repeating-linear-gradient(45deg, #f8fafc, #f8fafc 4px, #e2e8f0 4px, #e2e8f0 6px)',
                  }}
                >
                  <span className="truncate font-serif text-slate-700">
                    {cardholderName || 'Authorized Signature'}
                  </span>
                </div>
                <div className="flex flex-col items-center justify-center border-l border-slate-200 bg-slate-100 px-2.5 py-1">
                  <span className="font-mono text-[7px] uppercase text-slate-400">CVV</span>
                  <span className="font-mono text-xs font-bold text-slate-900">{cvv || '000'}</span>
                </div>
              </div>
            </div>

            {/* Bottom Metadata & Flip Back */}
            <div className="mt-auto flex flex-wrap items-center justify-between gap-2 px-3.5 font-mono text-[9px] text-white/75">
              <div className="flex items-center gap-2.5">
                {serviceCode && <span>SC: <strong className="text-white">{serviceCode}</strong></span>}
                {pvv && <span>PVV: <strong className="text-white">{pvv}</strong></span>}
                <span className="text-[8px] text-white/45">85.6 × 53.98 MM</span>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleFlip();
                }}
                className="inline-flex h-5 items-center gap-1 rounded border border-white/15 bg-white/10 px-1.5 font-mono text-[9px] text-white/85 transition-colors hover:bg-white/20"
                title="Flip to card front"
              >
                Front ↻
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
