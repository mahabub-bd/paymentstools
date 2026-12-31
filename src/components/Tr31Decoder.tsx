import { useMemo, useState } from 'react';
import {
  buildTr31KeyBlock,
  verifyAndUnwrapTr31,
  type Tr31BuildResult,
  type Tr31VerifyResult,
} from '../utils/advancedPaymentCrypto';

const VERSION_MAP: Record<string, string> = {
  A: 'Key Variant Binding (Legacy TDES)',
  B: 'Key Derivation Binding (TDES CMAC)',
  C: 'Key Variant Binding (TDES)',
  D: 'AES Key Derivation Binding (AES-CMAC)',
  E: 'AES Key Derivation Binding (Variant)',
};

const KEY_USAGE_MAP: Record<string, string> = {
  B0: 'BDK — Base Derivation Key',
  B1: 'Initial DUKPT Key (IPEK)',
  C0: 'CVK — Card Verification Key',
  D0: 'Symmetric Data Encryption Key',
  E0: 'EMV Master Key: Cryptograms (MK-AC)',
  K0: 'KEK / ZMK / TMK Wrapping Key',
  K1: 'TR-31 Key Block Protection Key (KBPK)',
  M3: 'ISO 9797-1 Retail MAC Key',
  M6: 'AES-CMAC Key',
  P0: 'PIN Encryption Key (PEK / ZPK)',
  V1: 'IBM 3624 PIN Verification Key',
  V2: 'Visa PVV Key',
};

const ALGO_MAP: Record<string, string> = {
  A: 'AES',
  T: 'Triple DES (TDES)',
  D: 'Single DES',
  H: 'HMAC',
  R: 'RSA',
  E: 'ECC',
};

const MODE_MAP: Record<string, string> = {
  B: 'Encrypt & Decrypt',
  C: 'Generate & Verify',
  D: 'Decrypt Only',
  E: 'Encrypt Only',
  G: 'Generate Only',
  V: 'Verify Only',
  X: 'Key Derivation',
};

const DEFAULT_KBPK_D = '89E88CF7931444F334BD7547FC3F380C';
const DEFAULT_KEY_D = '0123456789ABCDEFFEDCBA9876543210';

const Tr31Decoder = ({ className = '' }: { className?: string }) => {
  const [tab, setTab] = useState<'decode' | 'build'>('build');

  // Builder state
  const [version, setVersion] = useState<'B' | 'D'>('D');
  const [kbpk, setKbpk] = useState(DEFAULT_KBPK_D);
  const [plainKey, setPlainKey] = useState(DEFAULT_KEY_D);
  const [keyUsage, setKeyUsage] = useState('P0');
  const [algorithm, setAlgorithm] = useState('A');
  const [modeOfUse, setModeOfUse] = useState('B');
  const [exportability, setExportability] = useState('E');
  const [buildResult, setBuildResult] = useState<Tr31BuildResult | null>(() =>
    buildTr31KeyBlock({
      version: 'D',
      kbpkHex: DEFAULT_KBPK_D,
      keyHex: DEFAULT_KEY_D,
      keyUsage: 'P0',
      algorithm: 'A',
      modeOfUse: 'B',
      exportability: 'E',
    })
  );
  const [buildError, setBuildError] = useState('');

  // Decode & Verify state
  const [keyBlockInput, setKeyBlockInput] = useState(buildResult?.keyBlock || '');
  const [verifyKbpk, setVerifyKbpk] = useState(DEFAULT_KBPK_D);
  const [verifyResult, setVerifyResult] = useState<Tr31VerifyResult | null>(null);
  const [verifyError, setVerifyError] = useState('');
  const [copied, setCopied] = useState(false);

  const headerInfo = useMemo(() => {
    const raw = keyBlockInput.replace(/\s+/g, '');
    if (raw.length < 16) return null;
    const ver = raw[0];
    const len = raw.slice(1, 5);
    const usage = raw.slice(5, 7);
    const algo = raw[7];
    const mode = raw[8];
    const keyVer = raw.slice(9, 11);
    const exp = raw[11];
    const optCount = parseInt(raw.slice(12, 14), 10) || 0;
    return {
      ver,
      verName: VERSION_MAP[ver] || 'Unknown',
      declaredLen: parseInt(len, 10),
      actualLen: raw.length,
      usage,
      usageName: KEY_USAGE_MAP[usage] || `Usage ${usage}`,
      algo,
      algoName: ALGO_MAP[algo] || algo,
      mode,
      modeName: MODE_MAP[mode] || mode,
      keyVer,
      exp,
      optCount,
    };
  }, [keyBlockInput]);

  const handleBuild = () => {
    setBuildError('');
    try {
      const res = buildTr31KeyBlock({
        version,
        kbpkHex: kbpk,
        keyHex: plainKey,
        keyUsage,
        algorithm,
        modeOfUse,
        exportability,
      });
      setBuildResult(res);
      setKeyBlockInput(res.keyBlock);
      setVerifyKbpk(kbpk);
    } catch (e) {
      setBuildError((e as Error).message);
      setBuildResult(null);
    }
  };

  const handleVerifyUnwrap = () => {
    setVerifyError('');
    try {
      setVerifyResult(verifyAndUnwrapTr31(keyBlockInput, verifyKbpk));
    } catch (e) {
      setVerifyError((e as Error).message);
      setVerifyResult(null);
    }
  };

  return (
    <div className={`w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-xs p-4 sm:p-5 ${className}`}>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            TR-31 Key Block Builder, Decoder &amp; Verifier (ANSI X9.143 B &amp; D)
          </h2>
          <p className="text-xs font-medium text-slate-600 dark:text-zinc-400 mt-1">
            Derive KBEK &amp; KBAC from a KBPK, wrap plaintext keys into authenticated TR-31 Version B/D key blocks, or verify MAC &amp; unwrap existing blocks.
          </p>
        </div>

        <div className="inline-flex rounded-full border border-slate-200 dark:border-zinc-800 p-0.5 bg-slate-50 dark:bg-zinc-900">
          {(['build', 'decode'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setTab(m)}
              className={`px-3.5 py-1 text-xs font-bold rounded-full transition-colors ${
                tab === m ? 'bg-blue-600 text-white' : 'text-slate-600 dark:text-zinc-400'
              }`}
            >
              {m === 'build' ? 'Build & Wrap' : 'Decode & Verify'}
            </button>
          ))}
        </div>
      </div>

      {tab === 'build' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">Version</label>
              <select
                value={version}
                onChange={(e) => {
                  const v = e.target.value as 'B' | 'D';
                  setVersion(v);
                  setAlgorithm(v === 'D' ? 'A' : 'T');
                }}
                className="w-full px-2.5 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg text-xs font-semibold bg-slate-50 dark:bg-zinc-900 text-slate-900 dark:text-white"
              >
                <option value="D">D — AES-CMAC</option>
                <option value="B">B — TDES-CMAC</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">Key Usage</label>
              <select
                value={keyUsage}
                onChange={(e) => setKeyUsage(e.target.value)}
                className="w-full px-2.5 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg text-xs font-semibold bg-slate-50 dark:bg-zinc-900 text-slate-900 dark:text-white"
              >
                {Object.entries(KEY_USAGE_MAP).map(([code, name]) => (
                  <option key={code} value={code}>
                    {code} — {name.split('—')[0]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">Algorithm</label>
              <select
                value={algorithm}
                onChange={(e) => setAlgorithm(e.target.value)}
                className="w-full px-2.5 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg text-xs font-semibold bg-slate-50 dark:bg-zinc-900 text-slate-900 dark:text-white"
              >
                <option value="A">A — AES</option>
                <option value="T">T — Triple DES</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">Mode of Use</label>
              <select
                value={modeOfUse}
                onChange={(e) => setModeOfUse(e.target.value)}
                className="w-full px-2.5 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg text-xs font-semibold bg-slate-50 dark:bg-zinc-900 text-slate-900 dark:text-white"
              >
                {Object.entries(MODE_MAP).map(([c, l]) => (
                  <option key={c} value={c}>{c} — {l}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">Exportability</label>
              <select
                value={exportability}
                onChange={(e) => setExportability(e.target.value)}
                className="w-full px-2.5 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg text-xs font-semibold bg-slate-50 dark:bg-zinc-900 text-slate-900 dark:text-white"
              >
                <option value="E">E — Exportable</option>
                <option value="N">N — Non-exportable</option>
                <option value="S">S — Sensitive</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1">
                KBPK — Key Block Protection Key ({version === 'D' ? '32/48/64 hex AES' : '32/48 hex TDES'})
              </label>
              <input
                type="text"
                value={kbpk}
                onChange={(e) => setKbpk(e.target.value.toUpperCase())}
                className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-slate-50 dark:bg-zinc-900 text-slate-950 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1">
                Plaintext Key to Wrap (Hex)
              </label>
              <input
                type="text"
                value={plainKey}
                onChange={(e) => setPlainKey(e.target.value.toUpperCase())}
                className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-slate-50 dark:bg-zinc-900 text-slate-950 dark:text-white"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleBuild}
            className="px-5 py-2 rounded-full bg-blue-600 hover:bg-blue-700 transition-colors text-white text-xs font-bold"
          >
            Build &amp; Wrap TR-31 Version {version} Block
          </button>

          {buildError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300">
              {buildError}
            </div>
          )}

          {buildResult && (
            <div className="space-y-3">
              <div className="rounded-xl bg-slate-950 p-4 text-white">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-mono text-[10px] font-bold uppercase text-emerald-400">
                    TR-31 Key Block · Wrapped Key KCV {buildResult.keyKcv}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(buildResult.keyBlock);
                        setCopied(true);
                        setTimeout(() => setCopied(false), 1400);
                      }}
                      className="rounded-full bg-emerald-900/70 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300"
                    >
                      {copied ? 'Copied ✓' : 'Copy'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setKeyBlockInput(buildResult.keyBlock);
                        setVerifyKbpk(kbpk);
                        setTab('decode');
                      }}
                      className="rounded-full bg-blue-900/70 px-2.5 py-0.5 text-[11px] font-bold text-blue-300"
                    >
                      Verify / Unwrap →
                    </button>
                  </div>
                </div>
                <div className="font-mono text-xs break-all leading-relaxed">
                  <span className="text-sky-300">{buildResult.header}</span>
                  <span className="text-emerald-300">{buildResult.encryptedData}</span>
                  <span className="text-amber-300">{buildResult.mac}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs font-mono">
                <div className="rounded-lg border border-slate-200 dark:border-zinc-800 p-3 bg-slate-50/70 dark:bg-zinc-900/40">
                  <div className="text-[10px] font-bold text-slate-500">DERIVED KBEK (ENCRYPTION)</div>
                  <div className="font-bold text-slate-900 dark:text-white break-all mt-0.5">{buildResult.kbek}</div>
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-zinc-800 p-3 bg-slate-50/70 dark:bg-zinc-900/40">
                  <div className="text-[10px] font-bold text-slate-500">DERIVED KBAC (AUTHENTICATION)</div>
                  <div className="font-bold text-slate-900 dark:text-white break-all mt-0.5">{buildResult.kbac}</div>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1">
              TR-31 Key Block String
            </label>
            <textarea
              value={keyBlockInput}
              onChange={(e) => setKeyBlockInput(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-slate-50 dark:bg-zinc-900 text-slate-950 dark:text-white"
            />
          </div>

          {headerInfo && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div className="rounded-lg border border-slate-200 dark:border-zinc-800 p-2.5 bg-slate-50/60 dark:bg-zinc-900/40">
                <div className="text-[10px] font-bold text-slate-500">VERSION</div>
                <div className="font-mono font-bold text-slate-950 dark:text-white">{headerInfo.ver} · {headerInfo.verName}</div>
              </div>
              <div className="rounded-lg border border-slate-200 dark:border-zinc-800 p-2.5 bg-slate-50/60 dark:bg-zinc-900/40">
                <div className="text-[10px] font-bold text-slate-500">USAGE</div>
                <div className="font-bold text-slate-950 dark:text-white">{headerInfo.usage} · {headerInfo.usageName}</div>
              </div>
              <div className="rounded-lg border border-slate-200 dark:border-zinc-800 p-2.5 bg-slate-50/60 dark:bg-zinc-900/40">
                <div className="text-[10px] font-bold text-slate-500">ALGO / MODE</div>
                <div className="font-bold text-slate-950 dark:text-white">{headerInfo.algoName} / {headerInfo.modeName}</div>
              </div>
              <div className="rounded-lg border border-slate-200 dark:border-zinc-800 p-2.5 bg-slate-50/60 dark:bg-zinc-900/40">
                <div className="text-[10px] font-bold text-slate-500">LENGTH / OPT BLOCKS</div>
                <div className="font-mono font-bold text-slate-950 dark:text-white">
                  {headerInfo.declaredLen}B (actual {headerInfo.actualLen}) · {headerInfo.optCount} opt
                </div>
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1">
              KBPK — Key Block Protection Key (to verify MAC &amp; unwrap key)
            </label>
            <input
              type="text"
              value={verifyKbpk}
              onChange={(e) => setVerifyKbpk(e.target.value.toUpperCase())}
              className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-slate-50 dark:bg-zinc-900 text-slate-950 dark:text-white"
            />
          </div>

          <button
            type="button"
            onClick={handleVerifyUnwrap}
            className="px-5 py-2 rounded-full bg-blue-600 hover:bg-blue-700 transition-colors text-white text-xs font-bold"
          >
            Verify MAC &amp; Unwrap Key
          </button>

          {verifyError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300">
              {verifyError}
            </div>
          )}

          {verifyResult && (
            <div className="space-y-3">
              <div
                className={`rounded-xl border px-4 py-3 text-xs font-bold flex flex-wrap items-center justify-between gap-2 ${
                  verifyResult.macValid
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300'
                    : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300'
                }`}
              >
                <span>MAC AUTHENTICATION (Version {verifyResult.version}): {verifyResult.macValid ? 'VALID ✓' : 'FAILED ✗'}</span>
                <span className="font-mono">Recovered KCV: {verifyResult.recoveredKeyKcv}</span>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-zinc-800 p-4 bg-slate-50/70 dark:bg-zinc-900/40 space-y-2 text-xs font-mono">
                <div>
                  <span className="text-slate-500">Recovered Plaintext Key ({verifyResult.keyLengthBits}-bit): </span>
                  <span className="font-bold text-blue-700 dark:text-cyan-300 break-all">{verifyResult.recoveredKey}</span>
                </div>
                <div>
                  <span className="text-slate-500">Derived KBEK: </span>
                  <span className="text-slate-900 dark:text-zinc-200 break-all">{verifyResult.kbek}</span>
                </div>
                <div>
                  <span className="text-slate-500">Derived KBAC: </span>
                  <span className="text-slate-900 dark:text-zinc-200 break-all">{verifyResult.kbac}</span>
                </div>
                <div>
                  <span className="text-slate-500">Expected MAC: </span>
                  <span className="text-slate-900 dark:text-zinc-200 break-all">{verifyResult.expectedMac}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Tr31Decoder;
