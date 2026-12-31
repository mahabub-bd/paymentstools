import { useState } from 'react';
import * as XLSX from 'xlsx';
import { generateBatchCards, type BatchCardRow } from '../utils/advancedPaymentCrypto';

const BatchTestGenerator = ({ className = '' }: { className?: string }) => {
  const [scheme, setScheme] = useState('visa');
  const [customBin, setCustomBin] = useState('');
  const [count, setCount] = useState(25);
  const [serviceCode, setServiceCode] = useState('226');
  const [pikHex, setPikHex] = useState('0123456789ABCDEFFEDCBA9876543210');
  const [pvkHex, setPvkHex] = useState('11111111111111112222222222222222');
  const [cvkHex, setCvkHex] = useState('0123456789ABCDEFFEDCBA9876543210');
  const [rows, setRows] = useState<BatchCardRow[]>(() =>
    generateBatchCards({ scheme: 'visa', count: 10, serviceCode: '226' })
  );

  const handleGenerate = () => {
    setRows(
      generateBatchCards({
        scheme,
        customBin,
        count,
        serviceCode,
        pikHex,
        pvkHex,
        cvkHex,
      })
    );
  };

  const handleExportExcel = () => {
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'PaymentTestBatch');
    XLSX.writeFile(wb, `payment-tools-batch-${scheme}-${rows.length}.xlsx`);
  };

  const handleExportCsv = () => {
    const headers = ['index', 'scheme', 'pan', 'expiry', 'serviceCode', 'cvv', 'pin', 'pinBlockFormat0', 'pvv', 'track2'];
    const csv = [
      headers.join(','),
      ...rows.map((r) => headers.map((h) => JSON.stringify((r as unknown as Record<string, unknown>)[h] ?? '')).join(',')),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `payment-tools-batch-${scheme}-${rows.length}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className={`w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-xs p-4 sm:p-5 ${className}`}>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            Batch Test Data Generator (Excel / CSV Export)
          </h2>
          <p className="text-xs font-medium text-slate-600 dark:text-zinc-400 mt-1">
            Generate 10–500 Luhn-valid test cards with CVV, random PIN, Format 0 PIN Block, Visa PVV, and Track 2 data for QA &amp; load testing.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportExcel}
            disabled={rows.length === 0}
            className="px-3.5 py-1.5 text-xs font-bold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            Export .XLSX ({rows.length})
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={rows.length === 0}
            className="px-3.5 py-1.5 text-xs font-bold rounded-lg border border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
          >
            Export .CSV
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">Card Scheme</label>
          <select
            value={scheme}
            onChange={(e) => setScheme(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg text-xs font-semibold bg-slate-50 dark:bg-zinc-900 text-slate-900 dark:text-white"
          >
            <option value="visa">Visa (453201)</option>
            <option value="mastercard">Mastercard (542523)</option>
            <option value="takapay">TakaPay / NPSB (640000)</option>
            <option value="amex">American Express (378282)</option>
            <option value="unionpay">UnionPay (622126)</option>
            <option value="discover">Discover (601100)</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">Custom BIN (optional)</label>
          <input
            type="text"
            value={customBin}
            onChange={(e) => setCustomBin(e.target.value.replace(/\D/g, '').slice(0, 8))}
            placeholder="e.g. 411111"
            className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-slate-50 dark:bg-zinc-900 text-slate-900 dark:text-white"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">Count (1–500)</label>
          <input
            type="number"
            min={1}
            max={500}
            value={count}
            onChange={(e) => setCount(Math.max(1, Math.min(500, parseInt(e.target.value, 10) || 1)))}
            className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-slate-50 dark:bg-zinc-900 text-slate-900 dark:text-white"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">Service Code</label>
          <input
            type="text"
            value={serviceCode}
            onChange={(e) => setServiceCode(e.target.value.replace(/\D/g, '').slice(0, 3))}
            className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-slate-50 dark:bg-zinc-900 text-slate-900 dark:text-white"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 mb-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">Test ZPK/PIK (32 hex)</label>
          <input
            type="text"
            value={pikHex}
            onChange={(e) => setPikHex(e.target.value.toUpperCase())}
            className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-slate-50 dark:bg-zinc-900 text-slate-900 dark:text-white"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">Test PVK (32 hex)</label>
          <input
            type="text"
            value={pvkHex}
            onChange={(e) => setPvkHex(e.target.value.toUpperCase())}
            className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-slate-50 dark:bg-zinc-900 text-slate-900 dark:text-white"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">Test CVK (32 hex)</label>
          <input
            type="text"
            value={cvkHex}
            onChange={(e) => setCvkHex(e.target.value.toUpperCase())}
            className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-slate-50 dark:bg-zinc-900 text-slate-900 dark:text-white"
          />
        </div>
      </div>

      <button
        type="button"
        onClick={handleGenerate}
        className="mb-5 px-5 py-2 rounded-full bg-blue-600 hover:bg-blue-700 transition-colors text-white text-xs font-bold shadow-xs hover:opacity-95"
      >
        Generate {count} Test Records
      </button>

      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-zinc-800 max-h-[420px]">
        <table className="w-full text-left text-xs">
          <thead className="sticky top-0 bg-slate-50 dark:bg-zinc-900 text-[11px] uppercase text-slate-500 dark:text-zinc-400">
            <tr>
              <th className="px-3 py-2">#</th>
              <th className="px-3 py-2">PAN</th>
              <th className="px-3 py-2">Exp</th>
              <th className="px-3 py-2">CVV</th>
              <th className="px-3 py-2">PIN</th>
              <th className="px-3 py-2">PIN Block (Fmt 0)</th>
              <th className="px-3 py-2">PVV</th>
              <th className="px-3 py-2">Track 2</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-zinc-800 font-mono">
            {rows.slice(0, 100).map((r) => (
              <tr key={r.index} className="hover:bg-slate-50 dark:hover:bg-zinc-900/40">
                <td className="px-3 py-1.5 text-slate-500">{r.index}</td>
                <td className="px-3 py-1.5 font-bold text-slate-950 dark:text-white">{r.pan}</td>
                <td className="px-3 py-1.5">{r.expiry}</td>
                <td className="px-3 py-1.5">{r.cvv}</td>
                <td className="px-3 py-1.5">{r.pin}</td>
                <td className="px-3 py-1.5 text-blue-700 dark:text-blue-400">{r.pinBlockFormat0}</td>
                <td className="px-3 py-1.5 text-violet-700 dark:text-violet-400">{r.pvv}</td>
                <td className="px-3 py-1.5 text-slate-600 dark:text-zinc-300">{r.track2}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > 100 && (
        <p className="mt-2 text-[11px] font-medium text-slate-500 dark:text-zinc-400">
          Showing first 100 of {rows.length} generated rows — all {rows.length} rows are included in XLSX/CSV exports.
        </p>
      )}
    </div>
  );
};

export default BatchTestGenerator;
