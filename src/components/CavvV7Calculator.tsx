'use client';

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

const AUTH_RESULTS_CODES = [
  { value: '0', label: '0 - Authentication successful (Status Y)' },
  { value: '2', label: '2 - Transaction risk analysis performed (Status I)' },
  { value: '3', label: '3 - Data share only (Status I)' },
  { value: '4', label: '4 - Strong consumer authentication already performed (Status I)' },
  { value: '6', label: '6 - Authentication successful using DAF (Status Y)' },
  { value: '7', label: '7 - Proof of authentication attempt generated (Status A)' },
  { value: '8', label: '8 - Proof of Attempts STIP generated (Status A)' },
  { value: '9', label: '9 - Proof of Attempts generated (Status A)' },
];

const AUTH_METHODS = [
  { value: '00', label: '00 - 3DS Frictionless flow' },
  { value: '01', label: '01 - Challenge flow using static passcode' },
  { value: '02', label: '02 - Challenge flow using dynamic passcode' },
  { value: '03', label: '03 - Challenge flow using OTP' },
  { value: '04', label: '04 - Challenge flow using KBA' },
  { value: '05', label: '05 - Challenge flow using OOB' },
  { value: '06', label: '06 - Challenge flow using biometric' },
  { value: '07', label: '07 - Challenge flow using app login' },
  { value: '08', label: '08 - Challenge flow using OOB with App login' },
  { value: '09', label: '09 - Challenge flow using hardware/software token' },
  { value: '11', label: '11 - Challenge flow using push confirmation' },
  { value: '12', label: '12 - Decoupled authentication' },
  { value: '13', label: '13 - WebAuthn / FIDO' },
  { value: '14', label: '14 - Secure Payment Confirmation (SPC)' },
  { value: '15', label: '15 - Behavioral Biometrics' },
  { value: '86', label: '86 - Frictionless Smart Attempts' },
  { value: '89', label: '89 - Frictionless FIDO' },
  { value: '90', label: '90 - Frictionless Risk-Based Analysis (RBA)' },
  { value: '92', label: '92 - ACS-specific method 92' },
  { value: '93', label: '93 - ACS-specific method 93' },
  { value: '94', label: '94 - ACS-specific method 94' },
  { value: '95', label: '95 - ACS-specific method 95' },
  { value: '96', label: '96 - ACS-specific method 96' },
  { value: '97', label: '97 - Delegated Authentication' },
  { value: '99', label: '99 - Other authentication method' },
];

const CAVV_KEY_SETS = [
  { value: '01', label: '01 - Issuer CAVV Key Set 1' },
  { value: '02', label: '02 - Issuer CAVV Key Set 2' },
  { value: '03', label: '03 - Issuer CAVV Key Set 3' },
  { value: '04', label: '04 - Issuer CAVV Key Set 4' },
  { value: '05', label: '05 - Issuer CAVV Key Set 5' },
  { value: '06', label: '06 - Issuer CAVV Key Set 6' },
  { value: '07', label: '07 - Issuer CAVV Key Set 7' },
  { value: '08', label: '08 - Issuer CAVV Key Set 8' },
  { value: '10', label: '10 - Visa Attempts Service Key Set 1' },
  { value: '11', label: '11 - Visa Attempts Service Key Set 2' },
];

const ECI_OPTIONS = [
  { value: '05', label: '05 - Cardholder authentication successful' },
  { value: '06', label: '06 - Cardholder authentication attempted' },
  { value: '07', label: '07 - Authentication not performed / failed' },
];

const PROTOCOL_VERSIONS = [
  { value: '1', label: '1 - 3-D Secure 1.0.2' },
  { value: '2', label: '2 - EMV 3DS 2.0.x' },
  { value: '4', label: '4 - EMV 3DS 2.1.x' },
  { value: '5', label: '5 - EMV 3DS 2.2.x' },
  { value: '6', label: '6 - EMV 3DS 2.3.x' },
];

const QUICK_CURRENCIES = [
  { code: '840', label: 'USD' },
  { code: '978', label: 'EUR' },
  { code: '826', label: 'GBP' },
  { code: '050', label: 'BDT' },
  { code: '356', label: 'INR' },
];

const MAX_AMOUNT_UINT40 = 0xffffffffffn; // 1,099,511,627,775 (12 digits / 10 hex chars)

function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isoDateToJulianDay(isoDate: string): number {
  const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return 0;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utc = Date.UTC(year, month - 1, day);
  const start = Date.UTC(year, 0, 0);
  return Math.floor((utc - start) / 86_400_000);
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

interface CavvV7Result {
  cavvHex: string;
  cavvBase64: string;
  julianDay: string;
  amountHex: string;
  supplementaryDataHex: string;
  macFullHex: string;
  cavvValueHex: string;
  keyKcv: string;
  blocks: { label: string; hex: string }[];
  layout: { offset: string; name: string; hex: string; detail: string }[];
}

const CavvV7Calculator = ({ className = '' }: { className?: string }) => {
  const toast = useToast();
  const [pan, setPan] = useState('');
  const [authResultsCode, setAuthResultsCode] = useState('0');
  const [authMethod, setAuthMethod] = useState('00');
  const [cavvKeySet, setCavvKeySet] = useState('01');
  const [eci, setEci] = useState('05');
  const [seed, setSeed] = useState('0000');
  const [txDate, setTxDate] = useState<string>(() => getTodayIsoDate());
  const [amount, setAmount] = useState('');
  const [currencyCode, setCurrencyCode] = useState('');
  const [protocolVersion, setProtocolVersion] = useState('4');
  const [cavvKey, setCavvKey] = useState('');
  const [result, setResult] = useState<CavvV7Result | null>(null);
  const [error, setError] = useState('');
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const keyKcv = useMemo(() => {
    const k = cleanHex(cavvKey);
    if (k.length !== 32 || !/^[0-9A-F]{32}$/.test(k)) return null;
    try {
      return calculateKeyKcv(k, 'TDES').kcv6;
    } catch {
      return null;
    }
  }, [cavvKey]);

  const julianPreview = useMemo(() => {
    const d = isoDateToJulianDay(txDate);
    return d >= 1 && d <= 366 ? String(d).padStart(3, '0') : '---';
  }, [txDate]);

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
      const cleanPan = pan.replace(/\D/g, '');
      if (cleanPan.length < 13 || cleanPan.length > 19) {
        throw new Error('PAN must be 13–19 numeric digits (typically 16 digits)');
      }

      const cleanSeed = cleanHex(seed);
      if (!/^[0-9A-F]{4}$/.test(cleanSeed)) {
        throw new Error('Seed must be exactly 4 hexadecimal digits (2 bytes, e.g. 0000)');
      }

      const julianNum = isoDateToJulianDay(txDate);
      if (!txDate || julianNum < 1 || julianNum > 366) {
        throw new Error('Please select a valid Transaction Date');
      }
      const julianDay = String(julianNum).padStart(3, '0');

      const cleanAmount = amount.replace(/\D/g, '');
      if (!cleanAmount || cleanAmount.length > 12) {
        throw new Error('Amount must be 1 to 12 numeric digits (minor units, no decimals)');
      }
      const amountBig = BigInt(cleanAmount);
      if (amountBig > MAX_AMOUNT_UINT40) {
        throw new Error('Amount exceeds 5-byte (10-hex) maximum (1099511627775)');
      }
      const amountHex = amountBig.toString(16).toUpperCase().padStart(10, '0');

      const cleanCurrency = currencyCode.replace(/\D/g, '');
      if (!/^\d{3}$/.test(cleanCurrency)) {
        throw new Error('Currency Code must be a 3-digit ISO 4217 numeric code (e.g. 840, 978, 050)');
      }

      const cleanKey = cleanHex(cavvKey);
      if (!/^[0-9A-F]{32}$/.test(cleanKey)) {
        throw new Error('CAVV Key must be exactly 32 hexadecimal digits (16 bytes double-length 3DES key)');
      }

      const pan16 = cleanPan.length >= 16 ? cleanPan.slice(-16) : cleanPan.padStart(16, '0');
      const authResultByte = authResultsCode.toUpperCase().padStart(2, '0');
      const authMethodByte = authMethod.padStart(2, '0');
      const keySetByte = cavvKeySet.padStart(2, '0');
      const eciByte = eci.padStart(2, '0');
      const versionByte = `7${protocolVersion.toUpperCase()}`;
      const supplementaryDataHex = `${amountHex}${cleanCurrency}${julianDay}`;
      const informationalDataHex = '00000000';

      // ISO/IEC 9797-1 Algorithm 3 Retail MAC using double-length CAVV Key (K_A || K_B)
      const kA = cleanKey.substring(0, 16);
      const kB = cleanKey.substring(16, 32);

      const block1 = pan16;
      const block2 = `${authResultByte}${authMethodByte}${keySetByte}${eciByte}${cleanSeed}${versionByte}00`;
      const block3 = supplementaryDataHex;

      const h1 = desEncryptEcb(block1, kA);
      const h2 = desEncryptEcb(xorHex(h1, block2), kA);
      const h3 = desEncryptEcb(xorHex(h2, block3), kA);
      const macFullHex = desEncryptEcb(desDecryptEcb(h3, kB), kA);
      const cavvValueHex = macFullHex.substring(0, 4);

      const cavvHex = `${authResultByte}${authMethodByte}${keySetByte}${cavvValueHex}${cleanSeed}${supplementaryDataHex}${versionByte}${informationalDataHex}`;
      const cavvBase64 = bytesToBase64(hexToBytes(cavvHex));
      const keyKcvVal = calculateKeyKcv(cleanKey, 'TDES').kcv6;

      setResult({
        cavvHex,
        cavvBase64,
        julianDay,
        amountHex,
        supplementaryDataHex,
        macFullHex,
        cavvValueHex,
        keyKcv: keyKcvVal,
        blocks: [
          { label: 'Block 1 (PAN 16d)', hex: block1 },
          { label: 'Block 2 (Auth / Key / ECI / Seed / Ver)', hex: block2 },
          { label: 'Block 3 (Amount / Currency / DDD)', hex: block3 },
        ],
        layout: [
          { offset: 'Byte 0', name: 'Auth Results Code', hex: authResultByte, detail: AUTH_RESULTS_CODES.find((c) => c.value === authResultsCode)?.label || authResultByte },
          { offset: 'Byte 1', name: 'Authentication Method', hex: authMethodByte, detail: AUTH_METHODS.find((m) => m.value === authMethod)?.label || authMethodByte },
          { offset: 'Byte 2', name: 'CAVV Key Indicator', hex: keySetByte, detail: CAVV_KEY_SETS.find((k) => k.value === cavvKeySet)?.label || keySetByte },
          { offset: 'Bytes 3–4', name: 'CAVV Cryptogram (MAC)', hex: cavvValueHex, detail: `Top 2 bytes of Retail MAC (${macFullHex})` },
          { offset: 'Bytes 5–6', name: 'Seed Value', hex: cleanSeed, detail: '2-byte transaction seed / nonce' },
          { offset: 'Bytes 7–14', name: 'Supplementary Data', hex: supplementaryDataHex, detail: `Amount 0x${amountHex} (${cleanAmount}) · Currency ${cleanCurrency} · Day ${julianDay}` },
          { offset: 'Byte 15', name: 'CAVV Version & Protocol', hex: versionByte, detail: `Version 7 · ${PROTOCOL_VERSIONS.find((p) => p.value === protocolVersion)?.label || protocolVersion}` },
          { offset: 'Bytes 16–19', name: 'Informational Data', hex: informationalDataHex, detail: '4-byte PA reserved / informational field' },
        ],
      });
    } catch (err) {
      const msg = (err as Error).message || 'CAVV calculation failed';
      setError(msg);
      toast.error('CAVV calculation error', msg);
    }
  };

  const handleLoadExample = () => {
    setPan('4123456789012345');
    setAuthResultsCode('0');
    setAuthMethod('00');
    setCavvKeySet('01');
    setEci('05');
    setSeed('0000');
    setTxDate('2026-09-15');
    setAmount('1000');
    setCurrencyCode('840');
    setProtocolVersion('4');
    setCavvKey('0123456789ABCDEFFEDCBA9876543210');
    setError('');
    setResult(null);
  };

  const handleReset = () => {
    setPan('');
    setAuthResultsCode('0');
    setAuthMethod('00');
    setCavvKeySet('01');
    setEci('05');
    setSeed('0000');
    setTxDate(getTodayIsoDate());
    setAmount('');
    setCurrencyCode('');
    setProtocolVersion('4');
    setCavvKey('');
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
            CAVV, version 7 (PA) calculator
          </h2>
          <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-zinc-400">
            Visa Secure / EMV 3DS 2.x Cardholder Authentication Verification Value (Usage 3, Version 7 — Payment Authentication)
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

      {/* Form matching exact CAVV v7 (PA) Calculator layout */}
      <form onSubmit={handleCalculate} className="max-w-2xl space-y-3">
        {/* PAN */}
        <div className="grid grid-cols-1 sm:grid-cols-[185px_1fr] items-center gap-1.5 sm:gap-2">
          <label htmlFor="cavv-pan" className={fieldLabelClass}>
            PAN
          </label>
          <input
            id="cavv-pan"
            type="text"
            inputMode="numeric"
            value={pan}
            onChange={(e) => setPan(e.target.value.replace(/[^\d\s]/g, ''))}
            placeholder="16 digits"
            maxLength={23}
            className={inputClass}
          />
        </div>

        {/* Authentication Results Code */}
        <div className="grid grid-cols-1 sm:grid-cols-[185px_1fr] items-center gap-1.5 sm:gap-2">
          <label htmlFor="cavv-auth-result" className={fieldLabelClass}>
            Authentication Results Code
          </label>
          <select
            id="cavv-auth-result"
            value={authResultsCode}
            onChange={(e) => setAuthResultsCode(e.target.value)}
            className={selectClass}
          >
            {AUTH_RESULTS_CODES.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Authentication Method */}
        <div className="grid grid-cols-1 sm:grid-cols-[185px_1fr] items-center gap-1.5 sm:gap-2">
          <label htmlFor="cavv-auth-method" className={fieldLabelClass}>
            Authentication Method
          </label>
          <select
            id="cavv-auth-method"
            value={authMethod}
            onChange={(e) => setAuthMethod(e.target.value)}
            className={selectClass}
          >
            {AUTH_METHODS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* CAVV Key Set */}
        <div className="grid grid-cols-1 sm:grid-cols-[185px_1fr] items-center gap-1.5 sm:gap-2">
          <label htmlFor="cavv-key-set" className={fieldLabelClass}>
            CAVV Key Set
          </label>
          <select
            id="cavv-key-set"
            value={cavvKeySet}
            onChange={(e) => setCavvKeySet(e.target.value)}
            className={selectClass}
          >
            {CAVV_KEY_SETS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* ECI */}
        <div className="grid grid-cols-1 sm:grid-cols-[185px_1fr] items-center gap-1.5 sm:gap-2">
          <label htmlFor="cavv-eci" className={fieldLabelClass}>
            ECI
          </label>
          <select
            id="cavv-eci"
            value={eci}
            onChange={(e) => setEci(e.target.value)}
            className={selectClass}
          >
            {ECI_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Seed */}
        <div className="grid grid-cols-1 sm:grid-cols-[185px_1fr] items-center gap-1.5 sm:gap-2">
          <label htmlFor="cavv-seed" className={fieldLabelClass}>
            Seed
          </label>
          <div className="flex gap-2">
            <input
              id="cavv-seed"
              type="text"
              value={seed}
              onChange={(e) => setSeed(e.target.value.replace(/[^0-9a-fA-F]/g, '').toUpperCase().slice(0, 4))}
              placeholder="0000"
              maxLength={4}
              className={inputClass}
            />
            <button
              type="button"
              onClick={() => setSeed(generateRandomHex(2))}
              className="h-9.5 shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
              title="Generate random 2-byte seed"
            >
              Random
            </button>
          </div>
        </div>

        {/* Transaction Date */}
        <div className="grid grid-cols-1 sm:grid-cols-[185px_1fr] items-center gap-1.5 sm:gap-2">
          <label htmlFor="cavv-tx-date" className={fieldLabelClass}>
            Transaction Date
          </label>
          <div className="flex items-center gap-2">
            <input
              id="cavv-tx-date"
              type="date"
              value={txDate}
              onChange={(e) => setTxDate(e.target.value)}
              className={inputClass}
            />
            <span
              className="shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono text-[11px] font-bold text-slate-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400"
              title="Julian Day of Year (DDD) encoded into CAVV Supplementary Data"
            >
              DDD: {julianPreview}
            </span>
          </div>
        </div>

        {/* Amount */}
        <div className="grid grid-cols-1 sm:grid-cols-[185px_1fr] items-center gap-1.5 sm:gap-2">
          <label htmlFor="cavv-amount" className={fieldLabelClass}>
            Amount
          </label>
          <div className="flex items-center gap-2">
            <input
              id="cavv-amount"
              type="text"
              inputMode="numeric"
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/\D/g, '').slice(0, 12))}
              placeholder="up to 12 positions"
              maxLength={12}
              className={inputClass}
            />
            <span
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-slate-300 text-[11px] font-bold text-slate-500 cursor-help dark:border-zinc-700 dark:text-zinc-400"
              title="Minor currency units without decimal point (e.g., 1000 = 10.00). Up to 12 digits (max 1099511627775 = 0xFFFFFFFFFF)."
            >
              i
            </span>
          </div>
        </div>

        {/* Currency Code */}
        <div className="grid grid-cols-1 sm:grid-cols-[185px_1fr] items-start gap-1.5 sm:gap-2">
          <label htmlFor="cavv-currency" className={`${fieldLabelClass} sm:pt-2`}>
            Currency Code
          </label>
          <div className="space-y-1.5">
            <input
              id="cavv-currency"
              type="text"
              inputMode="numeric"
              value={currencyCode}
              onChange={(e) => setCurrencyCode(e.target.value.replace(/\D/g, '').slice(0, 3))}
              placeholder="numeric-3 format"
              maxLength={3}
              className={inputClass}
            />
            <div className="flex flex-wrap gap-1">
              {QUICK_CURRENCIES.map((c) => (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => setCurrencyCode(c.code)}
                  className={`rounded-md border px-2 py-0.5 font-mono text-[10.5px] font-bold transition-colors ${
                    currencyCode === c.code
                      ? 'border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400'
                  }`}
                >
                  {c.code} {c.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Protocol Version */}
        <div className="grid grid-cols-1 sm:grid-cols-[185px_1fr] items-center gap-1.5 sm:gap-2">
          <label htmlFor="cavv-protocol" className={fieldLabelClass}>
            Protocol Version
          </label>
          <select
            id="cavv-protocol"
            value={protocolVersion}
            onChange={(e) => setProtocolVersion(e.target.value)}
            className={selectClass}
          >
            {PROTOCOL_VERSIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* CAVV Key */}
        <div className="grid grid-cols-1 sm:grid-cols-[185px_1fr] items-start gap-1.5 sm:gap-2">
          <label htmlFor="cavv-key" className={`${fieldLabelClass} sm:pt-2`}>
            CAVV Key
          </label>
          <div className="space-y-1.5">
            <div className="flex gap-2">
              <input
                id="cavv-key"
                type="text"
                value={cavvKey}
                onChange={(e) => setCavvKey(e.target.value.replace(/[^0-9a-fA-F\s]/g, '').toUpperCase())}
                placeholder="32 hex digits (16 bytes)"
                maxLength={39}
                spellCheck={false}
                className={inputClass}
              />
              <button
                type="button"
                onClick={() => setCavvKey(generateRandomHex(16, true))}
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

        {/* CAVV_hex Output */}
        <div className="grid grid-cols-1 sm:grid-cols-[185px_1fr] items-center gap-1.5 sm:gap-2 pt-1">
          <label htmlFor="cavv-out-hex" className={fieldLabelClass}>
            CAVV<sub className="ml-0.5 text-[10px]">hex</sub>
          </label>
          <div className="flex gap-2">
            <input
              id="cavv-out-hex"
              type="text"
              readOnly
              value={result?.cavvHex || ''}
              placeholder="40 hex characters (20 bytes)"
              className="w-full h-9.5 rounded-lg border border-slate-200 bg-slate-100 px-3 font-mono text-xs sm:text-[13px] font-bold text-slate-950 dark:border-zinc-800 dark:bg-zinc-900/90 dark:text-emerald-300"
            />
            {result?.cavvHex && (
              <button
                type="button"
                onClick={() => handleCopy('hex', 'CAVV Hex', result.cavvHex)}
                className="h-9.5 shrink-0 rounded-lg border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
              >
                {copiedKey === 'hex' ? 'Copied ✓' : 'Copy'}
              </button>
            )}
          </div>
        </div>

        {/* CAVV_Base64 Output */}
        <div className="grid grid-cols-1 sm:grid-cols-[185px_1fr] items-center gap-1.5 sm:gap-2">
          <label htmlFor="cavv-out-b64" className={fieldLabelClass}>
            CAVV<sub className="ml-0.5 text-[10px]">Base64</sub>
          </label>
          <div className="flex gap-2">
            <input
              id="cavv-out-b64"
              type="text"
              readOnly
              value={result?.cavvBase64 || ''}
              placeholder="28 Base64 characters"
              className="w-full h-9.5 rounded-lg border border-slate-200 bg-slate-100 px-3 font-mono text-xs sm:text-[13px] font-bold text-slate-950 dark:border-zinc-800 dark:bg-zinc-900/90 dark:text-blue-300"
            />
            {result?.cavvBase64 && (
              <button
                type="button"
                onClick={() => handleCopy('b64', 'CAVV Base64', result.cavvBase64)}
                className="h-9.5 shrink-0 rounded-lg border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
              >
                {copiedKey === 'b64' ? 'Copied ✓' : 'Copy'}
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="sm:ml-[193px] rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
            {error}
          </div>
        )}

        {/* Calculate Button */}
        <div className="sm:ml-[193px] flex flex-wrap items-center gap-2 pt-2">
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

      {/* Expandable 20-Byte Layout & Crypto Trace */}
      {result && showBreakdown && (
        <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-zinc-800">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-zinc-800 dark:bg-zinc-900/50 space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-zinc-300">
              20-Byte CAVV v7 (PA) Structure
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
            <div className="font-sans text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-zinc-300 mb-1">
              Retail MAC (ISO 9797-1 Alg 3) Input Blocks
            </div>
            {result.blocks.map((b) => (
              <div key={b.label} className="flex flex-wrap justify-between gap-2">
                <span className="text-slate-500 dark:text-zinc-400">{b.label}</span>
                <span className="font-bold text-slate-900 dark:text-zinc-100">{b.hex}</span>
              </div>
            ))}
            <div className="flex flex-wrap justify-between gap-2 border-t border-slate-200 pt-1.5 dark:border-zinc-800">
              <span className="text-slate-500 dark:text-zinc-400">Full 8-Byte MAC (KCV {result.keyKcv})</span>
              <span className="font-bold text-emerald-700 dark:text-emerald-400">{result.macFullHex}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CavvV7Calculator;
