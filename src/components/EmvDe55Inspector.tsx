import { useEffect, useMemo, useState } from 'react';
import {
  inspectDe55,
  SAMPLE_DE55_HEX,
  type De55DecodedSummary,
} from '../utils/emvDe55Inspector';
import { consumeWebHandoff } from '../utils/toolChaining';

const EmvDe55Inspector = ({ className = '' }: { className?: string }) => {
  const [hexInput, setHexInput] = useState(SAMPLE_DE55_HEX);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    const handoff = consumeWebHandoff();
    if (handoff?.tlvHex) {
      setHexInput(handoff.tlvHex);
    }
  }, []);

  const { summary, error } = useMemo((): { summary: De55DecodedSummary | null; error: string } => {
    if (!hexInput.trim()) return { summary: null, error: '' };
    try {
      return { summary: inspectDe55(hexInput), error: '' };
    } catch (e) {
      return { summary: null, error: (e as Error).message };
    }
  }, [hexInput]);

  const handleCopy = (label: string, val: string) => {
    navigator.clipboard.writeText(val);
    setCopied(label);
    setTimeout(() => setCopied(null), 1400);
  };

  return (
    <div className={`w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-xs p-4 sm:p-5 ${className}`}>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            All-in-One DE 55 / EMV Chip Inspector
          </h2>
          <p className="text-xs font-medium text-slate-600 dark:text-zinc-400 mt-1">
            Paste raw ISO 8583 Field 55 hex once to parse TLV and inline-decode TVR (95), TSI (9B), AIP (82), Terminal Caps (9F33), CVM Results (9F34), IAD (9F10), CID (9F27), Amount (9F02) &amp; Currency (5F2A).
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setHexInput(SAMPLE_DE55_HEX)}
            className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 dark:border-blue-800/60 dark:bg-blue-950/40 dark:text-blue-300"
          >
            Load Sample DE 55
          </button>
          <button
            type="button"
            onClick={() => setHexInput('')}
            className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
          >
            Clear
          </button>
        </div>
      </div>

      <div className="mb-5">
        <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
          Raw DE 55 / EMV TLV Hex Payload
        </label>
        <textarea
          value={hexInput}
          onChange={(e) => setHexInput(e.target.value.toUpperCase())}
          rows={3}
          placeholder="9F2608...9F2701809505..."
          className="w-full px-3 py-2.5 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-slate-50 dark:bg-zinc-900 text-slate-950 dark:text-zinc-100 focus:outline-none focus:border-blue-500"
        />
      </div>

      {error && (
        <div className="mb-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300">
          {error}
        </div>
      )}

      {summary && (
        <div className="space-y-5">
          {/* Top Outcome Badges */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="rounded-xl border border-blue-200/80 bg-blue-50/50 p-3 dark:border-blue-900/50 dark:bg-blue-950/25">
              <div className="text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                Cryptogram (9F27)
              </div>
              <div className="mt-1 font-mono text-lg font-bold text-slate-950 dark:text-white">
                {summary.cryptogram?.type || 'N/A'}
              </div>
              <div className="text-[11px] font-medium text-slate-600 dark:text-zinc-300 truncate">
                {summary.cryptogram?.cidHex ? `CID 0x${summary.cryptogram.cidHex}` : 'Not present'}
              </div>
            </div>

            <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-3 dark:border-emerald-900/50 dark:bg-emerald-950/25">
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Amount &amp; Currency
              </div>
              <div className="mt-1 font-mono text-lg font-bold text-slate-950 dark:text-white">
                {summary.amount?.formattedAmount || '—'}{' '}
                <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  {summary.amount?.currencyAlpha || summary.amount?.currencyCode || ''}
                </span>
              </div>
              <div className="text-[11px] font-medium text-slate-600 dark:text-zinc-300 truncate">
                {summary.amount?.txDate || 'No date'} · {summary.amount?.txTypeLabel || '—'}
              </div>
            </div>

            <div className="rounded-xl border border-violet-200/80 bg-violet-50/50 p-3 dark:border-violet-900/50 dark:bg-violet-950/25">
              <div className="text-[10px] font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">
                CVM Result (9F34)
              </div>
              <div className="mt-1 text-sm font-bold text-slate-950 dark:text-white truncate">
                {summary.cvmResults?.result || 'N/A'}
              </div>
              <div className="text-[11px] font-medium text-slate-600 dark:text-zinc-300 truncate">
                {summary.cvmResults?.method || 'Not present'}
              </div>
            </div>

            <div className="rounded-xl border border-amber-200/80 bg-amber-50/50 p-3 dark:border-amber-900/50 dark:bg-amber-950/25">
              <div className="text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                Parsed Tags &amp; TVR
              </div>
              <div className="mt-1 font-mono text-lg font-bold text-slate-950 dark:text-white">
                {summary.flatTags.size} tags
              </div>
              <div className="text-[11px] font-medium text-slate-600 dark:text-zinc-300">
                {summary.tvr ? `${summary.tvr.activeFlags.length} TVR bits set` : 'No TVR'}
              </div>
            </div>
          </div>

          {/* Warnings */}
          {summary.warnings.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 dark:border-amber-900/50 dark:bg-amber-950/25">
              <div className="text-xs font-bold text-amber-800 dark:text-amber-300 mb-1">Alerts &amp; Warnings</div>
              <ul className="list-disc pl-4 space-y-0.5 text-xs font-medium text-amber-700 dark:text-amber-200">
                {summary.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Inline Decoded Cards Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {summary.cryptogram && (
              <div className="rounded-xl border border-slate-200 dark:border-zinc-800 p-4 bg-slate-50/60 dark:bg-zinc-900/40">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-zinc-200">
                    Cryptogram &amp; Session (9F26 / 9F27 / 9F36 / 9F37)
                  </h3>
                  <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
                    {summary.cryptogram.type}
                  </span>
                </div>
                <p className="text-xs font-medium text-slate-600 dark:text-zinc-300 mb-2">
                  {summary.cryptogram.meaning}
                </p>
                <div className="space-y-1.5 text-xs">
                  {summary.cryptogram.arqcHex && (
                    <div className="flex justify-between font-mono">
                      <span className="text-slate-500">9F26 ARQC/TC:</span>
                      <button
                        type="button"
                        onClick={() => handleCopy('9F26', summary.cryptogram!.arqcHex!)}
                        className="font-bold text-slate-900 dark:text-white hover:text-blue-600"
                      >
                        {summary.cryptogram.arqcHex} {copied === '9F26' ? '✓' : ''}
                      </button>
                    </div>
                  )}
                  {summary.cryptogram.atcHex && (
                    <div className="flex justify-between font-mono">
                      <span className="text-slate-500">9F36 ATC:</span>
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {summary.cryptogram.atcHex} ({parseInt(summary.cryptogram.atcHex, 16)})
                      </span>
                    </div>
                  )}
                  {summary.cryptogram.unpredictableNumber && (
                    <div className="flex justify-between font-mono">
                      <span className="text-slate-500">9F37 Unpredictable No:</span>
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {summary.cryptogram.unpredictableNumber}
                      </span>
                    </div>
                  )}
                  {summary.aid && (
                    <div className="flex justify-between font-mono">
                      <span className="text-slate-500">AID:</span>
                      <span className="font-semibold text-slate-900 dark:text-white">{summary.aid}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {summary.cvmResults && (
              <div className="rounded-xl border border-slate-200 dark:border-zinc-800 p-4 bg-slate-50/60 dark:bg-zinc-900/40">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-zinc-200">
                    CVM Results (Tag 9F34)
                  </h3>
                  <span className="font-mono text-xs font-bold text-violet-700 dark:text-violet-300">
                    {summary.cvmResults.hex}
                  </span>
                </div>
                <div className="space-y-1.5 text-xs">
                  <div>
                    <span className="text-slate-500">Method: </span>
                    <span className="font-semibold text-slate-900 dark:text-white">{summary.cvmResults.method}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Condition: </span>
                    <span className="font-semibold text-slate-900 dark:text-white">{summary.cvmResults.condition}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Outcome: </span>
                    <span className="font-bold text-emerald-700 dark:text-emerald-400">{summary.cvmResults.result}</span>
                  </div>
                </div>
              </div>
            )}

            {summary.tvr && (
              <div className="rounded-xl border border-slate-200 dark:border-zinc-800 p-4 bg-slate-50/60 dark:bg-zinc-900/40">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-zinc-200">
                    TVR — Terminal Verification Results (Tag 95)
                  </h3>
                  <span className="font-mono text-xs font-bold text-amber-700 dark:text-amber-300">
                    {summary.tvr.hex}
                  </span>
                </div>
                {summary.tvr.activeFlags.length === 0 ? (
                  <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">All TVR bits are 0 (clean)</p>
                ) : (
                  <ul className="space-y-1 text-xs">
                    {summary.tvr.activeFlags.map((f, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="shrink-0 rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                          B{f.byte}b{f.bit}
                        </span>
                        <span className="font-medium text-slate-800 dark:text-zinc-200">{f.label}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {summary.tsi && (
              <div className="rounded-xl border border-slate-200 dark:border-zinc-800 p-4 bg-slate-50/60 dark:bg-zinc-900/40">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-zinc-200">
                    TSI — Transaction Status Info (Tag 9B)
                  </h3>
                  <span className="font-mono text-xs font-bold text-cyan-700 dark:text-cyan-300">
                    {summary.tsi.hex}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {summary.tsi.activeFlags.length === 0 ? (
                    <span className="text-xs text-slate-500">No TSI bits set</span>
                  ) : (
                    summary.tsi.activeFlags.map((f, i) => (
                      <span
                        key={i}
                        className="rounded-full bg-cyan-100/80 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-800 dark:bg-cyan-900/40 dark:text-cyan-200"
                      >
                        {f.label}
                      </span>
                    ))
                  )}
                </div>
              </div>
            )}

            {summary.aip && (
              <div className="rounded-xl border border-slate-200 dark:border-zinc-800 p-4 bg-slate-50/60 dark:bg-zinc-900/40">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-zinc-200">
                    AIP — Application Interchange Profile (Tag 82)
                  </h3>
                  <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    {summary.aip.hex}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {summary.aip.activeFlags.map((f, i) => (
                    <span
                      key={i}
                      className="rounded-full bg-emerald-100/80 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200"
                    >
                      {f.label}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {summary.terminalCaps && (
              <div className="rounded-xl border border-slate-200 dark:border-zinc-800 p-4 bg-slate-50/60 dark:bg-zinc-900/40">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-zinc-200">
                    Terminal Capabilities (Tag 9F33)
                  </h3>
                  <span className="font-mono text-xs font-bold text-blue-700 dark:text-blue-300">
                    {summary.terminalCaps.hex}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {summary.terminalCaps.activeFlags.map((f, i) => (
                    <span
                      key={i}
                      className="rounded-full bg-blue-100/80 px-2.5 py-0.5 text-[11px] font-semibold text-blue-800 dark:bg-blue-900/40 dark:text-blue-200"
                    >
                      {f.label}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {summary.iad && (
              <div className="rounded-xl border border-slate-200 dark:border-zinc-800 p-4 bg-slate-50/60 dark:bg-zinc-900/40 lg:col-span-2">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-zinc-200">
                    IAD / CVR — Issuer Application Data (Tag 9F10)
                  </h3>
                  <span className="font-mono text-xs font-bold text-rose-700 dark:text-rose-300">
                    {summary.iad.hex}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2 text-xs">
                  {summary.iad.notes.map((n, i) => (
                    <span
                      key={i}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-800 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
                    >
                      {n}
                    </span>
                  ))}
                  {summary.iad.cvrHex && (
                    <span className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 font-mono font-bold text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
                      CVR: {summary.iad.cvrHex}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Complete Parsed TLV Table */}
          <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-zinc-800">
            <div className="bg-slate-50 dark:bg-zinc-900 px-4 py-2.5 border-b border-slate-200 dark:border-zinc-800 text-xs font-bold text-slate-800 dark:text-zinc-200">
              All Parsed DE 55 TLV Tags ({summary.flatTags.size})
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/70 dark:bg-zinc-900/60 text-[11px] uppercase text-slate-500 dark:text-zinc-400">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Tag</th>
                    <th className="px-3 py-2 font-semibold">Name</th>
                    <th className="px-3 py-2 font-semibold">Len</th>
                    <th className="px-3 py-2 font-semibold">Value (Hex)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                  {Array.from(summary.flatTags.values()).map((t) => (
                    <tr key={t.tag} className="hover:bg-slate-50 dark:hover:bg-zinc-900/40">
                      <td className="px-3 py-2 font-mono font-bold text-blue-700 dark:text-blue-400">{t.tag}</td>
                      <td className="px-3 py-2 font-medium text-slate-800 dark:text-zinc-200">{t.tagName}</td>
                      <td className="px-3 py-2 font-mono text-slate-600 dark:text-zinc-400">{t.length}B</td>
                      <td className="px-3 py-2 font-mono break-all text-slate-900 dark:text-zinc-100">{t.rawValue}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EmvDe55Inspector;
