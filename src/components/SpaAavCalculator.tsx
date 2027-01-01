'use client';

import CryptoJS from 'crypto-js';
import { useMemo, useState, type FormEvent } from 'react';
import { useToast } from '../contexts/ToastContext';
import {
  calculateKeyKcv,
  cleanHex,
  desDecryptEcb,
  desEncryptEcb,
  generateRandomHex,
  hexToBytes,
  xorHex,
} from '../utils/paymentCrypto';

const SPA_MODES = [
  { value: '86', label: "Attempted (x'86')" },
  { value: '8C', label: "Authenticated (x'8C')" },
  { value: '85', label: "Authenticated — Legacy (x'85')" },
  { value: '6A', label: "SPA2 Authenticated (x'6A')" },
  { value: '6B', label: "SPA2 Attempted (x'6B')" },
];

const SPA_AUTH_METHODS = [
  { value: '0', label: '0 - No Authentication' },
  { value: '1', label: '1 - Static Password / PIN' },
  { value: '2', label: '2 - Dynamic Passcode / OTP' },
  { value: '3', label: '3 - Hardware / Software Token' },
  { value: '4', label: '4 - EMV Chip / CAP' },
  { value: '5', label: '5 - Biometric' },
  { value: '6', label: '6 - Out-of-Band (OOB) / App Push' },
  { value: '7', label: '7 - Risk-Based Authentication (RBA)' },
  { value: '8', label: '8 - Decoupled / FIDO / WebAuthn' },
  { value: '9', label: '9 - Delegated Authentication' },
];

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function visaCvcDecimalize(hex8Bytes: string): string {
  const upper = cleanHex(hex8Bytes);
  let digits = '';
  let letters = '';
  for (const ch of upper) {
    if (ch >= '0' && ch <= '9') digits += ch;
    else if (ch >= 'A' && ch <= 'F') letters += String(parseInt(ch, 16) - 10);
  }
  return digits + letters;
}

interface SpaAavResult {
  aavBase64: string;
  aavHex: string;
  merchantSha1Full: string;
  merchantHash8: string;
  macFullHex: string;
  mac5Bytes: string;
  cvc2Digits: string;
  keyKcv: string;
  layout: { offset: string; name: string; hex: string; detail: string }[];
}

const SpaAavCalculator = ({ className = '' }: { className?: string }) => {
  const toast = useToast();
  const [merchantName, setMerchantName] = useState('');
  const [pan, setPan] = useState('');
  const [mode, setMode] = useState('86');
  const [acsId, setAcsId] = useState('8');
  const [authMethod, setAuthMethod] = useState('0');
  const [sequenceNumber, setSequenceNumber] = useState('00000000');
  const [keyIdentifier, setKeyIdentifier] = useState('0');
  const [keyHex, setKeyHex] = useState('');
  const [result, setResult] = useState<SpaAavResult | null>(null);
  const [error, setError] = useState('');
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const keyKcv = useMemo(() => {
    const k = cleanHex(keyHex);
    if (k.length !== 32 || !/^[0-9A-F]{32}$/.test(k)) return null;
    try {
      return calculateKeyKcv(k, 'TDES').kcv6;
    } catch {
      return null;
    }
  }, [keyHex]);

  const handleCopy = async (key: string, label: string, value: string) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      toast.success(`${label} copied`, value);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1400);
    } catch {
      toast.error('Copy failed', 'Unable to access clipboard');
    }
  };

  const handleCalculate = (e?: FormEvent) => {
    e?.preventDefault();
    setError('');
    setResult(null);

    try {
      if (merchantName.length > 40) {
        throw new Error('Merchant Name must be at most 40 ASCII characters');
      }
      if (/[^\x20-\x7E]/.test(merchantName)) {
        throw new Error('Merchant Name must contain printable ASCII characters only');
      }

      const cleanPan = pan.replace(/\D/g, '');
      if (cleanPan.length < 13 || cleanPan.length > 19) {
        throw new Error('PAN must be 13–19 numeric digits (typically 16 digits)');
      }

      const cleanAcs = cleanHex(acsId);
      if (!/^[0-9A-F]{1,2}$/.test(cleanAcs)) {
        throw new Error('ACS ID must be 1 or 2 hexadecimal digits (e.g. 8 or 08)');
      }
      const acsByte = cleanAcs.padStart(2, '0');

      const cleanSeq = cleanHex(sequenceNumber);
      if (!/^[0-9A-F]{8}$/.test(cleanSeq)) {
        throw new Error('Sequence Number must be exactly 8 hexadecimal digits (4 bytes, e.g. 00000000)');
      }

      const cleanKeyId = cleanHex(keyIdentifier);
      if (!/^[0-9A-F]{1}$/.test(cleanKeyId)) {
        throw new Error('Key Identifier must be a single hexadecimal digit (0–F)');
      }

      const cleanKey = cleanHex(keyHex);
      if (!/^[0-9A-F]{32}$/.test(cleanKey)) {
        throw new Error('Key must be exactly 32 hexadecimal digits (16 bytes double-length 3DES key)');
      }

      // 1. Control Byte (Byte 0)
      const controlByte = mode.toUpperCase().padStart(2, '0');

      // 2. Merchant Name SHA-1 hash -> leftmost 8 bytes (Bytes 1–8)
      const merchantSha1Full = CryptoJS.SHA1(CryptoJS.enc.Latin1.parse(merchantName))
        .toString(CryptoJS.enc.Hex)
        .toUpperCase();
      const merchantHash8 = merchantName.length > 0 ? merchantSha1Full.substring(0, 16) : '0000000000000000';

      // 3. Auth Method (high nibble) + Key Identifier (low nibble) -> Byte 10
      const authKeyByte = `${authMethod.toUpperCase()}${cleanKeyId}`;

      // 4. First 15 bytes (30 hex chars) of the 20-byte SPA AAV
      const header15Bytes = `${controlByte}${merchantHash8}${acsByte}${authKeyByte}${cleanSeq}`;

      // 5. ISO/IEC 9797-1 Algorithm 3 Retail MAC using double-length 3DES Key (KA || KB)
      const kA = cleanKey.substring(0, 16);
      const kB = cleanKey.substring(16, 32);
      const pan16 = cleanPan.length >= 16 ? cleanPan.slice(-16) : cleanPan.padStart(16, '0');

      const block1 = pan16;
      const block2 = header15Bytes.substring(0, 16);
      const block3 = `${header15Bytes.substring(16, 30)}00`;

      const h1 = desEncryptEcb(block1, kA);
      const h2 = desEncryptEcb(xorHex(h1, block2), kA);
      const h3 = desEncryptEcb(xorHex(h2, block3), kA);
      const macFullHex = desEncryptEcb(desDecryptEcb(h3, kB), kA);

      // Leftmost 5 bytes (10 hex chars) -> Bytes 15–19 of the 20-byte SPA AAV
      const mac5Bytes = macFullHex.substring(0, 10);
      const cvc2Digits = visaCvcDecimalize(macFullHex).substring(0, 3);

      const aavHex = `${header15Bytes}${mac5Bytes}`;
      const aavBase64 = bytesToBase64(hexToBytes(aavHex));
      const keyKcvVal = calculateKeyKcv(cleanKey, 'TDES').kcv6;

      setResult({
        aavBase64,
        aavHex,
        merchantSha1Full,
        merchantHash8,
        macFullHex,
        mac5Bytes,
        cvc2Digits,
        keyKcv: keyKcvVal,
        layout: [
          { offset: 'Byte 0', name: 'Control Byte (Mode)', hex: controlByte, detail: SPA_MODES.find((m) => m.value === mode)?.label || controlByte },
          { offset: 'Bytes 1–8', name: 'Merchant Name Hash', hex: merchantHash8, detail: merchantName ? `SHA-1("${merchantName}") leftmost 8 bytes` : 'Empty merchant name (zero-filled)' },
          { offset: 'Byte 9', name: 'ACS ID', hex: acsByte, detail: `Access Control Server ID 0x${acsByte}` },
          { offset: 'Byte 10', name: 'Auth Method & Key ID', hex: authKeyByte, detail: `${SPA_AUTH_METHODS.find((a) => a.value === authMethod)?.label || authMethod} · Key ID ${cleanKeyId}` },
          { offset: 'Bytes 11–14', name: 'Sequence Number', hex: cleanSeq, detail: '4-byte ACS transaction sequence counter' },
          { offset: 'Bytes 15–19', name: 'AAV MAC (CVC2)', hex: mac5Bytes, detail: `Leftmost 5 bytes of Retail MAC (${macFullHex}) · 3-digit CVC2: ${cvc2Digits}` },
        ],
      });
    } catch (err) {
      const msg = (err as Error).message || 'SPA AAV calculation failed';
      setError(msg);
      toast.error('SPA AAV calculation error', msg);
    }
  };

  const handleIncrementSeq = () => {
    const clean = cleanHex(sequenceNumber);
    const cur = /^[0-9A-F]{1,8}$/.test(clean) ? BigInt(`0x${clean}`) : 0n;
    const next = ((cur + 1n) & 0xffffffffn).toString(16).toUpperCase().padStart(8, '0');
    setSequenceNumber(next);
  };

  const handleLoadExample = () => {
    setMerchantName('PAYMENT WORKBENCH STORE');
    setPan('5413330089600012');
    setMode('86');
    setAcsId('8');
    setAuthMethod('0');
    setSequenceNumber('00000001');
    setKeyIdentifier('0');
    setKeyHex('0123456789ABCDEFFEDCBA9876543210');
    setError('');
    setResult(null);
  };

  const handleReset = () => {
    setMerchantName('');
    setPan('');
    setMode('86');
    setAcsId('8');
    setAuthMethod('0');
    setSequenceNumber('00000000');
    setKeyIdentifier('0');
    setKeyHex('');
    setResult(null);
    setError('');
  };

  const fieldLabelClass =
    'text-xs sm:text-[13px] font-semibold text-slate-700 dark:text-zinc-300 sm:text-right sm:pr-3';
  const inputClass =
    'w-full h-9.5 rounded-lg border border-slate-300 bg-white px-3 text-sm font-mono text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white dark:placeholder:text-zinc-500';
  const selectClass =
    'w-full h-9.5 rounded-lg border border-slate-300 bg-white px-3 text-xs sm:text-[13px] font-medium text-slate-900 focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white';

  return (
    <div
      className={`w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-xs p-4 sm:p-6 space-y-5 ${className}`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4 dark:border-zinc-800/80">
        <div>
          <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-slate-950 dark:text-white">
            SPA AAV (CVC2) calculator
          </h2>
          <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-zinc-400">
            Mastercard SecureCode / Identity Check Accountholder Authentication Value (20-byte UCAF / Base64)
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

      {/* Form matching exact SPA AAV (CVC2) Calculator layout */}
      <form onSubmit={handleCalculate} className="max-w-2xl space-y-3">
        {/* Merchant Name */}
        <div className="grid grid-cols-1 sm:grid-cols-[165px_1fr] items-center gap-1.5 sm:gap-2">
          <label htmlFor="spa-merchant" className={fieldLabelClass}>
            Merchant Name
          </label>
          <div className="relative">
            <input
              id="spa-merchant"
              type="text"
              value={merchantName}
              onChange={(e) => setMerchantName(e.target.value.slice(0, 40))}
              placeholder="max 40 ASCII characters"
              maxLength={40}
              className="w-full h-9.5 rounded-lg border border-slate-300 bg-white px-3 pr-12 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white dark:placeholder:text-zinc-500"
            />
            <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 font-mono text-[10.5px] font-semibold text-slate-400">
              {merchantName.length}/40
            </span>
          </div>
        </div>

        {/* PAN */}
        <div className="grid grid-cols-1 sm:grid-cols-[165px_1fr] items-center gap-1.5 sm:gap-2">
          <label htmlFor="spa-pan" className={fieldLabelClass}>
            PAN
          </label>
          <input
            id="spa-pan"
            type="text"
            inputMode="numeric"
            value={pan}
            onChange={(e) => setPan(e.target.value.replace(/[^\d\s]/g, ''))}
            placeholder="16 digits"
            maxLength={23}
            className={inputClass}
          />
        </div>

        {/* Mode */}
        <div className="grid grid-cols-1 sm:grid-cols-[165px_1fr] items-center gap-1.5 sm:gap-2">
          <label htmlFor="spa-mode" className={fieldLabelClass}>
            Mode
          </label>
          <select
            id="spa-mode"
            value={mode}
            onChange={(e) => setMode(e.target.value)}
            className={selectClass}
          >
            {SPA_MODES.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* ACS ID */}
        <div className="grid grid-cols-1 sm:grid-cols-[165px_1fr] items-center gap-1.5 sm:gap-2">
          <label htmlFor="spa-acs-id" className={fieldLabelClass}>
            ACS ID
          </label>
          <input
            id="spa-acs-id"
            type="text"
            value={acsId}
            onChange={(e) => setAcsId(e.target.value.replace(/[^0-9a-fA-F]/g, '').toUpperCase().slice(0, 2))}
            placeholder="8"
            maxLength={2}
            className={inputClass}
          />
        </div>

        {/* Authentication Method */}
        <div className="grid grid-cols-1 sm:grid-cols-[165px_1fr] items-center gap-1.5 sm:gap-2">
          <label htmlFor="spa-auth-method" className={fieldLabelClass}>
            Authentication Method
          </label>
          <select
            id="spa-auth-method"
            value={authMethod}
            onChange={(e) => setAuthMethod(e.target.value)}
            className={selectClass}
          >
            {SPA_AUTH_METHODS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Sequence Number */}
        <div className="grid grid-cols-1 sm:grid-cols-[165px_1fr] items-center gap-1.5 sm:gap-2">
          <label htmlFor="spa-seq" className={fieldLabelClass}>
            Sequence Number
          </label>
          <div className="flex gap-2">
            <input
              id="spa-seq"
              type="text"
              value={sequenceNumber}
              onChange={(e) =>
                setSequenceNumber(e.target.value.replace(/[^0-9a-fA-F]/g, '').toUpperCase().slice(0, 8))
              }
              placeholder="00000000"
              maxLength={8}
              className={inputClass}
            />
            <button
              type="button"
              onClick={handleIncrementSeq}
              className="h-9.5 shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-3 font-mono text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
              title="Increment Sequence Number (+1)"
            >
              +1
            </button>
          </div>
        </div>

        {/* Key Identifier */}
        <div className="grid grid-cols-1 sm:grid-cols-[165px_1fr] items-center gap-1.5 sm:gap-2">
          <label htmlFor="spa-key-id" className={fieldLabelClass}>
            Key Identifier
          </label>
          <input
            id="spa-key-id"
            type="text"
            value={keyIdentifier}
            onChange={(e) => setKeyIdentifier(e.target.value.replace(/[^0-9a-fA-F]/g, '').toUpperCase().slice(0, 1))}
            placeholder="0"
            maxLength={1}
            className={inputClass}
          />
        </div>

        {/* Key */}
        <div className="grid grid-cols-1 sm:grid-cols-[165px_1fr] items-start gap-1.5 sm:gap-2">
          <label htmlFor="spa-key" className={`${fieldLabelClass} sm:pt-2`}>
            Key
          </label>
          <div className="space-y-1.5">
            <div className="flex gap-2">
              <input
                id="spa-key"
                type="text"
                value={keyHex}
                onChange={(e) => setKeyHex(e.target.value.replace(/[^0-9a-fA-F\s]/g, '').toUpperCase())}
                placeholder="32 hex digits (16 bytes)"
                maxLength={39}
                spellCheck={false}
                className={inputClass}
              />
              <button
                type="button"
                onClick={() => setKeyHex(generateRandomHex(16, true))}
                className="h-9.5 shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
                title="Generate random 16-byte odd-parity 3DES key"
              >
                Gen Key
              </button>
            </div>
            {keyKcv && (
              <div className="font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                3DES KCV: {keyKcv} (16 bytes valid)
              </div>
            )}
          </div>
        </div>

        {/* AAV Output (Base64 + Clipboard button matching screenshot) */}
        <div className="grid grid-cols-1 sm:grid-cols-[165px_1fr] items-center gap-1.5 sm:gap-2 pt-1">
          <label htmlFor="spa-aav-out" className={fieldLabelClass}>
            AAV
          </label>
          <div className="flex">
            <input
              id="spa-aav-out"
              type="text"
              readOnly
              value={result?.aavBase64 || ''}
              placeholder="28 Base64 characters (UCAF)"
              className="w-full h-9.5 rounded-l-lg border border-r-0 border-slate-200 bg-slate-100 px-3 font-mono text-xs sm:text-[13px] font-bold text-slate-950 dark:border-zinc-800 dark:bg-zinc-900/90 dark:text-emerald-300"
            />
            <button
              type="button"
              disabled={!result?.aavBase64}
              onClick={() => result && handleCopy('b64', 'AAV (Base64)', result.aavBase64)}
              title="Copy AAV (Base64)"
              aria-label="Copy AAV to clipboard"
              className="inline-flex h-9.5 w-11 shrink-0 items-center justify-center rounded-r-lg border border-slate-300 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-950 disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              {copiedKey === 'b64' ? (
                <svg className="h-4 w-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.4}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15.666 3.888A2.25 2.25 0 0013.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 01-.75.75H9a.75.75 0 01-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 01-2.25 2.25H6.75A2.25 2.25 0 014.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 011.927-.184"
                  />
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* Raw Hex Output (shown once calculated) */}
        {result && (
          <div className="grid grid-cols-1 sm:grid-cols-[165px_1fr] items-center gap-1.5 sm:gap-2">
            <label htmlFor="spa-aav-hex" className={fieldLabelClass}>
              AAV<sub className="ml-0.5 text-[10px]">hex</sub>
            </label>
            <div className="flex gap-2">
              <input
                id="spa-aav-hex"
                type="text"
                readOnly
                value={result.aavHex}
                className="w-full h-9.5 rounded-lg border border-slate-200 bg-slate-100 px-3 font-mono text-xs sm:text-[13px] font-bold text-slate-950 dark:border-zinc-800 dark:bg-zinc-900/90 dark:text-blue-300"
              />
              <button
                type="button"
                onClick={() => handleCopy('hex', 'AAV (Hex)', result.aavHex)}
                className="h-9.5 shrink-0 rounded-lg border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
              >
                {copiedKey === 'hex' ? 'Copied ✓' : 'Copy'}
              </button>
            </div>
          </div>
        )}

        {error && (
          <div className="sm:ml-[173px] rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
            {error}
          </div>
        )}

        {/* Calculate Button */}
        <div className="sm:ml-[173px] flex flex-wrap items-center gap-2 pt-2">
          <button
            type="submit"
            className="h-9.5 rounded-lg bg-blue-600 px-5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-blue-700 active:scale-[0.99]"
          >
            Calculate
          </button>
          {result && (
            <button
              type="button"
              onClick={() => setShowBreakdown((v) => !v)}
              className="h-9.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
            >
              {showBreakdown ? 'Hide 20-Byte Breakdown' : 'Show 20-Byte Breakdown'}
            </button>
          )}
        </div>
      </form>

      {/* Expandable 20-Byte Layout */}
      {result && showBreakdown && (
        <div className="border-t border-slate-200 pt-4 dark:border-zinc-800 space-y-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-zinc-800 dark:bg-zinc-900/50 space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-zinc-300">
              20-Byte Mastercard SPA AAV Structure
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {result.layout.map((row) => (
                <div
                  key={row.offset}
                  className="rounded-lg border border-slate-200 bg-white p-2.5 dark:border-zinc-800 dark:bg-zinc-950"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold text-slate-900 dark:text-white">{row.name}</span>
                    <span className="font-mono text-slate-400">{row.offset}</span>
                  </div>
                  <div className="mt-1 font-mono text-xs font-extrabold text-blue-600 dark:text-cyan-400">
                    {row.hex}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500 dark:text-zinc-400">{row.detail}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-zinc-800 dark:bg-zinc-900/50 space-y-1.5 font-mono text-xs">
            <div className="flex flex-wrap justify-between gap-2">
              <span className="text-slate-500 dark:text-zinc-400">Merchant Name SHA-1</span>
              <span className="font-bold text-slate-900 dark:text-zinc-100 break-all">{result.merchantSha1Full}</span>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <span className="text-slate-500 dark:text-zinc-400">Full 8-Byte Retail MAC (KCV {result.keyKcv})</span>
              <span className="font-bold text-emerald-700 dark:text-emerald-400">{result.macFullHex}</span>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <span className="text-slate-500 dark:text-zinc-400">CVC2 Decimalized (3 digits)</span>
              <span className="font-bold text-blue-700 dark:text-blue-400">{result.cvc2Digits}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SpaAavCalculator;
