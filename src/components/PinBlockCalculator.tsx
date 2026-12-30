import { useCallback, useEffect, useState } from 'react';
import {
  decodeIsoPinBlock,
  encodeIsoPinBlock,
  type IsoPinBlockDecodeResult,
  type IsoPinBlockEncodeResult,
  type IsoPinBlockFormat,
} from '../utils/advancedPaymentCrypto';
import { consumeWebHandoff } from '../utils/toolChaining';

const FORMAT_INFO: Record<IsoPinBlockFormat, { title: string; badge: string; desc: string }> = {
  '0': { title: 'Format 0 (ISO-0)', badge: '3DES · 8B', desc: 'PIN XOR PAN (F-padded). Classic banking standard.' },
  '1': { title: 'Format 1 (ISO-1)', badge: '3DES · 8B', desc: 'Random fill, no PAN required (for non-PAN transactions).' },
  '3': { title: 'Format 3 (ISO-3)', badge: '3DES · 8B', desc: 'Random A–F fill XOR PAN (enhanced 3DES security).' },
  '4': { title: 'Format 4 (ISO-4)', badge: 'AES · 16B', desc: 'Modern PCI PIN v3 / Visa / Mastercard AES-128 two-round block.' },
};

const PinBlockCalculator = ({ className = '' }: { className?: string }) => {
  const [mode, setMode] = useState<'encode' | 'decode'>('encode');
  const [format, setFormat] = useState<IsoPinBlockFormat>('4');
  const [pan, setPan] = useState('4532015112830366');
  const [pin, setPin] = useState('1234');
  const [keyHex, setKeyHex] = useState('0123456789ABCDEFFEDCBA9876543210');
  const [cipherInput, setCipherInput] = useState('');
  const [encodeResult, setEncodeResult] = useState<IsoPinBlockEncodeResult | null>(null);
  const [decodeResult, setDecodeResult] = useState<IsoPinBlockDecodeResult | null>(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const handoff = consumeWebHandoff();
    if (handoff) {
      if (handoff.pan) setPan(handoff.pan);
      if (handoff.pin) setPin(handoff.pin);
      if (handoff.keyHex) setKeyHex(handoff.keyHex);
    }
  }, []);

  const handleCalculate = useCallback(() => {
    setError('');
    try {
      if (mode === 'encode') {
        const res = encodeIsoPinBlock({ format, pin, pan, keyHex });
        setEncodeResult(res);
        setCipherInput(res.encryptedBlock);
        setDecodeResult(null);
      } else {
        const res = decodeIsoPinBlock({ format, encryptedBlockHex: cipherInput, pan, keyHex });
        setDecodeResult(res);
        setEncodeResult(null);
      }
    } catch (e) {
      setError((e as Error).message);
      setEncodeResult(null);
      setDecodeResult(null);
    }
  }, [mode, format, pin, pan, keyHex, cipherInput]);

  const handleCopy = (val: string) => {
    navigator.clipboard.writeText(val);
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };

  return (
    <div className={`w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl p-5 sm:p-6 ${className}`}>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-950 dark:text-white">
            ISO 9564-1 PIN Block Calculator (Formats 0, 1, 3 &amp; Format 4 AES)
          </h2>
          <p className="text-xs font-medium text-slate-600 dark:text-zinc-400 mt-1">
            Generate and decrypt ISO 9564-1 PIN blocks with 3DES (Formats 0/1/3) and modern AES-128/192/256 (Format 4).
          </p>
        </div>

        <div className="inline-flex rounded-full border border-slate-200 dark:border-zinc-800 p-0.5 bg-slate-50 dark:bg-zinc-900">
          {(['encode', 'decode'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                setError('');
              }}
              className={`px-3.5 py-1 text-xs font-bold rounded-full transition-colors ${
                mode === m
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {m === 'encode' ? 'Encrypt PIN Block' : 'Decrypt / Verify'}
            </button>
          ))}
        </div>
      </div>

      {/* Format Selector Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 mb-5">
        {(['0', '1', '3', '4'] as IsoPinBlockFormat[]).map((f) => {
          const active = format === f;
          const info = FORMAT_INFO[f];
          return (
            <button
              key={f}
              type="button"
              onClick={() => {
                setFormat(f);
                setEncodeResult(null);
                setDecodeResult(null);
                setError('');
              }}
              className={`text-left rounded-xl border p-3 transition-all ${
                active
                  ? 'border-blue-500 bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/35'
                  : 'border-slate-200 bg-slate-50/50 hover:border-slate-300 dark:border-zinc-800 dark:bg-zinc-900/40'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-bold text-slate-950 dark:text-white">{info.title}</span>
                <span className="rounded-full bg-white dark:bg-zinc-800 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-blue-700 dark:text-blue-300">
                  {info.badge}
                </span>
              </div>
              <p className="mt-1 text-[11px] font-medium text-slate-600 dark:text-zinc-400 line-clamp-2">
                {info.desc}
              </p>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        {mode === 'encode' ? (
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5">
              PIN (4–12 digits)
            </label>
            <input
              type="text"
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 12))}
              placeholder="1234"
              className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-sm bg-slate-50 dark:bg-zinc-900 text-slate-950 dark:text-white"
            />
          </div>
        ) : (
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5">
              Encrypted PIN Block ({format === '4' ? '32 hex chars / 16B AES' : '16 hex chars / 8B 3DES'})
            </label>
            <input
              type="text"
              value={cipherInput}
              onChange={(e) => setCipherInput(e.target.value.toUpperCase())}
              placeholder={format === '4' ? '32 hex characters...' : '16 hex characters...'}
              className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-slate-50 dark:bg-zinc-900 text-slate-950 dark:text-white"
            />
          </div>
        )}

        {format !== '1' && (
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5">
              PAN (12–19 digits)
            </label>
            <input
              type="text"
              value={pan}
              onChange={(e) => setPan(e.target.value)}
              placeholder="4532015112830366"
              className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-sm bg-slate-50 dark:bg-zinc-900 text-slate-950 dark:text-white"
            />
          </div>
        )}

        <div className={format === '1' ? 'md:col-span-1' : 'md:col-span-2'}>
          <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5">
            {format === '4'
              ? 'AES PIN Encryption Key — PEK / ZPK (32, 48, or 64 hex chars)'
              : '3DES PIN Encryption Key — PEK / ZPK (16, 32, or 48 hex chars)'}
          </label>
          <input
            type="text"
            value={keyHex}
            onChange={(e) => setKeyHex(e.target.value.toUpperCase())}
            placeholder="0123456789ABCDEFFEDCBA9876543210"
            className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-slate-50 dark:bg-zinc-900 text-slate-950 dark:text-white"
          />
        </div>
      </div>

      <button
        type="button"
        onClick={handleCalculate}
        className="mb-5 px-5 py-2 rounded-full bg-linear-to-r from-blue-600 to-cyan-600 text-white text-xs font-bold shadow-xs hover:opacity-95"
      >
        {mode === 'encode' ? `Calculate Format ${format} PIN Block` : `Decrypt Format ${format} PIN Block`}
      </button>

      {error && (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300">
          {error}
        </div>
      )}

      {encodeResult && (
        <div className="space-y-4">
          <div className="rounded-xl border border-emerald-200 bg-slate-950 p-4 text-white">
            <div className="flex items-center justify-between mb-1">
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                Encrypted Format {encodeResult.format} PIN Block ({encodeResult.algorithm}) · Key KCV {encodeResult.keyKcv}
              </span>
              <button
                type="button"
                onClick={() => handleCopy(encodeResult.encryptedBlock)}
                className="rounded-full bg-emerald-900/70 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300 hover:bg-emerald-800"
              >
                {copied ? 'Copied ✓' : 'Copy'}
              </button>
            </div>
            <div className="font-mono text-base sm:text-lg font-bold tracking-wider text-emerald-300 break-all">
              {encodeResult.encryptedBlock}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/40 p-4">
            <div className="text-xs font-bold text-slate-800 dark:text-zinc-200 mb-2">Step-by-Step Derivation</div>
            <div className="space-y-1.5 font-mono text-[11px] text-slate-700 dark:text-zinc-300 break-all">
              {encodeResult.steps.map((s, idx) => (
                <div key={idx}>{s}</div>
              ))}
            </div>
          </div>
        </div>
      )}

      {decodeResult && (
        <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/40 p-4 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-800 dark:text-zinc-200">Decrypted Format {decodeResult.format} Result</span>
            <span
              className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold ${
                decodeResult.valid
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                  : 'bg-rose-100 text-rose-800 dark:bg-rose-950/50 dark:text-rose-300'
              }`}
            >
              {decodeResult.valid ? 'VALID PIN BLOCK' : 'INVALID FORMAT / KEY'}
            </span>
          </div>
          <div className="font-mono text-lg font-bold text-blue-700 dark:text-blue-300">
            Extracted PIN: {decodeResult.valid ? decodeResult.pin : '—'}
          </div>
          <div className="font-mono text-[11px] text-slate-600 dark:text-zinc-400">
            Clear PIN Field: {decodeResult.clearPinField}
          </div>
        </div>
      )}
    </div>
  );
};

export default PinBlockCalculator;
