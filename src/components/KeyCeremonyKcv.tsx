import { useCallback, useMemo, useState } from 'react';
import {
  adjustOddParity,
  calculateKeyKcv,
  cleanHex,
  generateRandomHex,
  hasOddParity,
  isValidHex,
  xorHex,
  xorHexList,
} from '../utils/paymentCrypto';

type Mode = 'combine' | 'split' | 'kcv';
type Algo = 'TDES' | 'AES';

const formatHexGroups = (hex: string) =>
  cleanHex(hex).replace(/(.{8})/g, '$1 ').trim();

const KeyCeremonyKcv = ({ className = '' }: { className?: string }) => {
  const [mode, setMode] = useState<Mode>('combine');
  const [algo, setAlgo] = useState<Algo>('TDES');
  const [componentCount, setComponentCount] = useState<2 | 3>(2);
  const [components, setComponents] = useState<string[]>([
    '0123456789ABCDEF0123456789ABCDEF',
    'FEDCBA9876543210FEDCBA9876543210',
    '00000000000000000000000000000000',
  ]);
  const [enforceParity, setEnforceParity] = useState(true);
  const [singleKey, setSingleKey] = useState('15EA4CA20131C2FD15EA4CA20131C2FD');
  const [splitKey, setSplitKey] = useState('15EA4CA20131C2FD15EA4CA20131C2FD');
  const [splitCount, setSplitCount] = useState<2 | 3>(3);
  const [splitComponents, setSplitComponents] = useState<string[]>([]);
  const [splitError, setSplitError] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const validLengths = algo === 'TDES' ? [16, 32, 48] : [32, 48, 64];

  const copyValue = useCallback((id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  }, []);

  const analyzeKey = useCallback(
    (raw: string) => {
      const c = cleanHex(raw);
      if (!c) return { valid: false, error: '' };
      if (!isValidHex(c)) return { valid: false, error: 'Must be even-length hex (0–9, A–F)' };
      if (!validLengths.includes(c.length)) {
        return {
          valid: false,
          error: `${algo} key must be ${validLengths.join(', ')} hex chars`,
        };
      }
      const kcv = calculateKeyKcv(c, algo);
      const oddParity = hasOddParity(c);
      return {
        valid: true,
        hex: c,
        kcv6: kcv.kcv6,
        kcv10: kcv.kcv10,
        oddParity,
      };
    },
    [algo, validLengths]
  );

  // Combined result
  const combineAnalysis = useMemo(() => {
    const active = components.slice(0, componentCount);
    const items = active.map((c) => analyzeKey(c));
    if (items.some((i) => !i.valid)) {
      return { items, combined: null, error: 'Enter valid equal-length hex components.' };
    }
    const lengths = new Set(items.map((i) => i.hex!.length));
    if (lengths.size > 1) {
      return { items, combined: null, error: 'All key components must have the exact same length.' };
    }
    try {
      const rawXor = xorHexList(items.map((i) => i.hex!));
      const finalHex = algo === 'TDES' && enforceParity ? adjustOddParity(rawXor) : rawXor;
      const kcv = calculateKeyKcv(finalHex, algo);
      return {
        items,
        combined: {
          rawXor,
          finalHex,
          kcv6: kcv.kcv6,
          kcv10: kcv.kcv10,
          oddParity: hasOddParity(finalHex),
          parityAdjusted: finalHex !== rawXor,
        },
        error: '',
      };
    } catch (e) {
      return { items, combined: null, error: (e as Error).message };
    }
  }, [components, componentCount, analyzeKey, algo, enforceParity]);

  // Single key KCV analysis
  const singleAnalysis = useMemo(() => analyzeKey(singleKey), [singleKey, analyzeKey]);

  const handleGenerateRandomComponents = () => {
    const byteLen = algo === 'TDES' ? 16 : 16;
    const next = [0, 1, 2].map(() => generateRandomHex(byteLen, algo === 'TDES' && enforceParity));
    setComponents(next);
  };

  const handleSplitKey = () => {
    setSplitError('');
    const c = cleanHex(splitKey);
    if (!isValidHex(c) || !validLengths.includes(c.length)) {
      setSplitError(`${algo} key must be ${validLengths.join(', ')} hex characters`);
      setSplitComponents([]);
      return;
    }
    const targetKey = algo === 'TDES' && enforceParity ? adjustOddParity(c) : c;
    const byteLen = targetKey.length / 2;
    const parts: string[] = [];
    for (let i = 0; i < splitCount - 1; i++) {
      parts.push(generateRandomHex(byteLen, algo === 'TDES' && enforceParity));
    }
    const xorSoFar = xorHexList(parts);
    const last = xorHex(targetKey, xorSoFar);
    parts.push(algo === 'TDES' && enforceParity ? adjustOddParity(last) : last);
    setSplitComponents(parts);
  };

  return (
    <div className={`w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-xs p-4 sm:p-5 ${className}`}>
      {/* Header */}
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            Key Ceremony & KCV Calculator
          </h2>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
            Combine or split clear key components via XOR, check/adjust DES odd parity, and compute 3DES / AES-CMAC KCV.
          </p>
        </div>

        {/* Algorithm Toggle */}
        <div className="inline-flex rounded-lg border border-slate-200 dark:border-zinc-800 p-0.5 bg-slate-50 dark:bg-zinc-900">
          {(['TDES', 'AES'] as Algo[]).map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => {
                setAlgo(a);
                setSplitComponents([]);
              }}
              className={`px-3 py-1 text-xs font-semibold rounded transition-colors ${
                algo === a
                  ? 'bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'
              }`}
            >
              {a === 'TDES' ? 'DES / 3DES' : 'AES (CMAC KCV)'}
            </button>
          ))}
        </div>
      </div>

      {/* Mode Tabs */}
      <div className="mb-5 flex flex-wrap items-center gap-1.5 border-b border-slate-200 dark:border-zinc-800 pb-3">
        {[
          { id: 'combine' as Mode, label: 'Combine Components (XOR)' },
          { id: 'split' as Mode, label: 'Split Key into Components' },
          { id: 'kcv' as Mode, label: 'Single Key KCV & Parity' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setMode(tab.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
              mode === tab.id
                ? 'border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400'
            }`}
          >
            {tab.label}
          </button>
        ))}

        {algo === 'TDES' && (
          <label className="ml-auto inline-flex items-center gap-2 text-xs text-slate-600 dark:text-zinc-400 cursor-pointer">
            <input
              type="checkbox"
              checked={enforceParity}
              onChange={(e) => setEnforceParity(e.target.checked)}
              className="rounded border-slate-300 dark:border-zinc-700"
            />
            Enforce DES Odd Parity
          </label>
        )}
      </div>

      {/* COMBINE MODE */}
      {mode === 'combine' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-slate-600 dark:text-zinc-400">Components:</span>
              {([2, 3] as const).map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => setComponentCount(cnt)}
                  className={`px-2.5 py-1 text-xs font-mono rounded border ${
                    componentCount === cnt
                      ? 'border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                      : 'border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-400'
                  }`}
                >
                  {cnt} Parts
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleGenerateRandomComponents}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-900 text-slate-700 dark:text-zinc-300"
            >
              Generate Random Components
            </button>
          </div>

          <div className="space-y-3">
            {Array.from({ length: componentCount }).map((_, idx) => {
              const info = combineAnalysis.items[idx];
              return (
                <div key={idx} className="p-3 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-900/40">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                      Component {idx + 1} ({algo === 'TDES' ? '16 / 32 / 48 hex' : '32 / 48 / 64 hex'})
                    </label>
                    <div className="flex items-center gap-2 text-[11px] font-mono">
                      {info?.valid && (
                        <>
                          <span className="px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                            KCV: {info.kcv6}
                          </span>
                          {algo === 'TDES' && (
                            <span
                              className={`px-1.5 py-0.5 rounded border ${
                                info.oddParity
                                  ? 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 border-slate-200 dark:border-zinc-700'
                                  : 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800'
                              }`}
                            >
                              {info.oddParity ? 'Odd Parity ✓' : 'Non-Odd Parity'}
                            </span>
                          )}
                          {algo === 'TDES' && !info.oddParity && (
                            <button
                              type="button"
                              onClick={() => {
                                const next = [...components];
                                next[idx] = adjustOddParity(info.hex!);
                                setComponents(next);
                              }}
                              className="text-blue-600 dark:text-blue-400 hover:underline"
                            >
                              Fix Parity
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                  <input
                    type="text"
                    value={components[idx]}
                    onChange={(e) => {
                      const next = [...components];
                      next[idx] = e.target.value.toUpperCase();
                      setComponents(next);
                    }}
                    placeholder="Enter hex key component..."
                    className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  {info?.error && <p className="mt-1 text-[11px] text-red-500">{info.error}</p>}
                </div>
              );
            })}
          </div>

          {combineAnalysis.error && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-xs text-red-600 dark:text-red-400">
              {combineAnalysis.error}
            </div>
          )}

          {combineAnalysis.combined && (
            <div className="p-4 rounded-lg border-2 border-slate-900 dark:border-zinc-200 bg-slate-50 dark:bg-zinc-900/60 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-zinc-300">
                  Combined Clear Key
                </span>
                <div className="flex items-center gap-2 font-mono text-xs">
                  <span className="px-2 py-0.5 rounded bg-emerald-600 text-white font-semibold">
                    KCV (6): {combineAnalysis.combined.kcv6}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-200 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300">
                    KCV (10): {combineAnalysis.combined.kcv10}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 p-2.5 rounded bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800">
                <code className="font-mono text-sm font-bold text-slate-950 dark:text-white break-all">
                  {formatHexGroups(combineAnalysis.combined.finalHex)}
                </code>
                <button
                  type="button"
                  onClick={() => copyValue('combined', combineAnalysis.combined!.finalHex)}
                  className="shrink-0 px-2.5 py-1 text-xs rounded border border-slate-200 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300"
                >
                  {copiedId === 'combined' ? 'Copied' : 'Copy'}
                </button>
              </div>

              {combineAnalysis.combined.parityAdjusted && (
                <p className="text-[11px] font-mono text-slate-500 dark:text-zinc-400">
                  Raw XOR before parity adjustment: {combineAnalysis.combined.rawXor}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* SPLIT MODE */}
      {mode === 'split' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_auto] gap-3 items-end">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
                Clear Key to Split ({algo === 'TDES' ? '16 / 32 / 48 hex' : '32 / 48 / 64 hex'})
              </label>
              <input
                type="text"
                value={splitKey}
                onChange={(e) => setSplitKey(e.target.value.toUpperCase())}
                className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100"
              />
            </div>

            <div className="flex gap-1">
              {([2, 3] as const).map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => setSplitCount(cnt)}
                  className={`h-9 px-3 text-xs font-mono rounded-lg border ${
                    splitCount === cnt
                      ? 'border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                      : 'border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-400'
                  }`}
                >
                  {cnt} Parts
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleSplitKey}
              className="h-9 px-4 bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-950 text-xs font-semibold rounded-lg hover:opacity-90"
            >
              Split Key
            </button>
          </div>

          {splitError && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-xs text-red-600 dark:text-red-400">
              {splitError}
            </div>
          )}

          {splitComponents.length > 0 && (
            <div className="space-y-2.5">
              {splitComponents.map((comp, idx) => {
                const kcv = calculateKeyKcv(comp, algo);
                return (
                  <div
                    key={idx}
                    className="p-3 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/50 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                        Custodian Component {idx + 1}{' '}
                        <span className="ml-2 font-mono text-emerald-600 dark:text-emerald-400">
                          KCV: {kcv.kcv6}
                        </span>
                      </div>
                      <div className="font-mono text-xs text-slate-900 dark:text-zinc-100 mt-1 break-all">
                        {formatHexGroups(comp)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyValue(`split-${idx}`, comp)}
                      className="px-2.5 py-1 text-xs rounded border border-slate-200 dark:border-zinc-700 hover:bg-white dark:hover:bg-zinc-800"
                    >
                      {copiedId === `split-${idx}` ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                );
              })}

              <div className="p-3 rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50/50 dark:bg-emerald-950/20 text-xs font-mono text-emerald-800 dark:text-emerald-300">
                Verification XOR KCV:{' '}
                <strong>{calculateKeyKcv(xorHexList(splitComponents), algo).kcv6}</strong>{' '}
                (Original KCV:{' '}
                <strong>
                  {calculateKeyKcv(
                    algo === 'TDES' && enforceParity ? adjustOddParity(splitKey) : cleanHex(splitKey),
                    algo
                  ).kcv6}
                </strong>
                )
              </div>
            </div>
          )}
        </div>
      )}

      {/* SINGLE KEY KCV & PARITY MODE */}
      {mode === 'kcv' && (
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              Clear Key Hex ({algo === 'TDES' ? '16, 32, or 48 hex chars' : '32, 48, or 64 hex chars'})
            </label>
            <input
              type="text"
              value={singleKey}
              onChange={(e) => setSingleKey(e.target.value.toUpperCase())}
              className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-sm bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100"
            />
            {singleAnalysis.error && (
              <p className="mt-1 text-xs text-red-500">{singleAnalysis.error}</p>
            )}
          </div>

          {singleAnalysis.valid && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900">
                <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-zinc-500">
                  KCV (3 bytes / 6 hex)
                </div>
                <div className="mt-1 font-mono text-2xl font-bold text-slate-950 dark:text-white">
                  {singleAnalysis.kcv6}
                </div>
              </div>

              <div className="p-3.5 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900">
                <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-zinc-500">
                  KCV (5 bytes / 10 hex)
                </div>
                <div className="mt-1 font-mono text-xl font-bold text-slate-800 dark:text-zinc-200">
                  {singleAnalysis.kcv10}
                </div>
              </div>

              <div className="p-3.5 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900">
                <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-zinc-500">
                  Key Length / Parity
                </div>
                <div className="mt-1 font-mono text-sm font-semibold text-slate-900 dark:text-zinc-100">
                  {(singleAnalysis.hex!.length / 2) * 8}-bit ({singleAnalysis.hex!.length / 2} bytes)
                </div>
                {algo === 'TDES' && (
                  <div className="mt-1 flex items-center gap-2 text-xs">
                    <span className={singleAnalysis.oddParity ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}>
                      {singleAnalysis.oddParity ? 'Odd Parity Valid' : 'Parity Not Odd'}
                    </span>
                    {!singleAnalysis.oddParity && (
                      <button
                        type="button"
                        onClick={() => setSingleKey(adjustOddParity(singleAnalysis.hex!))}
                        className="text-blue-600 dark:text-blue-400 underline"
                      >
                        Adjust
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default KeyCeremonyKcv;
