'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { saveWebHandoff } from '../utils/toolChaining';
import {
  CARD_NETWORK_THEMES,
  PaymentCardVisual,
  formatCardPan,
  type CardNetworkId,
} from './PaymentCardVisual';

interface CardTypeConfig {
  name: string;
  prefixes: string[];
  defaultLength: number;
  cvvLength: number;
}

const CARD_TYPES: Record<CardNetworkId, CardTypeConfig> = {
  visa: {
    name: 'Visa',
    prefixes: ['4'],
    defaultLength: 16,
    cvvLength: 3,
  },
  mastercard: {
    name: 'Mastercard',
    prefixes: ['51', '52', '53', '54', '55', '2221', '2720'],
    defaultLength: 16,
    cvvLength: 3,
  },
  amex: {
    name: 'Amex',
    prefixes: ['34', '37'],
    defaultLength: 15,
    cvvLength: 4,
  },
  discover: {
    name: 'Discover',
    prefixes: ['6011', '644', '65'],
    defaultLength: 16,
    cvvLength: 3,
  },
  jcb: {
    name: 'JCB',
    prefixes: ['3528', '3530', '3566'],
    defaultLength: 16,
    cvvLength: 3,
  },
  unionpay: {
    name: 'UnionPay',
    prefixes: ['62'],
    defaultLength: 16,
    cvvLength: 3,
  },
  takapay: {
    name: 'TakaPay',
    prefixes: ['6400'],
    defaultLength: 16,
    cvvLength: 3,
  },
};

// Standard ISO/IEC 7812 Luhn check digit for partial PAN (without check digit)
const calculateLuhnCheckDigit = (partialPan: string): number => {
  let sum = 0;
  for (let i = partialPan.length - 1; i >= 0; i--) {
    let digit = parseInt(partialPan[i], 10);
    const shouldDouble = (partialPan.length - 1 - i) % 2 === 0;
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  return (10 - (sum % 10)) % 10;
};

const verifyLuhn = (pan: string): boolean => {
  const digits = pan.replace(/\D/g, '');
  if (digits.length < 13) return false;
  return calculateLuhnCheckDigit(digits.slice(0, -1)) === parseInt(digits.slice(-1), 10);
};

const detectCardType = (pan: string): CardNetworkId | null => {
  const clean = pan.replace(/\D/g, '');
  for (const [key, type] of Object.entries(CARD_TYPES)) {
    for (const prefix of type.prefixes) {
      if (clean.startsWith(prefix)) {
        return key as CardNetworkId;
      }
    }
  }
  return null;
};

const generateDigits = (length: number): string =>
  Array.from({ length }, () => Math.floor(Math.random() * 10)).join('');

const generateCardholderName = (): string => {
  const firstNames = [
    'MOHAMMAD', 'ABDUL', 'RAHIM', 'KARIM', 'RAHMAN', 'HUSSAIN', 'AHMED', 'ALI',
    'HASAN', 'TANVIR', 'RAFI', 'SAKIB', 'ZAHID', 'ARIF', 'JUBAIR', 'NAHID',
    'TAREQ', 'IMRAN', 'FATEMA', 'SUMAIYA', 'FARHANA', 'ADNAN', 'FAISAL', 'NAFISA',
  ];
  const lastNames = [
    'AHMED', 'RAHMAN', 'ISLAM', 'HOSSAIN', 'HAQUE', 'CHOWDHURY',
    'KHAN', 'SIDDIQUE', 'SHEIKH', 'DAS', 'SARKAR', 'ROY', 'SEN', 'MONDAL',
  ];
  return `${firstNames[Math.floor(Math.random() * firstNames.length)]} ${lastNames[Math.floor(Math.random() * lastNames.length)]}`;
};

const DEFAULT_SERVICE_CODE = '226';

const generateServiceCode = (): string => DEFAULT_SERVICE_CODE;

const generateExpiryDate = (): { display: string; yymm: string } => {
  const now = new Date();
  const monthsAhead = 12 + Math.floor(Math.random() * 48);
  const exp = new Date(now.getFullYear(), now.getMonth() + monthsAhead, 1);
  const mm = String(exp.getMonth() + 1).padStart(2, '0');
  const yy = String(exp.getFullYear()).slice(-2);
  return { display: `${mm}/${yy}`, yymm: `${yy}${mm}` };
};

const calculateLrcHex = (data: string): string => {
  let lrc = 0;
  for (let i = 0; i < data.length; i++) {
    lrc ^= data.charCodeAt(i);
  }
  return lrc.toString(16).toUpperCase().padStart(2, '0');
};

const generateTrack1 = (pan: string, yymm: string, name: string, sc: string, cvv: string): string => {
  const parts = name.trim().split(/\s+/);
  const last = parts.length > 1 ? parts[parts.length - 1] : parts[0];
  const first = parts.length > 1 ? parts.slice(0, -1).join(' ') : '';
  const formattedName = `${last}/${first}`.toUpperCase().substring(0, 26);
  const discretionary = `00000${cvv}000000`;
  return `%B${pan}^${formattedName}^${yymm}${sc}${discretionary}?`;
};

const generateTrack2 = (pan: string, yymm: string, sc: string, cvv: string): string => {
  const discretionary = `00000${cvv}00000`;
  return `;${pan}=${yymm}${sc}${discretionary}?`;
};

interface GeneratedCard {
  id: string;
  pan: string;
  panRaw: string;
  expiry: string;
  expiryYYMM: string;
  cvv: string;
  serviceCode: string;
  cardholderName: string;
  track1: string;
  track2: string;
  track2LrcHex: string;
  type: CardNetworkId;
  typeName: string;
  luhnValid: boolean;
}

const buildCard = (
  cardType: CardNetworkId,
  customBin: string,
  lengthMode: 'standard' | '16' | '19'
): GeneratedCard => {
  const cleanBin = customBin.replace(/\D/g, '');
  const resolvedType = (cleanBin ? detectCardType(cleanBin) : null) || cardType;
  const cfg = CARD_TYPES[resolvedType];
  const targetLength =
    lengthMode === 'standard' ? cfg.defaultLength : parseInt(lengthMode, 10);

  let partialPan =
    cleanBin || cfg.prefixes[Math.floor(Math.random() * cfg.prefixes.length)];
  if (partialPan.length >= targetLength) {
    partialPan = partialPan.slice(0, targetLength - 1);
  }
  while (partialPan.length < targetLength - 1) {
    partialPan += Math.floor(Math.random() * 10);
  }

  const checkDigit = calculateLuhnCheckDigit(partialPan);
  const panRaw = partialPan + checkDigit;
  const expiry = generateExpiryDate();
  const cvv = generateDigits(cfg.cvvLength);
  const serviceCode = generateServiceCode();
  const cardholderName = generateCardholderName();
  const track1 = generateTrack1(panRaw, expiry.yymm, cardholderName, serviceCode, cvv);
  const track2 = generateTrack2(panRaw, expiry.yymm, serviceCode, cvv);

  return {
    id: `${panRaw}-${Math.random().toString(36).slice(2, 7)}`,
    pan: formatCardPan(panRaw, resolvedType),
    panRaw,
    expiry: expiry.display,
    expiryYYMM: expiry.yymm,
    cvv,
    serviceCode,
    cardholderName,
    track1,
    track2,
    track2LrcHex: calculateLrcHex(track2),
    type: resolvedType,
    typeName: cfg.name,
    luhnValid: verifyLuhn(panRaw),
  };
};

const CardGenerator = ({ className = '' }: { className?: string }) => {
  const router = useRouter();
  const [selectedType, setSelectedType] = useState<CardNetworkId>('visa');
  const [customBin, setCustomBin] = useState('');
  const [lengthMode, setLengthMode] = useState<'standard' | '16' | '19'>('standard');
  const [quantity, setQuantity] = useState(6);
  const [generatedCards, setGeneratedCards] = useState<GeneratedCard[]>([]);
  const [flippedIds, setFlippedIds] = useState<Set<string>>(new Set());
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleGenerate = useCallback(() => {
    const cards = Array.from({ length: quantity }, () =>
      buildCard(selectedType, customBin, lengthMode)
    );
    setGeneratedCards(cards);
    setFlippedIds(new Set());
  }, [selectedType, customBin, lengthMode, quantity]);

  // Populate initial cards on load
  useEffect(() => {
    handleGenerate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const copyText = useCallback((key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  }, []);

  const toggleFlipCard = useCallback((id: string) => {
    setFlippedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const allFlipped =
    generatedCards.length > 0 && generatedCards.every((c) => flippedIds.has(c.id));

  const toggleFlipAll = () => {
    if (allFlipped) {
      setFlippedIds(new Set());
    } else {
      setFlippedIds(new Set(generatedCards.map((c) => c.id)));
    }
  };

  const handleCopyCsv = useCallback(() => {
    const header = 'PAN,Expiry,CVV,ServiceCode,Cardholder,Network,Track1,Track2';
    const rows = generatedCards.map(
      (c) =>
        `${c.panRaw},${c.expiry},${c.cvv},${c.serviceCode},"${c.cardholderName}",${c.typeName},"${c.track1}","${c.track2}"`
    );
    copyText('csv-all', [header, ...rows].join('\n'));
  }, [generatedCards, copyText]);

  const detectedBinType = customBin.replace(/\D/g, '').length >= 2 ? detectCardType(customBin) : null;

  return (
    <div className={`w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-lg p-5 sm:p-6 ${className}`}>
      {/* Header */}
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            Test Card Generator
          </h2>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
            Generate Luhn-verified test payment cards with realistic front/back EMV preview and ISO 7813 Track 1 & Track 2 data.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {generatedCards.length > 0 && (
            <>
              <button
                type="button"
                onClick={toggleFlipAll}
                className="h-8 px-3 text-xs font-medium rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-900"
              >
                {allFlipped ? 'Show Fronts' : 'Flip All to Back'}
              </button>
              <button
                type="button"
                onClick={handleCopyCsv}
                className="h-8 px-3 text-xs font-medium rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-900"
              >
                {copiedKey === 'csv-all' ? 'Copied CSV ✓' : 'Copy CSV'}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Network Pills */}
      <div className="mb-4 flex flex-wrap items-center gap-1.5">
        {(Object.keys(CARD_TYPES) as CardNetworkId[]).map((id) => {
          const active = selectedType === id && !customBin;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setSelectedType(id);
                setCustomBin('');
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? 'border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-100'
              }`}
            >
              {CARD_NETWORK_THEMES[id].logo && (
                <span className="inline-flex h-4 w-6 items-center justify-center rounded bg-white px-0.5">
                  <img
                    src={CARD_NETWORK_THEMES[id].logo!}
                    alt={CARD_NETWORK_THEMES[id].name}
                    className="h-3 w-auto max-w-[20px] object-contain"
                  />
                </span>
              )}
              {CARD_NETWORK_THEMES[id].name}
            </button>
          );
        })}
      </div>

      {/* Controls Bar */}
      <div className="mb-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr_140px_100px_auto] gap-3 items-end p-3.5 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/40">
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
              Custom BIN / Prefix (optional)
            </label>
            {detectedBinType && (
              <span className="font-mono text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                Detected: {CARD_TYPES[detectedBinType].name}
              </span>
            )}
          </div>
          <input
            type="text"
            value={customBin}
            onChange={(e) => setCustomBin(e.target.value.replace(/[^\d\s]/g, ''))}
            placeholder="e.g., 480177 or 512345"
            maxLength={14}
            className="w-full h-9 px-3 text-xs font-mono border border-slate-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-slate-900/20 dark:focus:ring-zinc-400/20"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
            PAN Length
          </label>
          <select
            value={lengthMode}
            onChange={(e) => setLengthMode(e.target.value as 'standard' | '16' | '19')}
            className="w-full h-9 px-2.5 text-xs border border-slate-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100"
          >
            <option value="standard">Standard (15/16)</option>
            <option value="16">16 Digits</option>
            <option value="19">19 Digits</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
            Quantity
          </label>
          <input
            type="number"
            min={1}
            max={50}
            value={quantity}
            onChange={(e) => setQuantity(Math.min(50, Math.max(1, parseInt(e.target.value, 10) || 1)))}
            className="w-full h-9 px-3 text-xs font-mono border border-slate-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100"
          />
        </div>

        <button
          type="button"
          onClick={handleGenerate}
          className="h-9 px-5 bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-950 text-xs font-semibold rounded-lg hover:opacity-90 transition-opacity"
        >
          Generate Cards
        </button>
      </div>

      {/* Cards Grid - Actual ISO/IEC 7810 ID-1 Card Size (85.6 × 53.98 mm) */}
      {generatedCards.length > 0 && (
        <div className="flex flex-wrap gap-4">
          {generatedCards.map((card) => (
            <div
              key={card.id}
              className="flex flex-col rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-900/30 p-3 w-full sm:w-auto"
              style={{ maxWidth: 'calc(85.6mm + 26px)' }}
            >
              <PaymentCardVisual
                network={card.type}
                pan={card.panRaw}
                cardholderName={card.cardholderName}
                expiryDisplay={card.expiry}
                cvv={card.cvv}
                serviceCode={card.serviceCode}
                luhnValid={card.luhnValid}
                flipped={flippedIds.has(card.id)}
                onToggleFlip={() => toggleFlipCard(card.id)}
              />

              {/* Quick Copy Action Row */}
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5 pt-2 border-t border-slate-200/80 dark:border-zinc-800">
                <span className="font-mono text-[10px] text-slate-500 dark:text-zinc-400">
                  {card.typeName} · {card.panRaw.length}d · SC {card.serviceCode}
                </span>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => copyText(`pan-${card.id}`, card.panRaw)}
                    className="px-2 py-0.5 text-[11px] font-medium rounded border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-slate-700 dark:text-zinc-300 hover:border-slate-400 dark:hover:border-zinc-500"
                  >
                    {copiedKey === `pan-${card.id}` ? 'Copied ✓' : 'PAN'}
                  </button>
                  <button
                    type="button"
                    onClick={() => copyText(`t2-${card.id}`, card.track2)}
                    className="px-2 py-0.5 text-[11px] font-medium rounded border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-slate-700 dark:text-zinc-300 hover:border-slate-400 dark:hover:border-zinc-500"
                  >
                    {copiedKey === `t2-${card.id}` ? 'Copied ✓' : 'Track 2'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      saveWebHandoff({
                        sourceTool: 'cardgen',
                        timestamp: Date.now(),
                        pan: card.panRaw,
                        expiry: card.expiry,
                        cvv: card.cvv,
                        serviceCode: card.serviceCode,
                      });
                      router.push('/app/pinblock');
                    }}
                    className="px-2 py-0.5 text-[11px] font-semibold rounded border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 hover:bg-blue-600 hover:text-white"
                    title="Send PAN to PIN Block Calculator"
                  >
                    → PIN
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      saveWebHandoff({
                        sourceTool: 'cardgen',
                        timestamp: Date.now(),
                        pan: card.panRaw,
                        expiry: card.expiry,
                        cvv: card.cvv,
                        serviceCode: card.serviceCode,
                      });
                      router.push('/app/panbin');
                    }}
                    className="px-2 py-0.5 text-[11px] font-semibold rounded border border-violet-200 dark:border-violet-800 bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 hover:bg-violet-600 hover:text-white"
                    title="Inspect PAN / BIN & Luhn"
                  >
                    → BIN
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      copyText(
                        `all-${card.id}`,
                        `PAN: ${card.panRaw}\nEXP: ${card.expiry}\nCVV: ${card.cvv}\nSC: ${card.serviceCode}\nHOLDER: ${card.cardholderName}\nTRACK 1: ${card.track1}\nTRACK 2: ${card.track2}`
                      )
                    }
                    className="px-2 py-0.5 text-[11px] font-medium rounded bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-950 hover:opacity-90"
                  >
                    {copiedKey === `all-${card.id}` ? 'Copied ✓' : 'All'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Track Data Table */}
      {generatedCards.length > 0 && (
        <details className="mt-6 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-900/40 p-4">
          <summary className="flex items-center justify-between cursor-pointer text-xs font-semibold text-slate-700 dark:text-zinc-300">
            <span>Magnetic Stripe Track 1 & Track 2 Data ({generatedCards.length} cards)</span>
            <span className="font-mono text-[10px] text-slate-400">Click to expand</span>
          </summary>

          <div className="mt-3 space-y-2.5 max-h-72 overflow-y-auto custom-scrollbar">
            {generatedCards.map((card, idx) => (
              <div
                key={card.id}
                className="p-3 rounded-lg bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 space-y-1.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-semibold text-slate-900 dark:text-zinc-100">
                    #{idx + 1} · {card.pan}
                  </span>
                  <span className="font-mono text-[10px] text-slate-500">
                    EXP {card.expiry} · CVV {card.cvv} · LRC 0x{card.track2LrcHex}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-1 font-mono text-[11px]">
                  <div className="flex items-center justify-between gap-2 bg-slate-50 dark:bg-zinc-900 px-2 py-1 rounded">
                    <span className="text-slate-600 dark:text-zinc-300 break-all">
                      <strong className="text-blue-600 dark:text-blue-400 mr-1.5">T1</strong>
                      {card.track1}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyText(`dt1-${card.id}`, card.track1)}
                      className="shrink-0 text-[10px] text-slate-500 hover:text-slate-900 dark:hover:text-white"
                    >
                      {copiedKey === `dt1-${card.id}` ? '✓' : 'Copy'}
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2 bg-slate-50 dark:bg-zinc-900 px-2 py-1 rounded">
                    <span className="text-slate-600 dark:text-zinc-300 break-all">
                      <strong className="text-emerald-600 dark:text-emerald-400 mr-1.5">T2</strong>
                      {card.track2}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyText(`dt2-${card.id}`, card.track2)}
                      className="shrink-0 text-[10px] text-slate-500 hover:text-slate-900 dark:hover:text-white"
                    >
                      {copiedKey === `dt2-${card.id}` ? '✓' : 'Copy'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  );
};

export default CardGenerator;
