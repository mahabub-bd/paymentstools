'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { useToast } from '../contexts/ToastContext';
import {
  adjustOddParity,
  calculateKeyKcv,
  cleanHex,
  desDecryptEcb,
  desEncryptEcb,
  generateRandomHex,
  tdesEncryptEcb,
  xorHex,
} from '../utils/paymentCrypto';

/**
 * Standard Visa CVV / dCVV decimalization:
 * Pass 1: keep decimal digits 0–9 in left-to-right order
 * Pass 2: convert hex letters A–F to 0–5 (value - 10) in left-to-right order
 */
function visaDecimalize(hex8Bytes: string): string {
  const upper = cleanHex(hex8Bytes);
  let digits = '';
  let hexLetters = '';
  for (const ch of upper) {
    if (ch >= '0' && ch <= '9') {
      digits += ch;
    } else if (ch >= 'A' && ch <= 'F') {
      hexLetters += String(parseInt(ch, 16) - 10);
    }
  }
  return digits + hexLetters;
}

interface DcvvResult {
  dcvv: string;
  mdkKcv: string;
  diversificationInputY: string;
  udkHex: string;
  udkKcv: string;
  block1: string;
  block2: string;
  t1: string;
  t2: string;
  t3: string;
  t4: string;
  decimalized: string;
}

const DcvvCalculator = ({ className = '' }: { className?: string }) => {
  const toast = useToast();
  const [pan, setPan] = useState('');
  const [expiry, setExpiry] = useState('');
  const [serviceCode, setServiceCode] = useState('');
  const [atc, setAtc] = useState('0000');
  const [mdk, setMdk] = useState('');
  const [result, setResult] = useState<DcvvResult | null>(null);
  const [error, setError] = useState('');
  const [showTrace, setShowTrace] = useState(false);
  const [copied, setCopied] = useState(false);

  const mdkKcv = useMemo(() => {
    const k = cleanHex(mdk);
    if (k.length !== 32 || !/^[0-9A-F]{32}$/.test(k)) return null;
    try {
      return calculateKeyKcv(k, 'TDES').kcv6;
    } catch {
      return null;
    }
  }, [mdk]);

  const handleCopyDcvv = async () => {
    if (!result?.dcvv) return;
    try {
      await navigator.clipboard.writeText(result.dcvv);
      setCopied(true);
      toast.success('dCVV copied to clipboard', result.dcvv);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      toast.error('Copy failed', 'Unable to access clipboard');
    }
  };

  const calculateWithValues = (
    panIn: string,
    expIn: string,
    scIn: string,
    atcIn: string,
    mdkIn: string
  ) => {
    setError('');
    setResult(null);

    try {
      const cleanPan = panIn.replace(/\D/g, '');
      if (cleanPan.length < 13 || cleanPan.length > 19) {
        throw new Error('PAN must be 13–19 numeric digits');
      }

      const cleanExpiry = expIn.replace(/\D/g, '');
      if (!/^\d{4}$/.test(cleanExpiry)) {
        throw new Error('Expiration Date must be 4 digits in YYMM format');
      }
      const mm = Number(cleanExpiry.slice(2, 4));
      if (mm < 1 || mm > 12) {
        throw new Error('Expiration Date month (MM) must be between 01 and 12');
      }

      const cleanSc = scIn.replace(/\D/g, '');
      if (!/^\d{3}$/.test(cleanSc)) {
        throw new Error('Service Code must be exactly 3 numeric digits');
      }

      const cleanAtc = cleanHex(atcIn);
      if (!/^[0-9A-F]{4}$/.test(cleanAtc)) {
        throw new Error('ATC must be exactly 4 hexadecimal digits (2 bytes, e.g. 0000)');
      }

      const cleanMdk = cleanHex(mdkIn);
      if (!/^[0-9A-F]{32}$/.test(cleanMdk)) {
        throw new Error('MDK must be exactly 32 hexadecimal digits (16 bytes double-length 3DES key)');
      }

      // Step 1: Derive Card-Specific UDK from MDK (EMV Option A, PSN = 00)
      const panWithPsn = `${cleanPan}00`;
      const diversificationInputY =
        panWithPsn.length >= 16 ? panWithPsn.slice(-16) : panWithPsn.padStart(16, '0');
      const invertedY = xorHex(diversificationInputY, 'FFFFFFFFFFFFFFFF');
      const udkLeft = tdesEncryptEcb(diversificationInputY, cleanMdk);
      const udkRight = tdesEncryptEcb(invertedY, cleanMdk);
      const udkHex = adjustOddParity(`${udkLeft}${udkRight}`);
      const keyA = udkHex.substring(0, 16);
      const keyB = udkHex.substring(16, 32);

      // Step 2: Assemble 16-byte (32-hex) dCVV data block:
      // PAN || YYMM || ServiceCode || ATC, right-padded with '0' to 32 hex digits
      const combined = `${cleanPan}${cleanExpiry}${cleanSc}${cleanAtc}`;
      const padded32 = combined.length >= 32 ? combined.slice(0, 32) : combined.padEnd(32, '0');
      const block1 = padded32.substring(0, 16);
      const block2 = padded32.substring(16, 32);

      // Step 3: Visa 3DES CBC-MAC (DES_ENC(B1, KA) -> XOR B2 -> DES_ENC(KA) -> DES_DEC(KB) -> DES_ENC(KA))
      const t1 = desEncryptEcb(block1, keyA);
      const t2 = desEncryptEcb(xorHex(t1, block2), keyA);
      const t3 = desDecryptEcb(t2, keyB);
      const t4 = desEncryptEcb(t3, keyA);

      // Step 4: Visa standard decimalization -> first 3 digits
      const decimalized = visaDecimalize(t4);
      const dcvv = decimalized.substring(0, 3);

      setResult({
        dcvv,
        mdkKcv: calculateKeyKcv(cleanMdk, 'TDES').kcv6,
        diversificationInputY,
        udkHex,
        udkKcv: calculateKeyKcv(udkHex, 'TDES').kcv6,
        block1,
        block2,
        t1,
        t2,
        t3,
        t4,
        decimalized,
      });
    } catch (err) {
      const msg = (err as Error).message || 'dCVV calculation failed';
      setError(msg);
      toast.error('dCVV calculation error', msg);
    }
  };

  const handleCalculate = (e?: FormEvent) => {
    e?.preventDefault();
    calculateWithValues(pan, expiry, serviceCode, atc, mdk);
  };

  const handleIncrementAtc = () => {
    const cleanAtc = cleanHex(atc);
    const cur = /^[0-9A-F]{1,4}$/.test(cleanAtc) ? parseInt(cleanAtc, 16) : 0;
    const next = ((cur + 1) & 0xffff).toString(16).toUpperCase().padStart(4, '0');
    setAtc(next);
    if (result) {
      calculateWithValues(pan, expiry, serviceCode, next, mdk);
    }
  };

  const handleLoadExample = () => {
    setPan('4532015112830366');
    setExpiry('2912');
    setServiceCode('201');
    setAtc('0001');
    setMdk('0123456789ABCDEFFEDCBA9876543210');
    setError('');
    setResult(null);
  };

  const handleReset = () => {
    setPan('');
    setExpiry('');
    setServiceCode('');
    setAtc('0000');
    setMdk('');
    setResult(null);
    setError('');
  };

  const fieldLabelClass =
    'text-xs sm:text-[13px] font-semibold text-slate-700 dark:text-zinc-300 sm:text-right sm:pr-3';
  const inputClass =
    'w-full h-9.5 rounded-lg border border-slate-300 bg-white px-3 text-sm font-mono text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white dark:placeholder:text-zinc-500';

  return (
    <div
      className={`w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-xs p-4 sm:p-6 space-y-5 ${className}`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4 dark:border-zinc-800/80">
        <div>
          <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-slate-950 dark:text-white">
            dCVV calculator
          </h2>
          <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-zinc-400">
            Dynamic Card Verification Value (Visa Contactless MSD / VCPS) with EMV UDK derivation &amp; ATC binding
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleLoadExample}
            className="h-8.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            Load Example
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="h-8.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-bold text-slate-600 hover:bg-slate-50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-900"
          >
            Clear
          </button>
        </div>
      </div>

      {/* Form matching exact dCVV Calculator layout */}
      <form onSubmit={handleCalculate} className="max-w-xl space-y-3">
        {/* PAN */}
        <div className="grid grid-cols-1 sm:grid-cols-[150px_1fr] items-center gap-1.5 sm:gap-2">
          <label htmlFor="dcvv-pan" className={fieldLabelClass}>
            PAN
          </label>
          <input
            id="dcvv-pan"
            type="text"
            inputMode="numeric"
            value={pan}
            onChange={(e) => setPan(e.target.value.replace(/[^\d\s]/g, ''))}
            placeholder="13-19 digits"
            maxLength={23}
            className={inputClass}
          />
        </div>

        {/* Expiration Date */}
        <div className="grid grid-cols-1 sm:grid-cols-[150px_1fr] items-center gap-1.5 sm:gap-2">
          <label htmlFor="dcvv-expiry" className={fieldLabelClass}>
            Expiration Date
          </label>
          <input
            id="dcvv-expiry"
            type="text"
            inputMode="numeric"
            value={expiry}
            onChange={(e) => setExpiry(e.target.value.replace(/\D/g, '').slice(0, 4))}
            placeholder="YYMM"
            maxLength={4}
            className={inputClass}
          />
        </div>

        {/* Service Code */}
        <div className="grid grid-cols-1 sm:grid-cols-[150px_1fr] items-center gap-1.5 sm:gap-2">
          <label htmlFor="dcvv-service-code" className={fieldLabelClass}>
            Service Code
          </label>
          <input
            id="dcvv-service-code"
            type="text"
            inputMode="numeric"
            value={serviceCode}
            onChange={(e) => setServiceCode(e.target.value.replace(/\D/g, '').slice(0, 3))}
            placeholder="3 digits"
            maxLength={3}
            className={inputClass}
          />
        </div>

        {/* ATC */}
        <div className="grid grid-cols-1 sm:grid-cols-[150px_1fr] items-center gap-1.5 sm:gap-2">
          <label htmlFor="dcvv-atc" className={fieldLabelClass}>
            ATC
          </label>
          <div className="flex gap-2">
            <input
              id="dcvv-atc"
              type="text"
              value={atc}
              onChange={(e) => setAtc(e.target.value.replace(/[^0-9a-fA-F]/g, '').toUpperCase().slice(0, 4))}
              placeholder="0000"
              maxLength={4}
              className={inputClass}
            />
            <button
              type="button"
              onClick={handleIncrementAtc}
              className="h-9.5 shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-3 font-mono text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
              title="Increment Application Transaction Counter (+1)"
            >
              ATC +1
            </button>
          </div>
        </div>

        {/* MDK */}
        <div className="grid grid-cols-1 sm:grid-cols-[150px_1fr] items-start gap-1.5 sm:gap-2">
          <label htmlFor="dcvv-mdk" className={`${fieldLabelClass} sm:pt-2`}>
            MDK
          </label>
          <div className="space-y-1.5">
            <div className="flex gap-2">
              <input
                id="dcvv-mdk"
                type="text"
                value={mdk}
                onChange={(e) => setMdk(e.target.value.replace(/[^0-9a-fA-F\s]/g, '').toUpperCase())}
                placeholder="32 hex digits (16 bytes)"
                maxLength={39}
                spellCheck={false}
                className={inputClass}
              />
              <button
                type="button"
                onClick={() => setMdk(generateRandomHex(16, true))}
                className="h-9.5 shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
                title="Generate random 16-byte odd-parity 3DES MDK"
              >
                Gen Key
              </button>
            </div>
            {mdkKcv && (
              <div className="font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                MDK 3DES KCV: {mdkKcv} (16 bytes valid)
              </div>
            )}
          </div>
        </div>

        {/* dCVV Output */}
        <div className="grid grid-cols-1 sm:grid-cols-[150px_1fr] items-center gap-1.5 sm:gap-2 pt-1">
          <label htmlFor="dcvv-output" className={fieldLabelClass}>
            dCVV
          </label>
          <div className="flex gap-2">
            <input
              id="dcvv-output"
              type="text"
              readOnly
              value={result?.dcvv || ''}
              placeholder="3 digits"
              className="w-full h-9.5 rounded-lg border border-slate-200 bg-slate-100 px-3 font-mono text-base font-extrabold tracking-widest text-slate-950 dark:border-zinc-800 dark:bg-zinc-900/90 dark:text-emerald-300"
            />
            {result?.dcvv && (
              <button
                type="button"
                onClick={handleCopyDcvv}
                className="h-9.5 shrink-0 rounded-lg border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
              >
                {copied ? 'Copied ✓' : 'Copy'}
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="sm:ml-[158px] rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
            {error}
          </div>
        )}

        {/* Calculate Button */}
        <div className="sm:ml-[158px] flex flex-wrap items-center gap-2 pt-2">
          <button
            type="submit"
            className="h-9.5 rounded-lg bg-blue-600 px-5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-blue-700 active:scale-[0.99]"
          >
            Calculate
          </button>
          {result && (
            <button
              type="button"
              onClick={() => setShowTrace((v) => !v)}
              className="h-9.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
            >
              {showTrace ? 'Hide Crypto Trace' : 'Show Crypto Trace'}
            </button>
          )}
        </div>
      </form>

      {/* Expandable Step-by-Step Trace */}
      {result && showTrace && (
        <div className="border-t border-slate-200 pt-4 dark:border-zinc-800">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-900/50 space-y-2 font-mono text-xs">
            <div className="font-sans text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-zinc-300 mb-1.5">
              dCVV Derivation &amp; 3DES Trace
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <span className="text-slate-500 dark:text-zinc-400">1. UDK Input Y (PAN + PSN 00)</span>
              <span className="font-bold text-slate-900 dark:text-zinc-100">{result.diversificationInputY}</span>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <span className="text-slate-500 dark:text-zinc-400">2. Derived UDK (KCV {result.udkKcv})</span>
              <span className="font-bold text-blue-700 dark:text-cyan-400 break-all">{result.udkHex}</span>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <span className="text-slate-500 dark:text-zinc-400">3. Block 1 / Block 2</span>
              <span className="font-bold text-slate-900 dark:text-zinc-100 break-all">
                {result.block1} | {result.block2}
              </span>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <span className="text-slate-500 dark:text-zinc-400">4. T1 = DES_ENC(B1, KA)</span>
              <span className="text-slate-800 dark:text-zinc-200">{result.t1}</span>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <span className="text-slate-500 dark:text-zinc-400">5. T2 = DES_ENC(T1 ⊕ B2, KA)</span>
              <span className="text-slate-800 dark:text-zinc-200">{result.t2}</span>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <span className="text-slate-500 dark:text-zinc-400">6. T3 = DES_DEC(T2, KB)</span>
              <span className="text-slate-800 dark:text-zinc-200">{result.t3}</span>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <span className="text-slate-500 dark:text-zinc-400">7. T4 = DES_ENC(T3, KA)</span>
              <span className="font-bold text-slate-900 dark:text-zinc-100">{result.t4}</span>
            </div>
            <div className="flex flex-wrap justify-between gap-2 border-t border-slate-200 pt-2 dark:border-zinc-800">
              <span className="text-slate-500 dark:text-zinc-400">8. Decimalized → dCVV</span>
              <span className="font-bold text-emerald-700 dark:text-emerald-400">
                <span className="underline decoration-2">{result.dcvv}</span>
                {result.decimalized.slice(3)}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DcvvCalculator;
