import { useMemo, useState } from 'react';
import { crc16CcittFalse } from '../utils/paymentCrypto';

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
      throw new Error(`Invalid EMVCo QR TLV header at offset ${pos} ("${str.substring(pos, pos + 4)}")`);
    }
    const length = parseInt(lenStr, 10);
    if (pos + 4 + length > str.length) {
      throw new Error(`Tag ${tag} declares length ${length}, exceeding remaining ${str.length - pos - 4} chars`);
    }
    const value = str.substring(pos + 4, pos + 4 + length);
    pos += 4 + length;

    let name = `Sub-tag ${tag}`;
    let children: QrTlvNode[] | undefined;

    if (mode === 'root') {
      name = getRootTagName(tag);
      const n = parseInt(tag, 10);
      if (n >= 26 && n <= 51) {
        try {
          children = parseEmvQrLevel(value, 'mai');
        } catch {
          children = undefined;
        }
      } else if (tag === '62') {
        try {
          children = parseEmvQrLevel(value, '62');
        } catch {
          children = undefined;
        }
      } else if (tag === '64') {
        try {
          children = parseEmvQrLevel(value, '64');
        } catch {
          children = undefined;
        }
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
    throw new Error(`Trailing unparsed data at offset ${pos}: "${str.substring(pos)}"`);
  }
  return nodes;
}

function buildSampleQr(): string {
  const body =
    '00020101021226340014bd.org.banglaqr01120000000123455204541153030505406500.005802BD5913DHAKA MART BD6005DHAKA62160508INV102940704POS16304';
  return body + crc16CcittFalse(body);
}

const SAMPLE_QR = buildSampleQr();

const EmvQrDecoder = ({ className = '' }: { className?: string }) => {
  const [input, setInput] = useState(SAMPLE_QR);

  const decoded = useMemo(() => {
    const trimmed = input.trim();
    if (!trimmed) return null;
    try {
      const nodes = parseEmvQrLevel(trimmed, 'root');
      const crcNode = nodes.find((n) => n.tag === '63');
      let crcValid: boolean | null = null;
      let expectedCrc = '';
      if (crcNode && trimmed.endsWith(`6304${crcNode.value}`)) {
        const dataForCrc = trimmed.slice(0, -4);
        expectedCrc = crc16CcittFalse(dataForCrc);
        crcValid = expectedCrc === crcNode.value.toUpperCase();
      }
      return { error: '', nodes, crcNode, crcValid, expectedCrc };
    } catch (e) {
      return { error: (e as Error).message, nodes: [], crcNode: undefined, crcValid: null, expectedCrc: '' };
    }
  }, [input]);

  return (
    <div className={`w-full bg-white dark:bg-black border border-slate-200 dark:border-zinc-800 rounded-lg p-6 ${className}`}>
      <div className="mb-5">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          EMVCo QR Decoder (BanglaQR / MPM QR)
        </h2>
        <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
          Decode EMVCo Merchant-Presented QR TLV payloads (Tags 00–64 + nested Merchant Account & Additional Data templates) and verify CRC-16/CCITT-FALSE.
        </p>
      </div>

      <div className="mb-3">
        <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
          QR Payload String
        </label>
        <textarea
          rows={3}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="000201010212..."
          className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-md font-mono text-xs bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100"
        />
      </div>

      <div className="flex gap-2 mb-5">
        <button
          type="button"
          onClick={() => setInput(SAMPLE_QR)}
          className="px-3 py-1.5 text-xs rounded-md border border-slate-200 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-900 text-slate-700 dark:text-zinc-300"
        >
          Load BanglaQR Sample
        </button>
        <button
          type="button"
          onClick={() => setInput('')}
          className="px-3 py-1.5 text-xs rounded-md border border-slate-200 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-900 text-slate-500"
        >
          Clear
        </button>
      </div>

      {decoded?.error && (
        <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-xs text-red-600 dark:text-red-400">
          {decoded.error}
        </div>
      )}

      {decoded && !decoded.error && decoded.nodes.length > 0 && (
        <div className="space-y-4">
          {decoded.crcValid !== null && (
            <div
              className={`p-3 rounded-lg border text-xs font-mono flex flex-wrap items-center justify-between gap-2 ${
                decoded.crcValid
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/30 dark:border-emerald-800 dark:text-emerald-300'
                  : 'bg-red-50 border-red-200 text-red-700 dark:bg-red-950/30 dark:border-red-800 dark:text-red-300'
              }`}
            >
              <span>
                CRC-16/CCITT-FALSE (Tag 63): <strong>{decoded.crcValid ? 'VALID ✓' : 'INVALID ✗'}</strong>
              </span>
              <span>
                In Payload: {decoded.crcNode?.value} · Computed: {decoded.expectedCrc}
              </span>
            </div>
          )}

          <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-zinc-800">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-zinc-900 border-b border-slate-200 dark:border-zinc-800">
                <tr>
                  <th className="text-left py-2 px-3 w-16">Tag</th>
                  <th className="text-left py-2 px-3 w-14">Len</th>
                  <th className="text-left py-2 px-3">Field Name</th>
                  <th className="text-left py-2 px-3">Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-900">
                {decoded.nodes.map((node, idx) => (
                  <>
                    <tr key={`${node.tag}-${idx}`} className="bg-white dark:bg-zinc-950">
                      <td className="py-2 px-3 font-mono font-bold text-blue-600 dark:text-blue-400">{node.tag}</td>
                      <td className="py-2 px-3 font-mono text-slate-400">{String(node.length).padStart(2, '0')}</td>
                      <td className="py-2 px-3 font-medium text-slate-800 dark:text-zinc-200">{node.name}</td>
                      <td className="py-2 px-3 font-mono text-slate-900 dark:text-zinc-100 break-all">{node.value}</td>
                    </tr>
                    {node.children?.map((child, cIdx) => (
                      <tr key={`${node.tag}-${idx}-${child.tag}-${cIdx}`} className="bg-slate-50/70 dark:bg-zinc-900/40">
                        <td className="py-1.5 pl-7 pr-3 font-mono text-purple-600 dark:text-purple-400">↳ {child.tag}</td>
                        <td className="py-1.5 px-3 font-mono text-slate-400">{String(child.length).padStart(2, '0')}</td>
                        <td className="py-1.5 px-3 text-slate-600 dark:text-zinc-400">{child.name}</td>
                        <td className="py-1.5 px-3 font-mono text-slate-800 dark:text-zinc-200 break-all">{child.value}</td>
                      </tr>
                    ))}
                  </>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default EmvQrDecoder;
