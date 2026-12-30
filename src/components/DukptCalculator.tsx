import { useCallback, useState } from 'react';
import { deriveDukpt3Des, type Dukpt3DesResult } from '../utils/paymentCrypto';

// Official ANSI X9.24-1 Annex A test vector
const ANSI_EXAMPLE = {
  bdk: '0123456789ABCDEFFEDCBA9876543210',
  ksn: 'FFFF9876543210E00008',
};

const DukptCalculator = ({ className = '' }: { className?: string }) => {
  const [inputMode, setInputMode] = useState<'bdk' | 'ipek'>('bdk');
  const [bdk, setBdk] = useState(ANSI_EXAMPLE.bdk);
  const [ipek, setIpek] = useState('');
  const [ksn, setKsn] = useState(ANSI_EXAMPLE.ksn);
  const [result, setResult] = useState<Dukpt3DesResult | null>(null);
  const [error, setError] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleDerive = useCallback(() => {
    setError('');
    try {
      const res = deriveDukpt3Des(
        inputMode === 'bdk' ? { bdk, ksn } : { ipek, ksn }
      );
      setResult(res);
    } catch (e) {
      setError((e as Error).message);
      setResult(null);
    }
  }, [inputMode, bdk, ipek, ksn]);

  const handleCopy = (label: string, val: string) => {
    navigator.clipboard.writeText(val);
    setCopiedKey(label);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  return (
    <div className={`w-full bg-white dark:bg-black border border-slate-200 dark:border-zinc-800 rounded-lg p-6 ${className}`}>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            DUKPT Key Derivation (ANSI X9.24-1 3DES)
          </h2>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
            Derive IPEK, Transaction Key, PIN Encryption Key (PEK), MAC Request/Response, and Data Request/Response keys from BDK/IPEK + KSN.
          </p>
        </div>

        <div className="inline-flex rounded-md border border-slate-200 dark:border-zinc-800 p-0.5 bg-slate-50 dark:bg-zinc-900">
          {(['bdk', 'ipek'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setInputMode(m)}
              className={`px-3 py-1 text-xs font-semibold rounded transition-colors ${
                inputMode === m
                  ? 'bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                  : 'text-slate-600 dark:text-zinc-400'
              }`}
            >
              From {m.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        {inputMode === 'bdk' ? (
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              BDK — Base Derivation Key (32 hex chars)
            </label>
            <input
              type="text"
              value={bdk}
              onChange={(e) => setBdk(e.target.value.toUpperCase())}
              placeholder="0123456789ABCDEFFEDCBA9876543210"
              className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-md font-mono text-xs bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100"
            />
          </div>
        ) : (
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              IPEK — Initial PIN Encryption Key (32 hex chars)
            </label>
            <input
              type="text"
              value={ipek}
              onChange={(e) => setIpek(e.target.value.toUpperCase())}
              placeholder="6AC292FAA1315B4D858AB3A3D7D5933A"
              className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-md font-mono text-xs bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
            KSN — Key Serial Number (16–20 hex chars, left-padded with F)
          </label>
          <input
            type="text"
            value={ksn}
            onChange={(e) => setKsn(e.target.value.toUpperCase())}
            placeholder="FFFF9876543210E00008"
            className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-md font-mono text-xs bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-5">
        <button
          type="button"
          onClick={handleDerive}
          className="px-4 py-2 bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-950 text-xs font-semibold rounded-md hover:opacity-90"
        >
          Derive DUKPT Keys
        </button>
        <button
          type="button"
          onClick={() => {
            setInputMode('bdk');
            setBdk(ANSI_EXAMPLE.bdk);
            setKsn(ANSI_EXAMPLE.ksn);
            setError('');
          }}
          className="px-3 py-2 border border-slate-300 dark:border-zinc-700 text-xs rounded-md text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-900"
        >
          Load ANSI X9.24 Example
        </button>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-xs text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-4">
          {/* KSN Breakdown */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/50 text-xs font-mono">
            <div>
              <div className="text-[10px] text-slate-500 dark:text-zinc-500 uppercase">Padded KSN (10B)</div>
              <div className="font-semibold text-slate-900 dark:text-zinc-100 break-all mt-0.5">{result.ksn}</div>
            </div>
            <div>
              <div className="text-[10px] text-slate-500 dark:text-zinc-500 uppercase">Initial KSN (Base)</div>
              <div className="font-semibold text-slate-900 dark:text-zinc-100 break-all mt-0.5">{result.ksnInitial}</div>
            </div>
            <div>
              <div className="text-[10px] text-slate-500 dark:text-zinc-500 uppercase">Key Set ID</div>
              <div className="font-semibold text-slate-900 dark:text-zinc-100 mt-0.5">{result.keySetId}</div>
            </div>
            <div>
              <div className="text-[10px] text-slate-500 dark:text-zinc-500 uppercase">Tx Counter (21-bit)</div>
              <div className="font-semibold text-blue-600 dark:text-blue-400 mt-0.5">
                {result.counter} (0x{result.counterHex})
              </div>
            </div>
          </div>

          {/* Derived Keys Table */}
          <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-zinc-800">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-zinc-900 border-b border-slate-200 dark:border-zinc-800">
                <tr>
                  <th className="text-left py-2 px-3 font-semibold text-slate-600 dark:text-zinc-400">Derived Key</th>
                  <th className="text-left py-2 px-3 font-semibold text-slate-600 dark:text-zinc-400">Key Value (Hex)</th>
                  <th className="text-left py-2 px-3 font-semibold text-slate-600 dark:text-zinc-400">KCV</th>
                  <th className="text-right py-2 px-3 font-semibold text-slate-600 dark:text-zinc-400">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-900">
                {[
                  { label: 'IPEK (Initial Key)', val: result.ipek, kcv: result.ipekKcv },
                  { label: 'Session Key (DUKPT Base)', val: result.sessionKey, kcv: result.sessionKeyKcv },
                  { label: 'PIN Encryption Key (PEK)', val: result.pinKey, kcv: result.pinKeyKcv },
                  { label: 'MAC Request Key', val: result.macRequestKey, kcv: result.macRequestKeyKcv },
                  { label: 'MAC Response Key', val: result.macResponseKey, kcv: result.macResponseKeyKcv },
                  { label: 'Data Encryption (Request)', val: result.dataRequestKey, kcv: result.dataRequestKeyKcv },
                  { label: 'Data Encryption (Response)', val: result.dataResponseKey, kcv: result.dataResponseKeyKcv },
                ].map((row) => (
                  <tr key={row.label} className="hover:bg-slate-50 dark:hover:bg-zinc-900/50">
                    <td className="py-2.5 px-3 font-medium text-slate-800 dark:text-zinc-200 whitespace-nowrap">
                      {row.label}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-900 dark:text-zinc-100 break-all">
                      {row.val}
                    </td>
                    <td className="py-2.5 px-3 font-mono font-semibold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                      {row.kcv}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleCopy(row.label, row.val)}
                        className="px-2 py-0.5 rounded border border-slate-200 dark:border-zinc-700 hover:bg-white dark:hover:bg-zinc-800 text-[11px]"
                      >
                        {copiedKey === row.label ? 'Copied' : 'Copy'}
                      </button>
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

export default DukptCalculator;
