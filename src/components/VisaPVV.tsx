import CryptoJS from 'crypto-js';
import { useCallback, useMemo, useState } from 'react';
import { calculateKCV } from '../utils/kcvCalculator';

interface VisaPVVResult {
  pan: string;
  panRight11: string;
  pin: string;
  pinLength: number;
  pvk: string;
  pvki: string;
  tsp: string;
  encryptedResult: string;
  pass1Digits: string;
  pass2Digits: string;
  usedPass2: boolean;
  pvv: string;
}

// EMV Test Keys from IssuerEmvTestKeys component
interface EmvTestKey {
  issuer: string;
  cardName: string;
  authKey: string;
  macKey: string;
  dataKey: string;
}

const EMV_TEST_KEYS: EmvTestKey[] = [
  {
    issuer: 'MasterCard',
    cardName: 'MTIP Test',
    authKey: '9E15204313F7318ACB79B90BD986AD29',
    macKey: '4664942FE615FB02E5D57F292AA2B3B6',
    dataKey: 'CE293B8CC12A977379EF256D76109492'
  },
  {
    issuer: 'VISA',
    cardName: 'ADVT Test',
    authKey: '2315208C9110AD402315208C9110AD40',
    macKey: '2315208C9110AD402315208C9110AD40',
    dataKey: '2315208C9110AD402315208C9110AD40'
  }
];

const VisaPVV = ({ className = '' }: { className?: string }) => {
  const [pan, setPan] = useState('');
  const [pin, setPin] = useState('');
  const [pvk, setPvk] = useState('');
  const [pvkIndex, setPvkIndex] = useState('1');
  const [selectedTestKey, setSelectedTestKey] = useState('');
  const [result, setResult] = useState<VisaPVVResult | null>(null);
  const [error, setError] = useState('');
  const [showDetails, setShowDetails] = useState(false);

  const pvkKcv = useMemo(() => {
    const cleanPvk = pvk.replace(/\s/g, '').toUpperCase();
    if (!/^[0-9A-F]+$/.test(cleanPvk)) return null;
    if (cleanPvk.length !== 16 && cleanPvk.length !== 32) return null;
    try {
      return calculateKCV(cleanPvk).kcv;
    } catch {
      return null;
    }
  }, [pvk]);

  // Visa PVV Calculation (Standard Visa / ISO 9564 algorithm)
  const calculateVisaPVV = useCallback(() => {
    try {
      setError('');
      setResult(null);
      setShowDetails(false);

      // Validate and clean inputs
      const cleanPan = pan.replace(/\s/g, '');
      const cleanPin = pin.replace(/\s/g, '');
      const cleanPvk = pvk.replace(/\s/g, '').toUpperCase();
      const cleanPvkIndex = pvkIndex.replace(/\s/g, '').toUpperCase();

      if (!cleanPan || cleanPan.length < 12 || cleanPan.length > 19) {
        throw new Error('Invalid PAN (must be 12-19 digits)');
      }
      if (!/^\d+$/.test(cleanPan)) {
        throw new Error('PAN must contain only digits');
      }
      if (!cleanPin || cleanPin.length < 4 || cleanPin.length > 12) {
        throw new Error('PIN must be 4-12 digits');
      }
      if (!/^\d+$/.test(cleanPin)) {
        throw new Error('PIN must contain only digits');
      }
      if (!cleanPvk || (cleanPvk.length !== 16 && cleanPvk.length !== 32 && cleanPvk.length !== 48)) {
        throw new Error('PVK must be 16, 32, or 48 hex characters (32 for standard 2-key 3DES)');
      }
      if (!/^[0-9A-F]+$/.test(cleanPvk)) {
        throw new Error('PVK must contain only hex characters (0-9, A-F)');
      }
      // Accept either 1 digit (PVKI, 0-9; Visa standard 0-6) or 6 digits (e.g. 000001)
      if (!cleanPvkIndex || (cleanPvkIndex.length !== 1 && cleanPvkIndex.length !== 6)) {
        throw new Error('PVKI must be 1 digit (0-9) or a 6-digit PVK index');
      }
      if (!/^\d+$/.test(cleanPvkIndex)) {
        throw new Error('PVKI must contain only numeric digits (0-9)');
      }

      // Step 1: Build Transformed Security Parameter (TSP) - 64 bits (16 hex nibbles)
      // Format: 11 rightmost PAN digits (excluding check digit) + PVKI (1 digit) + leftmost 4 PIN digits
      const panWithoutCheck = cleanPan.slice(0, -1);
      const panRight11 = panWithoutCheck.slice(-11).padStart(11, '0');
      const pvki = cleanPvkIndex.slice(-1);
      const pinLeft4 = cleanPin.slice(0, 4);
      const tspHex = panRight11 + pvki + pinLeft4;

      // Step 2: Encrypt TSP with PVK using DES / Triple DES (EDE) in ECB mode
      const tspDataForEncrypt = CryptoJS.enc.Hex.parse(tspHex);
      let encryptedResult: string;

      if (cleanPvk.length === 16) {
        // Single-length DES key (8 bytes)
        const k1 = CryptoJS.enc.Hex.parse(cleanPvk);
        const encrypted = CryptoJS.DES.encrypt(tspDataForEncrypt, k1, {
          mode: CryptoJS.mode.ECB,
          padding: CryptoJS.pad.NoPadding
        });
        encryptedResult = encrypted.ciphertext.toString(CryptoJS.enc.Hex).toUpperCase();
      } else {
        // Double-length (2-key: K1, K2, K1) or Triple-length (3-key: K1, K2, K3) 3DES EDE
        const k1 = CryptoJS.enc.Hex.parse(cleanPvk.substring(0, 16));
        const k2 = CryptoJS.enc.Hex.parse(cleanPvk.substring(16, 32));
        const k3 = cleanPvk.length === 48
          ? CryptoJS.enc.Hex.parse(cleanPvk.substring(32, 48))
          : k1;

        const firstEncrypt = CryptoJS.DES.encrypt(tspDataForEncrypt, k1, {
          mode: CryptoJS.mode.ECB,
          padding: CryptoJS.pad.NoPadding
        });
        const middleDecrypt = CryptoJS.DES.decrypt(firstEncrypt, k2, {
          mode: CryptoJS.mode.ECB,
          padding: CryptoJS.pad.NoPadding
        });
        const finalEncrypt = CryptoJS.DES.encrypt(middleDecrypt, k3, {
          mode: CryptoJS.mode.ECB,
          padding: CryptoJS.pad.NoPadding
        });
        encryptedResult = finalEncrypt.ciphertext.toString(CryptoJS.enc.Hex).toUpperCase();
      }

      // Step 3: Two-pass Visa PVV decimalization
      // Pass 1: Scan encrypted hex left-to-right for decimal digits (0-9)
      const pass1Digits = encryptedResult.replace(/[^0-9]/g, '');

      // Pass 2: If Pass 1 yields fewer than 4 digits, scan hex digits (A-F) left-to-right
      // and subtract 10 from each (A->0, B->1, C->2, D->3, E->4, F->5)
      const pass2Digits = encryptedResult
        .replace(/[^A-F]/g, '')
        .split('')
        .map((ch) => String(parseInt(ch, 16) - 10))
        .join('');

      const usedPass2 = pass1Digits.length < 4;
      const pvvDigits = (pass1Digits + pass2Digits).substring(0, 4);

      setResult({
        pan: cleanPan,
        panRight11,
        pin: '•'.repeat(cleanPin.length),
        pinLength: cleanPin.length,
        pvk: cleanPvk,
        pvki,
        tsp: tspHex,
        encryptedResult,
        pass1Digits,
        pass2Digits,
        usedPass2,
        pvv: pvvDigits,
      });
    } catch (err) {
      setError((err as Error).message);
      setResult(null);
    }
  }, [pan, pin, pvk, pvkIndex]);

  const handleLoadExample = useCallback(() => {
    setPan('4801 7735 4839 0223');
    setPin('2026');
    setPvk('15EA4CA2 0131C2FD 15EA4CA2 0131C2FD');
    setPvkIndex('1');
    setResult(null);
    setError('');
    setShowDetails(false);
  }, []);

  const handleClear = useCallback(() => {
    setPan('');
    setPin('');
    setPvk('');
    setPvkIndex('1');
    setSelectedTestKey('');
    setResult(null);
    setError('');
    setShowDetails(false);
  }, []);

  const handleSelectTestKey = useCallback((value: string) => {
    setSelectedTestKey(value);
    if (value === 'none') {
      setPvk('');
      return;
    }

    const [issuerIndex, keyType] = value.split('-');
    const index = parseInt(issuerIndex, 10);
    const testKey = EMV_TEST_KEYS[index];

    if (testKey) {
      // Use the selected key type (auth, mac, or data)
      if (keyType === 'auth') {
        setPvk(testKey.authKey);
      } else if (keyType === 'mac') {
        setPvk(testKey.macKey);
      } else if (keyType === 'data') {
        setPvk(testKey.dataKey);
      }
    }
  }, []);

  const formatPan = (value: string) => {
    const cleaned = value.replace(/\s/g, '').replace(/\D/g, '');
    return cleaned.replace(/(.{4})/g, '$1 ').trim();
  };

  const formatPvk = (value: string) => {
    const cleaned = value.replace(/\s/g, '').toUpperCase();
    return cleaned.replace(/(.{8})/g, '$1 ').trim();
  };

  const formatHex = (hex: string) => {
    return hex.replace(/(.{2})/g, '0x$1 ').trim();
  };

  return (
    <div className={`w-full bg-white dark:bg-black border border-slate-200 dark:border-zinc-800 rounded-lg p-6 ${className}`}>
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800 dark:text-white mb-2">
          Visa PVV Calculator
        </h1>
        <p className="text-slate-600 dark:text-slate-400 text-sm">
          Calculate Visa PIN Verification Value (PVV) using PVK
        </p>
      </div>

      {/* Error Display */}
      {error && (
        <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
          <p className="text-sm text-red-600 dark:text-red-400 flex items-center gap-2">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
            {error}
          </p>
        </div>
      )}

      {/* Input Form */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Left Column - Inputs */}
        <div className="space-y-4">
          {/* PAN Input */}
          <div>
            <label className="block text-slate-700 dark:text-slate-300 text-sm font-medium mb-2">
              PAN (Card Number) - 12 to 19 digits
            </label>
            <input
              type="text"
              value={pan}
              onChange={(e) => setPan(formatPan(e.target.value))}
              placeholder="4801 7735 4839 0223"
              maxLength={23}
              className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm bg-white dark:bg-zinc-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500"
            />
          </div>

          {/* PIN Input */}
          <div>
            <label className="block text-slate-700 dark:text-slate-300 text-sm font-medium mb-2">
              PIN
            </label>
            <input
              type="password"
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
              placeholder="••••"
              maxLength={12}
              className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm bg-white dark:bg-zinc-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500"
            />
          </div>

          {/* PVK Input */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-slate-700 dark:text-slate-300 text-sm font-medium">
                PVK (16, 32, or 48 hex characters)
              </label>
              {pvkKcv ? (
                <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400">
                  KCV: {pvkKcv}
                </span>
              ) : (
                <span className="text-xs text-blue-600 dark:text-blue-400">🔐 Quick Select</span>
              )}
            </div>
            <input
              type="text"
              value={pvk}
              onChange={(e) => setPvk(formatPvk(e.target.value))}
              placeholder="15EA4CA2 0131C2FD 15EA4CA2 0131C2FD"
              maxLength={53}
              className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-xs tracking-wider bg-white dark:bg-zinc-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500"
            />
            {/* EMV Test Keys Quick Select */}
            <div className="mt-2">
              <select
                value={selectedTestKey}
                onChange={(e) => handleSelectTestKey(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 dark:border-zinc-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-zinc-900 text-slate-700 dark:text-slate-300"
              >
                <option value="">Select from EMV Test Keys...</option>
                <option value="none">— Clear Selection —</option>
                <optgroup label="MasterCard MTIP Test">
                  <option value="0-auth">Auth Key (9E152043...)</option>
                  <option value="0-mac">MAC Key (4664942F...)</option>
                  <option value="0-data">Data Key (CE293B8C...)</option>
                </optgroup>
                <optgroup label="VISA ADVT Test">
                  <option value="1-auth">Auth Key (2315208C...)</option>
                  <option value="1-mac">MAC Key (2315208C...)</option>
                  <option value="1-data">Data Key (2315208C...)</option>
                </optgroup>
              </select>
            </div>
          </div>

          {/* PVKI Input */}
          <div>
            <label className="block text-slate-700 dark:text-slate-300 text-sm font-medium mb-2">
              PVKI (1 digit, 0–6)
            </label>
            <input
              type="text"
              value={pvkIndex}
              onChange={(e) => setPvkIndex(e.target.value.replace(/\D/g, ''))}
              placeholder="1"
              maxLength={6}
              className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm bg-white dark:bg-zinc-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500"
            />
          </div>
        </div>

        {/* Right Column - Result */}
        <div className="space-y-4">
          {result ? (
            <>
              {/* PVV Result - Main Result */}
              <div className="p-4 bg-linear-to-r from-purple-50 to-violet-50 dark:from-purple-900/20 dark:to-violet-900/20 border-2 border-purple-300 dark:border-purple-700 rounded-lg">
                <label className="block text-purple-700 dark:text-purple-300 text-sm font-medium mb-2">
                  PVV (PIN Verification Value)
                </label>
                <div className="font-mono text-3xl font-bold text-purple-600 dark:text-purple-400 tracking-wider">
                  {result.pvv}
                </div>
              </div>

              {/* TSP */}
              <div className="p-4 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg">
                <label className="block text-slate-700 dark:text-slate-300 text-sm font-medium mb-2">
                  Transformed Security Parameter (TSP)
                </label>
                <div className="font-mono text-sm text-slate-600 dark:text-slate-400 break-all tracking-wider">
                  {result.tsp}
                </div>
              </div>

              {/* Encrypted Result */}
              <div className="p-4 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg">
                <label className="block text-slate-700 dark:text-slate-300 text-sm font-medium mb-2">
                  Encrypted Result (Hex)
                </label>
                <div className="font-mono text-sm text-slate-600 dark:text-slate-400 break-all tracking-wider">
                  {result.encryptedResult}
                </div>
              </div>

              {/* Toggle Details */}
              <button
                onClick={() => setShowDetails(!showDetails)}
                className="w-full px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-zinc-800 rounded-lg hover:bg-slate-200 dark:hover:bg-zinc-700 transition-colors"
              >
                {showDetails ? '▼ Hide' : '▶ Show'} Calculation Details
              </button>
            </>
          ) : (
            <div className="flex items-center justify-center h-full min-h-62.5 border-2 border-dashed border-slate-300 dark:border-zinc-700 rounded-lg">
              <div className="text-center text-slate-400 dark:text-zinc-500">
                <svg className="mx-auto h-12 w-12 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                </svg>
                <p className="text-sm">Enter values and click Calculate</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Calculation Details */}
      {result && showDetails && (
        <div className="mb-6 p-4 bg-slate-900 dark:bg-black border border-slate-700 dark:border-zinc-800 rounded-lg">
          <h3 className="text-sm font-bold text-slate-300 dark:text-slate-200 mb-4">Visa PVV Calculation Process:</h3>

          <div className="space-y-4 text-xs">
            {/* Step 1: Build TSP */}
            <div>
              <p className="text-cyan-400 font-semibold mb-1">Step 1: Build Transformed Security Parameter (TSP)</p>
              <div className="font-mono text-slate-400 space-y-1">
                <div>Format: 11 rightmost PAN digits (excluding check digit) + PVKI (1 digit) + leftmost 4 PIN digits</div>
                <div>11 rightmost PAN: <span className="text-yellow-400">{result.panRight11}</span></div>
                <div>PVKI: <span className="text-yellow-400">{result.pvki}</span></div>
                <div>PIN (leftmost 4 digits): <span className="text-yellow-400">{'•'.repeat(Math.min(result.pinLength, 4))}</span></div>
                <div>TSP (64-bit / 8 bytes): <span className="text-green-400">{formatHex(result.tsp)}</span></div>
              </div>
            </div>

            {/* Step 2: Encrypt */}
            <div>
              <p className="text-cyan-400 font-semibold mb-1">Step 2: Encrypt TSP with PVK (Triple DES ECB)</p>
              <div className="font-mono text-slate-400 space-y-1">
                <div>TSP: <span className="text-white">{result.tsp}</span></div>
                <div>PVK: <span className="text-white">{result.pvk}</span></div>
                <div className="text-green-500 font-bold">Result: {result.encryptedResult}</div>
              </div>
            </div>

            {/* Step 3: Two-Pass Decimalization */}
            <div>
              <p className="text-cyan-400 font-semibold mb-1">Step 3: Two-Pass Decimalization (Extract 4 PVV Digits)</p>
              <div className="font-mono text-slate-400 space-y-1">
                <div>Encrypted: <span className="text-white">{result.encryptedResult}</span></div>
                <div>Pass 1 (Digits 0–9 left-to-right): <span className="text-green-400">{result.pass1Digits || '(none)'}</span></div>
                <div>
                  Pass 2 (A–F minus 10 if Pass 1 &lt; 4 digits):{' '}
                  <span className="text-yellow-400">
                    {result.usedPass2 ? result.pass2Digits : '(not needed)'}
                  </span>
                </div>
                <div>PVV (first 4 digits): <span className="text-purple-400 font-bold">{result.pvv}</span></div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex gap-3">
        <button
          onClick={calculateVisaPVV}
          className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 transition-colors"
        >
          Calculate PVV
        </button>
        <button
          onClick={handleLoadExample}
          className="px-4 py-2 bg-white dark:bg-zinc-900 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-zinc-700 rounded-md hover:bg-slate-50 dark:hover:bg-zinc-800 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 transition-colors"
        >
          Load Example
        </button>
        <button
          onClick={handleClear}
          className="px-4 py-2 bg-white dark:bg-zinc-900 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-zinc-700 rounded-md hover:bg-slate-50 dark:hover:bg-zinc-800 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 transition-colors"
        >
          Clear
        </button>
      </div>
    </div>
  );
};

export default VisaPVV;
