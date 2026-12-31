import CryptoJS from 'crypto-js';
import { type FormEvent, useCallback, useMemo, useState } from 'react';
import { calculateKeyKcv } from '../utils/paymentCrypto';

type Mode = 'generate' | 'verify';

interface VisaPVVResult {
  pan: string;
  panRight11: string;
  pinLeft4: string;
  pinLength: number;
  pvk: string;
  keyTypeLabel: string;
  kcv: string;
  pvki: string;
  tsp: string;
  encryptedResult: string;
  pass1Digits: string;
  pass2Digits: string;
  usedPass2: boolean;
  /** Indices (0..15) in encryptedResult that produced the 4 PVV digits, and which pass selected them */
  selectedNibbles: { index: number; pass: 1 | 2; digit: string }[];
  pvv: string;
  expectedPvv?: string;
  verified?: boolean;
}

interface TestKeyPreset {
  id: string;
  label: string;
  tag: string;
  key: string;
}

const TEST_KEY_PRESETS: TestKeyPreset[] = [
  { id: 'visa-advt', label: 'Visa ADVT', tag: '2K', key: '15EA4CA20131C2FD15EA4CA20131C2FD' },
  { id: 'mc-auth', label: 'MC Auth', tag: '2K', key: '9E15204313F7318ACB79B90BD986AD29' },
  { id: 'mc-mac', label: 'MC MAC', tag: '2K', key: '4664942FE615FB02E5D57F292AA2B3B6' },
  { id: 'mc-data', label: 'MC Data', tag: '2K', key: 'CE293B8CC12A977379EF256D76109492' },
];

function checkLuhn(digits: string): boolean {
  if (!/^\d{12,19}$/.test(digits)) return false;
  let sum = 0;
  let dbl = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = parseInt(digits[i], 10);
    if (dbl) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    dbl = !dbl;
  }
  return sum % 10 === 0;
}

function computeVisaPvv(
  panInput: string,
  pinInput: string,
  pvkInput: string,
  pvkiInput: string,
  verifyTarget?: string
): VisaPVVResult {
  const cleanPan = panInput.replace(/\s/g, '');
  const cleanPin = pinInput.replace(/\s/g, '');
  const cleanPvk = pvkInput.replace(/\s/g, '').toUpperCase();
  const cleanPvkIndex = pvkiInput.replace(/\s/g, '');

  if (!cleanPan || cleanPan.length < 12 || cleanPan.length > 19 || !/^\d+$/.test(cleanPan)) {
    throw new Error('PAN must be 12–19 numeric digits');
  }
  if (!cleanPin || cleanPin.length < 4 || cleanPin.length > 12 || !/^\d+$/.test(cleanPin)) {
    throw new Error('PIN must be 4–12 numeric digits');
  }
  if (!cleanPvk || ![16, 32, 48].includes(cleanPvk.length) || !/^[0-9A-F]+$/.test(cleanPvk)) {
    throw new Error('PVK must be 16, 32, or 48 hex characters (32 for standard 2-key 3DES)');
  }
  if (!cleanPvkIndex || (cleanPvkIndex.length !== 1 && cleanPvkIndex.length !== 6) || !/^\d+$/.test(cleanPvkIndex)) {
    throw new Error('PVKI must be 1 digit (0–6) or a 6-digit PVK index');
  }

  let cleanExpected: string | undefined;
  if (verifyTarget !== undefined) {
    cleanExpected = verifyTarget.replace(/\s/g, '');
    if (!/^\d{4}$/.test(cleanExpected)) {
      throw new Error('Expected PVV must be exactly 4 digits');
    }
  }

  // Step 1: TSP = 11 rightmost PAN digits (excluding check digit) + PVKI (1 digit) + leftmost 4 PIN digits
  const panRight11 = cleanPan.slice(0, -1).slice(-11).padStart(11, '0');
  const pvki = cleanPvkIndex.slice(-1);
  const pinLeft4 = cleanPin.slice(0, 4);
  const tspHex = panRight11 + pvki + pinLeft4;

  // Step 2: DES / 3DES ECB (NoPadding)
  const tspWords = CryptoJS.enc.Hex.parse(tspHex);
  let encryptedResult: string;
  let keyTypeLabel: string;

  if (cleanPvk.length === 16) {
    keyTypeLabel = 'Single DES (64-bit)';
    const k1 = CryptoJS.enc.Hex.parse(cleanPvk);
    encryptedResult = CryptoJS.DES.encrypt(tspWords, k1, {
      mode: CryptoJS.mode.ECB,
      padding: CryptoJS.pad.NoPadding,
    })
      .ciphertext.toString(CryptoJS.enc.Hex)
      .toUpperCase();
  } else {
    keyTypeLabel = cleanPvk.length === 32 ? '2-Key 3DES (128-bit)' : '3-Key 3DES (192-bit)';
    const k1 = CryptoJS.enc.Hex.parse(cleanPvk.substring(0, 16));
    const k2 = CryptoJS.enc.Hex.parse(cleanPvk.substring(16, 32));
    const k3 = cleanPvk.length === 48 ? CryptoJS.enc.Hex.parse(cleanPvk.substring(32, 48)) : k1;

    const e1 = CryptoJS.DES.encrypt(tspWords, k1, { mode: CryptoJS.mode.ECB, padding: CryptoJS.pad.NoPadding });
    const d2 = CryptoJS.DES.decrypt(e1, k2, { mode: CryptoJS.mode.ECB, padding: CryptoJS.pad.NoPadding });
    const e3 = CryptoJS.DES.encrypt(d2, k3, { mode: CryptoJS.mode.ECB, padding: CryptoJS.pad.NoPadding });
    encryptedResult = e3.ciphertext.toString(CryptoJS.enc.Hex).toUpperCase();
  }

  // Step 3: Two-pass Visa PVV decimalization
  const pass1Digits = encryptedResult.replace(/[^0-9]/g, '');
  const pass2Digits = encryptedResult
    .replace(/[^A-F]/g, '')
    .split('')
    .map((ch) => String(parseInt(ch, 16) - 10))
    .join('');

  const selectedNibbles: { index: number; pass: 1 | 2; digit: string }[] = [];
  for (let i = 0; i < encryptedResult.length && selectedNibbles.length < 4; i++) {
    const ch = encryptedResult[i];
    if (ch >= '0' && ch <= '9') {
      selectedNibbles.push({ index: i, pass: 1, digit: ch });
    }
  }
  if (selectedNibbles.length < 4) {
    for (let i = 0; i < encryptedResult.length && selectedNibbles.length < 4; i++) {
      const ch = encryptedResult[i];
      if (ch >= 'A' && ch <= 'F') {
        selectedNibbles.push({ index: i, pass: 2, digit: String(parseInt(ch, 16) - 10) });
      }
    }
  }

  const usedPass2 = pass1Digits.length < 4;
  const pvv = (pass1Digits + pass2Digits).substring(0, 4);
  const kcv = calculateKeyKcv(cleanPvk, 'TDES').kcv6;

  return {
    pan: cleanPan,
    panRight11,
    pinLeft4,
    pinLength: cleanPin.length,
    pvk: cleanPvk,
    keyTypeLabel,
    kcv,
    pvki,
    tsp: tspHex,
    encryptedResult,
    pass1Digits,
    pass2Digits,
    usedPass2,
    selectedNibbles,
    pvv,
    expectedPvv: cleanExpected,
    verified: cleanExpected !== undefined ? pvv === cleanExpected : undefined,
  };
}

const VisaPVV = ({ className = '' }: { className?: string }) => {
  const [mode, setMode] = useState<Mode>('generate');
  const [pan, setPan] = useState('');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(true);
  const [pvk, setPvk] = useState('');
  const [pvkIndex, setPvkIndex] = useState('1');
  const [expectedPvv, setExpectedPvv] = useState('');
  const [result, setResult] = useState<VisaPVVResult | null>(null);
  const [error, setError] = useState('');
  const [showTrace, setShowTrace] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const cleanPan = useMemo(() => pan.replace(/\s/g, ''), [pan]);
  const cleanPin = useMemo(() => pin.replace(/\s/g, ''), [pin]);
  const cleanPvk = useMemo(() => pvk.replace(/\s/g, '').toUpperCase(), [pvk]);
  const cleanPvki = useMemo(() => pvkIndex.replace(/\s/g, ''), [pvkIndex]);

  const panValid = /^\d{12,19}$/.test(cleanPan);
  const panLuhnOk = panValid && checkLuhn(cleanPan);
  const pinValid = /^\d{4,12}$/.test(cleanPin);
  const pvkiValid = /^(\d|\d{6})$/.test(cleanPvki);
  const pvkValid = /^[0-9A-F]+$/.test(cleanPvk) && [16, 32, 48].includes(cleanPvk.length);

  const pvkMeta = useMemo(() => {
    if (!pvkValid) return null;
    try {
      const kcv = calculateKeyKcv(cleanPvk, 'TDES').kcv6;
      const type = cleanPvk.length === 16 ? 'DES' : cleanPvk.length === 32 ? '2K-3DES' : '3K-3DES';
      return { kcv, type };
    } catch {
      return null;
    }
  }, [cleanPvk, pvkValid]);

  const handleCopy = useCallback(async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(key);
      setTimeout(() => setCopiedField((prev) => (prev === key ? null : prev)), 1300);
    } catch {
      // Clipboard unavailable
    }
  }, []);

  const runCalculation = useCallback(
    (
      nextPan = pan,
      nextPin = pin,
      nextPvk = pvk,
      nextPvki = pvkIndex,
      nextMode = mode,
      nextExpected = expectedPvv
    ) => {
      try {
        setError('');
        const computed = computeVisaPvv(
          nextPan,
          nextPin,
          nextPvk,
          nextPvki,
          nextMode === 'verify' ? nextExpected : undefined
        );
        setResult(computed);
      } catch (err) {
        setError((err as Error).message);
        setResult(null);
      }
    },
    [pan, pin, pvk, pvkIndex, mode, expectedPvv]
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    runCalculation();
  };

  const handleLoadExample = useCallback(() => {
    const exPan = '4801 7735 4839 0223';
    const exPin = '2026';
    const exPvk = '15EA4CA2 0131C2FD 15EA4CA2 0131C2FD';
    const exPvki = '1';
    const exExpected = '2460';
    setPan(exPan);
    setPin(exPin);
    setPvk(exPvk);
    setPvkIndex(exPvki);
    setExpectedPvv(exExpected);
    setError('');
    runCalculation(exPan, exPin, exPvk, exPvki, mode, exExpected);
  }, [mode, runCalculation]);

  const handleClear = useCallback(() => {
    setPan('');
    setPin('');
    setPvk('');
    setPvkIndex('1');
    setExpectedPvv('');
    setResult(null);
    setError('');
    setShowTrace(false);
  }, []);

  const formatPan = (value: string) =>
    value
      .replace(/\D/g, '')
      .slice(0, 19)
      .replace(/(.{4})/g, '$1 ')
      .trim();

  const formatPvk = (value: string) =>
    value
      .replace(/[^0-9a-fA-F]/g, '')
      .toUpperCase()
      .slice(0, 48)
      .replace(/(.{8})/g, '$1 ')
      .trim();

  const selectedMap = useMemo(() => {
    const map = new Map<number, 1 | 2>();
    result?.selectedNibbles.forEach((n) => map.set(n.index, n.pass));
    return map;
  }, [result]);

  return (
    <div className={`w-full space-y-4 ${className}`}>
      <div className="w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-xs overflow-hidden">
      {/* Compact Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/50">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-zinc-950 flex items-center justify-center font-mono text-xs font-bold shrink-0">
            PVV
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-bold text-slate-900 dark:text-white leading-tight truncate">
              Visa PVV Calculator
            </h1>
            <p className="text-[11px] font-mono text-slate-500 dark:text-zinc-400 leading-tight truncate">
              ISO 9564 · 3DES ECB · Two-Pass Decimalization
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Segmented Mode Switch */}
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => {
                setMode('generate');
                setError('');
              }}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                mode === 'generate'
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-zinc-950'
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Generate
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('verify');
                setError('');
              }}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                mode === 'verify'
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-zinc-950'
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Verify
            </button>
          </div>

          <button
            type="button"
            onClick={handleLoadExample}
            className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
          >
            Example
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
          >
            Clear
          </button>
        </div>
      </div>

      {/* Main Compact Split Body */}
      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-zinc-800">
        {/* Left: Compact Input Form */}
        <form onSubmit={handleSubmit} className="lg:col-span-7 p-4 space-y-3">
          {error && (
            <div className="px-3 py-2 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
              <span className="font-bold">!</span>
              <span>{error}</span>
            </div>
          )}

          {/* Row 1: PAN */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                PAN (12–19 digits)
              </label>
              <div className="flex items-center gap-1.5 text-[11px] font-mono">
                {cleanPan.length > 0 && (
                  <span
                    className={
                      panValid
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-amber-600 dark:text-amber-400'
                    }
                  >
                    {cleanPan.length}d{panValid ? (panLuhnOk ? ' · Luhn ✓' : ' · non-Luhn') : ''}
                  </span>
                )}
              </div>
            </div>
            <div className="relative">
              <input
                type="text"
                inputMode="numeric"
                value={pan}
                onChange={(e) => setPan(formatPan(e.target.value))}
                placeholder="4801 7735 4839 0223"
                className="w-full h-9 px-3 pr-8 rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-mono text-sm tracking-wide text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
              />
              {panValid && (
                <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-emerald-600 dark:text-emerald-400 text-xs font-bold">
                  ✓
                </span>
              )}
            </div>
          </div>

          {/* Row 2: PIN + PVKI (+ Expected PVV in Verify mode) */}
          <div className={`grid gap-3 ${mode === 'verify' ? 'grid-cols-1 sm:grid-cols-12' : 'grid-cols-1 sm:grid-cols-12'}`}>
            {/* PIN */}
            <div className={mode === 'verify' ? 'sm:col-span-5' : 'sm:col-span-6'}>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                  PIN (4–12d)
                </label>
                {cleanPin.length > 0 && (
                  <span
                    className={`text-[11px] font-mono ${
                      pinValid ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {cleanPin.length}d {pinValid ? '✓' : ''}
                  </span>
                )}
              </div>
              <div className="relative">
                <input
                  type={showPin ? 'text' : 'password'}
                  inputMode="numeric"
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 12))}
                  placeholder="2026"
                  className="w-full h-9 px-3 pr-12 rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-mono text-sm tracking-widest text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPin((s) => !s)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 px-1.5 py-0.5 text-[10px] font-medium rounded text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800"
                >
                  {showPin ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            {/* PVKI */}
            <div className={mode === 'verify' ? 'sm:col-span-4' : 'sm:col-span-6'}>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                  PVKI (0–6)
                </label>
                {pvkiValid && (
                  <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
                    #{cleanPvki.slice(-1)} ✓
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  inputMode="numeric"
                  value={pvkIndex}
                  onChange={(e) => setPvkIndex(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="1"
                  className="w-16 h-9 px-2.5 text-center rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-mono text-sm text-slate-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 shrink-0"
                />
                <div className="flex flex-1 gap-0.5">
                  {['0', '1', '2', '3', '4', '5', '6'].map((d) => {
                    const active = cleanPvki === d;
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setPvkIndex(d)}
                        className={`flex-1 h-9 rounded-md font-mono text-xs font-semibold transition-colors border ${
                          active
                            ? 'bg-slate-900 dark:bg-white text-white dark:text-zinc-950 border-slate-900 dark:border-white'
                            : 'bg-slate-50 dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 border-slate-200 dark:border-zinc-800 hover:border-slate-400 dark:hover:border-zinc-600'
                        }`}
                      >
                        {d}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Expected PVV (Verify Mode) */}
            {mode === 'verify' && (
              <div className="sm:col-span-3">
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                    Expected PVV
                  </label>
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  value={expectedPvv}
                  onChange={(e) => setExpectedPvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="2460"
                  maxLength={4}
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-mono text-sm tracking-widest text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                />
              </div>
            )}
          </div>

          {/* Row 3: PVK + Inline KCV + Quick Presets */}
          <div>
            <div className="flex items-center justify-between mb-1 gap-2">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                PVK (16 / 32 / 48 Hex)
              </label>
              <div className="flex items-center gap-1.5">
                {pvkMeta ? (
                  <>
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300">
                      {pvkMeta.type}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy('kcv', pvkMeta.kcv)}
                      title="Copy KCV"
                      className="px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors"
                    >
                      {copiedField === 'kcv' ? 'KCV Copied ✓' : `KCV: ${pvkMeta.kcv}`}
                    </button>
                  </>
                ) : cleanPvk.length > 0 ? (
                  <span className="text-[11px] font-mono text-amber-600 dark:text-amber-400">
                    {cleanPvk.length} hex
                  </span>
                ) : null}
              </div>
            </div>

            <input
              type="text"
              value={pvk}
              onChange={(e) => setPvk(formatPvk(e.target.value))}
              placeholder="15EA4CA2 0131C2FD 15EA4CA2 0131C2FD"
              className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-mono text-xs tracking-wider text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
            />

            {/* Compact Test Key Chips */}
            <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
              <span className="text-[10px] font-medium text-slate-400 dark:text-zinc-500 uppercase tracking-wider">
                Test keys:
              </span>
              {TEST_KEY_PRESETS.map((preset) => {
                const active = cleanPvk === preset.key;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setPvk(formatPvk(preset.key))}
                    className={`px-2 py-0.5 rounded text-[11px] font-medium border transition-colors ${
                      active
                        ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-300 dark:border-blue-800 text-blue-700 dark:text-blue-300'
                        : 'bg-slate-50 dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-400 hover:border-slate-300 dark:hover:border-zinc-700'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Primary Submit CTA */}
          <div className="pt-1">
            <button
              type="submit"
              className="w-full h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-xs font-semibold tracking-wide transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            >
              {mode === 'verify' ? 'Verify PVV' : 'Calculate PVV'}
            </button>
          </div>
        </form>

        {/* Right: Compact Result & Nibble Breakdown */}
        <div className="lg:col-span-5 p-4 bg-slate-50/50 dark:bg-zinc-900/25 flex flex-col justify-between gap-3">
          {result ? (
            <>
              {/* Hero PVV Banner */}
              <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                    Computed PVV
                  </span>
                  <div className="flex items-center gap-1.5">
                    {result.verified !== undefined && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          result.verified
                            ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400'
                            : 'bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-400'
                        }`}
                      >
                        {result.verified ? 'Match ✓' : 'Mismatch ✕'}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => handleCopy('pvv', result.pvv)}
                      className="px-2 py-0.5 rounded text-[11px] font-medium border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-700 transition-colors"
                    >
                      {copiedField === 'pvv' ? 'Copied ✓' : 'Copy'}
                    </button>
                  </div>
                </div>

                <div className="flex items-baseline justify-between gap-2">
                  <div className="font-mono text-3xl font-bold tracking-[0.22em] text-slate-900 dark:text-white">
                    {result.pvv}
                  </div>
                  <div className="text-right font-mono text-[11px] text-slate-500 dark:text-zinc-400">
                    <div>KCV {result.kcv}</div>
                    <div className="text-[10px]">{result.keyTypeLabel}</div>
                  </div>
                </div>
              </div>

              {/* Compact Key-Value Table */}
              <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 divide-y divide-slate-100 dark:divide-zinc-800/80 text-xs">
                {/* TSP segmented */}
                <div className="px-3 py-2 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500 dark:text-zinc-400 shrink-0">TSP (64-bit)</span>
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-mono text-xs truncate">
                      <span className="text-blue-600 dark:text-blue-400" title="11 rightmost PAN digits (excl. check digit)">
                        {result.panRight11}
                      </span>
                      <span className="text-amber-600 dark:text-amber-400 font-bold" title="PVKI">
                        {result.pvki}
                      </span>
                      <span className="text-emerald-600 dark:text-emerald-400 font-semibold" title="Leftmost 4 PIN digits">
                        {showPin ? result.pinLeft4 : '••••'}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy('tsp', result.tsp)}
                      className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white shrink-0"
                    >
                      {copiedField === 'tsp' ? '✓' : 'Copy'}
                    </button>
                  </div>
                </div>

                {/* Encrypted Block with Nibble Highlighting */}
                <div className="px-3 py-2">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[11px] text-slate-500 dark:text-zinc-400">3DES Ciphertext</span>
                    <button
                      type="button"
                      onClick={() => handleCopy('enc', result.encryptedResult)}
                      className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white"
                    >
                      {copiedField === 'enc' ? 'Copied ✓' : 'Copy'}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-0.5 font-mono text-xs">
                    {result.encryptedResult.split('').map((ch, idx) => {
                      const pass = selectedMap.get(idx);
                      return (
                        <span
                          key={idx}
                          className={`w-5 h-5 rounded inline-flex items-center justify-center font-semibold ${
                            pass === 1
                              ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-400/50'
                              : pass === 2
                                ? 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 ring-1 ring-amber-400/50'
                                : 'bg-slate-100 dark:bg-zinc-800/70 text-slate-500 dark:text-zinc-500'
                          }`}
                        >
                          {ch}
                        </span>
                      );
                    })}
                  </div>
                </div>

                {/* Pass 1 / Pass 2 compact line */}
                <div className="px-3 py-2 flex items-center justify-between gap-2 font-mono text-[11px]">
                  <span className="text-slate-500 dark:text-zinc-400 font-sans">Decimalization</span>
                  <div className="flex items-center gap-2 truncate">
                    <span className="text-emerald-600 dark:text-emerald-400">
                      P1: {result.pass1Digits || '—'}
                    </span>
                    <span className="text-slate-300 dark:text-zinc-700">|</span>
                    <span className={result.usedPass2 ? 'text-amber-600 dark:text-amber-400 font-semibold' : 'text-slate-400 dark:text-zinc-500'}>
                      P2: {result.usedPass2 ? result.pass2Digits : 'unused'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Collapsible Trace Toggle */}
              <button
                type="button"
                onClick={() => setShowTrace((v) => !v)}
                className="w-full py-1.5 px-3 rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-slate-100 dark:hover:bg-zinc-800 text-[11px] font-medium text-slate-600 dark:text-zinc-400 flex items-center justify-between transition-colors"
              >
                <span>Step-by-Step Calculation Trace</span>
                <span className="font-mono text-[10px]">{showTrace ? '▲ Hide' : '▼ Show'}</span>
              </button>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8 px-4 rounded-lg border border-dashed border-slate-200 dark:border-zinc-800">
              <div className="font-mono text-2xl font-bold tracking-[0.25em] text-slate-300 dark:text-zinc-700 mb-2">
                ••••
              </div>
              <p className="text-xs font-medium text-slate-600 dark:text-zinc-400">
                Enter PAN, PIN, PVKI &amp; PVK to compute PVV
              </p>
              <p className="text-[11px] text-slate-400 dark:text-zinc-500 mt-1">
                Or click <button type="button" onClick={handleLoadExample} className="underline text-blue-600 dark:text-blue-400 font-medium">Example</button> to run the verified Visa test vector.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Compact Collapsible Trace Drawer */}
      {result && showTrace && (
        <div className="px-4 py-3 border-t border-slate-200 dark:border-zinc-800 bg-slate-950 text-slate-300 font-mono text-[11px] grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <div className="text-cyan-400 font-semibold mb-1">1. Build 64-bit TSP</div>
            <div className="text-slate-400 leading-relaxed">
              PAN[-12..-2]: <span className="text-blue-300">{result.panRight11}</span>
              <br />
              PVKI: <span className="text-amber-300">{result.pvki}</span> · PIN[0..3]:{' '}
              <span className="text-emerald-300">{showPin ? result.pinLeft4 : '••••'}</span>
              <br />
              TSP: <span className="text-white">{result.tsp}</span>
            </div>
          </div>

          <div>
            <div className="text-cyan-400 font-semibold mb-1">2. {result.keyTypeLabel} ECB</div>
            <div className="text-slate-400 leading-relaxed break-all">
              PVK ({result.kcv}): <span className="text-slate-200">{result.pvk}</span>
              <br />
              Out: <span className="text-emerald-400 font-semibold">{result.encryptedResult}</span>
            </div>
          </div>

          <div>
            <div className="text-cyan-400 font-semibold mb-1">3. Two-Pass Decimalization</div>
            <div className="text-slate-400 leading-relaxed">
              Pass 1 (0–9): <span className="text-emerald-400">{result.pass1Digits || 'none'}</span>
              <br />
              Pass 2 (A–F − 10):{' '}
              <span className="text-amber-300">{result.usedPass2 ? result.pass2Digits : 'not required'}</span>
              <br />
              PVV: <span className="text-white font-bold">{result.pvv}</span>
            </div>
          </div>
        </div>
      )}
      </div>

      {/* Compact Theoretical & Engineering Reference */}
      <div className="w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl overflow-hidden">
        <div className="px-4 py-2.5 border-b border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/50 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-zinc-200">
            Visa PVV Theory &amp; Reference
          </h2>
          <span className="text-[11px] font-mono text-slate-500 dark:text-zinc-400">
            Visa Payment Technology · ISO 9564-1 · Track 2 Discretionary Data
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-zinc-800 text-xs">
          {/* Column 1: Concept & 64-Bit TSP Layout */}
          <div className="p-4 space-y-2.5">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white">
              1. What is PVV &amp; 64-Bit TSP Format
            </h3>
            <p className="text-slate-600 dark:text-zinc-400 leading-relaxed">
              The <span className="font-semibold text-slate-800 dark:text-zinc-200">PIN Verification Value (PVV)</span> is a
              4-digit cryptographic value stored on the card&apos;s Track 2 discretionary data or issuer host database.
              During online authorization, the HSM recomputes the PVV from the incoming PIN block and compares it—so
              cleartext PINs are never stored and customers can change PINs without changing PAN or PVK.
            </p>
            <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/70 p-2.5 font-mono text-[11px]">
              <div className="text-[10px] uppercase tracking-wider text-slate-400 dark:text-zinc-500 mb-1.5 font-sans font-semibold">
                TSP = 16 Hex Nibbles (8 Bytes / 64 Bits)
              </div>
              <div className="grid grid-cols-[11fr_1fr_4fr] gap-1 text-center text-[10px]">
                <div className="py-1 px-1 rounded bg-blue-100 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 font-semibold border border-blue-200 dark:border-blue-900 truncate">
                  11 PAN digits (excl. Luhn)
                </div>
                <div className="py-1 px-1 rounded bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300 font-bold border border-amber-200 dark:border-amber-900">
                  I
                </div>
                <div className="py-1 px-1 rounded bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 font-semibold border border-emerald-200 dark:border-emerald-900 truncate">
                  4 PIN
                </div>
              </div>
              <div className="flex justify-between text-[10px] text-slate-500 dark:text-zinc-400 mt-1.5">
                <span>Nibbles 1–11 (44b)</span>
                <span>PVKI (4b)</span>
                <span>Left 4 PIN (16b)</span>
              </div>
            </div>
          </div>

          {/* Column 2: Encryption, Two-Pass Decimalization & PVKI */}
          <div className="p-4 space-y-2.5">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white">
              2. 3DES Encryption &amp; Two-Pass Rule
            </h3>
            <ol className="space-y-1.5 text-slate-600 dark:text-zinc-400 leading-relaxed list-decimal list-inside">
              <li>
                Encrypt the 64-bit TSP in <span className="font-mono text-slate-800 dark:text-zinc-200">ECB</span> mode
                using the double-length <span className="font-mono text-slate-800 dark:text-zinc-200">PVK (K1‖K2)</span>{' '}
                via <span className="font-mono text-slate-800 dark:text-zinc-200">E(K1) → D(K2) → E(K1)</span>.
              </li>
              <li>
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">Pass 1:</span> Scan the 16 output
                hex nibbles left-to-right and collect decimal digits (<span className="font-mono">0–9</span>). Stop once
                4 digits are found.
              </li>
              <li>
                <span className="font-semibold text-amber-700 dark:text-amber-400">Pass 2:</span> Only if Pass 1 finds
                fewer than 4 digits, scan hex letters (<span className="font-mono">A–F</span>) left-to-right and
                subtract 10 (<span className="font-mono">A→0, B→1, C→2, D→3, E→4, F→5</span>) until 4 digits are complete.
              </li>
            </ol>
            <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/70 px-2.5 py-2 text-[11px] text-slate-600 dark:text-zinc-400">
              <span className="font-semibold text-slate-800 dark:text-zinc-200">PVKI (0–6):</span> Identifies which PVK
              version generated the PVV for seamless key rotation. <span className="font-mono">PVKI = 0</span> indicates
              no PVV verification on the card (host fallback or PIN not supported).
            </div>
          </div>

          {/* Column 3: HSM Commands & Visa PVV vs IBM 3624 */}
          <div className="p-4 space-y-2.5">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white">
              3. HSM Commands &amp; PVV vs IBM 3624
            </h3>
            <div className="grid grid-cols-2 gap-1.5 font-mono text-[11px]">
              <div className="px-2 py-1.5 rounded bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800">
                <span className="text-blue-600 dark:text-blue-400 font-bold">DG</span>{' '}
                <span className="text-slate-600 dark:text-zinc-400 font-sans">Generate PVV</span>
              </div>
              <div className="px-2 py-1.5 rounded bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800">
                <span className="text-blue-600 dark:text-blue-400 font-bold">DC</span>{' '}
                <span className="text-slate-600 dark:text-zinc-400 font-sans">Verify ZPK PIN</span>
              </div>
              <div className="px-2 py-1.5 rounded bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800">
                <span className="text-blue-600 dark:text-blue-400 font-bold">EA</span>{' '}
                <span className="text-slate-600 dark:text-zinc-400 font-sans">Verify TPK PIN</span>
              </div>
              <div className="px-2 py-1.5 rounded bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800">
                <span className="text-blue-600 dark:text-blue-400 font-bold">CU</span>{' '}
                <span className="text-slate-600 dark:text-zinc-400 font-sans">PVV from LMK PIN</span>
              </div>
            </div>

            <table className="w-full text-[11px] border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-zinc-800 text-slate-500 dark:text-zinc-400">
                  <th className="text-left py-1 font-semibold">Aspect</th>
                  <th className="text-left py-1 font-semibold">Visa PVV</th>
                  <th className="text-left py-1 font-semibold">IBM 3624</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/70 text-slate-600 dark:text-zinc-400">
                <tr>
                  <td className="py-1 font-medium text-slate-700 dark:text-zinc-300">Output</td>
                  <td className="py-1 font-mono">4-digit PVV</td>
                  <td className="py-1 font-mono">4–12d Offset</td>
                </tr>
                <tr>
                  <td className="py-1 font-medium text-slate-700 dark:text-zinc-300">Decimalization</td>
                  <td className="py-1">Fixed 2-pass</td>
                  <td className="py-1">Custom 16-char table</td>
                </tr>
                <tr>
                  <td className="py-1 font-medium text-slate-700 dark:text-zinc-300">Key Rotation</td>
                  <td className="py-1">Built-in PVKI (1–6)</td>
                  <td className="py-1">Host-managed</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VisaPVV;
