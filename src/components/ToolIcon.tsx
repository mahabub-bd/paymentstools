interface ToolIconProps {
  toolId: string;
  category?: string;
  className?: string;
}

export const CATEGORY_ICON_BADGE: Record<string, string> = {
  blue: 'bg-blue-50 text-blue-600 border-blue-200/80 dark:bg-blue-950/50 dark:text-blue-400 dark:border-blue-800/60',
  green: 'bg-emerald-50 text-emerald-600 border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-400 dark:border-emerald-800/60',
  cyan: 'bg-cyan-50 text-cyan-600 border-cyan-200/80 dark:bg-cyan-950/50 dark:text-cyan-400 dark:border-cyan-800/60',
  purple: 'bg-violet-50 text-violet-600 border-violet-200/80 dark:bg-violet-950/50 dark:text-violet-400 dark:border-violet-800/60',
  amber: 'bg-amber-50 text-amber-600 border-amber-200/80 dark:bg-amber-950/50 dark:text-amber-400 dark:border-amber-800/60',
  slate: 'bg-rose-50 text-rose-600 border-rose-200/80 dark:bg-rose-950/50 dark:text-rose-400 dark:border-rose-800/60',
};

export const CATEGORY_ICON_COLOR: Record<string, string> = {
  blue: 'text-blue-600 dark:text-blue-400',
  green: 'text-emerald-600 dark:text-emerald-400',
  cyan: 'text-cyan-600 dark:text-cyan-400',
  purple: 'text-violet-600 dark:text-violet-400',
  amber: 'text-amber-600 dark:text-amber-400',
  slate: 'text-rose-600 dark:text-rose-400',
};

export const ToolIcon = ({ toolId, category, className = 'h-4 w-4' }: ToolIconProps) => {
  const props = {
    className,
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.85,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    viewBox: '0 0 24 24',
    'aria-hidden': true as const,
  };

  // QR matrix
  if (toolId === 'emvqr') {
    return (
      <svg {...props}>
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <path d="M14 14h3v3h-3zM19 14h2M14 20h2M19 19h2v2h-2z" />
      </svg>
    );
  }

  // Bitmap 2x2 grid
  if (toolId === 'bitmap') {
    return (
      <svg {...props}>
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </svg>
    );
  }

  // 3DS 2.x Shield check
  if (toolId === 'threeds2') {
    return (
      <svg {...props}>
        <path d="M12 3l7 3v5c0 5-3.2 8.7-7 10-3.8-1.3-7-5-7-10V6l7-3z" />
        <path d="M9 12l2 2 4-4" />
      </svg>
    );
  }

  // EMV Key Derivation & Issuer Scripts
  if (toolId === 'emvkeyscript') {
    return (
      <svg {...props}>
        <circle cx="8" cy="12" r="3.5" />
        <path d="M11.5 12H21M17.5 12v3M20 12v2.5" />
      </svg>
    );
  }

  // TLV / APDU / DE 55 Inspector code brackets
  if (toolId === 'tlv' || toolId === 'tlvbuilder' || toolId === 'tlvcomparator' || toolId === 'apduparser' || toolId === 'de55inspector') {
    return (
      <svg {...props}>
        <path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14" />
      </svg>
    );
  }

  // ISO 8583 Diff / Comparator
  if (toolId === 'isocomparator') {
    return (
      <svg {...props}>
        <path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />
      </svg>
    );
  }

  // Payment card / Track generator / PAN-BIN / Batch
  if (toolId === 'cardgen' || toolId === 'trackgen' || toolId === 'panbin' || toolId === 'batchgen') {
    return (
      <svg {...props}>
        <rect x="2.5" y="5" width="19" height="14" rx="2.5" />
        <path d="M2.5 10h19M6.5 14.5h4" />
      </svg>
    );
  }

  // Saved Test Profiles folder
  if (toolId === 'profiles') {
    return (
      <svg {...props}>
        <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" />
      </svg>
    );
  }

  // Converter swap arrows
  if (toolId === 'converter') {
    return (
      <svg {...props}>
        <path d="M7 7h11l-3-3M17 17H6l3 3" />
      </svg>
    );
  }

  // Bitwise Calculator (binary 1/0 & logic gate)
  if (toolId === 'bitwise') {
    return (
      <svg {...props}>
        <rect x="3" y="4" width="7" height="7" rx="1.5" />
        <path d="M16 4v7M14.5 5.5L16 4M14 11h4" />
        <path d="M6.5 13v7M5 14.5L6.5 13M4.5 20h4" />
        <rect x="14" y="13" width="7" height="7" rx="1.5" />
      </svg>
    );
  }

  // Globe (Currency & Country)
  if (toolId === 'iso4217') {
    return (
      <svg {...props}>
        <circle cx="12" cy="12" r="9" />
        <path d="M3.5 9h17M3.5 15h17M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18" />
      </svg>
    );
  }

  // POS / Terminal screen
  if (toolId === 'posentry' || toolId === 'poscondition' || toolId === 'ndcparser' || toolId === 'terminalcaps') {
    return (
      <svg {...props}>
        <rect x="3" y="4" width="18" height="12" rx="2" />
        <path d="M8 20h8M12 16v4" />
      </svg>
    );
  }

  // TR-31 Key Block cube
  if (toolId === 'tr31') {
    return (
      <svg {...props}>
        <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z" />
        <path d="M12 12l8-4.5M12 12v9M12 12L4 7.5" />
      </svg>
    );
  }

  // Shield / Symmetric Crypto / MAC / Cryptogram
  if (
    toolId === 'desaes' ||
    toolId === 'maccalculator' ||
    toolId === 'emvcryptogram' ||
    toolId === 'cavv' ||
    toolId === 'cavvcalc' ||
    toolId === 'spaaav'
  ) {
    return (
      <svg {...props}>
        <path d="M12 3l7.5 3.5V12c0 4.5-3.2 7.8-7.5 9-4.3-1.2-7.5-4.5-7.5-9V6.5L12 3z" />
        <path d="M9.5 12l1.8 1.8 3.5-3.8" />
      </svg>
    );
  }

  // Tag / RID / MCC
  if (toolId === 'emvtags' || toolId === 'emvrid' || toolId === 'mcclist') {
    return (
      <svg {...props}>
        <path d="M20.5 13.5l-7 7a2 2 0 0 1-2.8 0L3.5 13.3V4.5h8.8l8.2 8.2a2 2 0 0 1 0 2.8z" />
        <circle cx="8" cy="9" r="1.2" fill="currentColor" stroke="none" />
      </svg>
    );
  }

  // Key icon (Key Ceremony, DUKPT, HSM, Payment Keys)
  if (
    toolId === 'keyceremony' ||
    toolId === 'dukpt' ||
    toolId === 'thaleshsm' ||
    toolId === 'paymentkeys' ||
    toolId === 'emvtestkeys' ||
    category === 'crypto'
  ) {
    return (
      <svg {...props}>
        <circle cx="8" cy="12" r="4" />
        <path d="M12 12h9M18 12v3M21 12v2.5" />
      </svg>
    );
  }

  // Padlock (PIN tools)
  if (category === 'pin') {
    return (
      <svg {...props}>
        <rect x="5" y="11" width="14" height="9.5" rx="2" />
        <path d="M8 11V7.5a4 4 0 0 1 8 0V11" />
      </svg>
    );
  }

  // ISO 8583 packet / message layers
  if (category === 'iso8583') {
    return (
      <svg {...props}>
        <path d="M4 7h16M4 12h16M4 17h10" />
        <circle cx="18.5" cy="17" r="1.5" fill="currentColor" stroke="none" />
      </svg>
    );
  }

  // EMV smart chip / decoders
  if (category === 'emv') {
    return (
      <svg {...props}>
        <rect x="5" y="5" width="14" height="14" rx="2.5" />
        <rect x="9" y="9" width="6" height="6" rx="1" />
        <path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3" />
      </svg>
    );
  }

  // Reference spec / book
  if (category === 'reference') {
    return (
      <svg {...props}>
        <path d="M5 4h11a3 3 0 0 1 3 3v13H7a2 2 0 0 0-2 2V4z" />
        <path d="M9 8h6M9 12h6" />
      </svg>
    );
  }

  // Default utilities sliders
  return (
    <svg {...props}>
      <path d="M4 7h16M4 17h16" />
      <circle cx="9" cy="7" r="2.2" fill="currentColor" stroke="none" />
      <circle cx="15" cy="17" r="2.2" fill="currentColor" stroke="none" />
    </svg>
  );
};
