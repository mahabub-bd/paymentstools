import CryptoJS from 'crypto-js';
import { type FormEvent, useCallback, useMemo, useState } from 'react';
import { calculateKeyKcv } from '../utils/paymentCrypto';

type CvvType = 'CVV' | 'CVV2' | 'CVC' | 'iCAVV';

interface CVVResult {
  pan: string;
  expiry: string;
  serviceCode: string;
  cvk: string;
  kcv: string;
  cvvType: CvvType;
  inputData: string;
  encryptedResult: string;
  decimalized: string;
  cvv: string;
}

const CVV_TYPES: { id: CvvType; label: string; hint: string }[] = [
  { id: 'CVV', label: 'CVV / CVC1', hint: 'Track 2 SC' },
  { id: 'CVV2', label: 'CVV2 / CVC2', hint: 'SC 000' },
  { id: 'CVC', label: 'CVC (4d)', hint: '4-digit' },
  { id: 'iCAVV', label: 'iCVV / iCAVV', hint: 'EMV SC 999' },
];

const CvvCalculator = ({ className = '' }: { className?: string }) => {
  const [pan, setPan] = useState('');
  const [expiry, setExpiry] = useState('');
  const [serviceCode, setServiceCode] = useState('');
  const [cvk, setCvk] = useState('');
  const [cvvType, setCvvType] = useState<CvvType>('CVV');
  const [result, setResult] = useState<CVVResult | null>(null);
  const [error, setError] = useState('');
  const [showDetails, setShowDetails] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const cleanCvk = useMemo(() => cvk.replace(/\s/g, '').toUpperCase(), [cvk]);
  const cvkKcv = useMemo(() => {
    if (!/^[0-9A-F]+$/.test(cleanCvk) || (cleanCvk.length !== 16 && cleanCvk.length !== 32)) return null;
    try {
      return calculateKeyKcv(cleanCvk, 'TDES').kcv6;
    } catch {
      return null;
    }
  }, [cleanCvk]);

  const copyText = useCallback(async (key: string, val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((p) => (p === key ? null : p)), 1300);
    } catch {
      // Clipboard unavailable
    }
  }, []);

  const runCalc = useCallback(
    (pIn = pan, expIn = expiry, scIn = serviceCode, cvkIn = cvk, typeIn = cvvType) => {
      try {
        setError('');
        const cleanPan = pIn.replace(/\s/g, '');
        const cleanExpiry = expIn.replace(/\s/g, '');
        const cleanServiceCode = scIn.replace(/\s/g, '');
        const keyClean = cvkIn.replace(/\s/g, '').toUpperCase();

        if (!cleanPan || cleanPan.length < 13 || cleanPan.length > 19 || !/^\d+$/.test(cleanPan)) {
          throw new Error('PAN must be 13–19 numeric digits');
        }
        if (!cleanExpiry || cleanExpiry.length !== 4 || !/^\d+$/.test(cleanExpiry)) {
          throw new Error('Expiry must be 4 digits (YYMM)');
        }
        if (!cleanServiceCode || cleanServiceCode.length !== 3 || !/^\d+$/.test(cleanServiceCode)) {
          throw new Error('Service Code must be 3 numeric digits');
        }
        if (!keyClean || (keyClean.length !== 32 && keyClean.length !== 16) || !/^[0-9A-F]+$/.test(keyClean)) {
          throw new Error('CVK must be 16 or 32 hex characters');
        }

        const panWithoutCheck = cleanPan.slice(0, -1);
        const maxInputLength = typeIn === 'iCAVV' ? 24 : 32;
        let inputData = panWithoutCheck + cleanExpiry + cleanServiceCode;
        while (inputData.length < maxInputLength) inputData += '0';
        const inputDataBlock = inputData.slice(-maxInputLength);
        const inputDataHex = inputDataBlock
          .split('')
          .map((d) => parseInt(d, 16).toString(16).toUpperCase())
          .join('');

        const inputDataForEncrypt = CryptoJS.enc.Hex.parse(inputDataHex);
        const cvkKey = CryptoJS.enc.Hex.parse(keyClean.padEnd(32, '0'));
        const encrypted = CryptoJS.TripleDES.encrypt(inputDataForEncrypt, cvkKey, {
          mode: CryptoJS.mode.ECB,
          padding: CryptoJS.pad.NoPadding,
        });
        const encryptedResult = encrypted.ciphertext.toString(CryptoJS.enc.Hex).toUpperCase();

        const table: Record<string, string> = {
          '0': '0', '1': '1', '2': '2', '3': '3', '4': '4',
          '5': '5', '6': '6', '7': '7', '8': '8', '9': '9',
          A: '0', B: '1', C: '2', D: '3', E: '4', F: '5',
        };
        const decimalized = encryptedResult
          .split('')
          .map((c) => table[c] || '0')
          .join('');

        const cvvLength = typeIn === 'CVC' ? 4 : 3;
        const cvvDigits = decimalized.substring(0, cvvLength);
        const kcv = calculateKeyKcv(keyClean, 'TDES').kcv6;

        setResult({
          pan: cleanPan,
          expiry: cleanExpiry,
          serviceCode: cleanServiceCode,
          cvk: keyClean,
          kcv,
          cvvType: typeIn,
          inputData: inputDataBlock,
          encryptedResult,
          decimalized,
          cvv: cvvDigits,
        });
      } catch (err) {
        setError((err as Error).message);
        setResult(null);
      }
    },
    [pan, expiry, serviceCode, cvk, cvvType]
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    runCalc();
  };

  const handleLoadExample = useCallback(() => {
    const p = '4929 7400 0000 0003';
    const ex = '2512';
    const sc = '226';
    const k = '01234567 89ABCDEF 01234567 89ABCDEF';
    setPan(p);
    setExpiry(ex);
    setServiceCode(sc);
    setCvk(k);
    setCvvType('CVV');
    setError('');
    runCalc(p, ex, sc, k, 'CVV');
  }, [runCalc]);

  const handleClear = useCallback(() => {
    setPan('');
    setExpiry('');
    setServiceCode('');
    setCvk('');
    setResult(null);
    setError('');
    setShowDetails(false);
  }, []);

  const formatPan = (value: string) =>
    value.replace(/\D/g, '').slice(0, 19).replace(/(.{4})/g, '$1 ').trim();

  const formatCvk = (value: string) =>
    value.replace(/[^0-9a-fA-F]/g, '').toUpperCase().slice(0, 32).replace(/(.{8})/g, '$1 ').trim();

  return (
    <div className={`w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-xs overflow-hidden ${className}`}>
      {/* Compact Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/50">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-zinc-950 flex items-center justify-center font-mono text-xs font-bold shrink-0">
            CVV
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-bold text-slate-900 dark:text-white leading-tight truncate">
              CVV / CVC Calculator
            </h1>
            <p className="text-[11px] font-mono text-slate-500 dark:text-zinc-400 leading-tight truncate">
              Card Verification Value · 3DES ECB · CVK Pair
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-0.5 text-xs">
            {CVV_TYPES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setCvvType(t.id);
                  if (t.id === 'CVV2') setServiceCode('000');
                  else if (t.id === 'iCAVV') setServiceCode('999');
                }}
                className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                  cvvType === t.id
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-zinc-950'
                    : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {t.id}
              </button>
            ))}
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
            className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            Clear
          </button>
        </div>
      </div>

      {/* Compact 12-Col Split Body */}
      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-zinc-800">
        <form onSubmit={handleSubmit} className="lg:col-span-7 p-4 space-y-3">
          {error && (
            <div className="px-3 py-2 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
              <span className="font-bold">!</span>
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-1">
              PAN (13–19 digits)
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={pan}
              onChange={(e) => setPan(formatPan(e.target.value))}
              placeholder="4929 7400 0000 0003"
              className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-mono text-sm tracking-wide text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-1">
                Expiry Date (YYMM)
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={expiry}
                onChange={(e) => setExpiry(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="2512"
                maxLength={4}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-mono text-sm tracking-widest text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-600"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                  Service Code (3d)
                </label>
                <div className="flex gap-1">
                  {['226', '201', '101', '000', '999'].map((sc) => (
                    <button
                      key={sc}
                      type="button"
                      onClick={() => setServiceCode(sc)}
                      className={`px-1.5 py-0.2 rounded font-mono text-[10px] border ${
                        serviceCode === sc
                          ? 'bg-slate-900 dark:bg-white text-white dark:text-zinc-950 border-slate-900 dark:border-white'
                          : 'bg-slate-50 dark:bg-zinc-900 text-slate-500 dark:text-zinc-400 border-slate-200 dark:border-zinc-800'
                      }`}
                    >
                      {sc}
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="text"
                inputMode="numeric"
                value={serviceCode}
                onChange={(e) => setServiceCode(e.target.value.replace(/\D/g, '').slice(0, 3))}
                placeholder="101"
                maxLength={3}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-mono text-sm tracking-widest text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-600"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                CVK (16 or 32 Hex)
              </label>
              {cvkKcv && (
                <button
                  type="button"
                  onClick={() => copyText('kcv', cvkKcv)}
                  className="px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/60"
                >
                  {copiedKey === 'kcv' ? 'KCV Copied ✓' : `KCV: ${cvkKcv}`}
                </button>
              )}
            </div>
            <input
              type="text"
              value={cvk}
              onChange={(e) => setCvk(formatCvk(e.target.value))}
              placeholder="01234567 89ABCDEF 01234567 89ABCDEF"
              className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-mono text-xs tracking-wider text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-600"
            />
          </div>

          <button
            type="submit"
            className="w-full h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold tracking-wide transition-colors"
          >
            Calculate {cvvType}
          </button>
        </form>

        {/* Right: Compact Result Panel */}
        <div className="lg:col-span-5 p-4 bg-slate-50/50 dark:bg-zinc-900/25 flex flex-col justify-between gap-3">
          {result ? (
            <>
              <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                    Computed {result.cvvType}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText('cvv', result.cvv)}
                    className="px-2 py-0.5 rounded text-[11px] font-medium border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-700"
                  >
                    {copiedKey === 'cvv' ? 'Copied ✓' : 'Copy'}
                  </button>
                </div>
                <div className="flex items-baseline justify-between">
                  <div className="font-mono text-3xl font-bold tracking-[0.22em] text-slate-900 dark:text-white">
                    {result.cvv}
                  </div>
                  <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                    KCV {result.kcv}
                  </span>
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 divide-y divide-slate-100 dark:divide-zinc-800/80 text-xs">
                <div className="px-3 py-2 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500 dark:text-zinc-400 shrink-0">Input Block</span>
                  <span className="font-mono text-[11px] text-slate-700 dark:text-zinc-300 truncate">{result.inputData}</span>
                </div>
                <div className="px-3 py-2 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500 dark:text-zinc-400 shrink-0">Encrypted</span>
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400 truncate">
                      {result.encryptedResult}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyText('enc', result.encryptedResult)}
                      className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400 shrink-0"
                    >
                      {copiedKey === 'enc' ? '✓' : 'Copy'}
                    </button>
                  </div>
                </div>
                <div className="px-3 py-2 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500 dark:text-zinc-400 shrink-0">Decimalized</span>
                  <span className="font-mono text-[11px] text-slate-700 dark:text-zinc-300 truncate">{result.decimalized}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowDetails((v) => !v)}
                className="w-full py-1.5 px-3 rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-slate-100 dark:hover:bg-zinc-800 text-[11px] font-medium text-slate-600 dark:text-zinc-400 flex items-center justify-between"
              >
                <span>Step-by-Step Trace</span>
                <span className="font-mono text-[10px]">{showDetails ? '▲ Hide' : '▼ Show'}</span>
              </button>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8 px-4 rounded-lg border border-dashed border-slate-200 dark:border-zinc-800">
              <div className="font-mono text-2xl font-bold tracking-[0.25em] text-slate-300 dark:text-zinc-700 mb-2">
                •••
              </div>
              <p className="text-xs font-medium text-slate-600 dark:text-zinc-400">
                Enter PAN, Expiry, Service Code &amp; CVK
              </p>
              <p className="text-[11px] text-slate-400 dark:text-zinc-500 mt-1">
                Or click{' '}
                <button type="button" onClick={handleLoadExample} className="underline text-blue-600 dark:text-blue-400 font-medium">
                  Example
                </button>{' '}
                to run a test vector.
              </p>
            </div>
          )}
        </div>
      </div>

      {result && showDetails && (
        <div className="px-4 py-3 border-t border-slate-200 dark:border-zinc-800 bg-slate-950 text-slate-300 font-mono text-[11px] grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <div className="text-cyan-400 font-semibold mb-1">1. Input Data Block</div>
            <div className="text-slate-400 break-all">
              PAN: <span className="text-blue-300">{result.pan.slice(0, -1)}</span> · Exp: <span className="text-amber-300">{result.expiry}</span> · SC: <span className="text-emerald-300">{result.serviceCode}</span>
              <br />
              Block: <span className="text-white">{result.inputData}</span>
            </div>
          </div>
          <div>
            <div className="text-cyan-400 font-semibold mb-1">2. 3DES ECB (CVK)</div>
            <div className="text-slate-400 break-all">
              CVK ({result.kcv}): <span className="text-slate-200">{result.cvk}</span>
              <br />
              Out: <span className="text-emerald-400">{result.encryptedResult}</span>
            </div>
          </div>
          <div>
            <div className="text-cyan-400 font-semibold mb-1">3. Decimalize &amp; Extract</div>
            <div className="text-slate-400 break-all">
              Dec: <span className="text-slate-200">{result.decimalized}</span>
              <br />
              {result.cvvType}: <span className="text-white font-bold">{result.cvv}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CvvCalculator;
