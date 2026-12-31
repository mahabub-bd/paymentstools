import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  decodeKsnBits,
  deriveDukptAes,
  type DukptAesResult,
} from '../utils/advancedPaymentCrypto';
import { deriveDukpt3Des, type Dukpt3DesResult } from '../utils/paymentCrypto';
import { consumeWebHandoff } from '../utils/toolChaining';

const ANSI_3DES_EXAMPLE = {
  bdk: '0123456789ABCDEFFEDCBA9876543210',
  ksn: 'FFFF9876543210E00008',
};

const ANSI_AES_EXAMPLE = {
  bdk: 'FEDCBA9876543210F1F1F1F1F1F1F1F1',
  ksn: '123456789012345600000001',
};

const DukptCalculator = ({ className = '' }: { className?: string }) => {
  const [standard, setStandard] = useState<'3des' | 'aes'>('3des');
  const [inputMode, setInputMode] = useState<'bdk' | 'ipek'>('bdk');
  const [bdk, setBdk] = useState(ANSI_3DES_EXAMPLE.bdk);
  const [ipek, setIpek] = useState('');
  const [ksn, setKsn] = useState(ANSI_3DES_EXAMPLE.ksn);
  const [res3Des, setRes3Des] = useState<Dukpt3DesResult | null>(null);
  const [resAes, setResAes] = useState<DukptAesResult | null>(null);
  const [error, setError] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    const handoff = consumeWebHandoff();
    if (handoff?.keyHex) setBdk(handoff.keyHex);
  }, []);

  const ksnBreakdown = useMemo(() => {
    if (!ksn.trim()) return null;
    try {
      return decodeKsnBits(ksn, standard === 'aes' ? 'AES-12B' : '3DES-10B');
    } catch {
      return null;
    }
  }, [ksn, standard]);

  const handleSwitchStandard = (next: '3des' | 'aes') => {
    setStandard(next);
    setError('');
    setRes3Des(null);
    setResAes(null);
    if (next === 'aes') {
      setBdk(ANSI_AES_EXAMPLE.bdk);
      setKsn(ANSI_AES_EXAMPLE.ksn);
    } else {
      setBdk(ANSI_3DES_EXAMPLE.bdk);
      setKsn(ANSI_3DES_EXAMPLE.ksn);
    }
  };

  const handleDerive = useCallback(() => {
    setError('');
    try {
      if (standard === '3des') {
        setRes3Des(deriveDukpt3Des(inputMode === 'bdk' ? { bdk, ksn } : { ipek, ksn }));
        setResAes(null);
      } else {
        setResAes(deriveDukptAes(inputMode === 'bdk' ? { bdk, ksn } : { initialKey: ipek, ksn }));
        setRes3Des(null);
      }
    } catch (e) {
      setError((e as Error).message);
      setRes3Des(null);
      setResAes(null);
    }
  }, [standard, inputMode, bdk, ipek, ksn]);

  const handleCopy = (label: string, val: string) => {
    navigator.clipboard.writeText(val);
    setCopiedKey(label);
    setTimeout(() => setCopiedKey(null), 1400);
  };

  const keyRows = res3Des
    ? [
        { label: 'IPEK (Initial PIN Encryption Key)', val: res3Des.ipek, kcv: res3Des.ipekKcv },
        { label: 'DUKPT Transaction / Session Key', val: res3Des.sessionKey, kcv: res3Des.sessionKeyKcv },
        { label: 'PIN Encryption Key (PEK)', val: res3Des.pinKey, kcv: res3Des.pinKeyKcv },
        { label: 'MAC Request Key', val: res3Des.macRequestKey, kcv: res3Des.macRequestKeyKcv },
        { label: 'MAC Response Key', val: res3Des.macResponseKey, kcv: res3Des.macResponseKeyKcv },
        { label: 'Data Encryption Request Key', val: res3Des.dataRequestKey, kcv: res3Des.dataRequestKeyKcv },
        { label: 'Data Encryption Response Key', val: res3Des.dataResponseKey, kcv: res3Des.dataResponseKeyKcv },
      ]
    : resAes
      ? [
          { label: `AES-${resAes.keyLengthBits} Initial Key (IK)`, val: resAes.initialKey, kcv: resAes.initialKeyKcv },
          { label: 'Intermediate Derivation Key', val: resAes.intermediateKey, kcv: resAes.intermediateKeyKcv },
          { label: 'AES PIN Encryption Key (PEK)', val: resAes.pinKey, kcv: resAes.pinKeyKcv },
          { label: 'AES MAC Generation Key', val: resAes.macGenKey, kcv: resAes.macGenKeyKcv },
          { label: 'AES MAC Verification Key', val: resAes.macVerifyKey, kcv: resAes.macVerifyKeyKcv },
          { label: 'AES Data Encryption Key', val: resAes.dataEncryptKey, kcv: resAes.dataEncryptKeyKcv },
          { label: 'AES Data Decryption Key', val: resAes.dataDecryptKey, kcv: resAes.dataDecryptKeyKcv },
        ]
      : [];

  return (
    <div className={`w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-xs p-4 sm:p-5 ${className}`}>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            DUKPT Key Derivation (3DES X9.24-1 &amp; AES X9.24-3) + KSN Decoder
          </h2>
          <p className="text-xs font-medium text-slate-600 dark:text-zinc-400 mt-1">
            Derive Initial, Intermediate, PIN, MAC &amp; Data keys for both 3DES and AES DUKPT with real-time KSN bit inspection.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <div className="inline-flex rounded-full border border-slate-200 dark:border-zinc-800 p-0.5 bg-slate-50 dark:bg-zinc-900">
            {(['3des', 'aes'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => handleSwitchStandard(st)}
                className={`px-3 py-1 text-xs font-bold rounded-full transition-colors ${
                  standard === st ? 'bg-blue-600 text-white' : 'text-slate-600 dark:text-zinc-400'
                }`}
              >
                {st === '3des' ? '3DES (X9.24-1)' : 'AES (X9.24-3)'}
              </button>
            ))}
          </div>

          <div className="inline-flex rounded-full border border-slate-200 dark:border-zinc-800 p-0.5 bg-slate-50 dark:bg-zinc-900">
            {(['bdk', 'ipek'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setInputMode(m)}
                className={`px-3 py-1 text-xs font-bold rounded-full transition-colors ${
                  inputMode === m ? 'bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-950' : 'text-slate-600 dark:text-zinc-400'
                }`}
              >
                From {m === 'bdk' ? 'BDK' : standard === 'aes' ? 'IK' : 'IPEK'}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        {inputMode === 'bdk' ? (
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5">
              BDK ({standard === 'aes' ? '32/48/64 hex AES' : '32 hex 3DES'})
            </label>
            <input
              type="text"
              value={bdk}
              onChange={(e) => setBdk(e.target.value.toUpperCase())}
              className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-slate-50 dark:bg-zinc-900 text-slate-950 dark:text-white"
            />
          </div>
        ) : (
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5">
              {standard === 'aes' ? 'Initial Key — IK (32/48/64 hex)' : 'IPEK (32 hex)'}
            </label>
            <input
              type="text"
              value={ipek}
              onChange={(e) => setIpek(e.target.value.toUpperCase())}
              className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-slate-50 dark:bg-zinc-900 text-slate-950 dark:text-white"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5">
            KSN ({standard === 'aes' ? '24 hex / 12 bytes (8B IKID + 4B Counter)' : '16–20 hex / 10 bytes (5B KSI + 2.5B Dev + 21b Counter)'})
          </label>
          <input
            type="text"
            value={ksn}
            onChange={(e) => setKsn(e.target.value.toUpperCase())}
            className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-slate-50 dark:bg-zinc-900 text-slate-950 dark:text-white"
          />
        </div>
      </div>

      {/* Live Visual KSN Bit Decoder */}
      {ksnBreakdown && (
        <div className="mb-5 rounded-xl border border-cyan-200/80 bg-cyan-50/40 p-4 dark:border-cyan-900/50 dark:bg-cyan-950/20">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-800 dark:text-cyan-300">
              Visual KSN Breakdown ({ksnBreakdown.standard})
            </span>
            <span className="font-mono text-[11px] font-semibold text-slate-600 dark:text-zinc-300">
              Active derivation bits: {ksnBreakdown.activeBitCount} · Budget left: {ksnBreakdown.remainingPercent}%
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs font-mono mb-2.5">
            <div className="rounded-lg bg-white dark:bg-zinc-900 border border-blue-200 dark:border-blue-900/50 p-2.5">
              <div className="text-[10px] font-bold text-blue-600 dark:text-blue-400">KEY SET / BDK ID</div>
              <div className="font-bold text-slate-950 dark:text-white mt-0.5">{ksnBreakdown.keySetId}</div>
            </div>
            <div className="rounded-lg bg-white dark:bg-zinc-900 border border-violet-200 dark:border-violet-900/50 p-2.5">
              <div className="text-[10px] font-bold text-violet-600 dark:text-violet-400">DEVICE / DERIVATION ID</div>
              <div className="font-bold text-slate-950 dark:text-white mt-0.5">{ksnBreakdown.deviceId}</div>
            </div>
            <div className="rounded-lg bg-white dark:bg-zinc-900 border border-emerald-200 dark:border-emerald-900/50 p-2.5">
              <div className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">TX COUNTER (DEC / HEX)</div>
              <div className="font-bold text-slate-950 dark:text-white mt-0.5">
                {ksnBreakdown.counter.toLocaleString()} (0x{ksnBreakdown.counterHex})
              </div>
            </div>
          </div>
          <div className="font-mono text-[11px] text-slate-600 dark:text-zinc-300 break-all">
            Counter Bits ({ksnBreakdown.counterBits.length}b):{' '}
            <span className="font-bold text-cyan-700 dark:text-cyan-300">
              {ksnBreakdown.counterBits.replace(/(.{4})/g, '$1 ').trim()}
            </span>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={handleDerive}
        className="mb-5 px-5 py-2 rounded-full bg-blue-600 hover:bg-blue-700 transition-colors text-white text-xs font-bold shadow-xs hover:opacity-95"
      >
        Derive {standard.toUpperCase()} DUKPT Keys
      </button>

      {error && (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300">
          {error}
        </div>
      )}

      {keyRows.length > 0 && (
        <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-zinc-800 dark:border-zinc-800">
          {keyRows.map((row) => (
            <div key={row.label} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs">
              <div>
                <div className="font-bold text-slate-900 dark:text-white">{row.label}</div>
                <div className="font-mono text-[11px] text-slate-500 dark:text-zinc-400">KCV: {row.kcv}</div>
              </div>
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-mono font-bold text-blue-700 dark:text-cyan-300 break-all">{row.val}</span>
                <button
                  type="button"
                  onClick={() => handleCopy(row.label, row.val)}
                  className="shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-bold text-slate-700 hover:bg-blue-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                >
                  {copiedKey === row.label ? 'Copied ✓' : 'Copy'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default DukptCalculator;
