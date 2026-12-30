import { useMemo, useState } from 'react';

const VERSION_MAP: Record<string, { name: string; macLen: number }> = {
  A: { name: 'Key Variant Binding (Legacy TDES)', macLen: 8 },
  B: { name: 'Key Derivation Binding (TDES CBC-MAC)', macLen: 16 },
  C: { name: 'Key Variant Binding (TDES)', macLen: 8 },
  D: { name: 'AES Key Derivation Binding (AES-CMAC)', macLen: 32 },
  E: { name: 'AES Key Derivation Binding (Thales/Variant)', macLen: 32 },
};

const KEY_USAGE_MAP: Record<string, string> = {
  B0: 'BDK — Base Derivation Key (DUKPT)',
  B1: 'Initial DUKPT Key (IPEK)',
  B2: 'Base Key Variant Key',
  B3: 'Key Derivation Key',
  C0: 'CVK — Card Verification Key (CVV/CVC)',
  D0: 'Symmetric Key for Data Encryption',
  D1: 'Asymmetric Key for Data Encryption',
  D2: 'Data Encryption Key for Decimalization Table',
  D3: 'Data Encryption Key for Sensitive Data',
  E0: 'EMV/Chip Issuer Master Key: Application Cryptograms (MK-AC)',
  E1: 'EMV/Chip Issuer Master Key: Secure Messaging for Confidentiality (MK-SMC)',
  E2: 'EMV/Chip Issuer Master Key: Secure Messaging for Integrity (MK-SMI)',
  E3: 'EMV/Chip Issuer Master Key: Data Authentication Code (MK-DAC)',
  E4: 'EMV/Chip Issuer Master Key: Dynamic Numbers (MK-DN)',
  E5: 'EMV/Chip Issuer Master Key: Card Personalization',
  E6: 'EMV/Chip Issuer Master Key: Other',
  I0: 'Initialization Vector (IV)',
  K0: 'Key Encryption / Wrapping Key (KEK / ZMK / TMK)',
  K1: 'TR-31 Key Block Protection Key (KBPK)',
  K2: 'TR-34 Asymmetric Key',
  K3: 'Asymmetric Key for Key Agreement / Key Wrapping',
  K4: 'Key Block Protection Key (ISO 20038)',
  M0: 'ISO 16609 MAC Algorithm 1 (using TDES)',
  M1: 'ISO 9797-1 MAC Algorithm 1',
  M2: 'ISO 9797-1 MAC Algorithm 2',
  M3: 'ISO 9797-1 MAC Algorithm 3 (Retail MAC)',
  M4: 'ISO 9797-1 MAC Algorithm 4',
  M5: 'ISO 9797-1:1999 MAC Algorithm 5',
  M6: 'ISO 9797-1:2011 MAC Algorithm 5 / CMAC',
  M7: 'HMAC',
  M8: 'ISO 9797-1:2011 MAC Algorithm 6',
  P0: 'PIN Encryption Key (PEK / ZPK / TPK)',
  P1: 'PIN Generation Key (PGK)',
  S0: 'Asymmetric Key Pair for Digital Signature',
  S1: 'Asymmetric Key Pair for CA',
  S2: 'Asymmetric Key Pair for Non-X9.24 Use',
  V0: 'PIN Verification Key (Other Algorithm)',
  V1: 'PIN Verification Key — IBM 3624',
  V2: 'PIN Verification Key — VISA PVV',
  V3: 'PIN Verification Key — X9.132 Algorithm 1',
  V4: 'PIN Verification Key — X9.132 Algorithm 2',
};

const ALGO_MAP: Record<string, string> = {
  A: 'AES',
  D: 'DES (Single-length)',
  E: 'Elliptic Curve (ECC)',
  H: 'HMAC',
  R: 'RSA',
  S: 'DSA',
  T: 'Triple DES (TDES)',
};

const MODE_OF_USE_MAP: Record<string, string> = {
  B: 'Both Encrypt & Decrypt / Wrap & Unwrap',
  C: 'Both Generate & Verify (MAC / CVV / PIN)',
  D: 'Decrypt / Unwrap Only',
  E: 'Encrypt / Wrap Only',
  G: 'Generate Only',
  N: 'No Special Restrictions',
  S: 'Signature Only',
  T: 'Both Sign & Decrypt',
  V: 'Verify Only',
  X: 'Key Used to Derive Other Key(s)',
  Y: 'Key Used to Create Key Variants',
};

const EXPORTABILITY_MAP: Record<string, string> = {
  E: 'Exportable under a trusted KEK (PCI-compliant)',
  N: 'Non-exportable',
  S: 'Sensitive — exportable only under a trusted KEK with specific controls',
};

const OPT_BLOCK_ID_MAP: Record<string, string> = {
  AL: 'Asymmetric Key Life',
  BI: 'Base Derivation Key Info (AES DUKPT)',
  CT: 'Public Key Certificate',
  DA: 'Derivations Allowed',
  FL: 'Flags',
  HM: 'Hash Algorithm for HMAC',
  IK: 'Initial Key Identifier (AES DUKPT)',
  KC: 'Key Check Value (KCV) of wrapped key',
  KP: 'Key Check Value (KCV) of KBPK',
  KS: 'Key Set Identifier / Initial KSN (TDES DUKPT)',
  KV: 'Key Block Values',
  LB: 'Label',
  PB: 'Padding Block',
  PK: 'Protection Key Check Value',
  TC: 'Time of Creation (ISO 8601 UTC)',
  TS: 'Time Stamp',
  WP: 'Wrapping Pedigree',
};

interface OptionalBlock {
  id: string;
  name: string;
  length: number;
  data: string;
}

const EXAMPLES = [
  {
    label: 'TR-31 Version D (AES PIN Key + KCV + Padding)',
    value: 'D0112P0AE00E0200KC0C00066D03PB0C0000000000112233445566778899AABBCCDDEEFF00112233445566778899AABBCCDDEEFF00112233',
  },
  {
    label: 'TR-31 Version B (TDES ZMK Key, No Optional Blocks)',
    value: 'B0072K0TB00E0000112233445566778899AABBCCDDEEFF00112233445566778899AABBCC',
  },
];

const Tr31Decoder = ({ className = '' }: { className?: string }) => {
  const [input, setInput] = useState(EXAMPLES[0].value);

  const parsed = useMemo(() => {
    const clean = input.replace(/\s+/g, '');
    if (!clean) return null;
    if (clean.length < 16) {
      return { error: 'TR-31 key block must be at least 16 ASCII characters (header length).' };
    }

    const version = clean[0];
    const blockLengthStr = clean.substring(1, 5);
    const keyUsage = clean.substring(5, 7);
    const algorithm = clean[7];
    const modeOfUse = clean[8];
    const keyVersion = clean.substring(9, 11);
    const exportability = clean[11];
    const optBlockCountStr = clean.substring(12, 14);
    const reserved = clean.substring(14, 16);

    const declaredLength = /^\d{4}$/.test(blockLengthStr) ? parseInt(blockLengthStr, 10) : NaN;
    const optBlockCount = /^\d{2}$/.test(optBlockCountStr) ? parseInt(optBlockCountStr, 10) : 0;

    // Parse optional blocks starting at index 16
    const optionalBlocks: OptionalBlock[] = [];
    let pos = 16;
    const warnings: string[] = [];

    if (!Number.isNaN(declaredLength) && declaredLength !== clean.length) {
      warnings.push(`Header declares ${declaredLength} chars, actual input is ${clean.length} chars.`);
    }

    for (let i = 0; i < optBlockCount; i++) {
      if (pos + 4 > clean.length) {
        warnings.push(`Truncated optional block #${i + 1} at offset ${pos}.`);
        break;
      }
      const id = clean.substring(pos, pos + 2);
      const lenHex = clean.substring(pos + 2, pos + 4);
      let blockLen = parseInt(lenHex, 16);
      let dataOffset = 4;

      // Extended optional block length ('00' indicates next 2 hex chars specify length-of-length)
      if (lenHex === '00' && pos + 6 <= clean.length) {
        const lenOfLen = parseInt(clean.substring(pos + 4, pos + 6), 16);
        if (lenOfLen > 0 && pos + 6 + lenOfLen * 2 <= clean.length) {
          blockLen = parseInt(clean.substring(pos + 6, pos + 6 + lenOfLen * 2), 16);
          dataOffset = 6 + lenOfLen * 2;
        }
      }

      if (Number.isNaN(blockLen) || blockLen < dataOffset || pos + blockLen > clean.length) {
        warnings.push(`Optional block "${id}" has invalid length (${lenHex}) at offset ${pos}.`);
        break;
      }

      optionalBlocks.push({
        id,
        name: OPT_BLOCK_ID_MAP[id] || 'Proprietary / Unknown Optional Block',
        length: blockLen,
        data: clean.substring(pos + dataOffset, pos + blockLen),
      });
      pos += blockLen;
    }

    const versionInfo = VERSION_MAP[version];
    const macLen = versionInfo?.macLen ?? 16;
    const body = clean.substring(pos);
    const encryptedKey = body.length > macLen ? body.substring(0, body.length - macLen) : '';
    const authenticator = body.length >= macLen ? body.substring(body.length - macLen) : body;

    return {
      error: '',
      version,
      versionDesc: versionInfo?.name || 'Unknown / Proprietary Version',
      blockLengthStr,
      declaredLength,
      actualLength: clean.length,
      keyUsage,
      keyUsageDesc: KEY_USAGE_MAP[keyUsage] || 'Proprietary / Unknown Key Usage',
      algorithm,
      algorithmDesc: ALGO_MAP[algorithm] || 'Unknown Algorithm',
      modeOfUse,
      modeOfUseDesc: MODE_OF_USE_MAP[modeOfUse] || 'Unknown Mode of Use',
      keyVersion,
      exportability,
      exportabilityDesc: EXPORTABILITY_MAP[exportability] || 'Unknown Exportability',
      optBlockCount,
      reserved,
      headerTotalLength: pos,
      optionalBlocks,
      encryptedKey,
      authenticator,
      warnings,
    };
  }, [input]);

  return (
    <div className={`w-full bg-white dark:bg-black border border-slate-200 dark:border-zinc-800 rounded-lg p-6 ${className}`}>
      <div className="mb-5">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          TR-31 Key Block Decoder (ANSI X9.143)
        </h2>
        <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
          Decode TR-31 / PCI PIN key block headers, usage, algorithm, mode of use, exportability, optional blocks, and MAC boundary.
        </p>
      </div>

      <div className="mb-3">
        <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
          TR-31 Key Block (ASCII String)
        </label>
        <textarea
          rows={3}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste TR-31 key block starting with B, D, etc..."
          className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-md font-mono text-xs bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100"
        />
      </div>

      <div className="flex flex-wrap gap-2 mb-5">
        {EXAMPLES.map((ex) => (
          <button
            key={ex.label}
            type="button"
            onClick={() => setInput(ex.value)}
            className="px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-900 text-slate-700 dark:text-zinc-300"
          >
            {ex.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setInput('')}
          className="px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-900 text-slate-500"
        >
          Clear
        </button>
      </div>

      {parsed?.error && (
        <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-xs text-red-600 dark:text-red-400">
          {parsed.error}
        </div>
      )}

      {parsed && !parsed.error && (
        <div className="space-y-4">
          {parsed.warnings.length > 0 && (
            <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 text-xs text-amber-700 dark:text-amber-300 space-y-1">
              {parsed.warnings.map((w, i) => (
                <div key={i}>⚠ {w}</div>
              ))}
            </div>
          )}

          {/* Header Fields Table */}
          <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-zinc-800">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-zinc-900 border-b border-slate-200 dark:border-zinc-800">
                <tr>
                  <th className="text-left py-2 px-3 font-semibold text-slate-600 dark:text-zinc-400">Offset</th>
                  <th className="text-left py-2 px-3 font-semibold text-slate-600 dark:text-zinc-400">Header Field</th>
                  <th className="text-left py-2 px-3 font-semibold text-slate-600 dark:text-zinc-400">Raw</th>
                  <th className="text-left py-2 px-3 font-semibold text-slate-600 dark:text-zinc-400">Decoded Meaning</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-900">
                {[
                  ['0', 'Key Block Version ID', parsed.version, parsed.versionDesc],
                  ['1–4', 'Key Block Length', parsed.blockLengthStr, `${parsed.declaredLength} characters (actual: ${parsed.actualLength})`],
                  ['5–6', 'Key Usage', parsed.keyUsage, parsed.keyUsageDesc],
                  ['7', 'Algorithm', parsed.algorithm, parsed.algorithmDesc],
                  ['8', 'Mode of Use', parsed.modeOfUse, parsed.modeOfUseDesc],
                  ['9–10', 'Key Version Number', parsed.keyVersion, parsed.keyVersion === '00' ? 'Not used' : `Version ${parsed.keyVersion}`],
                  ['11', 'Exportability', parsed.exportability, parsed.exportabilityDesc],
                  ['12–13', 'Optional Blocks Count', String(parsed.optBlockCount).padStart(2, '0'), `${parsed.optBlockCount} optional block(s)`],
                  ['14–15', 'Reserved', parsed.reserved, 'Reserved for future use (typically 00)'],
                ].map(([offset, field, raw, meaning]) => (
                  <tr key={field}>
                    <td className="py-2 px-3 font-mono text-slate-400">{offset}</td>
                    <td className="py-2 px-3 font-medium text-slate-800 dark:text-zinc-200">{field}</td>
                    <td className="py-2 px-3 font-mono font-bold text-blue-600 dark:text-blue-400">{raw}</td>
                    <td className="py-2 px-3 text-slate-600 dark:text-zinc-300">{meaning}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Optional Blocks */}
          {parsed.optionalBlocks.length > 0 && (
            <div className="rounded-lg border border-slate-200 dark:border-zinc-800 p-3.5 bg-slate-50 dark:bg-zinc-900/40">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-zinc-300 mb-2">
                Optional Blocks ({parsed.optionalBlocks.length})
              </h3>
              <div className="space-y-2">
                {parsed.optionalBlocks.map((ob, idx) => (
                  <div
                    key={`${ob.id}-${idx}`}
                    className="p-2.5 rounded bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-xs flex flex-wrap items-center justify-between gap-2"
                  >
                    <div>
                      <span className="font-mono font-bold text-purple-600 dark:text-purple-400 mr-2">{ob.id}</span>
                      <span className="font-medium text-slate-800 dark:text-zinc-200">{ob.name}</span>
                    </div>
                    <code className="font-mono text-slate-600 dark:text-zinc-400 break-all">
                      {ob.data || '(empty)'}
                    </code>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Encrypted Payload & MAC */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="p-3 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/40">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-500 mb-1">
                Encrypted Confidential Key Data ({parsed.encryptedKey.length} hex chars)
              </div>
              <div className="font-mono text-xs text-slate-800 dark:text-zinc-200 break-all">
                {parsed.encryptedKey || '—'}
              </div>
            </div>
            <div className="p-3 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/40">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-500 mb-1">
                Key Block Authenticator / MAC ({parsed.authenticator.length} hex chars)
              </div>
              <div className="font-mono text-xs text-emerald-700 dark:text-emerald-400 break-all">
                {parsed.authenticator || '—'}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Tr31Decoder;
