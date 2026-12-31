import CryptoJS from 'crypto-js';
import { type FormEvent, useCallback, useMemo, useState } from 'react';
import { calculateKeyKcv } from '../utils/paymentCrypto';

interface PinExtractResult {
  pan: string;
  encryptedPinBlock: string;
  pik: string;
  kcv: string;
  xorResult: string;
  pin: string;
  pinLength: number;
  pinBlock: string;
  panBlock: string;
  format: string;
}

const PinFromPinBlock = ({ className = '' }: { className?: string }) => {
  const [pan, setPan] = useState('');
  const [encryptedPinBlock, setEncryptedPinBlock] = useState('');
  const [pik, setPik] = useState('');
  const [result, setResult] = useState<PinExtractResult | null>(null);
  const [error, setError] = useState('');
  const [showDetails, setShowDetails] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const cleanPik = useMemo(() => pik.replace(/\s/g, '').toUpperCase(), [pik]);
  const pikKcv = useMemo(() => {
    if (!/^[0-9A-F]{32}$/.test(cleanPik)) return null;
    try {
      return calculateKeyKcv(cleanPik, 'TDES').kcv6;
    } catch {
      return null;
    }
  }, [cleanPik]);

  const copyText = useCallback(async (key: string, val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((p) => (p === key ? null : p)), 1300);
    } catch {
      // Clipboard unavailable
    }
  }, []);

  const runDecrypt = useCallback(
    (panIn = pan, encIn = encryptedPinBlock, pikIn = pik) => {
      try {
        setError('');
        const cleanPan = panIn.replace(/\s/g, '');
        const cleanEncrypted = encIn.replace(/\s/g, '').toUpperCase();
        const keyHex = pikIn.replace(/\s/g, '').toUpperCase();

        if (!cleanPan || cleanPan.length < 13 || !/^\d+$/.test(cleanPan)) {
          throw new Error('PAN must be at least 13 numeric digits');
        }
        if (!/^[0-9A-F]{16}$/.test(cleanEncrypted)) {
          throw new Error('Encrypted PIN Block must be 16 hex characters');
        }
        if (!/^[0-9A-F]{32}$/.test(keyHex)) {
          throw new Error('PIK / ZPK must be 32 hex characters (2-key 3DES)');
        }

        const encrypted = CryptoJS.enc.Hex.parse(cleanEncrypted);
        const key = CryptoJS.enc.Hex.parse(keyHex);
        const decrypted = CryptoJS.TripleDES.decrypt(
          { ciphertext: encrypted } as CryptoJS.lib.CipherParams,
          key,
          { mode: CryptoJS.mode.ECB, padding: CryptoJS.pad.NoPadding }
        );
        const xorResult = decrypted.toString(CryptoJS.enc.Hex).toUpperCase();

        const panIntercepted = cleanPan.slice(-13, -1);
        const panBlock = '0000' + panIntercepted;

        let pinBlock = '';
        for (let i = 0; i < 16; i++) {
          const xorNibble = parseInt(xorResult[i], 16);
          const panNibble = parseInt(panBlock[i], 16);
          pinBlock += (xorNibble ^ panNibble).toString(16).toUpperCase();
        }

        if (pinBlock[0] !== '0') {
          throw new Error('Invalid PIN block format (expected Format 0; check PIK or PAN)');
        }
        const pinLength = parseInt(pinBlock[1], 16);
        if (pinLength < 4 || pinLength > 12) {
          throw new Error('Invalid PIN length decoded from PIN block');
        }
        const pin = pinBlock.substring(2, 2 + pinLength);
        const kcv = calculateKeyKcv(keyHex, 'TDES').kcv6;

        setResult({
          pan: cleanPan,
          encryptedPinBlock: cleanEncrypted,
          pik: keyHex,
          kcv,
          xorResult,
          pin,
          pinLength: pin.length,
          pinBlock,
          panBlock,
          format: 'Format 0 (ISO 9564-1 / ANSI X9.8)',
        });
      } catch (err) {
        setError((err as Error).message);
        setResult(null);
      }
    },
    [pan, encryptedPinBlock, pik]
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    runDecrypt();
  };

  const handleLoadExample = useCallback(() => {
    const exPan = '6244 1460 0000 0137';
    const exEnc = '118C1B557BD4B367';
    const exPik = '34730298 5D6D80F1 466DBA08 916DB3D6';
    setPan(exPan);
    setEncryptedPinBlock(exEnc);
    setPik(exPik);
    setError('');
    runDecrypt(exPan, exEnc, exPik);
  }, [runDecrypt]);

  const handleClear = useCallback(() => {
    setPan('');
    setEncryptedPinBlock('');
    setPik('');
    setResult(null);
    setError('');
    setShowDetails(false);
  }, []);

  const formatPan = (value: string) =>
    value.replace(/\D/g, '').slice(0, 19).replace(/(.{4})/g, '$1 ').trim();

  const formatPik = (value: string) =>
    value.replace(/[^0-9a-fA-F]/g, '').toUpperCase().slice(0, 32).replace(/(.{8})/g, '$1 ').trim();

  return (
    <div className={`w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-xs overflow-hidden ${className}`}>
      {/* Compact Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/50">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-zinc-950 flex items-center justify-center font-mono text-[11px] font-bold shrink-0">
            DEC
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-bold text-slate-900 dark:text-white leading-tight truncate">
              PIN from PIN Block
            </h1>
            <p className="text-[11px] font-mono text-slate-500 dark:text-zinc-400 leading-tight truncate">
              3DES ECB Decrypt &amp; ISO Format 0 Extraction
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-1">
                PAN (13–19 digits)
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={pan}
                onChange={(e) => setPan(formatPan(e.target.value))}
                placeholder="6244 1460 0000 0137"
                className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-mono text-sm text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-600"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-1">
                Encrypted PIN Block (16 Hex)
              </label>
              <input
                type="text"
                value={encryptedPinBlock}
                onChange={(e) => setEncryptedPinBlock(e.target.value.replace(/[^0-9a-fA-F]/g, '').toUpperCase().slice(0, 16))}
                placeholder="118C1B557BD4B367"
                maxLength={16}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-mono text-sm tracking-wider text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-600"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                PIK / ZPK (32 Hex)
              </label>
              {pikKcv && (
                <button
                  type="button"
                  onClick={() => copyText('kcv', pikKcv)}
                  className="px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/60"
                >
                  {copiedKey === 'kcv' ? 'KCV Copied ✓' : `KCV: ${pikKcv}`}
                </button>
              )}
            </div>
            <input
              type="text"
              value={pik}
              onChange={(e) => setPik(formatPik(e.target.value))}
              placeholder="34730298 5D6D80F1 466DBA08 916DB3D6"
              className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-mono text-xs tracking-wider text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-600"
            />
          </div>

          <button
            type="submit"
            className="w-full h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold tracking-wide transition-colors"
          >
            Decrypt &amp; Extract PIN
          </button>
        </form>

        {/* Right: Result Panel */}
        <div className="lg:col-span-5 p-4 bg-slate-50/50 dark:bg-zinc-900/25 flex flex-col justify-between gap-3">
          {result ? (
            <>
              <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                    Extracted PIN ({result.pinLength} digits)
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText('pin', result.pin)}
                    className="px-2 py-0.5 rounded text-[11px] font-medium border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-700"
                  >
                    {copiedKey === 'pin' ? 'Copied ✓' : 'Copy'}
                  </button>
                </div>
                <div className="flex items-baseline justify-between">
                  <div className="font-mono text-3xl font-bold tracking-[0.22em] text-emerald-600 dark:text-emerald-400">
                    {result.pin}
                  </div>
                  <span className="font-mono text-[11px] text-slate-500 dark:text-zinc-400">KCV {result.kcv}</span>
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 divide-y divide-slate-100 dark:divide-zinc-800/80 text-xs">
                <div className="px-3 py-2 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500 dark:text-zinc-400">Clear Block</span>
                  <span className="font-mono text-xs text-slate-800 dark:text-zinc-200">{result.xorResult}</span>
                </div>
                <div className="px-3 py-2 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500 dark:text-zinc-400">PAN Field</span>
                  <span className="font-mono text-xs text-blue-600 dark:text-blue-400">{result.panBlock}</span>
                </div>
                <div className="px-3 py-2 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500 dark:text-zinc-400">PIN Field</span>
                  <span className="font-mono text-xs text-emerald-600 dark:text-emerald-400">{result.pinBlock}</span>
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
                ••••
              </div>
              <p className="text-xs font-medium text-slate-600 dark:text-zinc-400">
                Enter PAN, Encrypted PIN Block &amp; PIK
              </p>
              <p className="text-[11px] text-slate-400 dark:text-zinc-500 mt-1">
                Or click{' '}
                <button type="button" onClick={handleLoadExample} className="underline text-blue-600 dark:text-blue-400 font-medium">
                  Example
                </button>{' '}
                to test decryption.
              </p>
            </div>
          )}
        </div>
      </div>

      {result && showDetails && (
        <div className="px-4 py-3 border-t border-slate-200 dark:border-zinc-800 bg-slate-950 text-slate-300 font-mono text-[11px] grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <div className="text-cyan-400 font-semibold mb-1">1. 3DES ECB Decrypt</div>
            <div className="text-slate-400">
              In: <span className="text-white">{result.encryptedPinBlock}</span>
              <br />
              Clear: <span className="text-emerald-400">{result.xorResult}</span>
            </div>
          </div>
          <div>
            <div className="text-cyan-400 font-semibold mb-1">2. XOR with PAN Field</div>
            <div className="text-slate-400">
              PAN: <span className="text-blue-300">{result.panBlock}</span>
              <br />
              PIN Field: <span className="text-emerald-400">{result.pinBlock}</span>
            </div>
          </div>
          <div>
            <div className="text-cyan-400 font-semibold mb-1">3. Parse ISO-0</div>
            <div className="text-slate-400">
              Format: <span className="text-amber-300">0</span> · Len: <span className="text-amber-300">{result.pinLength}</span>
              <br />
              PIN: <span className="text-white font-bold">{result.pin}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PinFromPinBlock;
