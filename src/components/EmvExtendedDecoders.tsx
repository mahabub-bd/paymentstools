import { useMemo, useState } from 'react';
import { cleanHex, isValidHex } from '../utils/paymentCrypto';

type DecoderTab = '8E' | '9F07' | '9F40';

const CVM_CODES: Record<number, string> = {
  0x00: 'Fail CVM processing',
  0x01: 'Plaintext PIN verification performed by ICC',
  0x02: 'Enciphered PIN verified online',
  0x03: 'Plaintext PIN verification performed by ICC and signature (paper)',
  0x04: 'Enciphered PIN verification performed by ICC',
  0x05: 'Enciphered PIN verification performed by ICC and signature (paper)',
  0x1e: 'Signature (paper)',
  0x1f: 'No CVM required',
};

const CVM_CONDITIONS: Record<number, string> = {
  0x00: 'Always',
  0x01: 'If unattended cash',
  0x02: 'If not unattended cash and not manual cash and not purchase with cashback',
  0x03: 'If terminal supports the CVM',
  0x04: 'If manual cash',
  0x05: 'If purchase with cashback',
  0x06: 'If transaction is in the application currency and is under X value',
  0x07: 'If transaction is in the application currency and is over X value',
  0x08: 'If transaction is in the application currency and is under Y value',
  0x09: 'If transaction is in the application currency and is over Y value',
};

const AUC_BITS: { byte: number; bit: number; label: string }[] = [
  { byte: 0, bit: 7, label: 'Valid for domestic cash transactions' },
  { byte: 0, bit: 6, label: 'Valid for international cash transactions' },
  { byte: 0, bit: 5, label: 'Valid for domestic goods' },
  { byte: 0, bit: 4, label: 'Valid for international goods' },
  { byte: 0, bit: 3, label: 'Valid for domestic services' },
  { byte: 0, bit: 2, label: 'Valid for international services' },
  { byte: 0, bit: 1, label: 'Valid at ATMs' },
  { byte: 0, bit: 0, label: 'Valid at terminals other than ATMs' },
  { byte: 1, bit: 7, label: 'Domestic cashback allowed' },
  { byte: 1, bit: 6, label: 'International cashback allowed' },
];

const ATC_9F40_BITS: { byte: number; bit: number; group: string; label: string }[] = [
  // Byte 1: Transaction Type Capability
  { byte: 0, bit: 7, group: 'Byte 1 — Transaction Type', label: 'Cash' },
  { byte: 0, bit: 6, group: 'Byte 1 — Transaction Type', label: 'Goods' },
  { byte: 0, bit: 5, group: 'Byte 1 — Transaction Type', label: 'Services' },
  { byte: 0, bit: 4, group: 'Byte 1 — Transaction Type', label: 'Cashback' },
  { byte: 0, bit: 3, group: 'Byte 1 — Transaction Type', label: 'Inquiry' },
  { byte: 0, bit: 2, group: 'Byte 1 — Transaction Type', label: 'Transfer' },
  { byte: 0, bit: 1, group: 'Byte 1 — Transaction Type', label: 'Payment' },
  { byte: 0, bit: 0, group: 'Byte 1 — Transaction Type', label: 'Administrative' },
  // Byte 2: Transaction Type Capability (cont.)
  { byte: 1, bit: 7, group: 'Byte 2 — Transaction Type (cont.)', label: 'Cash Deposit' },
  // Byte 3: Terminal Data Input Capability
  { byte: 2, bit: 7, group: 'Byte 3 — Terminal Data Input', label: 'Numeric keys' },
  { byte: 2, bit: 6, group: 'Byte 3 — Terminal Data Input', label: 'Alphabetic and special characters keys' },
  { byte: 2, bit: 5, group: 'Byte 3 — Terminal Data Input', label: 'Command keys' },
  { byte: 2, bit: 4, group: 'Byte 3 — Terminal Data Input', label: 'Function keys' },
  // Byte 4: Terminal Data Output Capability
  { byte: 3, bit: 7, group: 'Byte 4 — Terminal Data Output', label: 'Print, attendant' },
  { byte: 3, bit: 6, group: 'Byte 4 — Terminal Data Output', label: 'Print, cardholder' },
  { byte: 3, bit: 5, group: 'Byte 4 — Terminal Data Output', label: 'Display, attendant' },
  { byte: 3, bit: 4, group: 'Byte 4 — Terminal Data Output', label: 'Display, cardholder' },
  { byte: 3, bit: 1, group: 'Byte 4 — Terminal Data Output', label: 'Code table 10' },
  { byte: 3, bit: 0, group: 'Byte 4 — Terminal Data Output', label: 'Code table 9' },
  // Byte 5: Terminal Data Output Capability (cont.)
  { byte: 4, bit: 7, group: 'Byte 5 — Code Tables', label: 'Code table 8' },
  { byte: 4, bit: 6, group: 'Byte 5 — Code Tables', label: 'Code table 7' },
  { byte: 4, bit: 5, group: 'Byte 5 — Code Tables', label: 'Code table 6' },
  { byte: 4, bit: 4, group: 'Byte 5 — Code Tables', label: 'Code table 5' },
  { byte: 4, bit: 3, group: 'Byte 5 — Code Tables', label: 'Code table 4' },
  { byte: 4, bit: 2, group: 'Byte 5 — Code Tables', label: 'Code table 3' },
  { byte: 4, bit: 1, group: 'Byte 5 — Code Tables', label: 'Code table 2' },
  { byte: 4, bit: 0, group: 'Byte 5 — Code Tables', label: 'Code table 1' },
];

const EmvExtendedDecoders = ({ className = '' }: { className?: string }) => {
  const [tab, setTab] = useState<DecoderTab>('8E');
  const [cvmHex, setCvmHex] = useState('00000000000000004203440341031E031F00');
  const [aucHex, setAucHex] = useState('FF00');
  const [atcHex, setAtcHex] = useState('F000F0A001');

  const decodedCvm = useMemo(() => {
    const c = cleanHex(cvmHex);
    if (!c) return null;
    if (!isValidHex(c) || c.length < 16 || (c.length - 16) % 4 !== 0) {
      return { error: 'Tag 8E (CVM List) must be at least 8 bytes (Amount X + Amount Y) followed by 2-byte rule pairs.' };
    }
    const amountX = parseInt(c.substring(0, 8), 16);
    const amountY = parseInt(c.substring(8, 16), 16);
    const rules = [];
    for (let i = 16; i < c.length; i += 4) {
      const b1 = parseInt(c.substring(i, i + 2), 16);
      const b2 = parseInt(c.substring(i + 2, i + 4), 16);
      const applyNextOnFail = (b1 & 0x40) !== 0;
      const code = b1 & 0x3f;
      rules.push({
        index: (i - 16) / 4 + 1,
        raw: c.substring(i, i + 4),
        method: CVM_CODES[code] || `Proprietary / RFU (0x${code.toString(16).toUpperCase().padStart(2, '0')})`,
        condition: CVM_CONDITIONS[b2] || `Proprietary / RFU (0x${b2.toString(16).toUpperCase().padStart(2, '0')})`,
        onFail: applyNextOnFail ? 'Continue to next CVM rule' : 'Fail CVM processing',
      });
    }
    return { error: '', amountX, amountY, rules };
  }, [cvmHex]);

  const decodedAuc = useMemo(() => {
    const c = cleanHex(aucHex);
    if (!isValidHex(c) || c.length !== 4) {
      return { error: 'Tag 9F07 (AUC) must be exactly 2 bytes (4 hex characters).' };
    }
    const bytes = [parseInt(c.substring(0, 2), 16), parseInt(c.substring(2, 4), 16)];
    return {
      error: '',
      bytes,
      flags: AUC_BITS.map((f) => ({
        ...f,
        active: (bytes[f.byte] & (1 << f.bit)) !== 0,
      })),
    };
  }, [aucHex]);

  const decodedAtc = useMemo(() => {
    const c = cleanHex(atcHex);
    if (!isValidHex(c) || c.length !== 10) {
      return { error: 'Tag 9F40 (Additional Terminal Capabilities) must be exactly 5 bytes (10 hex characters).' };
    }
    const bytes = [0, 2, 4, 6, 8].map((i) => parseInt(c.substring(i, i + 2), 16));
    return {
      error: '',
      bytes,
      flags: ATC_9F40_BITS.map((f) => ({
        ...f,
        active: (bytes[f.byte] & (1 << f.bit)) !== 0,
      })),
    };
  }, [atcHex]);

  return (
    <div className={`w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-xs p-4 sm:p-5 ${className}`}>
      <div className="mb-5">
        <h2 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white">
          EMV Extended Decoders (8E / 9F07 / 9F40)
        </h2>
        <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
          Decode Cardholder Verification Method List (Tag 8E), Application Usage Control (Tag 9F07), and Additional Terminal Capabilities (Tag 9F40).
        </p>
      </div>

      <div className="mb-5 flex flex-wrap gap-1.5 border-b border-slate-200 dark:border-zinc-800 pb-3">
        {[
          { id: '8E' as DecoderTab, label: 'Tag 8E — CVM List' },
          { id: '9F07' as DecoderTab, label: 'Tag 9F07 — AUC (2 bytes)' },
          { id: '9F40' as DecoderTab, label: 'Tag 9F40 — Addl Terminal Caps (5 bytes)' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border ${
              tab === t.id
                ? 'border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                : 'border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-400'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAG 8E */}
      {tab === '8E' && (
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              Tag 8E Hex Value (Amount X [4B] + Amount Y [4B] + CVM Rule Pairs [2B each])
            </label>
            <input
              type="text"
              value={cvmHex}
              onChange={(e) => setCvmHex(e.target.value.toUpperCase())}
              className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100"
            />
          </div>

          {decodedCvm?.error && (
            <div className="p-3 rounded bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-xs text-red-600 dark:text-red-400">
              {decodedCvm.error}
            </div>
          )}

          {decodedCvm && !decodedCvm.error && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900">
                  <div className="text-[10px] font-mono uppercase text-slate-500">Amount X (Bytes 1–4)</div>
                  <div className="mt-1 font-mono text-base font-bold text-slate-900 dark:text-white">{decodedCvm.amountX}</div>
                </div>
                <div className="p-3 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900">
                  <div className="text-[10px] font-mono uppercase text-slate-500">Amount Y (Bytes 5–8)</div>
                  <div className="mt-1 font-mono text-base font-bold text-slate-900 dark:text-white">{decodedCvm.amountY}</div>
                </div>
              </div>

              <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-zinc-800">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 dark:bg-zinc-900 border-b border-slate-200 dark:border-zinc-800">
                    <tr>
                      <th className="text-left py-2 px-3 w-10">#</th>
                      <th className="text-left py-2 px-3 w-20">Hex</th>
                      <th className="text-left py-2 px-3">CVM Method</th>
                      <th className="text-left py-2 px-3">Condition</th>
                      <th className="text-left py-2 px-3">If Unsuccessful</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-zinc-900">
                    {decodedCvm.rules.map((r) => (
                      <tr key={r.index}>
                        <td className="py-2 px-3 font-mono text-slate-400">{r.index}</td>
                        <td className="py-2 px-3 font-mono font-bold text-blue-600 dark:text-blue-400">{r.raw}</td>
                        <td className="py-2 px-3 font-medium text-slate-900 dark:text-zinc-100">{r.method}</td>
                        <td className="py-2 px-3 text-slate-600 dark:text-zinc-300">{r.condition}</td>
                        <td className="py-2 px-3 text-slate-500 dark:text-zinc-400">{r.onFail}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* TAG 9F07 */}
      {tab === '9F07' && (
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              Tag 9F07 — Application Usage Control (2 bytes / 4 hex chars)
            </label>
            <input
              type="text"
              maxLength={4}
              value={aucHex}
              onChange={(e) => setAucHex(e.target.value.toUpperCase())}
              className="w-full max-w-xs px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-sm bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100"
            />
          </div>

          {decodedAuc.error ? (
            <div className="p-3 rounded bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-xs text-red-600 dark:text-red-400">
              {decodedAuc.error}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {decodedAuc.flags!.map((f) => (
                <div
                  key={`${f.byte}-${f.bit}`}
                  className={`flex items-center justify-between gap-2 p-2.5 rounded-lg border text-xs ${
                    f.active
                      ? 'border-emerald-300 bg-emerald-50/70 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200'
                      : 'border-slate-200 bg-white text-slate-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-600'
                  }`}
                >
                  <span>{f.label}</span>
                  <span className="font-mono text-[10px] shrink-0">
                    B{f.byte + 1}b{f.bit + 1} · {f.active ? '1' : '0'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAG 9F40 */}
      {tab === '9F40' && (
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              Tag 9F40 — Additional Terminal Capabilities (5 bytes / 10 hex chars)
            </label>
            <input
              type="text"
              maxLength={10}
              value={atcHex}
              onChange={(e) => setAtcHex(e.target.value.toUpperCase())}
              className="w-full max-w-xs px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-sm bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100"
            />
          </div>

          {decodedAtc.error ? (
            <div className="p-3 rounded bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-xs text-red-600 dark:text-red-400">
              {decodedAtc.error}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {decodedAtc.flags!.map((f) => (
                <div
                  key={`${f.byte}-${f.bit}`}
                  className={`flex items-center justify-between gap-2 p-2.5 rounded-lg border text-xs ${
                    f.active
                      ? 'border-emerald-300 bg-emerald-50/70 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200'
                      : 'border-slate-200 bg-white text-slate-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-600'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium">{f.label}</div>
                    <div className="text-[10px] opacity-70">{f.group}</div>
                  </div>
                  <span className="font-mono text-[10px] shrink-0">
                    B{f.byte + 1}b{f.bit + 1} · {f.active ? '1' : '0'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default EmvExtendedDecoders;
