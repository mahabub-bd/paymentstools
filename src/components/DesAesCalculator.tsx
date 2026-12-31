import { useCallback, useMemo, useState } from 'react';
import {
  aesCmac,
  aesDecryptCbc,
  aesDecryptEcb,
  aesEncryptCbc,
  aesEncryptEcb,
  calculateKeyKcv,
  cleanHex,
  isValidHex,
  padHex,
  tdesDecryptCbc,
  tdesDecryptEcb,
  tdesEncryptCbc,
  tdesEncryptEcb,
  type PaddingMode,
} from '../utils/paymentCrypto';

type CipherAlgo = 'TDES' | 'AES';
type CipherMode = 'ECB' | 'CBC' | 'CMAC';
type Operation = 'encrypt' | 'decrypt';

const DesAesCalculator = ({ className = '' }: { className?: string }) => {
  const [algo, setAlgo] = useState<CipherAlgo>('TDES');
  const [cipherMode, setCipherMode] = useState<CipherMode>('ECB');
  const [operation, setOperation] = useState<Operation>('encrypt');
  const [padding, setPadding] = useState<PaddingMode>('none');
  const [keyHex, setKeyHex] = useState('0123456789ABCDEFFEDCBA9876543210');
  const [ivHex, setIvHex] = useState('0000000000000000');
  const [inputHex, setInputHex] = useState('1122334455667788');
  const [outputHex, setOutputHex] = useState('');
  const [paddedInput, setPaddedInput] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const blockBytes = algo === 'TDES' ? 8 : 16;

  const keyKcv = useMemo(() => {
    const k = cleanHex(keyHex);
    const validLens = algo === 'TDES' ? [16, 32, 48] : [32, 48, 64];
    if (!isValidHex(k) || !validLens.includes(k.length)) return null;
    try {
      return calculateKeyKcv(k, algo).kcv6;
    } catch {
      return null;
    }
  }, [keyHex, algo]);

  const handleAlgoChange = (nextAlgo: CipherAlgo) => {
    setAlgo(nextAlgo);
    setOutputHex('');
    setPaddedInput('');
    setError('');
    if (nextAlgo === 'AES') {
      if (cleanHex(ivHex).length === 16) setIvHex('00000000000000000000000000000000');
      if (cleanHex(inputHex).length === 16) setInputHex('00112233445566778899AABBCCDDEEFF');
    } else {
      if (cipherMode === 'CMAC') setCipherMode('ECB');
      if (cleanHex(ivHex).length === 32) setIvHex('0000000000000000');
    }
  };

  const handleRun = useCallback(() => {
    setError('');
    setOutputHex('');
    setPaddedInput('');

    try {
      const k = cleanHex(keyHex);
      const data = cleanHex(inputHex);
      const iv = cleanHex(ivHex);

      if (!isValidHex(k)) throw new Error('Key must be valid even-length hex');
      if (data.length > 0 && !isValidHex(data)) throw new Error('Input data must be valid even-length hex');

      if (cipherMode === 'CMAC') {
        if (algo !== 'AES') throw new Error('CMAC mode requires AES');
        const mac = aesCmac(data, k);
        setOutputHex(mac);
        return;
      }

      if (operation === 'encrypt') {
        const padded = padHex(data, blockBytes, padding);
        setPaddedInput(padded);
        let res = '';
        if (algo === 'TDES') {
          res = cipherMode === 'ECB' ? tdesEncryptEcb(padded, k) : tdesEncryptCbc(padded, k, iv);
        } else {
          res = cipherMode === 'ECB' ? aesEncryptEcb(padded, k) : aesEncryptCbc(padded, k, iv);
        }
        setOutputHex(res);
      } else {
        let res = '';
        if (algo === 'TDES') {
          res = cipherMode === 'ECB' ? tdesDecryptEcb(data, k) : tdesDecryptCbc(data, k, iv);
        } else {
          res = cipherMode === 'ECB' ? aesDecryptEcb(data, k) : aesDecryptCbc(data, k, iv);
        }
        setOutputHex(res);
      }
    } catch (e) {
      setError((e as Error).message);
    }
  }, [algo, cipherMode, operation, padding, keyHex, ivHex, inputHex, blockBytes]);

  const handleSwapOutput = () => {
    if (!outputHex) return;
    setInputHex(outputHex);
    setOperation(operation === 'encrypt' ? 'decrypt' : 'encrypt');
    setOutputHex('');
    setPaddedInput('');
  };

  return (
    <div className={`w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-xs p-4 sm:p-5 ${className}`}>
      <div className="mb-5">
        <h2 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white">
          DES / 3DES / AES Calculator
        </h2>
        <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
          Encrypt, decrypt, wrap/unwrap keys under ZMK/TMK, or compute AES-CMAC (RFC 4493).
        </p>
      </div>

      {/* Controls Bar */}
      <div className="mb-4 grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-zinc-400 mb-1">Algorithm</label>
          <select
            value={algo}
            onChange={(e) => handleAlgoChange(e.target.value as CipherAlgo)}
            className="w-full h-9 px-2.5 text-xs rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-900 dark:text-zinc-100"
          >
            <option value="TDES">DES / 3DES (1/2/3-key)</option>
            <option value="AES">AES (128/192/256)</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-zinc-400 mb-1">Mode</label>
          <select
            value={cipherMode}
            onChange={(e) => setCipherMode(e.target.value as CipherMode)}
            className="w-full h-9 px-2.5 text-xs rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-900 dark:text-zinc-100"
          >
            <option value="ECB">ECB</option>
            <option value="CBC">CBC</option>
            {algo === 'AES' && <option value="CMAC">CMAC (RFC 4493)</option>}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-zinc-400 mb-1">Operation</label>
          <select
            value={operation}
            disabled={cipherMode === 'CMAC'}
            onChange={(e) => setOperation(e.target.value as Operation)}
            className="w-full h-9 px-2.5 text-xs rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 disabled:opacity-50"
          >
            <option value="encrypt">Encrypt</option>
            <option value="decrypt">Decrypt</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-zinc-400 mb-1">Padding</label>
          <select
            value={padding}
            disabled={operation === 'decrypt' || cipherMode === 'CMAC'}
            onChange={(e) => setPadding(e.target.value as PaddingMode)}
            className="w-full h-9 px-2.5 text-xs rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 disabled:opacity-50"
          >
            <option value="none">No Padding (Block-Aligned)</option>
            <option value="zero">Zero Padding (ISO 9797-1 M1)</option>
            <option value="iso9797-m2">ISO 9797-1 Method 2 (80 00...)</option>
            <option value="pkcs7">PKCS#7</option>
          </select>
        </div>
      </div>

      {/* Key Input */}
      <div className="space-y-3 mb-4">
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
              Key (Hex — {algo === 'TDES' ? '16, 32, or 48 chars' : '32, 48, or 64 chars'})
            </label>
            {keyKcv && (
              <span className="font-mono text-xs text-emerald-600 dark:text-emerald-400">
                KCV: {keyKcv}
              </span>
            )}
          </div>
          <input
            type="text"
            value={keyHex}
            onChange={(e) => setKeyHex(e.target.value.toUpperCase())}
            className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100"
          />
        </div>

        {cipherMode === 'CBC' && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
              IV (Hex — {blockBytes * 2} chars / {blockBytes} bytes)
            </label>
            <input
              type="text"
              value={ivHex}
              onChange={(e) => setIvHex(e.target.value.toUpperCase())}
              className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
            {cipherMode === 'CMAC'
              ? 'Message Data (Hex)'
              : operation === 'encrypt'
                ? 'Plaintext Data (Hex)'
                : 'Ciphertext Data (Hex)'}
          </label>
          <textarea
            rows={3}
            value={inputHex}
            onChange={(e) => setInputHex(e.target.value.toUpperCase())}
            placeholder="Enter hex bytes..."
            className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100"
          />
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap gap-2 mb-4">
        <button
          type="button"
          onClick={handleRun}
          className="px-4 py-2 bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-950 text-xs font-semibold rounded-lg hover:opacity-90"
        >
          {cipherMode === 'CMAC' ? 'Compute AES-CMAC' : operation === 'encrypt' ? 'Encrypt' : 'Decrypt'}
        </button>
        {outputHex && cipherMode !== 'CMAC' && (
          <button
            type="button"
            onClick={handleSwapOutput}
            className="px-3 py-2 border border-slate-300 dark:border-zinc-700 text-xs font-medium rounded-lg text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-900"
          >
            Use Output as Input & Toggle Mode
          </button>
        )}
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-xs text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      {outputHex && (
        <div className="p-4 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400">
              Result ({outputHex.length / 2} bytes)
            </span>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(outputHex);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
              className="px-2.5 py-1 text-xs rounded border border-slate-200 dark:border-zinc-700 hover:bg-white dark:hover:bg-zinc-800"
            >
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <div className="p-2.5 rounded bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 font-mono text-sm font-bold text-slate-950 dark:text-white break-all">
            {outputHex}
          </div>
          {paddedInput && paddedInput !== cleanHex(inputHex) && (
            <p className="font-mono text-[11px] text-slate-500 dark:text-zinc-400 break-all">
              Padded input: {paddedInput}
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export default DesAesCalculator;
