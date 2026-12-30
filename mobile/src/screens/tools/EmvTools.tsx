import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import {
  EMV_TAG_DEFINITIONS,
  parseEMVTLV,
} from '../../../../src/utils/iso8583VersionParser/emv-tlv';
import {
  cleanHex,
  crc16CcittFalse,
  isValidHex,
  tdesEncryptEcb,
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
} from '../../components/UiPrimitives';
import { useAppTheme } from '../../theme';

/* ===================== 1. EMV TLV PARSER ===================== */
const TLV_SAMPLE = '9F2608BD06C566B23DB5D39F2701809F100706011203A020009F3704112233449F3602001A950580000480009A032612309C01009F02060000000100005F2A020050820219809F1A0200509F34031E0300';

export const EmvTlvParserScreen = () => {
  const { colors } = useAppTheme();
  const [hex, setHex] = useState(TLV_SAMPLE);
  const parsed = useMemo(() => {
    const c = cleanHex(hex);
    if (!c) return null;
    try {
      return parseEMVTLV(c);
    } catch {
      return null;
    }
  }, [hex]);

  return (
    <ScreenScroll>
      <ScreenCard>
        <MonoInput label="EMV TLV Hex (e.g. DE 55)" multiline value={hex} onChangeText={(v) => setHex(v.toUpperCase())} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <ActionButton label="Load Sample" variant="secondary" onPress={() => setHex(TLV_SAMPLE)} style={{ flex: 1 }} />
          <ActionButton label="Clear" variant="secondary" onPress={() => setHex('')} />
        </View>
      </ScreenCard>
      {parsed && (
        <ScreenCard>
          <SectionTitle title={`Decoded Tags (${parsed.tags.length})`} />
          {parsed.tags.map((t, i) => (
            <View key={`${t.tag}-${i}`} style={{ paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ fontFamily: MONO_FONT, fontSize: 12, fontWeight: '800', color: colors.accent }}>
                  {t.tag} ({t.length}B)
                </Text>
                <Text style={{ fontSize: 11, fontWeight: '600', color: colors.textSecondary, flex: 1, textAlign: 'right' }}>
                  {t.tagName}
                </Text>
              </View>
              <Text selectable style={{ fontFamily: MONO_FONT, fontSize: 12, color: colors.text, marginTop: 3 }}>
                {t.rawValue}
              </Text>
            </View>
          ))}
        </ScreenCard>
      )}
    </ScreenScroll>
  );
};

/* ===================== 2. EMV TLV BUILDER ===================== */
export const EmvTlvBuilderScreen = () => {
  const { colors } = useAppTheme();
  const [rows, setRows] = useState([
    { tag: '9F02', value: '000000010000' },
    { tag: '5F2A', value: '0050' },
    { tag: '9F1A', value: '0050' },
    { tag: '95', value: '8000048000' },
  ]);
  const [newTag, setNewTag] = useState('9F37');
  const [newVal, setNewVal] = useState('11223344');

  const encodeLen = (bytes: number) => {
    if (bytes < 128) return bytes.toString(16).toUpperCase().padStart(2, '0');
    if (bytes <= 255) return '81' + bytes.toString(16).toUpperCase().padStart(2, '0');
    return '82' + bytes.toString(16).toUpperCase().padStart(4, '0');
  };

  const built = useMemo(
    () =>
      rows
        .map((r) => {
          const t = cleanHex(r.tag);
          const v = cleanHex(r.value);
          if (!t || v.length % 2 !== 0) return '';
          return t + encodeLen(v.length / 2) + v;
        })
        .join(''),
    [rows]
  );

  return (
    <ScreenScroll>
      <ScreenCard>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ width: 92 }}>
            <MonoInput label="Tag" value={newTag} onChangeText={(v) => setNewTag(v.toUpperCase())} />
          </View>
          <View style={{ flex: 1 }}>
            <MonoInput label="Value (Hex)" value={newVal} onChangeText={(v) => setNewVal(v.toUpperCase())} />
          </View>
        </View>
        <ActionButton
          label="+ Add TLV Tag"
          onPress={() => {
            if (!cleanHex(newTag) || !isValidHex(newVal)) return;
            setRows((p) => [...p, { tag: cleanHex(newTag), value: cleanHex(newVal) }]);
          }}
        />
      </ScreenCard>
      <ScreenCard>
        <SectionTitle title={`TLV Entries (${rows.length})`} />
        {rows.map((r, idx) => (
          <View key={idx} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: colors.border }}>
            <Text style={{ fontFamily: MONO_FONT, fontSize: 12, color: colors.text, flex: 1 }}>
              <Text style={{ color: colors.accent, fontWeight: '700' }}>{r.tag}</Text> = {r.value}
            </Text>
            <Pressable onPress={() => setRows((p) => p.filter((_, i) => i !== idx))}>
              <Text style={{ color: colors.danger, fontSize: 12, fontWeight: '700', paddingHorizontal: 6 }}>✕</Text>
            </Pressable>
          </View>
        ))}
      </ScreenCard>
      <CopyResultBox accent label={`Built BER-TLV (${built.length / 2} bytes)`} value={built} />
    </ScreenScroll>
  );
};

/* ===================== 3. EMV TLV COMPARATOR ===================== */
export const EmvTlvComparatorScreen = () => {
  const { colors } = useAppTheme();
  const [hexA, setHexA] = useState('9F260811223344556677889F27018095050000000000');
  const [hexB, setHexB] = useState('9F260811223344556677889F270140950580000480009F3602001A');

  const diff = useMemo(() => {
    const a = parseEMVTLV(cleanHex(hexA)).tags;
    const b = parseEMVTLV(cleanHex(hexB)).tags;
    const mapA = new Map(a.map((t) => [t.tag, t]));
    const mapB = new Map(b.map((t) => [t.tag, t]));
    const allTags = Array.from(new Set([...mapA.keys(), ...mapB.keys()]));
    return allTags.map((tag) => {
      const ta = mapA.get(tag);
      const tb = mapB.get(tag);
      const status = !ta ? 'ADDED' : !tb ? 'REMOVED' : ta.rawValue === tb.rawValue ? 'SAME' : 'CHANGED';
      return { tag, name: (ta || tb)?.tagName || tag, valA: ta?.rawValue || '—', valB: tb?.rawValue || '—', status };
    });
  }, [hexA, hexB]);

  return (
    <ScreenScroll>
      <ScreenCard>
        <MonoInput label="TLV Payload A" multiline value={hexA} onChangeText={(v) => setHexA(v.toUpperCase())} />
        <MonoInput label="TLV Payload B" multiline value={hexB} onChangeText={(v) => setHexB(v.toUpperCase())} />
      </ScreenCard>
      <ScreenCard>
        <SectionTitle title={`Diff (${diff.filter((d) => d.status !== 'SAME').length} differences)`} />
        {diff.map((d) => (
          <View key={d.tag} style={{ paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontFamily: MONO_FONT, fontSize: 12, fontWeight: '700', color: colors.text }}>
                {d.tag} · {d.name}
              </Text>
              <Text
                style={{
                  fontFamily: MONO_FONT,
                  fontSize: 10,
                  fontWeight: '800',
                  color: d.status === 'SAME' ? colors.success : d.status === 'CHANGED' ? colors.warning : colors.danger,
                }}
              >
                {d.status}
              </Text>
            </View>
            <Text style={{ fontFamily: MONO_FONT, fontSize: 11, color: colors.textMuted, marginTop: 2 }}>A: {d.valA}</Text>
            <Text style={{ fontFamily: MONO_FONT, fontSize: 11, color: colors.text, marginTop: 1 }}>B: {d.valB}</Text>
          </View>
        ))}
      </ScreenCard>
    </ScreenScroll>
  );
};

/* ===================== 4. APDU PARSER ===================== */
const INS_NAMES: Record<string, string> = {
  A4: 'SELECT', A8: 'GET PROCESSING OPTIONS (GPO)', B2: 'READ RECORD', AE: 'GENERATE AC',
  CA: 'GET DATA', '82': 'EXTERNAL AUTHENTICATE', '84': 'GET CHALLENGE', '20': 'VERIFY PIN',
  '88': 'INTERNAL AUTHENTICATE', '24': 'CHANGE/UNBLOCK PIN',
};
const SW_NAMES: Record<string, string> = {
  '9000': 'Success (Normal processing)', '6985': 'Conditions of use not satisfied',
  '6A82': 'File or application not found', '6A83': 'Record not found',
  '6300': 'Verification failed (PIN)', '6983': 'Authentication method blocked',
  '6700': 'Wrong length', '6D00': 'Instruction not supported', '6E00': 'Class not supported',
};

export const ApduParserScreen = () => {
  const [apdu, setApdu] = useState('00A4040007A000000003101000');
  const [sw, setSw] = useState('9000');
  const c = cleanHex(apdu);
  const cla = c.slice(0, 2);
  const ins = c.slice(2, 4);
  const p1 = c.slice(4, 6);
  const p2 = c.slice(6, 8);
  const lc = c.length >= 10 ? parseInt(c.slice(8, 10), 16) : 0;
  const data = c.length > 10 ? c.slice(10, 10 + lc * 2) : '';
  const le = c.length > 10 + lc * 2 ? c.slice(10 + lc * 2) : '';
  const swClean = cleanHex(sw);

  return (
    <ScreenScroll>
      <ScreenCard>
        <MonoInput label="Command APDU (Hex)" multiline value={apdu} onChangeText={(v) => setApdu(v.toUpperCase())} />
        <MonoInput label="Response SW1SW2 (4 hex)" maxLength={4} value={sw} onChangeText={(v) => setSw(v.toUpperCase())} />
      </ScreenCard>
      <ScreenCard>
        <SectionTitle title="Decoded APDU Command" />
        <KeyValueRow k="CLA" v={cla} />
        <KeyValueRow k="INS" v={`${ins} — ${INS_NAMES[ins] || 'Proprietary'}`} highlight />
        <KeyValueRow k="P1 / P2" v={`${p1} / ${p2}`} />
        <KeyValueRow k="Lc" v={`${lc} bytes (0x${c.slice(8, 10)})`} />
        <KeyValueRow k="Data" v={data || '—'} />
        <KeyValueRow k="Le" v={le || '—'} />
        <KeyValueRow k="Status SW" v={`${swClean} — ${SW_NAMES[swClean] || (swClean.startsWith('61') ? `More bytes available (${parseInt(swClean.slice(2), 16)}B)` : 'See ISO 7816-4')}`} highlight />
      </ScreenCard>
    </ScreenScroll>
  );
};

/* ===================== 5. EMV CRYPTOGRAM CALC ===================== */
export const EmvCryptogramScreen = () => {
  const [pan, setPan] = useState('4801773548390223');
  const [psn, setPsn] = useState('00');
  const [atc, setAtc] = useState('001A');
  const [mkac, setMkac] = useState('15EA4CA20131C2FD15EA4CA20131C2FD');
  const [cdol, setCdol] = useState('00000001000000000000000000508000048000005026123000112233441980001A');
  const [res, setRes] = useState<{ udk: string; sk: string; arqc: string } | null>(null);
  const [err, setErr] = useState('');

  const calc = () => {
    setErr('');
    setRes(null);
    try {
      const k = cleanHex(mkac);
      const data = cleanHex(cdol);
      if (k.length !== 32 || !isValidHex(k)) throw new Error('MK-AC must be 32 hex chars');
      // Option A UDK derivation: rightmost 16 digits of (PAN || PSN)
      const divData = (pan.replace(/\D/g, '') + psn.padStart(2, '0')).slice(-16).padStart(16, '0');
      const divXor = (BigInt('0x' + divData) ^ BigInt('0xFFFFFFFFFFFFFFFF')).toString(16).toUpperCase().padStart(16, '0');
      const udk = tdesEncryptEcb(divData, k) + tdesEncryptEcb(divXor, k);
      // EMV Common Session Key (CSK): R = ATC || F0 || 0000000000 / ATC || 0F || 0000000000
      const atc4 = cleanHex(atc).padStart(4, '0');
      const skL = tdesEncryptEcb(atc4 + 'F00000000000', udk);
      const skR = tdesEncryptEcb(atc4 + '0F0000000000', udk);
      const sk = skL + skR;
      // Pad CDOL with 80 00... (ISO 9797-1 M2) & compute 8-byte MAC
      const with80 = data + '80';
      const padded = with80.length % 16 === 0 ? with80 : with80 + '0'.repeat(16 - (with80.length % 16));
      let h = '0000000000000000';
      for (let i = 0; i < padded.length; i += 16) {
        const blk = padded.slice(i, i + 16);
        const x = (BigInt('0x' + h) ^ BigInt('0x' + blk)).toString(16).toUpperCase().padStart(16, '0');
        h = tdesEncryptEcb(x, sk);
      }
      setRes({ udk, sk, arqc: h });
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  return (
    <ScreenScroll>
      <ScreenCard>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}><MonoInput label="PAN" keyboardType="numeric" value={pan} onChangeText={setPan} /></View>
          <View style={{ width: 64 }}><MonoInput label="PSN" value={psn} onChangeText={setPsn} maxLength={2} /></View>
          <View style={{ width: 76 }}><MonoInput label="ATC" value={atc} onChangeText={(v) => setAtc(v.toUpperCase())} maxLength={4} /></View>
        </View>
        <MonoInput label="Issuer Master Key (MK-AC, 32 hex)" value={mkac} onChangeText={(v) => setMkac(v.toUpperCase())} />
        <MonoInput label="Transaction Data (CDOL1 Hex)" multiline value={cdol} onChangeText={(v) => setCdol(v.toUpperCase())} />
        <ActionButton label="Derive UDK, Session Key & ARQC" onPress={calc} />
      </ScreenCard>
      <ErrorBanner message={err} />
      {res && (
        <>
          <CopyResultBox accent label="ARQC Cryptogram (8 bytes)" value={res.arqc} />
          <CopyResultBox label="Derived Card Key (UDK — Option A)" value={res.udk} />
          <CopyResultBox label="EMV Session Key (CSK)" value={res.sk} />
        </>
      )}
    </ScreenScroll>
  );
};

/* ===================== 6. CAVV DECODER ===================== */
export const CavvDecoderScreen = () => {
  const [hex, setHex] = useState('000301A1B2C3D40000002710050365757F000001');
  const c = cleanHex(hex);
  const valid = c.length === 40 && isValidHex(c);
  const supp = c.slice(14, 30);
  const amt = valid ? (parseInt(supp.slice(0, 10), 16) / 100).toFixed(2) : '';
  const ip = valid ? c.slice(32, 40).match(/.{2}/g)?.map((b) => parseInt(b, 16)).join('.') : '';

  return (
    <ScreenScroll>
      <ScreenCard>
        <MonoInput label="CAVV Hex (20 bytes / 40 hex chars)" multiline value={hex} onChangeText={(v) => setHex(v.toUpperCase())} />
      </ScreenCard>
      {!valid ? (
        <ErrorBanner message={`Expected 40 hex characters (20 bytes). Current: ${c.length} chars.`} />
      ) : (
        <ScreenCard>
          <SectionTitle title="Decoded 3DS CAVV" />
          <KeyValueRow k="Auth Result Code" v={c.slice(0, 2)} highlight />
          <KeyValueRow k="Auth Method" v={c.slice(2, 4)} />
          <KeyValueRow k="Key Indicator" v={c.slice(4, 6)} />
          <KeyValueRow k="CAVV Value" v={c.slice(6, 10)} />
          <KeyValueRow k="Seed Value" v={c.slice(10, 14)} />
          <KeyValueRow k="Amount / Currency / Day" v={`${amt} / ${supp.slice(10, 13)} / Day ${supp.slice(13, 16)}`} />
          <KeyValueRow k="Version / 3DS Action" v={`${c[30]} / ${c[31]}`} />
          <KeyValueRow k="Informational / IP" v={`${c.slice(32, 40)} (${ip})`} />
        </ScreenCard>
      )}
    </ScreenScroll>
  );
};

/* ===================== 7. EMVCo QR DECODER (BANGLAQR) ===================== */
const SAMPLE_QR = (() => {
  const b = '00020101021226340014bd.org.banglaqr01120000000123455204541153030505406500.005802BD5913DHAKA MART BD6005DHAKA62160508INV102940704POS16304';
  return b + crc16CcittFalse(b);
})();

const QR_TAGS: Record<string, string> = {
  '00': 'Payload Format', '01': 'Initiation Method', '52': 'MCC', '53': 'Currency',
  '54': 'Amount', '58': 'Country', '59': 'Merchant Name', '60': 'Merchant City',
  '62': 'Additional Data', '63': 'CRC-16',
};

export const EmvQrScreen = () => {
  const [qr, setQr] = useState(SAMPLE_QR);
  const parsed = useMemo(() => {
    const s = qr.trim();
    const rows: { tag: string; name: string; val: string }[] = [];
    let p = 0;
    try {
      while (p + 4 <= s.length) {
        const tag = s.slice(p, p + 2);
        const len = parseInt(s.slice(p + 2, p + 4), 10);
        if (Number.isNaN(len) || p + 4 + len > s.length) throw new Error(`Invalid TLV at offset ${p}`);
        const val = s.slice(p + 4, p + 4 + len);
        rows.push({ tag, name: QR_TAGS[tag] || (Number(tag) >= 26 && Number(tag) <= 51 ? `Merchant Account (${tag})` : `Tag ${tag}`), val });
        p += 4 + len;
      }
      const crcRow = rows.find((r) => r.tag === '63');
      const expected = crcRow ? crc16CcittFalse(s.slice(0, -4)) : '';
      return { err: '', rows, crcValid: crcRow ? expected === crcRow.val.toUpperCase() : null, expected };
    } catch (e) {
      return { err: (e as Error).message, rows: [], crcValid: null, expected: '' };
    }
  }, [qr]);

  return (
    <ScreenScroll>
      <ScreenCard>
        <MonoInput label="EMVCo / BanglaQR Payload" multiline value={qr} onChangeText={setQr} autoCapitalize="none" />
      </ScreenCard>
      <ErrorBanner message={parsed.err} />
      {parsed.rows.length > 0 && (
        <ScreenCard>
          <SectionTitle
            title={`QR Tags (${parsed.rows.length})`}
            subtitle={parsed.crcValid !== null ? `CRC-16/CCITT-FALSE: ${parsed.crcValid ? 'VALID ✓' : `INVALID (expected ${parsed.expected})`}` : undefined}
          />
          {parsed.rows.map((r, i) => <KeyValueRow key={i} k={`${r.tag} · ${r.name}`} v={r.val} />)}
        </ScreenCard>
      )}
    </ScreenScroll>
  );
};

/* ===================== 8. GENERIC BIT-FLAG DECODER HELPER ===================== */
interface BitFlagSpec { byte: number; bit: number; label: string; }

const BitFlagDecoderScreen = ({
  title,
  byteLen,
  defaultHex,
  flags,
}: {
  title: string;
  byteLen: number;
  defaultHex: string;
  flags: BitFlagSpec[];
}) => {
  const { colors } = useAppTheme();
  const [hex, setHex] = useState(defaultHex);
  const c = cleanHex(hex);
  const valid = isValidHex(c) && c.length === byteLen * 2;
  const bytes = valid ? Array.from({ length: byteLen }, (_, i) => parseInt(c.slice(i * 2, i * 2 + 2), 16)) : [];

  return (
    <ScreenScroll>
      <ScreenCard>
        <MonoInput label={`${title} (${byteLen} bytes / ${byteLen * 2} hex)`} maxLength={byteLen * 2} value={hex} onChangeText={(v) => setHex(v.toUpperCase())} />
      </ScreenCard>
      {!valid ? (
        <ErrorBanner message={`Expected exactly ${byteLen * 2} hex characters (${byteLen} bytes).`} />
      ) : (
        <ScreenCard>
          <SectionTitle title={`Active Flags (${flags.filter((f) => (bytes[f.byte] & (1 << f.bit)) !== 0).length} / ${flags.length})`} />
          {flags.map((f) => {
            const on = (bytes[f.byte] & (1 << f.bit)) !== 0;
            return (
              <View
                key={`${f.byte}-${f.bit}`}
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingVertical: 6,
                  paddingHorizontal: 8,
                  marginBottom: 4,
                  borderRadius: 6,
                  backgroundColor: on ? colors.successSoft : colors.surfaceAlt,
                  borderWidth: 1,
                  borderColor: on ? colors.success : colors.border,
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: on ? '700' : '400', color: on ? colors.success : colors.textMuted, flex: 1, paddingRight: 8 }}>
                  {f.label}
                </Text>
                <Text style={{ fontFamily: MONO_FONT, fontSize: 10, color: on ? colors.success : colors.textMuted }}>
                  B{f.byte + 1}b{f.bit + 1} · {on ? '1' : '0'}
                </Text>
              </View>
            );
          })}
        </ScreenCard>
      )}
    </ScreenScroll>
  );
};

export const TvrScreen = () => (
  <BitFlagDecoderScreen
    title="Tag 95 — TVR"
    byteLen={5}
    defaultHex="8000048000"
    flags={[
      { byte: 0, bit: 7, label: 'Offline data authentication not performed' },
      { byte: 0, bit: 6, label: 'SDA failed' },
      { byte: 0, bit: 5, label: 'ICC data missing' },
      { byte: 0, bit: 4, label: 'Card appears on terminal exception file' },
      { byte: 0, bit: 3, label: 'DDA failed' },
      { byte: 0, bit: 2, label: 'CDA failed' },
      { byte: 1, bit: 7, label: 'ICC and terminal have different app versions' },
      { byte: 1, bit: 6, label: 'Expired application' },
      { byte: 1, bit: 5, label: 'Application not yet effective' },
      { byte: 1, bit: 4, label: 'Requested service not allowed for card product' },
      { byte: 1, bit: 3, label: 'New card' },
      { byte: 2, bit: 7, label: 'Cardholder verification was not successful' },
      { byte: 2, bit: 6, label: 'Unrecognized CVM' },
      { byte: 2, bit: 5, label: 'PIN Try Limit exceeded' },
      { byte: 2, bit: 4, label: 'PIN required and PIN pad not present/working' },
      { byte: 2, bit: 3, label: 'PIN required, PIN pad present, PIN not entered' },
      { byte: 2, bit: 2, label: 'Online PIN entered' },
      { byte: 3, bit: 7, label: 'Transaction exceeds floor limit' },
      { byte: 3, bit: 6, label: 'Lower consecutive offline limit exceeded' },
      { byte: 3, bit: 5, label: 'Upper consecutive offline limit exceeded' },
      { byte: 3, bit: 4, label: 'Transaction selected randomly for online processing' },
      { byte: 3, bit: 3, label: 'Merchant forced transaction online' },
      { byte: 4, bit: 7, label: 'Default TDOL used' },
      { byte: 4, bit: 6, label: 'Issuer authentication failed' },
      { byte: 4, bit: 5, label: 'Script processing failed before final GENERATE AC' },
      { byte: 4, bit: 4, label: 'Script processing failed after final GENERATE AC' },
    ]}
  />
);

export const AipScreen = () => (
  <BitFlagDecoderScreen
    title="Tag 82 — AIP"
    byteLen={2}
    defaultHex="1980"
    flags={[
      { byte: 0, bit: 6, label: 'SDA supported' },
      { byte: 0, bit: 5, label: 'DDA supported' },
      { byte: 0, bit: 4, label: 'Cardholder verification is supported' },
      { byte: 0, bit: 3, label: 'Terminal risk management is to be performed' },
      { byte: 0, bit: 2, label: 'Issuer authentication is supported' },
      { byte: 0, bit: 0, label: 'CDA supported' },
      { byte: 1, bit: 7, label: 'EMV mode / MSD contactless supported' },
    ]}
  />
);

export const TsiScreen = () => (
  <BitFlagDecoderScreen
    title="Tag 9B — TSI"
    byteLen={2}
    defaultHex="E800"
    flags={[
      { byte: 0, bit: 7, label: 'Offline data authentication was performed' },
      { byte: 0, bit: 6, label: 'Cardholder verification was performed' },
      { byte: 0, bit: 5, label: 'Card risk management was performed' },
      { byte: 0, bit: 4, label: 'Issuer authentication was performed' },
      { byte: 0, bit: 3, label: 'Terminal risk management was performed' },
      { byte: 0, bit: 2, label: 'Script processing was performed' },
    ]}
  />
);

export const TerminalCapsScreen = () => (
  <BitFlagDecoderScreen
    title="Tag 9F33 — Terminal Capabilities"
    byteLen={3}
    defaultHex="E0F8C8"
    flags={[
      { byte: 0, bit: 7, label: 'Manual key entry' },
      { byte: 0, bit: 6, label: 'Magnetic stripe' },
      { byte: 0, bit: 5, label: 'IC with contacts (EMV)' },
      { byte: 1, bit: 7, label: 'Plaintext PIN for ICC verification' },
      { byte: 1, bit: 6, label: 'Enciphered PIN for online verification' },
      { byte: 1, bit: 5, label: 'Signature (paper)' },
      { byte: 1, bit: 4, label: 'Enciphered PIN for offline verification' },
      { byte: 1, bit: 3, label: 'No CVM required' },
      { byte: 2, bit: 7, label: 'SDA' },
      { byte: 2, bit: 6, label: 'DDA' },
      { byte: 2, bit: 5, label: 'Card capture' },
      { byte: 2, bit: 3, label: 'CDA' },
    ]}
  />
);

export const CvmResultsScreen = () => {
  const [hex, setHex] = useState('1E0300');
  const c = cleanHex(hex);
  const b1 = parseInt(c.slice(0, 2), 16);
  const code = b1 & 0x3f;
  const methods: Record<number, string> = {
    0x00: 'Fail CVM', 0x01: 'Plaintext Offline PIN', 0x02: 'Enciphered Online PIN',
    0x03: 'Plaintext Offline PIN + Signature', 0x04: 'Enciphered Offline PIN',
    0x05: 'Enciphered Offline PIN + Signature', 0x1e: 'Signature (paper)', 0x1f: 'No CVM required',
  };
  const results: Record<string, string> = { '00': 'Unknown', '01': 'Failed', '02': 'Successful' };
  return (
    <ScreenScroll>
      <ScreenCard>
        <MonoInput label="Tag 9F34 — CVM Results (3 bytes / 6 hex)" maxLength={6} value={hex} onChangeText={(v) => setHex(v.toUpperCase())} />
        {c.length === 6 && isValidHex(c) ? (
          <>
            <KeyValueRow k="CVM Performed" v={methods[code] || `Code 0x${code.toString(16)}`} mono={false} highlight />
            <KeyValueRow k="Condition Code" v={`0x${c.slice(2, 4)}`} />
            <KeyValueRow k="CVM Result" v={`${c.slice(4, 6)} — ${results[c.slice(4, 6)] || 'Unknown'}`} mono={false} />
          </>
        ) : <ErrorBanner message="Enter 6 hex chars (3 bytes)." />}
      </ScreenCard>
    </ScreenScroll>
  );
};

export const IadScreen = () => {
  const [hex, setHex] = useState('06011203A02000');
  const c = cleanHex(hex);
  const valid = isValidHex(c) && c.length >= 14;
  return (
    <ScreenScroll>
      <ScreenCard>
        <MonoInput label="Tag 9F10 — Issuer Application Data (Hex)" value={hex} onChangeText={(v) => setHex(v.toUpperCase())} />
        {valid ? (
          <>
            <KeyValueRow k="Length Indicator" v={`0x${c.slice(0, 2)} (${parseInt(c.slice(0, 2), 16)} bytes)`} />
            <KeyValueRow k="Derivation Key Index (DKI)" v={c.slice(2, 4)} highlight />
            <KeyValueRow k="Cryptogram Version (CVN)" v={c.slice(4, 6)} highlight />
            <KeyValueRow k="Card Verification Results (CVR)" v={c.slice(6, 14)} />
            <KeyValueRow k="Issuer Discretionary Data" v={c.slice(14) || '(none)'} />
          </>
        ) : <ErrorBanner message="Enter at least 14 hex chars for Tag 9F10." />}
      </ScreenCard>
    </ScreenScroll>
  );
};

export const CvrScreen = () => (
  <BitFlagDecoderScreen
    title="CVR (Visa 4-Byte)"
    byteLen={4}
    defaultHex="03A02000"
    flags={[
      { byte: 1, bit: 7, label: 'Second GENERATE AC: AAC returned' },
      { byte: 1, bit: 6, label: 'Second GENERATE AC: TC returned' },
      { byte: 1, bit: 5, label: 'First GENERATE AC: ARQC returned' },
      { byte: 1, bit: 4, label: 'First GENERATE AC: TC returned' },
      { byte: 1, bit: 2, label: 'Offline PIN verification performed' },
      { byte: 1, bit: 1, label: 'Offline encrypted PIN verification performed' },
      { byte: 1, bit: 0, label: 'Offline PIN verification successful' },
      { byte: 2, bit: 5, label: 'PIN Try Limit exceeded' },
      { byte: 2, bit: 4, label: 'Last online transaction not completed' },
      { byte: 2, bit: 3, label: 'Lower offline limit exceeded' },
      { byte: 2, bit: 2, label: 'Upper offline limit exceeded' },
    ]}
  />
);

export const EmvExtendedScreen = () => {
  const [tab, setTab] = useState<'8E' | '9F07' | '9F40'>('8E');
  const [cvmHex, setCvmHex] = useState('00000000000000004203440341031E031F00');
  return (
    <ScreenScroll>
      <PillTabs
        items={[
          { id: '8E', label: '8E CVM List' },
          { id: '9F07', label: '9F07 AUC' },
          { id: '9F40', label: '9F40 Addl Caps' },
        ]}
        active={tab}
        onChange={setTab}
      />
      {tab === '8E' && (
        <ScreenCard>
          <MonoInput label="Tag 8E CVM List (Hex)" value={cvmHex} onChangeText={(v) => setCvmHex(v.toUpperCase())} />
          {cleanHex(cvmHex).length >= 16 && (
            <>
              <KeyValueRow k="Amount X" v={String(parseInt(cleanHex(cvmHex).slice(0, 8), 16))} />
              <KeyValueRow k="Amount Y" v={String(parseInt(cleanHex(cvmHex).slice(8, 16), 16))} />
              {Array.from({ length: Math.floor((cleanHex(cvmHex).length - 16) / 4) }, (_, i) => {
                const pair = cleanHex(cvmHex).slice(16 + i * 4, 20 + i * 4);
                const code = parseInt(pair.slice(0, 2), 16) & 0x3f;
                return <KeyValueRow key={i} k={`Rule #${i + 1} (${pair})`} v={`CVM 0x${code.toString(16).toUpperCase().padStart(2, '0')} · Cond 0x${pair.slice(2, 4)}`} />;
              })}
            </>
          )}
        </ScreenCard>
      )}
      {tab === '9F07' && (
        <BitFlagDecoderScreen
          title="Tag 9F07 — AUC"
          byteLen={2}
          defaultHex="FF00"
          flags={[
            { byte: 0, bit: 7, label: 'Domestic cash' }, { byte: 0, bit: 6, label: 'International cash' },
            { byte: 0, bit: 5, label: 'Domestic goods' }, { byte: 0, bit: 4, label: 'International goods' },
            { byte: 0, bit: 3, label: 'Domestic services' }, { byte: 0, bit: 2, label: 'International services' },
            { byte: 0, bit: 1, label: 'Valid at ATMs' }, { byte: 0, bit: 0, label: 'Valid at non-ATM terminals' },
            { byte: 1, bit: 7, label: 'Domestic cashback' }, { byte: 1, bit: 6, label: 'International cashback' },
          ]}
        />
      )}
      {tab === '9F40' && (
        <BitFlagDecoderScreen
          title="Tag 9F40 — Addl Terminal Caps"
          byteLen={5}
          defaultHex="F000F0A001"
          flags={[
            { byte: 0, bit: 7, label: 'Cash' }, { byte: 0, bit: 6, label: 'Goods' },
            { byte: 0, bit: 5, label: 'Services' }, { byte: 0, bit: 4, label: 'Cashback' },
            { byte: 0, bit: 3, label: 'Inquiry' }, { byte: 0, bit: 2, label: 'Transfer' },
            { byte: 2, bit: 7, label: 'Numeric keys' }, { byte: 2, bit: 6, label: 'Alphabetic/special keys' },
            { byte: 2, bit: 5, label: 'Command keys' }, { byte: 2, bit: 4, label: 'Function keys' },
            { byte: 3, bit: 7, label: 'Print, attendant' }, { byte: 3, bit: 6, label: 'Print, cardholder' },
            { byte: 3, bit: 5, label: 'Display, attendant' }, { byte: 3, bit: 4, label: 'Display, cardholder' },
          ]}
        />
      )}
    </ScreenScroll>
  );
};

/* ===================== 9. EMV TAGS & RID REFERENCE ===================== */
export const EmvTagsRefScreen = () => {
  const [q, setQ] = useState('');
  const entries = useMemo(() => {
    const query = q.trim().toLowerCase();
    return Object.values(EMV_TAG_DEFINITIONS)
      .filter((t) => !query || t.tag.toLowerCase().includes(query) || t.name.toLowerCase().includes(query))
      .slice(0, 60);
  }, [q]);

  return (
    <ScreenScroll>
      <ScreenCard>
        <MonoInput label="Search EMV & NFC Tag" value={q} onChangeText={setQ} placeholder="9F26, 9F10, TVR, PAN..." autoCapitalize="none" />
        {entries.map((t) => <KeyValueRow key={t.tag} k={t.tag} v={t.name} mono={false} />)}
      </ScreenCard>
    </ScreenScroll>
  );
};

const RID_LIST = [
  ['A000000003', 'Visa International'], ['A000000004', 'Mastercard International'],
  ['A000000025', 'American Express'], ['A000000065', 'JCB'],
  ['A000000152', 'Discover / Diners Club'], ['A000000333', 'China UnionPay'],
  ['A000000524', 'NPCI RuPay'], ['A000000908', 'Bangladesh Bank — TakaPay'],
];

export const EmvRidScreen = () => {
  const [q, setQ] = useState('');
  const list = RID_LIST.filter(([r, n]) => !q.trim() || r.toLowerCase().includes(q.toLowerCase()) || n.toLowerCase().includes(q.toLowerCase()));
  return (
    <ScreenScroll>
      <ScreenCard>
        <MonoInput label="Search EMV RID" value={q} onChangeText={setQ} placeholder="A000000003, Visa, TakaPay..." autoCapitalize="none" />
        {list.map(([r, n]) => <KeyValueRow key={r} k={r} v={n} mono={false} />)}
      </ScreenCard>
    </ScreenScroll>
  );
};
