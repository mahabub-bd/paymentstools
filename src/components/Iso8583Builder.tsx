import { useMemo, useState } from 'react';
import {
  FieldType,
  ISO8583_FIELD_DEFINITIONS,
  LengthType,
  asciiToHex,
  getMTIDescription,
  parseISO8583,
} from '../utils/iso8583VersionParser';

interface BuilderFieldEntry {
  de: number;
  value: string;
}

const TEMPLATES: { label: string; mti: string; tpdu: string; fields: BuilderFieldEntry[] }[] = [
  {
    label: '0200 POS Purchase',
    mti: '0200',
    tpdu: '6000030000',
    fields: [
      { de: 2, value: '4801773548390223' },
      { de: 3, value: '000000' },
      { de: 4, value: '000000010000' },
      { de: 11, value: '000123' },
      { de: 22, value: '051' },
      { de: 24, value: '003' },
      { de: 25, value: '00' },
      { de: 41, value: 'ITCLPOS9' },
      { de: 42, value: '000000000POS002' },
      { de: 49, value: '050' },
    ],
  },
  {
    label: '0800 Network Echo Test',
    mti: '0800',
    tpdu: '0000000000',
    fields: [
      { de: 7, value: '1230103000' },
      { de: 11, value: '000001' },
      { de: 70, value: '301' },
    ],
  },
  {
    label: '0800 POS Logon',
    mti: '0800',
    tpdu: '0000000000',
    fields: [
      { de: 3, value: '960000' },
      { de: 7, value: '0701095827' },
      { de: 11, value: '000018' },
      { de: 41, value: 'ITCLPOS9' },
      { de: 42, value: '000000000POS002' },
      { de: 63, value: '014SV1.1_20251205' },
    ],
  },
];

function buildMsbBitmap(fields: number[]): { primary: string; secondary?: string; full: string } {
  const hasSecondary = fields.some((f) => f > 64);
  const bytes = new Uint8Array(hasSecondary ? 16 : 8);
  const all = hasSecondary ? [1, ...fields] : fields;
  for (const f of all) {
    if (f < 1 || f > 128) continue;
    const byteIdx = Math.floor((f - 1) / 8);
    const bitIdx = (f - 1) % 8;
    bytes[byteIdx] |= 1 << (7 - bitIdx);
  }
  const hex = Array.from(bytes)
    .map((b) => b.toString(16).toUpperCase().padStart(2, '0'))
    .join('');
  return {
    primary: hex.substring(0, 16),
    secondary: hasSecondary ? hex.substring(16, 32) : undefined,
    full: hex,
  };
}

function encodeFieldHex(de: number, rawVal: string, encoding: 'BCD' | 'ASCII'): string {
  const def = ISO8583_FIELD_DEFINITIONS[de];
  if (!def) return rawVal.replace(/\s+/g, '').toUpperCase();
  const val = rawVal.trim();

  if (def.type === FieldType.BINARY) {
    const clean = val.replace(/\s+/g, '').toUpperCase();
    const padded = clean.length % 2 === 0 ? clean : clean + '0';
    if (def.lengthType === LengthType.FIXED) {
      return padded.padEnd(def.maxLength * 2, '0').substring(0, def.maxLength * 2);
    }
    const byteLen = padded.length / 2;
    const lenPrefix =
      encoding === 'ASCII'
        ? asciiToHex(String(byteLen).padStart(def.lengthType === LengthType.LLVAR ? 2 : 3, '0'))
        : String(byteLen).padStart(def.lengthType === LengthType.LLVAR ? 2 : 4, '0');
    return lenPrefix + padded;
  }

  if (def.type === FieldType.NUMERIC) {
    const digits = val.replace(/\D/g, '');
    if (def.lengthType === LengthType.FIXED) {
      const padded = digits.padStart(def.maxLength, '0').slice(-def.maxLength);
      if (encoding === 'ASCII') return asciiToHex(padded);
      const bcdLen = Math.ceil(def.maxLength / 2) * 2;
      return padded.padStart(bcdLen, '0');
    }
    if (encoding === 'ASCII') {
      const lenDigits = def.lengthType === LengthType.LLVAR ? 2 : 3;
      return asciiToHex(String(digits.length).padStart(lenDigits, '0') + digits);
    }
    const lenPrefix =
      def.lengthType === LengthType.LLVAR
        ? String(digits.length).padStart(2, '0')
        : String(digits.length).padStart(4, '0');
    const bcdData = digits.length % 2 === 0 ? digits : digits + 'F';
    return lenPrefix + bcdData;
  }

  if (def.type === FieldType.TRACK2) {
    const clean = val.replace(/=/g, 'D').replace(/\s+/g, '').toUpperCase();
    if (encoding === 'ASCII') {
      const asciiStr = val.replace(/\s+/g, '');
      return asciiToHex(String(asciiStr.length).padStart(2, '0') + asciiStr);
    }
    const lenPrefix = String(clean.length).padStart(2, '0');
    const bcdData = clean.length % 2 === 0 ? clean : clean + 'F';
    return lenPrefix + bcdData;
  }

  // ALPHANUMERIC / ALPHANUMERIC_SPECIAL -> ASCII bytes in hex
  if (def.lengthType === LengthType.FIXED) {
    const padded = val.padEnd(def.maxLength, ' ').substring(0, def.maxLength);
    return asciiToHex(padded);
  }
  const lenDigits = def.lengthType === LengthType.LLVAR ? 2 : 3;
  const lenPrefix =
    encoding === 'ASCII'
      ? asciiToHex(String(val.length).padStart(lenDigits, '0'))
      : String(val.length).padStart(def.lengthType === LengthType.LLVAR ? 2 : 4, '0');
  return lenPrefix + asciiToHex(val);
}

const Iso8583Builder = ({ className = '' }: { className?: string }) => {
  const [mti, setMti] = useState(TEMPLATES[0].mti);
  const [encoding, setEncoding] = useState<'BCD' | 'ASCII'>('BCD');
  const [includeLengthPrefix, setIncludeLengthPrefix] = useState(true);
  const [includeTpdu, setIncludeTpdu] = useState(true);
  const [tpdu, setTpdu] = useState(TEMPLATES[0].tpdu);
  const [fields, setFields] = useState<BuilderFieldEntry[]>(TEMPLATES[0].fields);
  const [newDe, setNewDe] = useState(55);
  const [copied, setCopied] = useState(false);

  const availableDes = useMemo(
    () =>
      Object.values(ISO8583_FIELD_DEFINITIONS)
        .filter((d) => !fields.some((f) => f.de === d.number))
        .sort((a, b) => a.number - b.number),
    [fields]
  );

  const built = useMemo(() => {
    const sorted = [...fields].sort((a, b) => a.de - b.de);
    const bitmap = buildMsbBitmap(sorted.map((f) => f.de));
    const mtiHex = encoding === 'ASCII' ? asciiToHex(mti.padStart(4, '0').slice(0, 4)) : mti.padStart(4, '0').slice(0, 4);

    const encodedFields = sorted.map((f) => ({
      ...f,
      hex: encodeFieldHex(f.de, f.value, encoding),
    }));

    const tpduHex = includeTpdu ? tpdu.replace(/\s+/g, '').toUpperCase().padStart(10, '0').slice(0, 10) : '';
    const body = tpduHex + mtiHex + bitmap.full + encodedFields.map((f) => f.hex).join('');
    const byteLen = Math.ceil(body.length / 2);
    const lengthPrefix = includeLengthPrefix ? byteLen.toString(16).toUpperCase().padStart(4, '0') : '';
    const fullHex = lengthPrefix + body;

    // Cross-check with our own parser!
    let roundTripWarnings: string[] = [];
    try {
      const parsed = parseISO8583(fullHex, {
        hasLengthPrefix: includeLengthPrefix,
        hasTPDU: includeTpdu,
        msbFirstBitmap: true,
      });
      roundTripWarnings = parsed.warnings;
    } catch (e) {
      roundTripWarnings = [(e as Error).message];
    }

    return {
      bitmap,
      lengthPrefix,
      byteLen,
      encodedFields,
      fullHex,
      roundTripWarnings,
    };
  }, [mti, encoding, includeLengthPrefix, includeTpdu, tpdu, fields]);

  const handleAddField = () => {
    if (fields.some((f) => f.de === newDe)) return;
    setFields((prev) => [...prev, { de: newDe, value: '' }].sort((a, b) => a.de - b.de));
    const nextAvail = availableDes.find((d) => d.number !== newDe);
    if (nextAvail) setNewDe(nextAvail.number);
  };

  return (
    <div className={`w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-xs p-4 sm:p-5 ${className}`}>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            ISO 8583 Message Builder
          </h2>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
            Assemble ISO 8583 messages with automatic MSB-first Primary/Secondary Bitmap, TPDU, and Length Prefix.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {TEMPLATES.map((tpl) => (
            <button
              key={tpl.label}
              type="button"
              onClick={() => {
                setMti(tpl.mti);
                setTpdu(tpl.tpdu);
                setFields(tpl.fields);
              }}
              className="px-2.5 py-1 text-xs rounded-lg border border-slate-200 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-900 text-slate-700 dark:text-zinc-300"
            >
              {tpl.label}
            </button>
          ))}
        </div>
      </div>

      {/* Header Settings */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 mb-5 p-3.5 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/40">
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">MTI (4 digits)</label>
          <input
            type="text"
            maxLength={4}
            value={mti}
            onChange={(e) => setMti(e.target.value.replace(/\D/g, ''))}
            className="w-full h-9 px-2.5 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100"
          />
          <p className="mt-1 text-[10px] text-slate-500 dark:text-zinc-500 truncate">{getMTIDescription(mti)}</p>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">Numeric Encoding</label>
          <select
            value={encoding}
            onChange={(e) => setEncoding(e.target.value as 'BCD' | 'ASCII')}
            className="w-full h-9 px-2.5 border border-slate-300 dark:border-zinc-700 rounded-lg text-xs bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100"
          >
            <option value="BCD">BCD (POS / Binary Switch)</option>
            <option value="ASCII">ASCII-Hex (Host / ISO Text)</option>
          </select>
        </div>

        <div>
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1 cursor-pointer">
            <input
              type="checkbox"
              checked={includeTpdu}
              onChange={(e) => setIncludeTpdu(e.target.checked)}
            />
            TPDU (5 bytes)
          </label>
          <input
            type="text"
            maxLength={10}
            disabled={!includeTpdu}
            value={tpdu}
            onChange={(e) => setTpdu(e.target.value.toUpperCase())}
            className="w-full h-9 px-2.5 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 disabled:opacity-40"
          />
        </div>

        <div className="flex flex-col justify-center">
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={includeLengthPrefix}
              onChange={(e) => setIncludeLengthPrefix(e.target.checked)}
            />
            2-Byte Length Prefix
          </label>
          <span className="mt-1 font-mono text-[11px] text-slate-500 dark:text-zinc-400">
            {includeLengthPrefix ? `0x${built.lengthPrefix} (${built.byteLen} bytes)` : 'Disabled'}
          </span>
        </div>
      </div>

      {/* Add Field Control */}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <select
          value={newDe}
          onChange={(e) => setNewDe(parseInt(e.target.value, 10))}
          className="h-9 flex-1 min-w-[220px] px-2.5 border border-slate-300 dark:border-zinc-700 rounded-lg text-xs bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100"
        >
          {availableDes.map((d) => (
            <option key={d.number} value={d.number}>
              DE {String(d.number).padStart(3, '0')} — {d.name} ({d.type} / {d.lengthType})
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={handleAddField}
          className="h-9 px-3.5 bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-950 text-xs font-semibold rounded-lg hover:opacity-90"
        >
          + Add Field
        </button>
      </div>

      {/* Field Editor Rows */}
      <div className="space-y-2 mb-5">
        {fields.map((entry) => {
          const def = ISO8583_FIELD_DEFINITIONS[entry.de];
          const enc = built.encodedFields.find((e) => e.de === entry.de)?.hex || '';
          return (
            <div
              key={entry.de}
              className="grid grid-cols-1 md:grid-cols-[200px_1fr_200px_auto] gap-2 items-center p-2.5 rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400">
                    DE {String(entry.de).padStart(2, '0')}
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">
                    {def ? `${def.type}${def.lengthType === LengthType.FIXED ? def.maxLength : '..' + def.lengthType}` : ''}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-zinc-400 truncate">
                  {def?.name || 'Custom Field'}
                </div>
              </div>

              <input
                type="text"
                value={entry.value}
                onChange={(e) =>
                  setFields((prev) =>
                    prev.map((f) => (f.de === entry.de ? { ...f, value: e.target.value } : f))
                  )
                }
                placeholder={def?.type === FieldType.BINARY ? 'Hex bytes...' : 'Field value...'}
                className="w-full h-8 px-2.5 border border-slate-300 dark:border-zinc-700 rounded font-mono text-xs bg-slate-50 dark:bg-zinc-900 text-slate-900 dark:text-zinc-100"
              />

              <div className="font-mono text-[11px] text-slate-500 dark:text-zinc-400 truncate" title={enc}>
                {enc || '—'}
              </div>

              <button
                type="button"
                onClick={() => setFields((prev) => prev.filter((f) => f.de !== entry.de))}
                className="h-8 px-2 rounded text-xs text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30"
                title="Remove field"
              >
                ×
              </button>
            </div>
          );
        })}
      </div>

      {/* Generated Output */}
      <div className="p-4 rounded-lg border-2 border-slate-900 dark:border-zinc-200 bg-slate-50 dark:bg-zinc-900/60 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
            <span>
              Primary: <strong className="text-slate-900 dark:text-white">{built.bitmap.primary}</strong>
            </span>
            {built.bitmap.secondary && (
              <span>
                Secondary: <strong className="text-slate-900 dark:text-white">{built.bitmap.secondary}</strong>
              </span>
            )}
            <span className="text-emerald-600 dark:text-emerald-400">
              {built.roundTripWarnings.length === 0 ? 'Parser Round-Trip ✓' : `⚠ ${built.roundTripWarnings[0]}`}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(built.fullHex);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
            className="px-3 py-1 text-xs font-semibold rounded bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-950"
          >
            {copied ? 'Copied Hex!' : 'Copy Hex Message'}
          </button>
        </div>

        <div className="p-3 rounded bg-slate-950 text-emerald-400 font-mono text-xs break-all leading-relaxed">
          {built.fullHex}
        </div>
      </div>
    </div>
  );
};

export default Iso8583Builder;
