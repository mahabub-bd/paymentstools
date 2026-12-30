import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import {
  adjustOddParity,
  aesCmac,
  aesDecryptCbc,
  aesDecryptEcb,
  aesEncryptCbc,
  aesEncryptEcb,
  calculateKeyKcv,
  cleanHex,
  deriveDukpt3Des,
  generateRandomHex,
  hasOddParity,
  isValidHex,
  padHex,
  tdesDecryptCbc,
  tdesDecryptEcb,
  tdesEncryptCbc,
  tdesEncryptEcb,
  xorHex,
  xorHexList,
  type Dukpt3DesResult,
  type PaddingMode,
} from '../../../../src/utils/paymentCrypto';
import {
  ActionButton,
  CopyResultBox,
  ErrorBanner,
  KeyValueRow,
  MONO_FONT,
  MonoInput,
  PillTabs,
  ScreenCard,
  ScreenScroll,
  SectionTitle,
  SwitchRow,
} from '../../components/UiPrimitives';
import { useAppTheme } from '../../theme';

/* ===================== 1. KEY CEREMONY & KCV ===================== */
export const KeyCeremonyScreen = () => {
  const { colors } = useAppTheme();
  const [algo, setAlgo] = useState<'TDES' | 'AES'>('TDES');
  const [mode, setMode] = useState<'combine' | 'split' | 'kcv'>('combine');
  const [count, setCount] = useState<2 | 3>(2);
  const [comps, setComps] = useState([
    '0123456789ABCDEF0123456789ABCDEF',
    'FEDCBA9876543210FEDCBA9876543210',
    '00000000000000000000000000000000',
  ]);
  const [enforceParity, setEnforceParity] = useState(true);
  const [singleKey, setSingleKey] = useState('15EA4CA20131C2FD15EA4CA20131C2FD');
  const [splitParts, setSplitParts] = useState<string[]>([]);
  const [splitErr, setSplitErr] = useState('');

  const validLens = algo === 'TDES' ? [16, 32, 48] : [32, 48, 64];

  const getKcvBadge = (raw: string) => {
    const c = cleanHex(raw);
    if (!isValidHex(c) || !validLens.includes(c.length)) return undefined;
    const k = calculateKeyKcv(c, algo).kcv6;
    return algo === 'TDES' ? `KCV: ${k} · ${hasOddParity(c) ? 'Odd✓' : 'Parity!'}` : `KCV: ${k}`;
  };

  const combined = useMemo(() => {
    try {
      const list = comps.slice(0, count).map(cleanHex);
      if (list.some((x) => !isValidHex(x) || !validLens.includes(x.length))) return { err: 'Enter valid equal-length hex components.' };
      if (new Set(list.map((x) => x.length)).size > 1) return { err: 'All components must have the same length.' };
      const rawXor = xorHexList(list);
      const finalHex = algo === 'TDES' && enforceParity ? adjustOddParity(rawXor) : rawXor;
      const kcv = calculateKeyKcv(finalHex, algo);
      return { err: '', finalHex, rawXor, kcv };
    } catch (e) {
      return { err: (e as Error).message };
    }
  }, [comps, count, algo, enforceParity, validLens]);

  const singleRes = useMemo(() => {
    const c = cleanHex(singleKey);
    if (!isValidHex(c) || !validLens.includes(c.length)) return null;
    return { hex: c, kcv: calculateKeyKcv(c, algo), odd: hasOddParity(c) };
  }, [singleKey, algo, validLens]);

  const handleSplit = () => {
    setSplitErr('');
    const c = cleanHex(singleKey);
    if (!isValidHex(c) || !validLens.includes(c.length)) {
      setSplitErr(`${algo} key must be ${validLens.join('/')} hex chars.`);
      setSplitParts([]);
      return;
    }
    const target = algo === 'TDES' && enforceParity ? adjustOddParity(c) : c;
    const parts: string[] = [];
    for (let i = 0; i < count - 1; i++) {
      parts.push(generateRandomHex(target.length / 2, algo === 'TDES' && enforceParity));
    }
    const last = xorHex(target, xorHexList(parts));
    parts.push(algo === 'TDES' && enforceParity ? adjustOddParity(last) : last);
    setSplitParts(parts);
  };

  return (
    <ScreenScroll>
      <PillTabs
        items={[
          { id: 'TDES', label: 'DES / 3DES' },
          { id: 'AES', label: 'AES (CMAC KCV)' },
        ]}
        active={algo}
        onChange={(v) => {
          setAlgo(v);
          setSplitParts([]);
        }}
      />
      <PillTabs
        items={[
          { id: 'combine', label: 'Combine (XOR)' },
          { id: 'split', label: 'Split Key' },
          { id: 'kcv', label: 'KCV & Parity' },
        ]}
        active={mode}
        onChange={setMode}
      />
      {algo === 'TDES' && (
        <SwitchRow
          label="Enforce DES Odd Parity"
          hint="Adjusts LSB of each byte so bit count is odd"
          value={enforceParity}
          onToggle={() => setEnforceParity((v) => !v)}
        />
      )}

      {mode === 'combine' && (
        <ScreenCard>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
            <ActionButton label="2 Parts" variant={count === 2 ? 'primary' : 'secondary'} onPress={() => setCount(2)} style={{ flex: 1 }} />
            <ActionButton label="3 Parts" variant={count === 3 ? 'primary' : 'secondary'} onPress={() => setCount(3)} style={{ flex: 1 }} />
            <ActionButton
              label="Random"
              variant="secondary"
              onPress={() => setComps([0, 1, 2].map(() => generateRandomHex(16, algo === 'TDES' && enforceParity)))}
            />
          </View>
          {Array.from({ length: count }).map((_, i) => (
            <MonoInput
              key={i}
              label={`Component ${i + 1}`}
              badge={getKcvBadge(comps[i])}
              value={comps[i]}
              onChangeText={(v) => {
                const next = [...comps];
                next[i] = v.toUpperCase();
                setComps(next);
              }}
            />
          ))}
          {combined.err ? <ErrorBanner message={combined.err} /> : null}
          {combined.finalHex && combined.kcv ? (
            <CopyResultBox
              accent
              label={`Combined Key · KCV ${combined.kcv.kcv6} (${combined.kcv.kcv10})`}
              value={combined.finalHex}
            />
          ) : null}
        </ScreenCard>
      )}

      {mode === 'split' && (
        <ScreenCard>
          <MonoInput label="Clear Key to Split" badge={getKcvBadge(singleKey)} value={singleKey} onChangeText={(v) => setSingleKey(v.toUpperCase())} />
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
            <ActionButton label="2 Parts" variant={count === 2 ? 'primary' : 'secondary'} onPress={() => setCount(2)} style={{ flex: 1 }} />
            <ActionButton label="3 Parts" variant={count === 3 ? 'primary' : 'secondary'} onPress={() => setCount(3)} style={{ flex: 1 }} />
            <ActionButton label="Split" onPress={handleSplit} style={{ flex: 1 }} />
          </View>
          <ErrorBanner message={splitErr} />
          {splitParts.map((p, idx) => (
            <CopyResultBox
              key={idx}
              label={`Custodian Part ${idx + 1} · KCV ${calculateKeyKcv(p, algo).kcv6}`}
              value={p}
            />
          ))}
        </ScreenCard>
      )}

      {mode === 'kcv' && (
        <ScreenCard>
          <MonoInput label={`Clear ${algo} Key`} value={singleKey} onChangeText={(v) => setSingleKey(v.toUpperCase())} />
          {singleRes ? (
            <>
              <CopyResultBox accent label="KCV (3 bytes / 6 hex)" value={singleRes.kcv.kcv6} subtext={`5-byte KCV: ${singleRes.kcv.kcv10}`} />
              <View style={{ marginTop: 8 }}>
                <KeyValueRow k="Key Length" v={`${(singleRes.hex.length / 2) * 8}-bit (${singleRes.hex.length / 2} bytes)`} />
                {algo === 'TDES' && <KeyValueRow k="DES Odd Parity" v={singleRes.odd ? 'Valid ✓' : 'Not Odd'} highlight={!singleRes.odd} />}
              </View>
              {algo === 'TDES' && !singleRes.odd && (
                <ActionButton
                  label="Adjust to Odd Parity"
                  variant="secondary"
                  onPress={() => setSingleKey(adjustOddParity(singleRes.hex))}
                  style={{ marginTop: 10 }}
                />
              )}
            </>
          ) : (
            <Text style={{ fontSize: 12, color: colors.textMuted }}>Enter a valid {validLens.join(', ')} hex char key.</Text>
          )}
        </ScreenCard>
      )}
    </ScreenScroll>
  );
};

/* ===================== 2. DES / 3DES / AES CALC ===================== */
export const DesAesScreen = () => {
  const [algo, setAlgo] = useState<'TDES' | 'AES'>('TDES');
  const [mode, setMode] = useState<'ECB' | 'CBC' | 'CMAC'>('ECB');
  const [op, setOp] = useState<'encrypt' | 'decrypt'>('encrypt');
  const [padding, setPadding] = useState<PaddingMode>('none');
  const [keyHex, setKeyHex] = useState('0123456789ABCDEFFEDCBA9876543210');
  const [ivHex, setIvHex] = useState('0000000000000000');
  const [inputHex, setInputHex] = useState('1122334455667788');
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');

  const kcvBadge = useMemo(() => {
    const k = cleanHex(keyHex);
    const lens = algo === 'TDES' ? [16, 32, 48] : [32, 48, 64];
    if (!isValidHex(k) || !lens.includes(k.length)) return undefined;
    return `KCV: ${calculateKeyKcv(k, algo).kcv6}`;
  }, [keyHex, algo]);

  const run = () => {
    setError('');
    setOutput('');
    try {
      const k = cleanHex(keyHex);
      const d = cleanHex(inputHex);
      const iv = cleanHex(ivHex);
      if (mode === 'CMAC') {
        setOutput(aesCmac(d, k));
        return;
      }
      if (op === 'encrypt') {
        const padded = padHex(d, algo === 'TDES' ? 8 : 16, padding);
        setOutput(
          algo === 'TDES'
            ? mode === 'ECB' ? tdesEncryptEcb(padded, k) : tdesEncryptCbc(padded, k, iv)
            : mode === 'ECB' ? aesEncryptEcb(padded, k) : aesEncryptCbc(padded, k, iv)
        );
      } else {
        setOutput(
          algo === 'TDES'
            ? mode === 'ECB' ? tdesDecryptEcb(d, k) : tdesDecryptCbc(d, k, iv)
            : mode === 'ECB' ? aesDecryptEcb(d, k) : aesDecryptCbc(d, k, iv)
        );
      }
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <ScreenScroll>
      <PillTabs
        items={[{ id: 'TDES', label: 'DES / 3DES' }, { id: 'AES', label: 'AES 128/192/256' }]}
        active={algo}
        onChange={(v) => {
          setAlgo(v);
          if (v === 'TDES' && mode === 'CMAC') setMode('ECB');
          setIvHex(v === 'AES' ? '00000000000000000000000000000000' : '0000000000000000');
          setOutput('');
        }}
      />
      <PillTabs
        items={
          algo === 'AES'
            ? [{ id: 'ECB', label: 'ECB' }, { id: 'CBC', label: 'CBC' }, { id: 'CMAC', label: 'AES-CMAC' }]
            : [{ id: 'ECB', label: 'ECB' }, { id: 'CBC', label: 'CBC' }]
        }
        active={mode}
        onChange={setMode}
      />
      {mode !== 'CMAC' && (
        <PillTabs
          items={[{ id: 'encrypt', label: 'Encrypt' }, { id: 'decrypt', label: 'Decrypt' }]}
          active={op}
          onChange={setOp}
        />
      )}
      {mode !== 'CMAC' && op === 'encrypt' && (
        <PillTabs
          items={[
            { id: 'none', label: 'No Pad' },
            { id: 'zero', label: 'Zero / M1' },
            { id: 'iso9797-m2', label: 'ISO M2 (80..)' },
            { id: 'pkcs7', label: 'PKCS#7' },
          ]}
          active={padding}
          onChange={setPadding}
        />
      )}

      <ScreenCard>
        <MonoInput label="Key (Hex)" badge={kcvBadge} value={keyHex} onChangeText={(v) => setKeyHex(v.toUpperCase())} />
        {mode === 'CBC' && (
          <MonoInput label={`IV (${algo === 'TDES' ? '16' : '32'} hex)`} value={ivHex} onChangeText={(v) => setIvHex(v.toUpperCase())} />
        )}
        <MonoInput label="Data (Hex)" multiline value={inputHex} onChangeText={(v) => setInputHex(v.toUpperCase())} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <ActionButton label={mode === 'CMAC' ? 'Compute CMAC' : op === 'encrypt' ? 'Encrypt' : 'Decrypt'} onPress={run} style={{ flex: 1 }} />
          {output && mode !== 'CMAC' ? (
            <ActionButton
              label="Swap ⇅"
              variant="secondary"
              onPress={() => {
                setInputHex(output);
                setOp(op === 'encrypt' ? 'decrypt' : 'encrypt');
                setOutput('');
              }}
            />
          ) : null}
        </View>
      </ScreenCard>
      <ErrorBanner message={error} />
      {output ? <CopyResultBox accent label={`Result (${output.length / 2} bytes)`} value={output} /> : null}
    </ScreenScroll>
  );
};

/* ===================== 3. DUKPT KEY DERIVATION ===================== */
export const DukptScreen = () => {
  const [from, setFrom] = useState<'bdk' | 'ipek'>('bdk');
  const [bdk, setBdk] = useState('0123456789ABCDEFFEDCBA9876543210');
  const [ipek, setIpek] = useState('');
  const [ksn, setKsn] = useState('FFFF9876543210E00008');
  const [res, setRes] = useState<Dukpt3DesResult | null>(null);
  const [err, setErr] = useState('');

  const derive = () => {
    setErr('');
    try {
      setRes(deriveDukpt3Des(from === 'bdk' ? { bdk, ksn } : { ipek, ksn }));
    } catch (e) {
      setErr((e as Error).message);
      setRes(null);
    }
  };

  return (
    <ScreenScroll>
      <PillTabs
        items={[{ id: 'bdk', label: 'From BDK + KSN' }, { id: 'ipek', label: 'From IPEK + KSN' }]}
        active={from}
        onChange={setFrom}
      />
      <ScreenCard>
        {from === 'bdk' ? (
          <MonoInput label="BDK (32 hex)" value={bdk} onChangeText={(v) => setBdk(v.toUpperCase())} />
        ) : (
          <MonoInput label="IPEK (32 hex)" value={ipek} onChangeText={(v) => setIpek(v.toUpperCase())} />
        )}
        <MonoInput label="KSN (16–20 hex)" value={ksn} onChangeText={(v) => setKsn(v.toUpperCase())} />
        <ActionButton label="Derive DUKPT Keys" onPress={derive} />
      </ScreenCard>
      <ErrorBanner message={err} />
      {res && (
        <>
          <ScreenCard>
            <SectionTitle title="KSN Breakdown" />
            <KeyValueRow k="Padded KSN" v={res.ksn} />
            <KeyValueRow k="Initial KSN" v={res.ksnInitial} />
            <KeyValueRow k="Tx Counter" v={`${res.counter} (0x${res.counterHex})`} highlight />
          </ScreenCard>
          <CopyResultBox label={`IPEK · KCV ${res.ipekKcv}`} value={res.ipek} />
          <CopyResultBox accent label={`PIN Encryption Key (PEK) · KCV ${res.pinKeyKcv}`} value={res.pinKey} />
          <CopyResultBox label={`Session Base Key · KCV ${res.sessionKeyKcv}`} value={res.sessionKey} />
          <CopyResultBox label={`MAC Request Key · KCV ${res.macRequestKeyKcv}`} value={res.macRequestKey} />
          <CopyResultBox label={`MAC Response Key · KCV ${res.macResponseKeyKcv}`} value={res.macResponseKey} />
          <CopyResultBox label={`Data Request Key · KCV ${res.dataRequestKeyKcv}`} value={res.dataRequestKey} />
          <CopyResultBox label={`Data Response Key · KCV ${res.dataResponseKeyKcv}`} value={res.dataResponseKey} />
        </>
      )}
    </ScreenScroll>
  );
};

/* ===================== 4. TR-31 KEY BLOCK DECODER ===================== */
const TR31_VERSIONS: Record<string, { name: string; macLen: number }> = {
  A: { name: 'Key Variant Binding (Legacy TDES)', macLen: 8 },
  B: { name: 'Key Derivation Binding (TDES CBC-MAC)', macLen: 16 },
  C: { name: 'Key Variant Binding (TDES)', macLen: 8 },
  D: { name: 'AES Key Derivation Binding (AES-CMAC)', macLen: 32 },
  E: { name: 'AES Key Derivation Binding (Variant)', macLen: 32 },
};
const TR31_USAGE: Record<string, string> = {
  B0: 'BDK — Base Derivation Key', B1: 'IPEK — Initial DUKPT Key', C0: 'CVK — Card Verification Key',
  D0: 'Symmetric Data Encryption Key', E0: 'EMV MK-AC (Application Cryptogram)', E1: 'EMV MK-SMC',
  E2: 'EMV MK-SMI', K0: 'KEK / ZMK / TMK (Key Wrapping)', K1: 'TR-31 KBPK',
  M0: 'ISO 16609 MAC', M3: 'ISO 9797-1 Retail MAC', M6: 'AES-CMAC',
  P0: 'PEK / ZPK / TPK (PIN Encryption)', V1: 'PVK — IBM 3624', V2: 'PVK — Visa PVV',
};
const TR31_ALGO: Record<string, string> = { A: 'AES', D: 'DES', E: 'ECC', H: 'HMAC', R: 'RSA', T: 'Triple DES' };
const TR31_MODE: Record<string, string> = {
  B: 'Encrypt & Decrypt', C: 'Generate & Verify', D: 'Decrypt Only', E: 'Encrypt Only',
  G: 'Generate Only', N: 'No Restrictions', V: 'Verify Only', X: 'Key Derivation',
};
const TR31_EXP: Record<string, string> = { E: 'Exportable under trusted KEK', N: 'Non-exportable', S: 'Sensitive' };

export const Tr31Screen = () => {
  const { colors } = useAppTheme();
  const [input, setInput] = useState(
    'D0112P0AE00E0200KC0C00066D03PB0C0000000000112233445566778899AABBCCDDEEFF00112233445566778899AABBCCDDEEFF00112233'
  );

  const parsed = useMemo(() => {
    const c = input.replace(/\s+/g, '');
    if (c.length < 16) return { err: 'Enter at least 16 ASCII characters.' };
    const version = c[0];
    const lenStr = c.substring(1, 5);
    const usage = c.substring(5, 7);
    const algo = c[7];
    const mode = c[8];
    const ver = c.substring(9, 11);
    const exp = c[11];
    const optCnt = parseInt(c.substring(12, 14), 10) || 0;
    const optBlocks: { id: string; data: string }[] = [];
    let pos = 16;
    for (let i = 0; i < optCnt && pos + 4 <= c.length; i++) {
      const id = c.substring(pos, pos + 2);
      const bl = parseInt(c.substring(pos + 2, pos + 4), 16);
      if (Number.isNaN(bl) || bl < 4 || pos + bl > c.length) break;
      optBlocks.push({ id, data: c.substring(pos + 4, pos + bl) });
      pos += bl;
    }
    const macLen = TR31_VERSIONS[version]?.macLen ?? 16;
    const body = c.substring(pos);
    return {
      err: '',
      version,
      lenStr,
      usage,
      algo,
      mode,
      ver,
      exp,
      optBlocks,
      enc: body.length > macLen ? body.slice(0, -macLen) : '',
      mac: body.length >= macLen ? body.slice(-macLen) : body,
    };
  }, [input]);

  return (
    <ScreenScroll>
      <ScreenCard>
        <MonoInput label="TR-31 Key Block (ASCII)" multiline value={input} onChangeText={setInput} />
      </ScreenCard>
      {parsed.err ? (
        <ErrorBanner message={parsed.err} />
      ) : (
        <>
          <ScreenCard>
            <SectionTitle title="TR-31 Header" />
            <KeyValueRow k="Version" v={`${parsed.version} — ${TR31_VERSIONS[parsed.version!]?.name || 'Unknown'}`} highlight />
            <KeyValueRow k="Length" v={`${parsed.lenStr} (actual ${input.replace(/\s+/g, '').length})`} />
            <KeyValueRow k="Key Usage" v={`${parsed.usage} — ${TR31_USAGE[parsed.usage!] || 'Proprietary'}`} />
            <KeyValueRow k="Algorithm" v={`${parsed.algo} — ${TR31_ALGO[parsed.algo!] || 'Unknown'}`} />
            <KeyValueRow k="Mode of Use" v={`${parsed.mode} — ${TR31_MODE[parsed.mode!] || 'Unknown'}`} />
            <KeyValueRow k="Key Version" v={parsed.ver!} />
            <KeyValueRow k="Exportability" v={`${parsed.exp} — ${TR31_EXP[parsed.exp!] || 'Unknown'}`} />
          </ScreenCard>
          {parsed.optBlocks && parsed.optBlocks.length > 0 && (
            <ScreenCard>
              <SectionTitle title={`Optional Blocks (${parsed.optBlocks.length})`} />
              {parsed.optBlocks.map((ob, i) => (
                <View key={i} style={{ paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: colors.border }}>
                  <Text style={{ fontFamily: MONO_FONT, fontSize: 12, fontWeight: '700', color: colors.accent }}>{ob.id}</Text>
                  <Text selectable style={{ fontFamily: MONO_FONT, fontSize: 12, color: colors.text, marginTop: 2 }}>{ob.data}</Text>
                </View>
              ))}
            </ScreenCard>
          )}
          <CopyResultBox label="Encrypted Confidential Data" value={parsed.enc || '—'} />
          <CopyResultBox accent label="Authenticator / MAC" value={parsed.mac || '—'} />
        </>
      )}
    </ScreenScroll>
  );
};
