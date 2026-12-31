import { useMemo, useState } from 'react';
import {
  compareIso8583Messages,
  SAMPLE_ISO_REQ,
  SAMPLE_ISO_RES,
  type FieldDiffStatus,
} from '../utils/iso8583Comparator';

const STATUS_BADGE: Record<FieldDiffStatus, string> = {
  MATCH: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300',
  DIFF: 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300',
  ONLY_A: 'bg-rose-100 text-rose-800 dark:bg-rose-950/50 dark:text-rose-300',
  ONLY_B: 'bg-blue-100 text-blue-800 dark:bg-blue-950/50 dark:text-blue-300',
};

const Iso8583Comparator = ({ className = '' }: { className?: string }) => {
  const [msgA, setMsgA] = useState(SAMPLE_ISO_REQ);
  const [msgB, setMsgB] = useState(SAMPLE_ISO_RES);
  const [hasLengthPrefix, setHasLengthPrefix] = useState(false);
  const [hasTPDU, setHasTPDU] = useState(false);
  const [filter, setFilter] = useState<'ALL' | 'CHANGES' | FieldDiffStatus>('ALL');

  const { result, error } = useMemo(() => {
    if (!msgA.trim() || !msgB.trim()) return { result: null, error: '' };
    try {
      return {
        result: compareIso8583Messages(msgA, msgB, { hasLengthPrefix, hasTPDU }),
        error: '',
      };
    } catch (e) {
      return { result: null, error: (e as Error).message };
    }
  }, [msgA, msgB, hasLengthPrefix, hasTPDU]);

  const filteredRows = useMemo(() => {
    if (!result) return [];
    if (filter === 'ALL') return result.rows;
    if (filter === 'CHANGES') return result.rows.filter((r) => r.status !== 'MATCH');
    return result.rows.filter((r) => r.status === filter);
  }, [result, filter]);

  return (
    <div className={`w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-xs p-4 sm:p-5 ${className}`}>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            ISO 8583 Message Comparator (Request vs. Response Diff)
          </h2>
          <p className="text-xs font-medium text-slate-600 dark:text-zinc-400 mt-1">
            Compare two ISO 8583 messages side-by-side to spot added, missing, and mismatched Data Elements instantly.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setMsgA(SAMPLE_ISO_REQ);
              setMsgB(SAMPLE_ISO_RES);
            }}
            className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 dark:border-blue-800/60 dark:bg-blue-950/40 dark:text-blue-300"
          >
            Load 0100 vs 0110 Sample
          </button>
          <button
            type="button"
            onClick={() => {
              setMsgA('');
              setMsgB('');
            }}
            className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
          >
            Clear
          </button>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-4 text-xs">
        <label className="inline-flex items-center gap-2 font-semibold text-slate-700 dark:text-zinc-300 cursor-pointer">
          <input
            type="checkbox"
            checked={hasLengthPrefix}
            onChange={(e) => setHasLengthPrefix(e.target.checked)}
            className="rounded border-slate-300"
          />
          2-Byte Length Prefix
        </label>
        <label className="inline-flex items-center gap-2 font-semibold text-slate-700 dark:text-zinc-300 cursor-pointer">
          <input
            type="checkbox"
            checked={hasTPDU}
            onChange={(e) => setHasTPDU(e.target.checked)}
            className="rounded border-slate-300"
          />
          5-Byte TPDU Header
        </label>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-5">
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5">
            Message A (e.g. Request / Passing)
          </label>
          <textarea
            value={msgA}
            onChange={(e) => setMsgA(e.target.value)}
            rows={4}
            placeholder="Paste ISO 8583 Message A..."
            className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-slate-50 dark:bg-zinc-900 text-slate-950 dark:text-zinc-100"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5">
            Message B (e.g. Response / Failing)
          </label>
          <textarea
            value={msgB}
            onChange={(e) => setMsgB(e.target.value)}
            rows={4}
            placeholder="Paste ISO 8583 Message B..."
            className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-slate-50 dark:bg-zinc-900 text-slate-950 dark:text-zinc-100"
          />
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300">
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-4">
          {/* Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            <div className="rounded-xl border border-slate-200 dark:border-zinc-800 p-3 bg-slate-50/70 dark:bg-zinc-900/50">
              <div className="text-[10px] font-bold uppercase text-slate-500">MTI A → B</div>
              <div className="mt-1 font-mono text-sm font-bold text-slate-950 dark:text-white">
                {result.mtiA} → {result.mtiB}
              </div>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 dark:border-emerald-900/50 dark:bg-emerald-950/25">
              <div className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400">Matched</div>
              <div className="mt-1 font-mono text-lg font-bold text-emerald-800 dark:text-emerald-300">
                {result.summary.matched}
              </div>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3 dark:border-amber-900/50 dark:bg-amber-950/25">
              <div className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-400">Mismatched</div>
              <div className="mt-1 font-mono text-lg font-bold text-amber-800 dark:text-amber-300">
                {result.summary.different}
              </div>
            </div>
            <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-3 dark:border-rose-900/50 dark:bg-rose-950/25">
              <div className="text-[10px] font-bold uppercase text-rose-700 dark:text-rose-400">Only in A</div>
              <div className="mt-1 font-mono text-lg font-bold text-rose-800 dark:text-rose-300">
                {result.summary.onlyA}
              </div>
            </div>
            <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-3 dark:border-blue-900/50 dark:bg-blue-950/25">
              <div className="text-[10px] font-bold uppercase text-blue-700 dark:text-blue-400">Only in B</div>
              <div className="mt-1 font-mono text-lg font-bold text-blue-800 dark:text-blue-300">
                {result.summary.onlyB}
              </div>
            </div>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['ALL', `All (${result.summary.total})`],
                ['CHANGES', `Changes (${result.summary.different + result.summary.onlyA + result.summary.onlyB})`],
                ['DIFF', `Diff (${result.summary.different})`],
                ['ONLY_A', `Only A (${result.summary.onlyA})`],
                ['ONLY_B', `Only B (${result.summary.onlyB})`],
                ['MATCH', `Matched (${result.summary.matched})`],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setFilter(id)}
                className={`rounded-full px-3 py-1 text-xs font-semibold border transition-colors ${
                  filter === id
                    ? 'border-blue-600 bg-blue-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Diff Table */}
          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-zinc-800">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-zinc-900 text-[11px] uppercase text-slate-500 dark:text-zinc-400">
                <tr>
                  <th className="px-3 py-2 font-semibold">DE</th>
                  <th className="px-3 py-2 font-semibold">Field Name</th>
                  <th className="px-3 py-2 font-semibold">Status</th>
                  <th className="px-3 py-2 font-semibold">Message A</th>
                  <th className="px-3 py-2 font-semibold">Message B</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                {filteredRows.map((row) => (
                  <tr
                    key={row.field}
                    className={
                      row.status === 'DIFF'
                        ? 'bg-amber-50/40 dark:bg-amber-950/15'
                        : row.status === 'ONLY_A'
                          ? 'bg-rose-50/40 dark:bg-rose-950/15'
                          : row.status === 'ONLY_B'
                            ? 'bg-blue-50/40 dark:bg-blue-950/15'
                            : ''
                    }
                  >
                    <td className="px-3 py-2 font-mono font-bold text-slate-900 dark:text-white">
                      DE {row.field}
                    </td>
                    <td className="px-3 py-2 font-medium text-slate-700 dark:text-zinc-300">{row.name}</td>
                    <td className="px-3 py-2">
                      <span className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${STATUS_BADGE[row.status]}`}>
                        {row.status}
                      </span>
                    </td>
                    <td className="px-3 py-2 font-mono break-all text-slate-900 dark:text-zinc-100">
                      {row.valueA ?? '—'}
                    </td>
                    <td className="px-3 py-2 font-mono break-all text-slate-900 dark:text-zinc-100">
                      {row.valueB ?? '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default Iso8583Comparator;
