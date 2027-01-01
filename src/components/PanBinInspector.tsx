'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { inspectPanOrBin } from '../utils/advancedPaymentCrypto';
import { consumeWebHandoff, saveWebHandoff } from '../utils/toolChaining';

const SAMPLE_PANS = [
  { label: 'Visa', value: '4532015112830366' },
  { label: 'Mastercard', value: '5425233430109903' },
  { label: 'TakaPay (NPSB)', value: '6400000012345677' },
  { label: 'Amex', value: '378282246310005' },
];

const PanBinInspector = ({ className = '' }: { className?: string }) => {
  const router = useRouter();
  const [input, setInput] = useState(SAMPLE_PANS[0].value);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    const handoff = consumeWebHandoff();
    if (handoff?.pan) setInput(handoff.pan);
  }, []);

  const { info, error } = useMemo(() => {
    if (!input.trim()) return { info: null, error: '' };
    try {
      return { info: inspectPanOrBin(input), error: '' };
    } catch (e) {
      return { info: null, error: (e as Error).message };
    }
  }, [input]);

  const handleCopy = (label: string, val: string) => {
    navigator.clipboard.writeText(val);
    setCopied(label);
    setTimeout(() => setCopied(null), 1400);
  };

  const handleSendTo = (targetTool: string) => {
    if (!info) return;
    saveWebHandoff({
      sourceTool: 'panbin',
      timestamp: Date.now(),
      pan: info.luhnValid ? info.rawDigits : info.suggestedValidPan,
    });
    router.push(`/app/${targetTool}`);
  };

  return (
    <div className={`w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-xs p-4 sm:p-5 ${className}`}>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            PAN / BIN Inspector &amp; Luhn Toolkit
          </h2>
          <p className="text-xs font-medium text-slate-600 dark:text-zinc-400 mt-1">
            Validate/compute Luhn check digits, detect card scheme &amp; TakaPay/NPSB BINs, format PCI-masked PANs, and generate SHA-256 PAN token hashes.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {SAMPLE_PANS.map((s) => (
            <button
              key={s.label}
              type="button"
              onClick={() => setInput(s.value)}
              className="px-2.5 py-1 text-xs font-semibold rounded-full border border-slate-200 bg-slate-50 text-slate-700 hover:bg-blue-50 hover:text-blue-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-5">
        <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5">
          PAN or 6/8-Digit BIN
        </label>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="4532 0151 1283 0366 or 640000"
          className="w-full px-3.5 py-2.5 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-sm bg-slate-50 dark:bg-zinc-900 text-slate-950 dark:text-white focus:outline-none focus:border-blue-500"
        />
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300">
          {error}
        </div>
      )}

      {info && (
        <div className="space-y-4">
          {/* Status Row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="rounded-xl border border-blue-200/80 bg-blue-50/50 p-3 dark:border-blue-900/50 dark:bg-blue-950/25">
              <div className="text-[10px] font-bold uppercase text-blue-600 dark:text-blue-400">Scheme</div>
              <div className="mt-1 text-base font-bold text-slate-950 dark:text-white">{info.scheme}</div>
              <div className="text-[11px] font-medium text-slate-600 dark:text-zinc-300 truncate">{info.schemeCategory}</div>
            </div>

            <div
              className={`rounded-xl border p-3 ${
                info.luhnValid
                  ? 'border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/50 dark:bg-emerald-950/25'
                  : 'border-rose-200 bg-rose-50/50 dark:border-rose-900/50 dark:bg-rose-950/25'
              }`}
            >
              <div className="text-[10px] font-bold uppercase text-slate-600 dark:text-zinc-400">Luhn Check</div>
              <div
                className={`mt-1 font-mono text-base font-bold ${
                  info.luhnValid ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'
                }`}
              >
                {info.luhnValid ? 'VALID ✓' : `INVALID (Exp: ${info.expectedCheckDigit})`}
              </div>
              <div className="text-[11px] font-medium text-slate-600 dark:text-zinc-300">{info.length} digits</div>
            </div>

            <div className="rounded-xl border border-violet-200/80 bg-violet-50/50 p-3 dark:border-violet-900/50 dark:bg-violet-950/25">
              <div className="text-[10px] font-bold uppercase text-violet-600 dark:text-violet-400">6-Digit / 8-Digit BIN</div>
              <div className="mt-1 font-mono text-base font-bold text-slate-950 dark:text-white">
                {info.bin6} / {info.bin8}
              </div>
              <div className="text-[11px] font-medium text-slate-600 dark:text-zinc-300">ISO/IEC 7812 IIN</div>
            </div>

            <div className="rounded-xl border border-amber-200/80 bg-amber-50/50 p-3 dark:border-amber-900/50 dark:bg-amber-950/25">
              <div className="text-[10px] font-bold uppercase text-amber-600 dark:text-amber-400">PCI Masked (6+4)</div>
              <div className="mt-1 font-mono text-sm font-bold text-slate-950 dark:text-white truncate">
                {info.maskedPci}
              </div>
              <div className="text-[11px] font-medium text-slate-600 dark:text-zinc-300">{info.maskedLast4}</div>
            </div>
          </div>

          {/* Detail Rows */}
          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-zinc-800 dark:border-zinc-800">
            {[
              { label: 'Issuer / Range Hint', val: info.issuerHint, mono: false },
              { label: 'Formatted PAN', val: info.formattedPan, mono: true },
              { label: 'Luhn-Valid PAN Suggestion', val: info.suggestedValidPan, mono: true },
              { label: 'ISO Format 0 PAN Block', val: info.panBlockFormat0, mono: true },
              { label: 'SHA-256 PAN Token Hash', val: info.sha256Hash, mono: true },
            ].map((row) => (
              <div key={row.label} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs">
                <span className="font-semibold text-slate-600 dark:text-zinc-400">{row.label}</span>
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`${row.mono ? 'font-mono' : ''} font-semibold text-slate-950 dark:text-white break-all`}>
                    {row.val}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(row.label, row.val)}
                    className="shrink-0 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-600 hover:bg-blue-50 hover:text-blue-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                  >
                    {copied === row.label ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Send To Tool Chaining */}
          <div className="rounded-xl border border-blue-200/80 bg-blue-50/40 p-3.5 dark:border-blue-900/50 dark:bg-blue-950/20">
            <div className="text-[11px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300 mb-2">
              Send PAN Directly To Tool →
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'pinblock', label: 'PIN Block Calc' },
                { id: 'visapvv', label: 'Visa PVV' },
                { id: 'cvvcalc', label: 'CVV Calculator' },
                { id: 'trackgen', label: 'Track Generator' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleSendTo(t.id)}
                  className="rounded-full border border-blue-200 bg-white px-3 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-600 hover:text-white transition-colors dark:border-blue-800 dark:bg-zinc-900 dark:text-blue-300 dark:hover:bg-blue-600 dark:hover:text-white"
                >
                  {t.label} →
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PanBinInspector;
