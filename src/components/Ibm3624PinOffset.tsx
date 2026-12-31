import { useCallback, useMemo, useState } from 'react';
import { calculateKeyKcv, cleanHex, isValidHex, tdesEncryptEcb } from '../utils/paymentCrypto';

type Mode = 'offset' | 'pin' | 'verify';

interface Ibm3624Result {
  validationData: string;
  encryptedBlock: string;
  decimalizedBlock: string;
  naturalPin: string;
  offset: string;
  customerPin: string;
  verified?: boolean;
}

const Ibm3624PinOffset = ({ className = '' }: { className?: string }) => {
  const [mode, setMode] = useState<Mode>('offset');
  const [pan, setPan] = useState('4801773548390223');
  const [pvk, setPvk] = useState('0123456789ABCDEFFEDCBA9876543210');
  const [decTable, setDecTable] = useState('0123456789012345');
  const [pinLength, setPinLength] = useState(4);
  const [customerPin, setCustomerPin] = useState('2026');
  const [offsetInput, setOffsetInput] = useState('0000');
  const [validationDataOverride, setValidationDataOverride] = useState('');
  const [result, setResult] = useState<Ibm3624Result | null>(null);
  const [error, setError] = useState('');

  const pvkKcv = useMemo(() => {
    const k = cleanHex(pvk);
    if (!isValidHex(k) || ![16, 32, 48].includes(k.length)) return null;
    try {
      return calculateKeyKcv(k, 'TDES').kcv6;
    } catch {
      return null;
    }
  }, [pvk]);

  const handleCalculate = useCallback(() => {
    setError('');
    setResult(null);

    try {
      const k = cleanHex(pvk);
      if (!isValidHex(k) || ![16, 32, 48].includes(k.length)) {
        throw new Error('PVK/PDK must be 16, 32, or 48 hex characters');
      }
      const dt = decTable.replace(/\s+/g, '');
      if (!/^\d{16}$/.test(dt)) {
        throw new Error('Decimalization table must be exactly 16 decimal digits (0–9)');
      }

      // Build 16-hex-char Validation Data (default: rightmost 16 digits of PAN, padded right with 'F' if shorter)
      let validationData = cleanHex(validationDataOverride);
      if (!validationData) {
        const cleanPan = pan.replace(/\D/g, '');
        if (cleanPan.length < 12) {
          throw new Error('PAN must be at least 12 digits (or enter explicit 16-hex Validation Data)');
        }
        validationData = cleanPan.slice(-16).padEnd(16, 'F');
      }
      if (!isValidHex(validationData) || validationData.length !== 16) {
        throw new Error('Validation Data must be exactly 16 hex characters (8 bytes)');
      }

      // Encrypt Validation Data with PVK/PDK using DES/3DES ECB
      const encryptedBlock = tdesEncryptEcb(validationData, k);

      // Decimalize each hex nibble (0..F) using the 16-char decimalization table
      const decimalizedBlock = encryptedBlock
        .split('')
        .map((ch) => dt[parseInt(ch, 16)])
        .join('');

      const naturalPin = decimalizedBlock.substring(0, pinLength);

      if (mode === 'offset') {
        const pin = customerPin.replace(/\D/g, '');
        if (pin.length !== pinLength) {
          throw new Error(`Customer PIN must be exactly ${pinLength} digits`);
        }
        const offset = pin
          .split('')
          .map((d, i) => String((parseInt(d, 10) - parseInt(naturalPin[i], 10) + 10) % 10))
          .join('');

        setResult({
          validationData,
          encryptedBlock,
          decimalizedBlock,
          naturalPin,
          offset,
          customerPin: pin,
        });
      } else if (mode === 'pin') {
        const off = offsetInput.replace(/\D/g, '');
        if (off.length !== pinLength) {
          throw new Error(`PIN Offset must be exactly ${pinLength} digits`);
        }
        const derivedPin = off
          .split('')
          .map((d, i) => String((parseInt(naturalPin[i], 10) + parseInt(d, 10)) % 10))
          .join('');

        setResult({
          validationData,
          encryptedBlock,
          decimalizedBlock,
          naturalPin,
          offset: off,
          customerPin: derivedPin,
        });
      } else {
        const pin = customerPin.replace(/\D/g, '');
        const off = offsetInput.replace(/\D/g, '');
        if (pin.length !== pinLength) throw new Error(`Customer PIN must be ${pinLength} digits`);
        if (off.length !== pinLength) throw new Error(`PIN Offset must be ${pinLength} digits`);
        const expectedPin = off
          .split('')
          .map((d, i) => String((parseInt(naturalPin[i], 10) + parseInt(d, 10)) % 10))
          .join('');

        setResult({
          validationData,
          encryptedBlock,
          decimalizedBlock,
          naturalPin,
          offset: off,
          customerPin: pin,
          verified: expectedPin === pin,
        });
      }
    } catch (e) {
      setError((e as Error).message);
    }
  }, [mode, pan, pvk, decTable, pinLength, customerPin, offsetInput, validationDataOverride]);

  return (
    <div className={`w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-xs p-4 sm:p-5 ${className}`}>
      <div className="mb-5">
        <h2 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white">
          IBM 3624 PIN & Offset Calculator
        </h2>
        <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
          Compute IBM 3624 Natural PIN, generate PIN Offset, recover Customer PIN from Offset, or verify PIN.
        </p>
      </div>

      {/* Mode Tabs */}
      <div className="mb-5 flex flex-wrap gap-1.5 border-b border-slate-200 dark:border-zinc-800 pb-3">
        {[
          { id: 'offset' as Mode, label: 'Calculate Offset (from PIN)' },
          { id: 'pin' as Mode, label: 'Derive PIN (from Offset)' },
          { id: 'verify' as Mode, label: 'Verify PIN' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setMode(tab.id);
              setResult(null);
              setError('');
            }}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
              mode === tab.id
                ? 'border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                : 'border-slate-200 bg-white text-slate-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
            PAN (Card Number)
          </label>
          <input
            type="text"
            value={pan}
            onChange={(e) => setPan(e.target.value.replace(/\D/g, ''))}
            placeholder="4801773548390223"
            className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
              PVK / PDK (16, 32, or 48 hex chars)
            </label>
            {pvkKcv && (
              <span className="font-mono text-xs text-emerald-600 dark:text-emerald-400">
                KCV: {pvkKcv}
              </span>
            )}
          </div>
          <input
            type="text"
            value={pvk}
            onChange={(e) => setPvk(e.target.value.toUpperCase())}
            className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
            Decimalization Table (16 digits for hex 0–F)
          </label>
          <input
            type="text"
            maxLength={16}
            value={decTable}
            onChange={(e) => setDecTable(e.target.value.replace(/\D/g, ''))}
            className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
            Custom Validation Data (Optional — 16 hex chars)
          </label>
          <input
            type="text"
            maxLength={16}
            value={validationDataOverride}
            onChange={(e) => setValidationDataOverride(e.target.value.toUpperCase())}
            placeholder="Auto: rightmost 16 digits of PAN"
            className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
            PIN Length
          </label>
          <select
            value={pinLength}
            onChange={(e) => setPinLength(parseInt(e.target.value, 10))}
            className="w-full h-9 px-3 border border-slate-300 dark:border-zinc-700 rounded-lg text-xs bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100"
          >
            {[4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => (
              <option key={n} value={n}>{n} digits</option>
            ))}
          </select>
        </div>

        {(mode === 'offset' || mode === 'verify') && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              Customer PIN ({pinLength} digits)
            </label>
            <input
              type="text"
              maxLength={pinLength}
              value={customerPin}
              onChange={(e) => setCustomerPin(e.target.value.replace(/\D/g, ''))}
              className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100"
            />
          </div>
        )}

        {(mode === 'pin' || mode === 'verify') && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              PIN Offset ({pinLength} digits)
            </label>
            <input
              type="text"
              maxLength={pinLength}
              value={offsetInput}
              onChange={(e) => setOffsetInput(e.target.value.replace(/\D/g, ''))}
              className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100"
            />
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={handleCalculate}
        className="mb-5 px-4 py-2 bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-950 text-xs font-semibold rounded-lg hover:opacity-90"
      >
        {mode === 'offset' ? 'Calculate PIN Offset' : mode === 'pin' ? 'Derive Customer PIN' : 'Verify PIN'}
      </button>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-xs text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900">
              <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-zinc-500">Natural PIN</div>
              <div className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white">{result.naturalPin}</div>
            </div>
            <div className="p-3.5 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900">
              <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-zinc-500">PIN Offset</div>
              <div className="mt-1 font-mono text-2xl font-bold text-purple-600 dark:text-purple-400">{result.offset}</div>
            </div>
            <div className="p-3.5 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900">
              <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-zinc-500">
                {mode === 'verify' ? 'Verification' : 'Customer PIN'}
              </div>
              {mode === 'verify' ? (
                <div className={`mt-1 font-mono text-xl font-bold ${result.verified ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                  {result.verified ? 'VALID ✓' : 'INVALID ✗'}
                </div>
              ) : (
                <div className="mt-1 font-mono text-2xl font-bold text-blue-600 dark:text-blue-400">{result.customerPin}</div>
              )}
            </div>
          </div>

          <div className="p-3.5 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-950 text-xs font-mono text-slate-300 space-y-1">
            <div>1. Validation Data: <span className="text-yellow-300">{result.validationData}</span></div>
            <div>2. Encrypted (DES/3DES ECB): <span className="text-cyan-300">{result.encryptedBlock}</span></div>
            <div>3. Decimalized (Table): <span className="text-emerald-300">{result.decimalizedBlock}</span></div>
            <div>4. Natural PIN (first {pinLength}): <span className="text-white font-bold">{result.naturalPin}</span></div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Ibm3624PinOffset;
