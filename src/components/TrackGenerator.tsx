import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CARD_NETWORK_THEMES,
  PaymentCardVisual,
  formatCardPan,
  type CardNetworkId,
} from './PaymentCardVisual';

interface BrandTrackConfig {
  name: string;
  bins: string[];
  panLength: number;
  cvvLength: number;
}

const CARD_BRANDS: Record<CardNetworkId, BrandTrackConfig> = {
  visa: { name: 'Visa', bins: ['480177', '411111'], panLength: 16, cvvLength: 3 },
  mastercard: { name: 'Mastercard', bins: ['512345', '555555'], panLength: 16, cvvLength: 3 },
  amex: { name: 'American Express', bins: ['378282', '340000'], panLength: 15, cvvLength: 4 },
  discover: { name: 'Discover', bins: ['601100', '650000'], panLength: 16, cvvLength: 3 },
  jcb: { name: 'JCB', bins: ['353011', '356600'], panLength: 16, cvvLength: 3 },
  unionpay: { name: 'UnionPay', bins: ['620000', '622126'], panLength: 16, cvvLength: 3 },
  takapay: { name: 'TakaPay', bins: ['640000', '640001', '640010'], panLength: 16, cvvLength: 3 },
};

const SERVICE_CODES = [
  { code: '101', label: '101 — International, no restrictions' },
  { code: '120', label: '120 — International, online auth' },
  { code: '201', label: '201 — International IC (EMV), no restrictions' },
  { code: '220', label: '220 — International IC (EMV), online auth' },
  { code: '221', label: '221 — International IC (EMV), PIN required' },
  { code: '501', label: '501 — National use only' },
];

// Standard ISO/IEC 7812 Luhn check digit (fixed parity!)
const calculateLuhnCheckDigit = (partialPan: string): string => {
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
  return String((10 - (sum % 10)) % 10);
};

const verifyLuhn = (pan: string): boolean => {
  const digits = pan.replace(/\D/g, '');
  if (digits.length < 13) return false;
  return calculateLuhnCheckDigit(digits.slice(0, -1)) === digits.slice(-1);
};

const generatePanFromBin = (bin: string, targetLength: number): string => {
  const cleanBin = bin.replace(/\D/g, '');
  let partial = cleanBin;
  if (partial.length >= targetLength) {
    partial = partial.slice(0, targetLength - 1);
  }
  while (partial.length < targetLength - 1) {
    partial += Math.floor(Math.random() * 10).toString();
  }
  return partial + calculateLuhnCheckDigit(partial);
};

const formatTrack1Name = (rawName: string): string => {
  const trimmed = rawName.trim().toUpperCase();
  if (!trimmed) return 'USER/TEST';
  if (trimmed.includes('/')) {
    return trimmed.substring(0, 26);
  }
  const parts = trimmed.split(/\s+/);
  if (parts.length === 1) return `${parts[0]}/`;
  const last = parts[parts.length - 1];
  const first = parts.slice(0, -1).join(' ');
  return `${last}/${first}`.substring(0, 26);
};

const calculateLrcHex = (data: string): string => {
  let lrc = 0;
  for (let i = 0; i < data.length; i++) {
    lrc ^= data.charCodeAt(i);
  }
  return lrc.toString(16).toUpperCase().padStart(2, '0');
};

const formatExpiryMMYY = (yymm: string): string => {
  const digits = yymm.replace(/\D/g, '');
  if (digits.length < 4) return '12/28';
  const yy = digits.substring(0, 2);
  const mm = digits.substring(2, 4);
  return `${mm}/${yy}`;
};

const TrackGenerator = ({ className = '' }: { className?: string }) => {
  const [selectedBrand, setSelectedBrand] = useState<CardNetworkId>('visa');
  const [cardBin, setCardBin] = useState('480177');
  const [cardholderName, setCardholderName] = useState('BD USER');
  const [expiration, setExpiration] = useState('2812'); // YYMM
  const [serviceCode, setServiceCode] = useState('226');
  const [cvv, setCvv] = useState('123');
  const [pvv, setPvv] = useState('2460');
  const [pvki, setPvki] = useState('1');
  const [discretionaryData, setDiscretionaryData] = useState('1246012300000');

  const [generatedPan, setGeneratedPan] = useState('');
  const [track1, setTrack1] = useState('');
  const [track2, setTrack2] = useState('');
  const [track2LrcHex, setTrack2LrcHex] = useState('');
  const [error, setError] = useState('');
  const [flipped, setFlipped] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const brandConfig = useMemo(() => CARD_BRANDS[selectedBrand], [selectedBrand]);

  const handleBrandChange = useCallback((brand: CardNetworkId) => {
    setSelectedBrand(brand);
    const cfg = CARD_BRANDS[brand];
    setCardBin(cfg.bins[0]);
    if (cfg.cvvLength === 4 && cvv.length === 3) {
      setCvv('1234');
    } else if (cfg.cvvLength === 3 && cvv.length > 3) {
      setCvv(cvv.slice(0, 3));
    }
  }, [cvv]);

  const buildTracks = useCallback(
    (panOverride?: string) => {
      setError('');
      const cleanBin = cardBin.replace(/\D/g, '');
      if (!cleanBin) {
        setError('Enter a numeric BIN (e.g. 480177).');
        return;
      }
      if (!/^\d{4}$/.test(expiration)) {
        setError('Expiration must be 4 digits in YYMM format (e.g. 2812 = Dec 2028).');
        return;
      }
      const mm = parseInt(expiration.substring(2, 4), 10);
      if (mm < 1 || mm > 12) {
        setError('Expiration month (last 2 digits of YYMM) must be between 01 and 12.');
        return;
      }
      if (!/^\d{3}$/.test(serviceCode)) {
        setError('Service Code must be exactly 3 digits (e.g. 226).');
        return;
      }
      if (!/^\d{3,4}$/.test(cvv)) {
        setError(`CVV/CVC must be ${brandConfig.cvvLength} digits.`);
        return;
      }

      const pan = panOverride || generatePanFromBin(cleanBin, brandConfig.panLength);
      setGeneratedPan(pan);

      const cleanDisc = discretionaryData.replace(/\s+/g, '');
      const formattedName = formatTrack1Name(cardholderName);

      // ISO/IEC 7813 Track 1 (max 79 chars): %B PAN ^ NAME ^ YYMM SC DISC ?
      const t1 = `%B${pan}^${formattedName}^${expiration}${serviceCode}${cleanDisc}?`;
      // ISO/IEC 7813 Track 2 (max 40 chars): ; PAN = YYMM SC DISC ?
      const t2Disc = cleanDisc.substring(0, Math.max(0, 37 - pan.length - 8));
      const t2 = `;${pan}=${expiration}${serviceCode}${t2Disc}?`;

      setTrack1(t1);
      setTrack2(t2);
      setTrack2LrcHex(calculateLrcHex(t2));
    },
    [cardBin, expiration, serviceCode, cvv, discretionaryData, cardholderName, brandConfig]
  );

  // Generate an initial card + tracks on mount so the card preview is alive immediately
  useEffect(() => {
    buildTracks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleEmbedPvvCvv = () => {
    const cleanPvki = pvki.replace(/\D/g, '').slice(0, 1) || '1';
    const cleanPvv = pvv.replace(/\D/g, '').padStart(4, '0').slice(0, 4);
    const cleanCvv = cvv.replace(/\D/g, '').padStart(3, '0').slice(0, 4);
    setDiscretionaryData(`${cleanPvki}${cleanPvv}${cleanCvv}00000`);
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleClear = () => {
    setSelectedBrand('visa');
    setCardBin('480177');
    setCardholderName('BD USER');
    setExpiration('2812');
    setServiceCode('226');
    setCvv('123');
    setPvv('2460');
    setPvki('1');
    setDiscretionaryData('1246012300000');
    setError('');
    setFlipped(false);
  };

  const expiryDisplay = formatExpiryMMYY(expiration);
  const isLuhnOk = generatedPan ? verifyLuhn(generatedPan) : true;

  return (
    <div className={`w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-lg p-5 sm:p-6 ${className}`}>
      {/* Header */}
      <div className="mb-5">
        <h2 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white">
          Track 1 & Track 2 Generator
        </h2>
        <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
          Build Luhn-valid ISO/IEC 7813 Track 1 (IATA) and Track 2 (ABA) magnetic stripe data with live front/back card preview.
        </p>
      </div>

      {/* Brand Pills */}
      <div className="mb-5 flex flex-wrap items-center gap-1.5">
        {(Object.keys(CARD_BRANDS) as CardNetworkId[]).map((brandId) => (
          <button
            key={brandId}
            type="button"
            onClick={() => handleBrandChange(brandId)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
              selectedBrand === brandId
                ? 'border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-100'
            }`}
          >
            {CARD_NETWORK_THEMES[brandId].logo && (
              <span className="inline-flex h-4 w-6 items-center justify-center rounded bg-white px-0.5">
                <img
                  src={CARD_NETWORK_THEMES[brandId].logo!}
                  alt={CARD_NETWORK_THEMES[brandId].name}
                  className="h-3 w-auto max-w-[20px] object-contain"
                />
              </span>
            )}
            {CARD_NETWORK_THEMES[brandId].name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_minmax(420px,1.05fr)] gap-4 items-start">
        {/* Left Column - Configuration Form */}
        <div className="space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-xs text-red-600 dark:text-red-400">
              {error}
            </div>
          )}

          <div className="p-4 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50/60 dark:bg-zinc-900/40 space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                  BIN / Prefix ({brandConfig.panLength}-digit PAN)
                </label>
                <input
                  type="text"
                  value={cardBin}
                  onChange={(e) => setCardBin(e.target.value.replace(/\D/g, ''))}
                  placeholder="480177"
                  maxLength={15}
                  className="w-full h-9 px-3 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                    Expiration (YYMM)
                  </label>
                  <span className="font-mono text-[10px] text-slate-400">
                    Card: {expiryDisplay}
                  </span>
                </div>
                <input
                  type="text"
                  value={expiration}
                  onChange={(e) => setExpiration(e.target.value.replace(/\D/g, ''))}
                  placeholder="2812"
                  maxLength={4}
                  className="w-full h-9 px-3 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                Cardholder Name
              </label>
              <input
                type="text"
                value={cardholderName}
                onChange={(e) => setCardholderName(e.target.value.toUpperCase())}
                placeholder="BD USER"
                maxLength={26}
                className="w-full h-9 px-3 border border-slate-300 dark:border-zinc-700 rounded-lg text-xs bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                  Service Code
                </label>
                <input
                  type="text"
                  value={serviceCode}
                  onChange={(e) => setServiceCode(e.target.value.replace(/\D/g, ''))}
                  maxLength={3}
                  className="w-full h-9 px-3 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                  CVV / CVC
                </label>
                <input
                  type="text"
                  value={cvv}
                  onChange={(e) => setCvv(e.target.value.replace(/\D/g, ''))}
                  maxLength={brandConfig.cvvLength}
                  className="w-full h-9 px-3 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                  PVKI
                </label>
                <input
                  type="text"
                  value={pvki}
                  onChange={(e) => setPvki(e.target.value.replace(/\D/g, ''))}
                  maxLength={1}
                  className="w-full h-9 px-3 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                  PVV
                </label>
                <input
                  type="text"
                  value={pvv}
                  onChange={(e) => setPvv(e.target.value.replace(/\D/g, ''))}
                  maxLength={4}
                  className="w-full h-9 px-3 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100"
                />
              </div>
            </div>

            {/* Quick Service Code Presets */}
            <div className="flex flex-wrap gap-1">
              {SERVICE_CODES.map((sc) => (
                <button
                  key={sc.code}
                  type="button"
                  onClick={() => setServiceCode(sc.code)}
                  title={sc.label}
                  className={`px-2 py-0.5 rounded font-mono text-[10px] border transition-colors ${
                    serviceCode === sc.code
                      ? 'border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                      : 'border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-slate-500 hover:text-slate-900 dark:hover:text-zinc-200'
                  }`}
                >
                  {sc.code}
                </button>
              ))}
            </div>

            {/* Discretionary Data */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                  Discretionary Data
                </label>
                <button
                  type="button"
                  onClick={handleEmbedPvvCvv}
                  className="text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline"
                >
                  Embed PVKI + PVV + CVV
                </button>
              </div>
              <input
                type="text"
                value={discretionaryData}
                onChange={(e) => setDiscretionaryData(e.target.value)}
                maxLength={26}
                className="w-full h-9 px-3 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => buildTracks()}
              className="flex-1 h-9 px-4 bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-950 text-xs font-semibold rounded-lg hover:opacity-90"
            >
              Generate New PAN & Tracks
            </button>
            {generatedPan && (
              <button
                type="button"
                onClick={() => buildTracks(generatedPan)}
                className="h-9 px-3.5 border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-slate-700 dark:text-zinc-300 text-xs font-medium rounded-lg hover:bg-slate-50 dark:hover:bg-zinc-900"
              >
                Update Tracks Only
              </button>
            )}
            <button
              type="button"
              onClick={handleClear}
              className="h-9 px-3.5 border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-slate-600 dark:text-zinc-400 text-xs rounded-lg hover:bg-slate-50 dark:hover:bg-zinc-900"
            >
              Reset
            </button>
          </div>

          {/* Test Notice */}
          <div className="p-3 rounded-lg border border-amber-200/80 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/20 text-[11px] text-amber-800 dark:text-amber-300">
            <strong>Test data only:</strong> Simulated magnetic stripe track payloads for payment switch, POS, and HSM lab testing.
          </div>
        </div>

        {/* Right Column - Live Card Preview & Track Outputs */}
        <div className="space-y-4">
          {/* Card Visual Container */}
          <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/40 p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                  Live Card ({flipped ? 'Back' : 'Front'})
                </span>
                <span className="font-mono text-[10px] text-slate-400 dark:text-zinc-500">
                  85.6 × 53.98 mm · ISO ID-1
                </span>
              </div>
              <div className="inline-flex rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-0.5">
                <button
                  type="button"
                  onClick={() => setFlipped(false)}
                  className={`px-2.5 py-0.5 text-[11px] font-medium rounded ${
                    !flipped
                      ? 'bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                      : 'text-slate-500 dark:text-zinc-400'
                  }`}
                >
                  Front
                </button>
                <button
                  type="button"
                  onClick={() => setFlipped(true)}
                  className={`px-2.5 py-0.5 text-[11px] font-medium rounded ${
                    flipped
                      ? 'bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                      : 'text-slate-500 dark:text-zinc-400'
                  }`}
                >
                  Back
                </button>
              </div>
            </div>

            <div className="py-1">
              <PaymentCardVisual
                network={selectedBrand}
                pan={generatedPan || cardBin}
                cardholderName={cardholderName}
                expiryDisplay={expiryDisplay}
                cvv={cvv}
                pvv={pvv}
                serviceCode={serviceCode}
                luhnValid={isLuhnOk}
                flipped={flipped}
                onToggleFlip={() => setFlipped((prev) => !prev)}
              />
            </div>

            {/* Metadata Strip */}
            {generatedPan && (
              <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 border-t border-slate-200 dark:border-zinc-800 text-xs">
                <div className="col-span-2">
                  <div className="text-[10px] font-mono uppercase text-slate-400">PAN (Luhn Verified)</div>
                  <div className="mt-0.5 flex items-center gap-2">
                    <span className="font-mono font-semibold text-slate-900 dark:text-zinc-100">
                      {formatCardPan(generatedPan, selectedBrand)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy('pan', generatedPan)}
                      className="text-[10px] text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      {copiedId === 'pan' ? 'Copied ✓' : 'Copy'}
                    </button>
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-mono uppercase text-slate-400">SC / CVV</div>
                  <div className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-zinc-100">
                    {serviceCode} / {cvv}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-mono uppercase text-slate-400">PVKI / PVV</div>
                  <div className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-zinc-100">
                    {pvki} / {pvv}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Track 1 Output */}
          {track1 && (
            <div className="p-4 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/40">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-800 dark:text-zinc-200">
                    Track 1 (IATA Format B)
                  </span>
                  <span className="font-mono text-[10px] text-slate-400">
                    {track1.length} / 79 chars
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy('t1', track1)}
                  className="px-2.5 py-1 text-xs font-medium rounded border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-slate-700 dark:text-zinc-300 hover:border-slate-400"
                >
                  {copiedId === 't1' ? 'Copied ✓' : 'Copy'}
                </button>
              </div>
              <div className="p-2.5 rounded bg-slate-950 text-sky-300 font-mono text-xs break-all">
                {track1}
              </div>
            </div>
          )}

          {/* Track 2 Output */}
          {track2 && (
            <div className="p-4 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/40">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-800 dark:text-zinc-200">
                    Track 2 (ABA / DE 35)
                  </span>
                  <span className="font-mono text-[10px] text-slate-400">
                    {track2.length} / 40 chars · LRC 0x{track2LrcHex}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleCopy('t2-de35', track2.slice(1, -1).replace('=', 'D'))}
                    className="px-2 py-1 text-[11px] font-medium rounded border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-slate-600 dark:text-zinc-400 hover:border-slate-400"
                    title="Copy ISO 8583 DE 35 equivalent (with D separator, without sentinels)"
                  >
                    {copiedId === 't2-de35' ? 'Copied ✓' : 'DE 35'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy('t2', track2)}
                    className="px-2.5 py-1 text-xs font-medium rounded border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-slate-700 dark:text-zinc-300 hover:border-slate-400"
                  >
                    {copiedId === 't2' ? 'Copied ✓' : 'Copy'}
                  </button>
                </div>
              </div>
              <div className="p-2.5 rounded bg-slate-950 text-emerald-400 font-mono text-xs break-all">
                {track2}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TrackGenerator;
