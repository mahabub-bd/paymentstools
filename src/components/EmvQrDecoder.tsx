import { useMemo, useState } from 'react';
import { buildEmvQrPayload } from '../utils/advancedPaymentCrypto';
import { crc16CcittFalse } from '../utils/paymentCrypto';
import { generateQrMatrix, qrMatrixToSvg } from '../utils/qrMatrix';

interface QrTlvNode {
  tag: string;
  name: string;
  length: number;
  value: string;
  children?: QrTlvNode[];
}

const ROOT_TAG_NAMES: Record<string, string> = {
  '00': 'Payload Format Indicator',
  '01': 'Point of Initiation Method (11=Static, 12=Dynamic)',
  '02': 'Visa Merchant ID',
  '03': 'Visa Merchant ID (Secondary)',
  '04': 'Mastercard Merchant ID',
  '05': 'Mastercard Merchant ID (Secondary)',
  '06': 'EMVCo Reserved',
  '09': 'Discover Merchant ID',
  '11': 'Amex Merchant ID',
  '13': 'JCB Merchant ID',
  '15': 'UnionPay Merchant ID',
  '52': 'Merchant Category Code (MCC)',
  '53': 'Transaction Currency (ISO 4217)',
  '54': 'Transaction Amount',
  '55': 'Tip or Convenience Indicator',
  '56': 'Value of Convenience Fee Fixed',
  '57': 'Value of Convenience Fee Percentage',
  '58': 'Country Code (ISO 3166-1 alpha-2)',
  '59': 'Merchant Name',
  '60': 'Merchant City',
  '61': 'Postal Code',
  '62': 'Additional Data Field Template',
  '63': 'CRC (CRC-16/CCITT-FALSE)',
  '64': 'Merchant Information — Language Template',
};

const SUB_TAG_62_NAMES: Record<string, string> = {
  '01': 'Bill Number',
  '02': 'Mobile Number',
  '03': 'Store Label',
  '04': 'Loyalty Number',
  '05': 'Reference Label',
  '06': 'Customer Label',
  '07': 'Terminal Label',
  '08': 'Purpose of Transaction',
  '09': 'Additional Consumer Data Request',
};

const SUB_TAG_64_NAMES: Record<string, string> = {
  '00': 'Language Preference',
  '01': 'Merchant Name (Alternate Language)',
  '02': 'Merchant City (Alternate Language)',
};

function getRootTagName(tag: string): string {
  if (ROOT_TAG_NAMES[tag]) return ROOT_TAG_NAMES[tag];
  const n = parseInt(tag, 10);
  if (n >= 26 && n <= 51) return `Merchant Account Information (Tag ${tag})`;
  if (n >= 80 && n <= 99) return `Unreserved Template (Tag ${tag})`;
  return `Tag ${tag}`;
}

function parseEmvQrLevel(str: string, mode: 'root' | 'mai' | '62' | '64'): QrTlvNode[] {
  const nodes: QrTlvNode[] = [];
  let pos = 0;
  while (pos + 4 <= str.length) {
    const tag = str.substring(pos, pos + 2);
    const lenStr = str.substring(pos + 2, pos + 4);
    if (!/^\d{2}$/.test(tag) || !/^\d{2}$/.test(lenStr)) {
      throw new Error(`Invalid EMVCo QR TLV header at offset ${pos}`);
    }
    const length = parseInt(lenStr, 10);
    if (pos + 4 + length > str.length) {
      throw new Error(`Tag ${tag} declares length ${length}, exceeding remaining chars`);
    }
    const value = str.substring(pos + 4, pos + 4 + length);
    pos += 4 + length;

    let name = `Sub-tag ${tag}`;
    let children: QrTlvNode[] | undefined;

    if (mode === 'root') {
      name = getRootTagName(tag);
      const n = parseInt(tag, 10);
      if (n >= 26 && n <= 51) {
        try { children = parseEmvQrLevel(value, 'mai'); } catch { children = undefined; }
      } else if (tag === '62') {
        try { children = parseEmvQrLevel(value, '62'); } catch { children = undefined; }
      } else if (tag === '64') {
        try { children = parseEmvQrLevel(value, '64'); } catch { children = undefined; }
      }
    } else if (mode === 'mai') {
      name = tag === '00' ? 'Globally Unique Identifier (GUI / AID)' : `Payment Network Specific (${tag})`;
    } else if (mode === '62') {
      name = SUB_TAG_62_NAMES[tag] || `Additional Data Sub-tag ${tag}`;
    } else if (mode === '64') {
      name = SUB_TAG_64_NAMES[tag] || `Language Sub-tag ${tag}`;
    }

    nodes.push({ tag, name, length, value, children });
  }
  if (pos !== str.length) {
    throw new Error(`Trailing unparsed data at offset ${pos}`);
  }
  return nodes;
}

const DEFAULT_BANGLAQR = buildEmvQrPayload({
  initiationMethod: '12',
  gui: 'bd.gov.bb.banglaqr',
  merchantId: '000201099887766',
  mcc: '5411',
  currency: '050',
  amount: '1250.00',
  countryCode: 'BD',
  merchantName: 'DHAKA MART',
  merchantCity: 'DHAKA',
  billNumber: 'INV-2026-001',
  terminalLabel: 'POS-01',
}).payload;

const EmvQrDecoder = ({ className = '' }: { className?: string }) => {
  const [mode, setMode] = useState<'decode' | 'generate'>('decode');
  const [qrInput, setQrInput] = useState(DEFAULT_BANGLAQR);

  // Generator fields
  const [initiationMethod, setInitiationMethod] = useState<'11' | '12'>('12');
  const [gui, setGui] = useState('bd.gov.bb.banglaqr');
  const [merchantId, setMerchantId] = useState('000201099887766');
  const [mcc, setMcc] = useState('5411');
  const [currency, setCurrency] = useState('050');
  const [amount, setAmount] = useState('1250.00');
  const [countryCode, setCountryCode] = useState('BD');
  const [merchantName, setMerchantName] = useState('DHAKA MART');
  const [merchantCity, setMerchantCity] = useState('DHAKA');
  const [billNumber, setBillNumber] = useState('INV-2026-001');
  const [terminalLabel, setTerminalLabel] = useState('POS-01');
  const [copied, setCopied] = useState(false);

  const decoded = useMemo(() => {
    const clean = qrInput.trim();
    if (!clean) return null;
    try {
      const nodes = parseEmvQrLevel(clean, 'root');
      const crcNode = nodes.find((n) => n.tag === '63');
      const crcPos = clean.lastIndexOf('6304');
      let crcValid: boolean | null = null;
      let expectedCrc = '';
      if (crcNode && crcPos >= 0) {
        expectedCrc = crc16CcittFalse(clean.substring(0, crcPos + 4));
        crcValid = expectedCrc === crcNode.value.toUpperCase();
      }
      return { nodes, crcValid, expectedCrc, receivedCrc: crcNode?.value || '', error: '' };
    } catch (e) {
      return { nodes: [], crcValid: null, expectedCrc: '', receivedCrc: '', error: (e as Error).message };
    }
  }, [qrInput]);

  const generated = useMemo(() => {
    try {
      const built = buildEmvQrPayload({
        initiationMethod,
        gui,
        merchantId,
        mcc,
        currency,
        amount,
        countryCode,
        merchantName,
        merchantCity,
        billNumber,
        terminalLabel,
      });
      const matrix = generateQrMatrix(built.payload);
      const svg = qrMatrixToSvg(matrix, 3);
      return { ...built, svg, error: '' };
    } catch (e) {
      return { payload: '', crc: '', length: 0, tags: [], svg: '', error: (e as Error).message };
    }
  }, [initiationMethod, gui, merchantId, mcc, currency, amount, countryCode, merchantName, merchantCity, billNumber, terminalLabel]);

  const handleDownloadSvg = () => {
    if (!generated.svg) return;
    const blob = new Blob([generated.svg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `emvco-qr-${merchantName.toLowerCase().replace(/\s+/g, '-')}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className={`w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-xs p-4 sm:p-5 ${className}`}>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            EMVCo &amp; BanglaQR Decoder / Generator
          </h2>
          <p className="text-xs font-medium text-slate-600 dark:text-zinc-400 mt-1">
            Decode Merchant-Presented EMVCo / BanglaQR payloads with CRC-16 verification, or generate valid scannable QR codes offline.
          </p>
        </div>

        <div className="inline-flex rounded-full border border-slate-200 dark:border-zinc-800 p-0.5 bg-slate-50 dark:bg-zinc-900">
          {(['decode', 'generate'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`px-3.5 py-1 text-xs font-bold rounded-full transition-colors ${
                mode === m ? 'bg-blue-600 text-white' : 'text-slate-600 dark:text-zinc-400'
              }`}
            >
              {m === 'decode' ? 'Decode QR' : 'Generate QR'}
            </button>
          ))}
        </div>
      </div>

      {mode === 'decode' ? (
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5">
              EMVCo / BanglaQR Payload String
            </label>
            <textarea
              value={qrInput}
              onChange={(e) => setQrInput(e.target.value)}
              rows={3}
              className="w-full px-3 py-2.5 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-slate-50 dark:bg-zinc-900 text-slate-950 dark:text-zinc-100"
            />
          </div>

          {decoded?.error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300">
              {decoded.error}
            </div>
          )}

          {decoded && !decoded.error && (
            <div className="space-y-3">
              {decoded.crcValid !== null && (
                <div
                  className={`rounded-xl border px-4 py-2.5 text-xs font-bold flex flex-wrap justify-between gap-2 ${
                    decoded.crcValid
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300'
                      : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300'
                  }`}
                >
                  <span>
                    CRC-16/CCITT-FALSE: {decoded.crcValid ? 'VALID ✓' : 'INVALID ✗'}
                  </span>
                  <span className="font-mono">
                    Received: {decoded.receivedCrc} · Expected: {decoded.expectedCrc}
                  </span>
                </div>
              )}

              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-zinc-800 dark:border-zinc-800">
                {decoded.nodes.map((node, idx) => (
                  <div key={`${node.tag}-${idx}`} className="p-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-blue-100 px-1.5 py-0.5 font-mono font-bold text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
                          {node.tag}
                        </span>
                        <span className="font-bold text-slate-900 dark:text-white">{node.name}</span>
                      </div>
                      <span className="font-mono font-semibold text-slate-800 dark:text-zinc-200 break-all">
                        {node.value}
                      </span>
                    </div>
                    {node.children && node.children.length > 0 && (
                      <div className="mt-2 ml-4 pl-3 border-l-2 border-blue-200 dark:border-blue-900 space-y-1">
                        {node.children.map((ch, cIdx) => (
                          <div key={`${ch.tag}-${cIdx}`} className="flex flex-wrap justify-between gap-2 text-[11px]">
                            <span className="text-slate-600 dark:text-zinc-400">
                              <span className="font-mono font-bold text-blue-600 dark:text-blue-400">{ch.tag}</span> · {ch.name}
                            </span>
                            <span className="font-mono font-semibold text-slate-900 dark:text-zinc-100">{ch.value}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-5">
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2 mb-1">
              <button
                type="button"
                onClick={() => {
                  setGui('bd.gov.bb.banglaqr');
                  setCurrency('050');
                  setCountryCode('BD');
                  setMerchantCity('DHAKA');
                }}
                className="px-2.5 py-1 rounded-full text-[11px] font-bold border border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300"
              >
                BanglaQR (BDT 050)
              </button>
              <button
                type="button"
                onClick={() => {
                  setGui('com.visa.emvqr');
                  setCurrency('840');
                  setCountryCode('US');
                  setMerchantCity('NEW YORK');
                }}
                className="px-2.5 py-1 rounded-full text-[11px] font-bold border border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-300"
              >
                Global EMVCo (USD 840)
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">Initiation Method</label>
                <select
                  value={initiationMethod}
                  onChange={(e) => setInitiationMethod(e.target.value as '11' | '12')}
                  className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg text-xs font-semibold bg-slate-50 dark:bg-zinc-900 text-slate-900 dark:text-white"
                >
                  <option value="11">11 — Static QR</option>
                  <option value="12">12 — Dynamic QR</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">GUI / Network ID (Tag 26.00)</label>
                <input
                  type="text"
                  value={gui}
                  onChange={(e) => setGui(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-slate-50 dark:bg-zinc-900 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">Merchant ID (Tag 26.01)</label>
                <input
                  type="text"
                  value={merchantId}
                  onChange={(e) => setMerchantId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-slate-50 dark:bg-zinc-900 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">MCC (Tag 52)</label>
                <input
                  type="text"
                  value={mcc}
                  onChange={(e) => setMcc(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-slate-50 dark:bg-zinc-900 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">Currency ISO 4217 (Tag 53)</label>
                <input
                  type="text"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value.replace(/\D/g, '').slice(0, 3))}
                  className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-slate-50 dark:bg-zinc-900 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">Amount (Tag 54, optional)</label>
                <input
                  type="text"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-slate-50 dark:bg-zinc-900 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">Merchant Name (Tag 59)</label>
                <input
                  type="text"
                  value={merchantName}
                  onChange={(e) => setMerchantName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg text-xs font-semibold bg-slate-50 dark:bg-zinc-900 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">City &amp; Country (60 / 58)</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={merchantCity}
                    onChange={(e) => setMerchantCity(e.target.value)}
                    className="flex-1 px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg text-xs font-semibold bg-slate-50 dark:bg-zinc-900 text-slate-900 dark:text-white"
                  />
                  <input
                    type="text"
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value.toUpperCase().slice(0, 2))}
                    className="w-16 px-2 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs text-center bg-slate-50 dark:bg-zinc-900 text-slate-900 dark:text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">Bill Number (62.01)</label>
                <input
                  type="text"
                  value={billNumber}
                  onChange={(e) => setBillNumber(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-slate-50 dark:bg-zinc-900 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">Terminal Label (62.07)</label>
                <input
                  type="text"
                  value={terminalLabel}
                  onChange={(e) => setTerminalLabel(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-slate-50 dark:bg-zinc-900 text-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>

          {/* Live Scannable QR Preview */}
          <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/50 p-4 flex flex-col items-center justify-between gap-3">
            {generated.error ? (
              <div className="text-xs font-semibold text-rose-600">{generated.error}</div>
            ) : (
              <>
                <div
                  className="w-52 h-52 rounded-xl overflow-hidden border border-slate-200 bg-white p-2 shadow-xs"
                  dangerouslySetInnerHTML={{ __html: generated.svg }}
                />
                <div className="w-full">
                  <div className="flex items-center justify-between text-[11px] font-mono text-slate-600 dark:text-zinc-400 mb-1">
                    <span>CRC-16: {generated.crc}</span>
                    <span>{generated.length} chars</span>
                  </div>
                  <div className="rounded-lg bg-slate-950 p-2.5 font-mono text-[10.5px] text-emerald-300 break-all">
                    {generated.payload}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 w-full justify-center">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(generated.payload);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1400);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-bold"
                  >
                    {copied ? 'Copied ✓' : 'Copy Payload'}
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadSvg}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs font-bold dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                  >
                    Download SVG
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQrInput(generated.payload);
                      setMode('decode');
                    }}
                    className="px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 text-xs font-bold dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                  >
                    Inspect in Decoder →
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default EmvQrDecoder;
