import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import {
  FieldType,
  ISO8583_FIELD_DEFINITIONS,
  LengthType,
  asciiToHex,
  getMTIDescription,
  parseBitmapFields,
  parseISO8583,
  type ParsedField,
} from '../../../../src/utils/iso8583VersionParser';
import { parseEMVTLV } from '../../../../src/utils/iso8583VersionParser/emv-tlv';
import { parseNdcMessage } from '../../../../src/utils/ndcParser/index';
import { aesCmac, cleanHex, desDecryptEcb, desEncryptEcb, isValidHex, xorHex } from '../../../../src/utils/paymentCrypto';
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

/* ===================== 1. ISO 8583 BITMAP EDITOR ===================== */
export const IsoBitmapScreen = () => {
  const { colors } = useAppTheme();
  const [selected, setSelected] = useState<Set<number>>(new Set([2, 3, 4, 7, 11, 22, 25, 41, 42, 49, 55]));
  const [hexInput, setHexInput] = useState('');

  const { primary, secondary, full } = useMemo(() => {
    const hasSec = Array.from(selected).some((f) => f > 64);
    const bytes = new Uint8Array(hasSec ? 16 : 8);
    const list = hasSec ? [1, ...Array.from(selected)] : Array.from(selected);
    for (const f of list) {
      if (f < 1 || f > 128) continue;
      bytes[Math.floor((f - 1) / 8)] |= 1 << (7 - ((f - 1) % 8));
    }
    const hex = Array.from(bytes).map((b) => b.toString(16).toUpperCase().padStart(2, '0')).join('');
    return { primary: hex.slice(0, 16), secondary: hasSec ? hex.slice(16, 32) : '', full: hex };
  }, [selected]);

  const toggleField = (n: number) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(n)) next.delete(n);
      else next.add(n);
      return next;
    });
  };

  const applyHex = () => {
    const c = cleanHex(hexInput);
    if (c.length !== 16 && c.length !== 32) return;
    const bits = parseBitmapFields(c, true).filter((f) => f > 1);
    setSelected(new Set(bits));
  };

  return (
    <ScreenScroll>
      <CopyResultBox
        accent
        label={secondary ? 'Primary + Secondary Bitmap (128-bit)' : 'Primary Bitmap (64-bit)'}
        value={full}
        subtext={`${selected.size} fields: ${Array.from(selected).sort((a, b) => a - b).join(', ') || 'none'}`}
      />
      <ScreenCard>
        <MonoInput
          label="Decode Existing Bitmap Hex (16 or 32 hex)"
          value={hexInput}
          onChangeText={(v) => setHexInput(v.toUpperCase())}
          placeholder="e.g. 2220000000C10002"
        />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <ActionButton label="Load Bitmap Hex" onPress={applyHex} style={{ flex: 1 }} />
          <ActionButton label="Clear All" variant="secondary" onPress={() => setSelected(new Set())} />
        </View>
      </ScreenCard>
      <ScreenCard>
        <SectionTitle title="Toggle Data Elements (DE 2 – DE 128)" subtitle="Tap any field to toggle its bit" />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>
          {Array.from({ length: 127 }, (_, i) => i + 2).map((n) => {
            const active = selected.has(n);
            return (
              <Pressable
                key={n}
                onPress={() => toggleField(n)}
                style={{
                  width: '13.1%',
                  paddingVertical: 7,
                  borderRadius: 6,
                  alignItems: 'center',
                  borderWidth: 1,
                  borderColor: active ? colors.primaryBg : colors.border,
                  backgroundColor: active ? colors.primaryBg : colors.surfaceAlt,
                }}
              >
                <Text style={{ fontFamily: MONO_FONT, fontSize: 11, fontWeight: '700', color: active ? colors.primaryText : colors.textSecondary }}>
                  {n}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ScreenCard>
    </ScreenScroll>
  );
};

/* ===================== 2. ISO 8583 MESSAGE PARSER ===================== */
const ISO_EXAMPLE =
  '0068000000000008002220000000C1000296000007010958270000184954434C504F5339303030303030303030504F533030320034FF010EDF200130DF210130DF240354504BFF020EDF200130DF210130DF240354414B00173031345356312E315F3230323531323035';

export const IsoParserScreen = () => {
  const { colors } = useAppTheme();
  const [input, setInput] = useState(ISO_EXAMPLE);
  const [hasLengthPrefix, setHasLengthPrefix] = useState(true);
  const [hasTPDU, setHasTPDU] = useState(true);

  const parsed = useMemo(() => {
    const clean = input.replace(/\s+/g, '');
    if (clean.length < 20) return null;
    try {
      return parseISO8583(clean, { hasLengthPrefix, hasTPDU, msbFirstBitmap: true });
    } catch {
      return null;
    }
  }, [input, hasLengthPrefix, hasTPDU]);

  return (
    <ScreenScroll>
      <ScreenCard>
        <View style={{ gap: 8, marginBottom: 10 }}>
          <SwitchRow label="2-Byte Length Prefix" hint="e.g. 0068 before TPDU" value={hasLengthPrefix} onToggle={() => setHasLengthPrefix((v) => !v)} />
          <SwitchRow label="5-Byte TPDU Header" hint="e.g. 0000000000 before MTI" value={hasTPDU} onToggle={() => setHasTPDU((v) => !v)} />
        </View>
        <MonoInput label="ISO 8583 Hex Message" multiline value={input} onChangeText={setInput} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <ActionButton
            label="Load Example"
            variant="secondary"
            onPress={() => {
              setHasLengthPrefix(true);
              setHasTPDU(true);
              setInput(ISO_EXAMPLE);
            }}
            style={{ flex: 1 }}
          />
          <ActionButton label="Clear" variant="secondary" onPress={() => setInput('')} />
        </View>
      </ScreenCard>

      {parsed && (
        <>
          {parsed.warnings.length > 0 && <ErrorBanner message={parsed.warnings.join('\n')} />}
          <ScreenCard>
            <SectionTitle title="Message Header" />
            {parsed.lengthPrefix && <KeyValueRow k="Length Prefix" v={`${parsed.lengthPrefix} (${parseInt(parsed.lengthPrefix, 16)} bytes)`} />}
            {parsed.tpdu && <KeyValueRow k="TPDU" v={parsed.tpdu} />}
            <KeyValueRow k="MTI" v={`${parsed.mti} — ${parsed.mtiDescription}`} highlight />
            <KeyValueRow k="Primary Bitmap" v={parsed.primaryBitmap} />
            {parsed.secondaryBitmap && <KeyValueRow k="Secondary Bitmap" v={parsed.secondaryBitmap} />}
            <KeyValueRow k="Present DEs" v={parsed.presentFields.filter((f) => f > 1).join(', ')} />
          </ScreenCard>

          <ScreenCard>
            <SectionTitle title={`Parsed Data Elements (${Object.keys(parsed.fields).filter((k) => Number(k) > 0).length})`} />
            {Object.entries(parsed.fields)
              .filter(([k]) => Number(k) > 0)
              .sort(([a], [b]) => Number(a) - Number(b))
              .map(([k, f]) => {
                const field = f as ParsedField;
                const tlvItems = k === '55' && field.dataValue ? parseEMVTLV(field.dataValue).tags : [];
                return (
                  <View key={k} style={{ paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <Text style={{ fontFamily: MONO_FONT, fontSize: 12, fontWeight: '800', color: colors.accent }}>
                        DE {k.padStart(3, '0')}
                      </Text>
                      <Text style={{ fontSize: 11, fontWeight: '600', color: colors.textSecondary }}>{field.name}</Text>
                    </View>
                    <Text selectable style={{ fontFamily: MONO_FONT, fontSize: 12, color: colors.text, marginTop: 4 }}>
                      {field.displayValue || '<empty>'}
                    </Text>
                    <Text selectable style={{ fontFamily: MONO_FONT, fontSize: 10, color: colors.textMuted, marginTop: 2 }}>
                      RAW: {field.rawValue}
                    </Text>
                    {tlvItems.length > 0 && (
                      <View style={{ marginTop: 6, paddingLeft: 8, borderLeftWidth: 2, borderLeftColor: colors.success }}>
                        {tlvItems.map((t, idx) => (
                          <Text key={idx} style={{ fontFamily: MONO_FONT, fontSize: 10, color: colors.textSecondary }}>
                            {t.tag} ({t.tagName}): {t.rawValue}
                          </Text>
                        ))}
                      </View>
                    )}
                  </View>
                );
              })}
          </ScreenCard>
        </>
      )}
    </ScreenScroll>
  );
};

/* ===================== 3. ISO 8583 MESSAGE BUILDER ===================== */
export const IsoBuilderScreen = () => {
  const [mti, setMti] = useState('0200');
  const [encoding, setEncoding] = useState<'BCD' | 'ASCII'>('BCD');
  const [tpdu, setTpdu] = useState('6000030000');
  const [includeLen, setIncludeLen] = useState(true);
  const [de2, setDe2] = useState('4801773548390223');
  const [de3, setDe3] = useState('000000');
  const [de4, setDe4] = useState('000000010000');
  const [de11, setDe11] = useState('000123');
  const [de22, setDe22] = useState('051');
  const [de25, setDe25] = useState('00');
  const [de41, setDe41] = useState('ITCLPOS9');
  const [de49, setDe49] = useState('050');

  const built = useMemo(() => {
    const rawEntries: [number, string][] = [
      [2, de2], [3, de3], [4, de4], [11, de11], [22, de22], [25, de25], [41, de41], [49, de49],
    ];
    const entries = rawEntries.filter(([, v]) => v.trim().length > 0);

    const bytes = new Uint8Array(8);
    entries.forEach(([de]) => {
      bytes[Math.floor((de - 1) / 8)] |= 1 << (7 - ((de - 1) % 8));
    });
    const bm = Array.from(bytes).map((b) => b.toString(16).toUpperCase().padStart(2, '0')).join('');
    const mtiHex = encoding === 'ASCII' ? asciiToHex(mti.padStart(4, '0')) : mti.padStart(4, '0');

    const bodyParts = entries.map(([de, val]) => {
      const def = ISO8583_FIELD_DEFINITIONS[de];
      if (!def) return '';
      if (def.type === FieldType.NUMERIC) {
        const d = val.replace(/\D/g, '');
        if (def.lengthType === LengthType.FIXED) {
          const p = d.padStart(def.maxLength, '0').slice(-def.maxLength);
          return encoding === 'ASCII' ? asciiToHex(p) : p.padStart(Math.ceil(def.maxLength / 2) * 2, '0');
        }
        return encoding === 'ASCII'
          ? asciiToHex(String(d.length).padStart(2, '0') + d)
          : String(d.length).padStart(2, '0') + (d.length % 2 === 0 ? d : d + 'F');
      }
      const padded = val.padEnd(def.maxLength, ' ').slice(0, def.maxLength);
      return asciiToHex(padded);
    });

    const cleanTpdu = cleanHex(tpdu);
    const payload = (cleanTpdu.length === 10 ? cleanTpdu : '') + mtiHex + bm + bodyParts.join('');
    const lenHex = includeLen ? Math.ceil(payload.length / 2).toString(16).toUpperCase().padStart(4, '0') : '';
    return { full: lenHex + payload, bitmap: bm, bytes: Math.ceil(payload.length / 2) };
  }, [mti, encoding, tpdu, includeLen, de2, de3, de4, de11, de22, de25, de41, de49]);

  return (
    <ScreenScroll>
      <PillTabs items={[{ id: 'BCD', label: 'BCD Encoding' }, { id: 'ASCII', label: 'ASCII-Hex' }]} active={encoding} onChange={setEncoding} />
      <ScreenCard>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <MonoInput label="MTI" keyboardType="numeric" maxLength={4} value={mti} onChangeText={(v) => setMti(v.replace(/\D/g, ''))} />
          </View>
          <View style={{ flex: 1 }}>
            <MonoInput label="TPDU (10 hex)" maxLength={10} value={tpdu} onChangeText={(v) => setTpdu(v.toUpperCase())} />
          </View>
        </View>
        <SwitchRow label="Include 2-Byte Length Prefix" value={includeLen} onToggle={() => setIncludeLen((v) => !v)} />
        <View style={{ height: 10 }} />
        <MonoInput label="DE 2 — PAN" keyboardType="numeric" value={de2} onChangeText={setDe2} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><MonoInput label="DE 3 — Proc Code" keyboardType="numeric" value={de3} onChangeText={setDe3} maxLength={6} /></View>
          <View style={{ flex: 1 }}><MonoInput label="DE 4 — Amount" keyboardType="numeric" value={de4} onChangeText={setDe4} maxLength={12} /></View>
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><MonoInput label="DE 11 — STAN" keyboardType="numeric" value={de11} onChangeText={setDe11} maxLength={6} /></View>
          <View style={{ flex: 1 }}><MonoInput label="DE 22 — Entry Mode" keyboardType="numeric" value={de22} onChangeText={setDe22} maxLength={3} /></View>
          <View style={{ flex: 1 }}><MonoInput label="DE 25 — Cond" keyboardType="numeric" value={de25} onChangeText={setDe25} maxLength={2} /></View>
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><MonoInput label="DE 41 — Terminal ID" value={de41} onChangeText={setDe41} maxLength={8} /></View>
          <View style={{ flex: 1 }}><MonoInput label="DE 49 — Currency" keyboardType="numeric" value={de49} onChangeText={setDe49} maxLength={3} /></View>
        </View>
      </ScreenCard>
      <CopyResultBox accent label={`Built ISO 8583 Hex · Bitmap ${built.bitmap} (${built.bytes}B)`} value={built.full} />
    </ScreenScroll>
  );
};

/* ===================== 4. MTI REFERENCE ===================== */
const MTI_LIST = [
  ['0100', 'Authorization Request'], ['0110', 'Authorization Response'],
  ['0120', 'Authorization Advice'], ['0130', 'Authorization Advice Response'],
  ['0200', 'Financial Transaction Request'], ['0210', 'Financial Transaction Response'],
  ['0220', 'Financial Transaction Advice'], ['0230', 'Financial Transaction Advice Response'],
  ['0320', 'Batch Upload / File Action Advice'], ['0330', 'Batch Upload Response'],
  ['0400', 'Reversal Request'], ['0410', 'Reversal Response'],
  ['0420', 'Reversal Advice'], ['0430', 'Reversal Advice Response'],
  ['0500', 'Acquirer Reconciliation Request'], ['0510', 'Acquirer Reconciliation Response'],
  ['0800', 'Network Management Request (Echo/Logon/Key)'], ['0810', 'Network Management Response'],
  ['0820', 'Network Management Advice'], ['1100', 'ISO 1993 Authorization Request'],
  ['1200', 'ISO 1993 Financial Request'], ['1420', 'ISO 1993 Reversal Advice'],
];

export const MtiReferenceScreen = () => {
  const [query, setQuery] = useState('0200');
  const clean = query.replace(/\D/g, '');
  const filtered = MTI_LIST.filter(([c, d]) => !query.trim() || c.includes(query) || d.toLowerCase().includes(query.toLowerCase()));
  return (
    <ScreenScroll>
      <ScreenCard>
        <MonoInput label="Decode or Filter MTI (4 digits)" value={query} onChangeText={setQuery} placeholder="0200, 0800, reversal..." />
        {clean.length === 4 && <KeyValueRow k={`MTI ${clean}`} v={getMTIDescription(clean)} mono={false} highlight />}
      </ScreenCard>
      <ScreenCard>
        <SectionTitle title="Common MTI Codes" />
        {filtered.map(([code, desc]) => <KeyValueRow key={code} k={code} v={desc} mono={false} />)}
      </ScreenCard>
    </ScreenScroll>
  );
};

/* ===================== 5. DE 39 & DE 3 REFERENCE ===================== */
const DE39_DATA = [
  ['00', 'Approved / Completed successfully'], ['01', 'Refer to card issuer'],
  ['03', 'Invalid merchant'], ['04', 'Pick up card (no fraud)'],
  ['05', 'Do not honor'], ['10', 'Partial approval'],
  ['12', 'Invalid transaction'], ['13', 'Invalid amount'],
  ['14', 'Invalid card number'], ['15', 'No such issuer'],
  ['19', 'Re-enter transaction'], ['30', 'Format error'],
  ['41', 'Lost card — pick up'], ['43', 'Stolen card — pick up'],
  ['51', 'Insufficient funds'], ['54', 'Expired card'],
  ['55', 'Incorrect PIN'], ['57', 'Transaction not permitted to cardholder'],
  ['58', 'Transaction not permitted to terminal'], ['59', 'Suspected fraud'],
  ['61', 'Exceeds withdrawal amount limit'], ['62', 'Restricted card'],
  ['63', 'Security violation (MAC/CVV/ARQC)'], ['65', 'Activity limit / SCA required'],
  ['68', 'Response received too late (timeout)'], ['75', 'PIN tries exceeded'],
  ['81', 'PIN cryptographic error (HSM)'], ['85', 'Account verification OK'],
  ['91', 'Issuer or switch inoperative'], ['92', 'Routing destination not found'],
  ['94', 'Duplicate transmission'], ['96', 'System malfunction'],
];
const TX_TYPES: Record<string, string> = {
  '00': 'Purchase', '01': 'Cash Withdrawal', '09': 'Purchase + Cashback', '20': 'Refund',
  '21': 'Deposit', '30': 'Balance Inquiry', '31': 'Balance Inquiry (ATM)', '40': 'Transfer',
  '50': 'Bill Payment', '70': 'PIN Change', '92': 'Settlement', '96': 'Key Management',
};
const ACCTS: Record<string, string> = {
  '00': 'Default', '10': 'Savings', '20': 'Checking', '30': 'Credit', '40': 'Universal', '60': 'Prepaid',
};

export const IsoResponseScreen = () => {
  const [tab, setTab] = useState<'de39' | 'de3'>('de39');
  const [q, setQ] = useState('');
  const [de3, setDe3] = useState('011000');
  const list = DE39_DATA.filter(([c, d]) => !q.trim() || c.toLowerCase().includes(q.toLowerCase()) || d.toLowerCase().includes(q.toLowerCase()));
  const c3 = de3.replace(/\D/g, '').padEnd(6, '0');

  return (
    <ScreenScroll>
      <PillTabs items={[{ id: 'de39', label: 'DE 39 Response Codes' }, { id: 'de3', label: 'DE 3 Processing Code' }]} active={tab} onChange={setTab} />
      {tab === 'de39' ? (
        <ScreenCard>
          <MonoInput label="Search Response Code" value={q} onChangeText={setQ} placeholder="55, 63, 91, PIN..." autoCapitalize="none" />
          {list.map(([c, d]) => <KeyValueRow key={c} k={`DE 39 = ${c}`} v={d} mono={false} />)}
        </ScreenCard>
      ) : (
        <ScreenCard>
          <MonoInput label="6-Digit DE 3 Processing Code" keyboardType="numeric" maxLength={6} value={de3} onChangeText={setDe3} />
          <KeyValueRow k={`Tx Type (${c3.slice(0, 2)})`} v={TX_TYPES[c3.slice(0, 2)] || 'Proprietary'} mono={false} highlight />
          <KeyValueRow k={`From Acct (${c3.slice(2, 4)})`} v={ACCTS[c3.slice(2, 4)] || 'Proprietary'} mono={false} />
          <KeyValueRow k={`To Acct (${c3.slice(4, 6)})`} v={ACCTS[c3.slice(4, 6)] || 'Proprietary'} mono={false} />
        </ScreenCard>
      )}
    </ScreenScroll>
  );
};

/* ===================== 6. POS ENTRY MODE (DE 22) ===================== */
const PAN_ENTRY: Record<string, string> = {
  '00': 'Unknown', '01': 'Manual key entry', '02': 'Magnetic stripe read',
  '05': 'Integrated Circuit Card (EMV Chip)', '07': 'Contactless EMV (NFC)',
  '80': 'Fallback from Chip to Magstripe', '81': 'E-commerce (including 3DS)',
  '90': 'Magstripe full track unaltered', '91': 'Contactless Magstripe (MSD)',
};
const PIN_CAP: Record<string, string> = {
  '0': 'Unspecified', '1': 'Terminal can accept PIN', '2': 'Terminal cannot accept PIN',
  '6': 'PIN pad inoperative', '8': 'PIN pad present, not used',
};

export const PosEntryModeScreen = () => {
  const [code, setCode] = useState('051');
  const c = code.replace(/\D/g, '').padStart(3, '0').slice(-3);
  return (
    <ScreenScroll>
      <ScreenCard>
        <MonoInput label="DE 22 — POS Entry Mode (3 digits)" keyboardType="numeric" maxLength={3} value={code} onChangeText={setCode} />
        <KeyValueRow k={`PAN Entry (${c.slice(0, 2)})`} v={PAN_ENTRY[c.slice(0, 2)] || 'Unknown / Proprietary'} mono={false} highlight />
        <KeyValueRow k={`PIN Capability (${c[2]})`} v={PIN_CAP[c[2]] || 'Unknown'} mono={false} />
      </ScreenCard>
      <ScreenCard>
        <SectionTitle title="Common DE 22 Values" />
        {[['051', 'EMV Chip + PIN capable'], ['071', 'Contactless NFC + PIN capable'], ['021', 'Magstripe + PIN'], ['012', 'Manual Key Entry, no PIN'], ['801', 'EMV Fallback to Magstripe'], ['810', 'E-commerce']].map(([k, v]) => (
          <KeyValueRow key={k} k={k} v={v} mono={false} />
        ))}
      </ScreenCard>
    </ScreenScroll>
  );
};

/* ===================== 7. POS CONDITION CODE (DE 25) ===================== */
const POS_COND: Record<string, string> = {
  '00': 'Normal presentment (Card & Cardholder present)', '01': 'Customer not present',
  '02': 'Unattended terminal (ATM / Kiosk)', '03': 'Merchant suspicious',
  '05': 'Customer present, card not present', '06': 'Pre-authorized request',
  '08': 'Mail / Telephone order (MOTO)', '51': 'Card verification only',
  '59': 'Electronic commerce (E-com)', '71': 'mPOS / Mobile terminal',
};

export const PosConditionScreen = () => {
  const [code, setCode] = useState('00');
  const c = code.replace(/\D/g, '').padStart(2, '0').slice(-2);
  return (
    <ScreenScroll>
      <ScreenCard>
        <MonoInput label="DE 25 — POS Condition Code (2 digits)" keyboardType="numeric" maxLength={2} value={code} onChangeText={setCode} />
        <KeyValueRow k={`Code ${c}`} v={POS_COND[c] || 'Proprietary / Unknown'} mono={false} highlight />
      </ScreenCard>
      <ScreenCard>
        <SectionTitle title="Reference Table" />
        {Object.entries(POS_COND).map(([k, v]) => <KeyValueRow key={k} k={k} v={v} mono={false} />)}
      </ScreenCard>
    </ScreenScroll>
  );
};

/* ===================== 8. ISO 8583 MAC CALCULATOR ===================== */
export const IsoMacScreen = () => {
  const [algo, setAlgo] = useState<'X919' | 'CMAC' | 'XOR'>('X919');
  const [key, setKey] = useState('0123456789ABCDEFFEDCBA9876543210');
  const [data, setData] = useState('08002200000010000000000000000000');
  const [mac, setMac] = useState('');
  const [err, setErr] = useState('');

  const calc = () => {
    setErr('');
    setMac('');
    try {
      const k = cleanHex(key);
      const d = cleanHex(data);
      if (!isValidHex(k) || !isValidHex(d)) throw new Error('Key and Data must be valid even-length hex');
      if (algo === 'CMAC') {
        setMac(aesCmac(d, k));
        return;
      }
      if (algo === 'XOR') {
        const blocks: string[] = [];
        for (let i = 0; i < d.length; i += 16) blocks.push(d.slice(i, i + 16).padEnd(16, '0'));
        const acc = blocks.reduce((a, b) => xorHex(a, b), '0000000000000000');
        setMac(desEncryptEcb(acc, k.slice(0, 16)));
        return;
      }
      // ANSI X9.19 Retail MAC (ISO 9797-1 Alg 3)
      if (k.length < 32) throw new Error('ANSI X9.19 requires a 32-hex (double-length) MAC key');
      const k1 = k.slice(0, 16);
      const k2 = k.slice(16, 32);
      const blocks: string[] = [];
      for (let i = 0; i < d.length; i += 16) blocks.push(d.slice(i, i + 16).padEnd(16, '0'));
      let h = '0000000000000000';
      for (const b of blocks) h = desEncryptEcb(xorHex(h, b), k1);
      const dec = desDecryptEcb(h, k2);
      setMac(desEncryptEcb(dec, k1));
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  return (
    <ScreenScroll>
      <PillTabs
        items={[{ id: 'X919', label: 'ANSI X9.19 Retail MAC' }, { id: 'CMAC', label: 'AES-CMAC' }, { id: 'XOR', label: 'XOR-DES MAC' }]}
        active={algo}
        onChange={setAlgo}
      />
      <ScreenCard>
        <MonoInput label="MAC Key (32 hex)" value={key} onChangeText={(v) => setKey(v.toUpperCase())} />
        <MonoInput label="Message Data (Hex)" multiline value={data} onChangeText={(v) => setData(v.toUpperCase())} />
        <ActionButton label="Calculate MAC" onPress={calc} />
      </ScreenCard>
      <ErrorBanner message={err} />
      {mac ? <CopyResultBox accent label="Calculated MAC" value={mac} subtext={`4-byte MAC: ${mac.slice(0, 8)}`} /> : null}
    </ScreenScroll>
  );
};

/* ===================== 9. THALES HSM COMMANDS ===================== */
const THALES_CMDS = [
  ['A0 / A1', 'Generate Key (ZPK/TPK/TAK/PVK/CVK) under LMK & optional ZMK'],
  ['A6 / A7', 'Import Key from ZMK to LMK'],
  ['A8 / A9', 'Export Key from LMK to ZMK'],
  ['BU / BV', 'Generate Key Check Value (KCV)'],
  ['CA / CB', 'Translate PIN from TPK to ZPK'],
  ['CC / CD', 'Translate PIN from ZPK to ZPK'],
  ['CI / CJ', 'Translate PIN from BDK (DUKPT) to ZPK'],
  ['CW / CX', 'Generate Card Verification Value (CVV/CVC)'],
  ['CY / CZ', 'Verify Card Verification Value (CVV/CVC)'],
  ['DC / DD', 'Verify Terminal PIN using Visa PVV'],
  ['DE / DF', 'Generate IBM 3624 PIN Offset'],
  ['DG / DH', 'Generate Visa PVV'],
  ['EA / EB', 'Verify Interchange PIN using IBM 3624'],
  ['EC / ED', 'Verify Interchange PIN using Visa PVV'],
  ['G0 / G1', 'Translate PIN from DUKPT to ZPK (3DES)'],
  ['KQ / KR', 'Verify ARQC & Generate ARPC (EMV)'],
  ['M0 / M1', 'Encrypt Data Block (TDES / AES)'],
  ['M2 / M3', 'Decrypt Data Block (TDES / AES)'],
  ['M6 / M7', 'Generate MAC (ISO 9797 / CMAC)'],
  ['M8 / M9', 'Verify MAC'],
  ['NC / ND', 'Perform Diagnostics (LMK check & firmware)'],
  ['NO / NP', 'HSM Status Inquiry'],
];

export const ThalesHsmScreen = () => {
  const [q, setQ] = useState('');
  const filtered = THALES_CMDS.filter(([c, d]) => !q.trim() || c.toLowerCase().includes(q.toLowerCase()) || d.toLowerCase().includes(q.toLowerCase()));
  return (
    <ScreenScroll>
      <ScreenCard>
        <MonoInput label="Search Thales payShield Command" value={q} onChangeText={setQ} placeholder="KQ, CA, DG, PVV, ARQC..." autoCapitalize="none" />
        {filtered.map(([c, d]) => <KeyValueRow key={c} k={c} v={d} mono={false} />)}
      </ScreenCard>
    </ScreenScroll>
  );
};

/* ===================== 10. NDC+ PARSER ===================== */
export const NdcParserScreen = () => {
  const [raw, setRaw] = useState('11\\x1c000\\x1c\\x1c\\x1c1\\x1c10000000');
  const parsed = useMemo(() => {
    if (!raw.trim()) return null;
    try {
      return parseNdcMessage(raw, 'auto');
    } catch {
      return null;
    }
  }, [raw]);

  return (
    <ScreenScroll>
      <ScreenCard>
        <MonoInput label="NDC+ Message Payload" multiline value={raw} onChangeText={setRaw} autoCapitalize="none" />
      </ScreenCard>
      {parsed && (
        <ScreenCard>
          <SectionTitle title={`${parsed.msgClassName} (${parsed.msgClass})`} subtitle={parsed.direction} />
          {parsed.fields.map((f, i) => (
            <KeyValueRow key={i} k={f.label} v={`${f.value}${f.description ? ` — ${f.description}` : ''}`} mono={false} />
          ))}
        </ScreenCard>
      )}
    </ScreenScroll>
  );
};
