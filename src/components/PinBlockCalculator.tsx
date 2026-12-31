import { type FormEvent, useCallback, useEffect, useState } from 'react';
import {
  decodeIsoPinBlock,
  encodeIsoPinBlock,
  type IsoPinBlockDecodeResult,
  type IsoPinBlockEncodeResult,
  type IsoPinBlockFormat,
} from '../utils/advancedPaymentCrypto';
import { consumeWebHandoff } from '../utils/toolChaining';

const FORMAT_INFO: Record<IsoPinBlockFormat, { title: string; badge: string; desc: string }> = {
  '0': { title: 'Format 0 (ISO-0)', badge: '3DES · 8B', desc: 'PIN ⊕ PAN (F-padded)' },
  '1': { title: 'Format 1 (ISO-1)', badge: '3DES · 8B', desc: 'Random fill, no PAN' },
  '3': { title: 'Format 3 (ISO-3)', badge: '3DES · 8B', desc: 'Random A–F ⊕ PAN' },
  '4': { title: 'Format 4 (ISO-4)', badge: 'AES · 16B', desc: 'AES-128 two-round PCI v3' },
};

const PinBlockCalculator = ({ className = '' }: { className?: string }) => {
  const [mode, setMode] = useState<'encode' | 'decode'>('encode');
  const [format, setFormat] = useState<IsoPinBlockFormat>('0');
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

  const handleCalculate = useCallback(
    (e?: FormEvent) => {
      e?.preventDefault();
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
      } catch (err) {
        setError((err as Error).message);
        setEncodeResult(null);
        setDecodeResult(null);
      }
    },
    [mode, format, pin, pan, keyHex, cipherInput]
  );

  const handleCopy = (val: string) => {
    navigator.clipboard.writeText(val);
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };

  return (
    <div className={`w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-xs overflow-hidden ${className}`}>
      {/* Compact Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/50">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-zinc-950 flex items-center justify-center font-mono text-xs font-bold shrink-0">
            PIN
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-bold text-slate-900 dark:text-white leading-tight truncate">
              ISO 9564-1 PIN Block Calculator
            </h1>
            <p className="text-[11px] font-mono text-slate-500 dark:text-zinc-400 leading-tight truncate">
              Formats 0 / 1 / 3 (3DES) &amp; Format 4 (AES-128/192/256)
            </p>
          </div>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 dark:border-zinc-800 p-0.5 bg-white dark:bg-zinc-900 text-xs">
          {(['encode', 'decode'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                setError('');
              }}
              className={`px-3 py-1 rounded-md font-semibold transition-colors ${
                mode === m
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-zinc-950'
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {m === 'encode' ? 'Encrypt' : 'Decrypt'}
            </button>
          ))}
        </div>
      </div>

      {/* Format Selector Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 px-4 py-3 border-b border-slate-200 dark:border-zinc-800 bg-slate-50/40 dark:bg-zinc-900/20">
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
              className={`text-left rounded-lg border px-3 py-2 transition-all ${
                active
                  ? 'border-blue-500 bg-blue-50/80 dark:border-blue-600 dark:bg-blue-950/35'
                  : 'border-slate-200 bg-white hover:border-slate-300 dark:border-zinc-800 dark:bg-zinc-900/60'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-bold text-slate-900 dark:text-white">{info.title}</span>
                <span className="rounded bg-slate-100 dark:bg-zinc-800 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-blue-700 dark:text-blue-300">
                  {info.badge}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-zinc-400 truncate">{info.desc}</p>
            </button>
          );
        })}
      </div>

      {/* Compact Split Body */}
      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-zinc-800">
        <form onSubmit={handleCalculate} className="lg:col-span-7 p-4 space-y-3">
          {error && (
            <div className="px-3 py-2 rounded-lg border border-red-200 bg-red-50 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </div>
          )}

          <div className={`grid gap-3 ${format === '1' ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'}`}>
            {mode === 'encode' ? (
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-1">
                  PIN (4–12 digits)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 12))}
                  placeholder="1234"
                  className="w-full h-9 px-3 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-sm tracking-widest bg-white dark:bg-zinc-900 text-slate-900 dark:text-white"
                />
              </div>
            ) : (
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-1">
                  Encrypted Block ({format === '4' ? '32 hex / AES' : '16 hex / 3DES'})
                </label>
                <input
                  type="text"
                  value={cipherInput}
                  onChange={(e) => setCipherInput(e.target.value.toUpperCase())}
                  placeholder={format === '4' ? '32 hex characters...' : '16 hex characters...'}
                  className="w-full h-9 px-3 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-white dark:bg-zinc-900 text-slate-900 dark:text-white"
                />
              </div>
            )}

            {format !== '1' && (
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-1">
                  PAN (12–19 digits)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={pan}
                  onChange={(e) => setPan(e.target.value.replace(/\D/g, '').slice(0, 19))}
                  placeholder="4532015112830366"
                  className="w-full h-9 px-3 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-sm bg-white dark:bg-zinc-900 text-slate-900 dark:text-white"
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-1">
              {format === '4' ? 'AES PEK / ZPK (32, 48, or 64 Hex)' : '3DES PEK / ZPK (16, 32, or 48 Hex)'}
            </label>
            <input
              type="text"
              value={keyHex}
              onChange={(e) => setKeyHex(e.target.value.toUpperCase())}
              placeholder="0123456789ABCDEFFEDCBA9876543210"
              className="w-full h-9 px-3 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs tracking-wider bg-white dark:bg-zinc-900 text-slate-900 dark:text-white"
            />
          </div>

          <button
            type="submit"
            className="w-full h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold tracking-wide transition-colors"
          >
            {mode === 'encode' ? `Calculate Format ${format} PIN Block` : `Decrypt Format ${format} PIN Block`}
          </button>
        </form>

        {/* Right: Result Panel */}
        <div className="lg:col-span-5 p-4 bg-slate-50/50 dark:bg-zinc-900/25 flex flex-col justify-center">
          {encodeResult ? (
            <div className="space-y-3">
              <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-950 p-3 text-white">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                    Format {encodeResult.format} ({encodeResult.algorithm}) · KCV {encodeResult.keyKcv}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(encodeResult.encryptedBlock)}
                    className="rounded px-2 py-0.5 text-[10px] font-semibold bg-zinc-800 text-emerald-300 hover:bg-zinc-700"
                  >
                    {copied ? 'Copied ✓' : 'Copy'}
                  </button>
                </div>
                <div className="font-mono text-base font-bold tracking-wider text-emerald-300 break-all">
                  {encodeResult.encryptedBlock}
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3">
                <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-1.5">
                  Derivation Steps
                </div>
                <div className="space-y-1 font-mono text-[11px] text-slate-700 dark:text-zinc-300 break-all">
                  {encodeResult.steps.map((s, idx) => (
                    <div key={idx}>{s}</div>
                  ))}
                </div>
              </div>
            </div>
          ) : decodeResult ? (
            <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3.5 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800 dark:text-zinc-200">
                  Decrypted Format {decodeResult.format}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                    decodeResult.valid
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300'
                  }`}
                >
                  {decodeResult.valid ? 'VALID' : 'INVALID'}
                </span>
              </div>
              <div className="font-mono text-2xl font-bold tracking-[0.2em] text-slate-900 dark:text-white">
                {decodeResult.valid ? decodeResult.pin : '—'}
              </div>
              <div className="font-mono text-[11px] text-slate-500 dark:text-zinc-400">
                Clear Field: {decodeResult.clearPinField}
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-6 px-4 rounded-lg border border-dashed border-slate-200 dark:border-zinc-800">
              <div className="font-mono text-lg font-bold tracking-widest text-slate-300 dark:text-zinc-700 mb-1">
                ISO-{format}
              </div>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                Click Calculate to generate or decrypt the PIN block.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PinBlockCalculator;
