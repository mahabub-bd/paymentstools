import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import {
  calculatePinBlockFormat0,
  decryptPinBlock3DES,
  encryptPinBlock3DES,
} from '../../../../src/utils/pinBlockUtils';
import {
  calculateKeyKcv,
  cleanHex,
  desEncryptEcb,
  isValidHex,
  tdesEncryptEcb,
  xorHex,
} from '../../../../src/utils/paymentCrypto';
import {
  ActionButton,
  CopyResultBox,
  ErrorBanner,
  KeyValueRow,
  MonoInput,
  PillTabs,
  ScreenCard,
  ScreenScroll,
  SectionTitle,
} from '../../components/UiPrimitives';

/* ===================== 1. PIN BLOCK CALCULATOR ===================== */
export const PinBlockScreen = () => {
  const [pan, setPan] = useState('4801773548390223');
  const [pin, setPin] = useState('2026');
  const [pik, setPik] = useState('');
  const [res, setRes] = useState<{ pinBlock: string; panBlock: string; clear: string; enc?: string } | null>(null);
  const [err, setErr] = useState('');

  const kcv = useMemo(() => {
    const k = cleanHex(pik);
    if (!isValidHex(k) || k.length !== 32) return undefined;
    return `KCV: ${calculateKeyKcv(k, 'TDES').kcv6}`;
  }, [pik]);

  const calc = () => {
    setErr('');
    try {
      const r = calculatePinBlockFormat0(pan, pin);
      const cleanPik = cleanHex(pik);
      const enc = cleanPik ? encryptPinBlock3DES(r.xorResult, cleanPik) : undefined;
      setRes({ pinBlock: r.pinBlock, panBlock: r.panBlock, clear: r.xorResult, enc });
    } catch (e) {
      setErr((e as Error).message);
      setRes(null);
    }
  };

  return (
    <ScreenScroll>
      <ScreenCard>
        <MonoInput label="PAN (13–19 digits)" keyboardType="numeric" value={pan} onChangeText={(v) => setPan(v.replace(/\D/g, ''))} />
        <MonoInput label="PIN (4–12 digits)" keyboardType="numeric" value={pin} onChangeText={(v) => setPin(v.replace(/\D/g, ''))} maxLength={12} />
        <MonoInput label="PIK / ZPK (Optional, 32 hex for 3DES)" badge={kcv} value={pik} onChangeText={(v) => setPik(v.toUpperCase())} placeholder="Leave empty for clear ISO-0 PIN block" />
        <ActionButton label="Calculate ISO Format 0 PIN Block" onPress={calc} />
      </ScreenCard>
      <ErrorBanner message={err} />
      {res && (
        <>
          <CopyResultBox accent label="Clear PIN Block (ISO Format 0)" value={res.clear} />
          {res.enc ? <CopyResultBox accent label="Encrypted PIN Block (3DES ECB)" value={res.enc} /> : null}
          <ScreenCard>
            <SectionTitle title="Breakdown" />
            <KeyValueRow k="PIN Field" v={res.pinBlock} />
            <KeyValueRow k="PAN Field" v={res.panBlock} />
          </ScreenCard>
        </>
      )}
    </ScreenScroll>
  );
};

/* ===================== 2. PIN FROM PIN BLOCK ===================== */
export const PinFromBlockScreen = () => {
  const [pinBlock, setPinBlock] = useState('04261EF88BCA6FDD');
  const [pan, setPan] = useState('4801773548390223');
  const [pik, setPik] = useState('');
  const [res, setRes] = useState<{ decrypted: string; pinField: string; pin: string } | null>(null);
  const [err, setErr] = useState('');

  const extract = () => {
    setErr('');
    setRes(null);
    try {
      const cleanBlock = cleanHex(pinBlock);
      const cleanPan = pan.replace(/\D/g, '');
      const cleanPik = cleanHex(pik);
      if (cleanBlock.length !== 16 || !isValidHex(cleanBlock)) throw new Error('PIN Block must be 16 hex chars');
      if (cleanPan.length < 13) throw new Error('PAN must be at least 13 digits');
      const clearBlock = cleanPik ? decryptPinBlock3DES(cleanBlock, cleanPik) : cleanBlock;
      const pan12 = cleanPan.slice(0, -1).slice(-12).padStart(12, '0');
      const panBlock = '0000' + pan12;
      const pinField = xorHex(clearBlock, panBlock);
      const format = pinField[0];
      const len = parseInt(pinField[1], 16);
      if (format !== '0' || len < 4 || len > 12) {
        throw new Error(`Invalid ISO-0 PIN block after XOR (got ${pinField})`);
      }
      const extracted = pinField.substring(2, 2 + len);
      if (!/^\d+$/.test(extracted)) throw new Error(`Extracted PIN contains non-digits (${extracted})`);
      setRes({ decrypted: clearBlock, pinField, pin: extracted });
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  return (
    <ScreenScroll>
      <ScreenCard>
        <MonoInput label="PIN Block (16 hex)" value={pinBlock} onChangeText={(v) => setPinBlock(v.toUpperCase())} />
        <MonoInput label="PAN (13–19 digits)" keyboardType="numeric" value={pan} onChangeText={(v) => setPan(v.replace(/\D/g, ''))} />
        <MonoInput label="PIK / ZPK (Optional, 32 hex if encrypted)" value={pik} onChangeText={(v) => setPik(v.toUpperCase())} />
        <ActionButton label="Extract PIN" onPress={extract} />
      </ScreenCard>
      <ErrorBanner message={err} />
      {res && (
        <>
          <CopyResultBox accent label="Extracted Clear PIN" value={res.pin} />
          <ScreenCard>
            <KeyValueRow k="Clear PIN Block" v={res.decrypted} />
            <KeyValueRow k="PIN Field (XOR)" v={res.pinField} />
          </ScreenCard>
        </>
      )}
    </ScreenScroll>
  );
};

/* ===================== 3. VISA PVV CALCULATOR ===================== */
export const VisaPvvScreen = () => {
  const [pan, setPan] = useState('4801773548390223');
  const [pin, setPin] = useState('2026');
  const [pvki, setPvki] = useState('1');
  const [pvk, setPvk] = useState('15EA4CA20131C2FD15EA4CA20131C2FD');
  const [res, setRes] = useState<{ tsp: string; enc: string; pass1: string; pvv: string } | null>(null);
  const [err, setErr] = useState('');

  const kcv = useMemo(() => {
    const k = cleanHex(pvk);
    if (!isValidHex(k) || ![16, 32, 48].includes(k.length)) return undefined;
    return `KCV: ${calculateKeyKcv(k, 'TDES').kcv6}`;
  }, [pvk]);

  const calc = () => {
    setErr('');
    setRes(null);
    try {
      const cPan = pan.replace(/\D/g, '');
      const cPin = pin.replace(/\D/g, '');
      const cPvk = cleanHex(pvk);
      const cPvki = pvki.replace(/\D/g, '').slice(-1);
      if (cPan.length < 12 || cPan.length > 19) throw new Error('PAN must be 12–19 digits');
      if (cPin.length < 4 || cPin.length > 12) throw new Error('PIN must be 4–12 digits');
      if (!cPvki) throw new Error('PVKI must be 1 digit (0–6)');
      if (![16, 32, 48].includes(cPvk.length) || !isValidHex(cPvk)) throw new Error('PVK must be 16, 32, or 48 hex chars');

      const pan11 = cPan.slice(0, -1).slice(-11).padStart(11, '0');
      const tsp = pan11 + cPvki + cPin.slice(0, 4);
      const enc = tdesEncryptEcb(tsp, cPvk);
      const pass1 = enc.replace(/[^0-9]/g, '');
      const pass2 = enc.replace(/[^A-F]/g, '').split('').map((ch) => String(parseInt(ch, 16) - 10)).join('');
      const pvv = (pass1 + pass2).substring(0, 4);
      setRes({ tsp, enc, pass1, pvv });
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  return (
    <ScreenScroll>
      <ScreenCard>
        <MonoInput label="PAN (12–19 digits)" keyboardType="numeric" value={pan} onChangeText={(v) => setPan(v.replace(/\D/g, ''))} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <MonoInput label="PIN" keyboardType="numeric" value={pin} onChangeText={(v) => setPin(v.replace(/\D/g, ''))} maxLength={12} />
          </View>
          <View style={{ width: 90 }}>
            <MonoInput label="PVKI" keyboardType="numeric" value={pvki} onChangeText={(v) => setPvki(v.replace(/\D/g, ''))} maxLength={6} />
          </View>
        </View>
        <MonoInput label="PVK (16/32/48 hex)" badge={kcv} value={pvk} onChangeText={(v) => setPvk(v.toUpperCase())} />
        <ActionButton label="Calculate Visa PVV" onPress={calc} />
      </ScreenCard>
      <ErrorBanner message={err} />
      {res && (
        <>
          <CopyResultBox accent label="Visa PVV" value={res.pvv} />
          <ScreenCard>
            <SectionTitle title="Visa PVV Steps" />
            <KeyValueRow k="TSP (64-bit)" v={res.tsp} />
            <KeyValueRow k="3DES ECB Result" v={res.enc} />
            <KeyValueRow k="Pass 1 Digits" v={res.pass1 || '(none)'} />
          </ScreenCard>
        </>
      )}
    </ScreenScroll>
  );
};

/* ===================== 4. IBM 3624 PIN OFFSET ===================== */
export const Ibm3624Screen = () => {
  const [mode, setMode] = useState<'offset' | 'pin' | 'verify'>('offset');
  const [pan, setPan] = useState('4801773548390223');
  const [pvk, setPvk] = useState('0123456789ABCDEFFEDCBA9876543210');
  const [decTable, setDecTable] = useState('0123456789012345');
  const [pin, setPin] = useState('2026');
  const [offset, setOffset] = useState('0000');
  const [res, setRes] = useState<{ natural: string; offset: string; pin: string; enc: string; valid?: boolean } | null>(null);
  const [err, setErr] = useState('');

  const calc = () => {
    setErr('');
    setRes(null);
    try {
      const k = cleanHex(pvk);
      const cPan = pan.replace(/\D/g, '');
      if (cPan.length < 12) throw new Error('PAN must be at least 12 digits');
      if (!/^\d{16}$/.test(decTable)) throw new Error('Decimalization table must be 16 digits');
      const valData = cPan.slice(-16).padEnd(16, 'F');
      const enc = tdesEncryptEcb(valData, k);
      const dec = enc.split('').map((c) => decTable[parseInt(c, 16)]).join('');
      const len = mode === 'pin' ? offset.length : pin.length;
      if (len < 4 || len > 12) throw new Error('PIN/Offset must be 4–12 digits');
      const natural = dec.substring(0, len);

      if (mode === 'offset') {
        const off = pin.split('').map((d, i) => String((+d - +natural[i] + 10) % 10)).join('');
        setRes({ natural, offset: off, pin, enc });
      } else if (mode === 'pin') {
        const derived = offset.split('').map((d, i) => String((+natural[i] + +d) % 10)).join('');
        setRes({ natural, offset, pin: derived, enc });
      } else {
        const expected = offset.split('').map((d, i) => String((+natural[i] + +d) % 10)).join('');
        setRes({ natural, offset, pin, enc, valid: expected === pin });
      }
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  return (
    <ScreenScroll>
      <PillTabs
        items={[
          { id: 'offset', label: 'Calc Offset' },
          { id: 'pin', label: 'Derive PIN' },
          { id: 'verify', label: 'Verify PIN' },
        ]}
        active={mode}
        onChange={(m) => {
          setMode(m);
          setRes(null);
        }}
      />
      <ScreenCard>
        <MonoInput label="PAN" keyboardType="numeric" value={pan} onChangeText={(v) => setPan(v.replace(/\D/g, ''))} />
        <MonoInput label="PVK / PDK (16/32/48 hex)" value={pvk} onChangeText={(v) => setPvk(v.toUpperCase())} />
        <MonoInput label="Decimalization Table (16 digits)" keyboardType="numeric" value={decTable} onChangeText={(v) => setDecTable(v.replace(/\D/g, ''))} maxLength={16} />
        {mode !== 'pin' && (
          <MonoInput label="Customer PIN" keyboardType="numeric" value={pin} onChangeText={(v) => setPin(v.replace(/\D/g, ''))} maxLength={12} />
        )}
        {mode !== 'offset' && (
          <MonoInput label="PIN Offset" keyboardType="numeric" value={offset} onChangeText={(v) => setOffset(v.replace(/\D/g, ''))} maxLength={12} />
        )}
        <ActionButton label="Calculate" onPress={calc} />
      </ScreenCard>
      <ErrorBanner message={err} />
      {res && (
        <ScreenCard>
          <SectionTitle title="IBM 3624 Result" />
          <KeyValueRow k="Natural PIN" v={res.natural} />
          <KeyValueRow k="PIN Offset" v={res.offset} highlight={mode === 'offset'} />
          <KeyValueRow k="Customer PIN" v={res.pin} highlight={mode === 'pin'} />
          {res.valid !== undefined && <KeyValueRow k="Verification" v={res.valid ? 'VALID ✓' : 'INVALID ✗'} highlight />}
          <KeyValueRow k="Encrypted Block" v={res.enc} />
        </ScreenCard>
      )}
    </ScreenScroll>
  );
};

/* ===================== 5. CVV / CVC CALCULATOR ===================== */
export const CvvCalcScreen = () => {
  const [pan, setPan] = useState('4801773548390223');
  const [expiry, setExpiry] = useState('2812');
  const [sc, setSc] = useState('101');
  const [cvk, setCvk] = useState('0123456789ABCDEFFEDCBA9876543210');
  const [res, setRes] = useState<{ block1: string; block2: string; enc: string; cvv: string } | null>(null);
  const [err, setErr] = useState('');

  const kcv = useMemo(() => {
    const k = cleanHex(cvk);
    if (!isValidHex(k) || k.length !== 32) return undefined;
    return `KCV: ${calculateKeyKcv(k, 'TDES').kcv6}`;
  }, [cvk]);

  const calc = () => {
    setErr('');
    setRes(null);
    try {
      const cPan = pan.replace(/\D/g, '');
      const cCvk = cleanHex(cvk);
      if (cPan.length < 13 || cPan.length > 19) throw new Error('PAN must be 13–19 digits');
      if (!/^\d{4}$/.test(expiry)) throw new Error('Expiry must be 4 digits (YYMM)');
      if (!/^\d{3}$/.test(sc)) throw new Error('Service code must be 3 digits');
      if (cCvk.length !== 32 || !isValidHex(cCvk)) throw new Error('CVK must be 32 hex characters (CVK-A + CVK-B)');

      // Standard Visa CVV / Mastercard CVC algorithm:
      // 1. Concatenate PAN + YYMM + ServiceCode, right-pad with '0' to 32 hex digits (16 bytes)
      const data32 = (cPan + expiry + sc).padEnd(32, '0').substring(0, 32);
      const b1 = data32.substring(0, 16);
      const b2 = data32.substring(16, 32);
      // 2. Encrypt Block 1 with CVK-A (single DES)
      const cvkA = cCvk.substring(0, 16);
      const e1 = desEncryptEcb(b1, cvkA);
      // 3. XOR result with Block 2
      const x = xorHex(e1, b2);
      // 4. Encrypt with 2-key 3DES (CVK-A, CVK-B, CVK-A)
      const enc = tdesEncryptEcb(x, cCvk);
      // 5. Two-pass decimalization -> first 3 digits
      const p1 = enc.replace(/[^0-9]/g, '');
      const p2 = enc.replace(/[^A-F]/g, '').split('').map((ch) => String(parseInt(ch, 16) - 10)).join('');
      const cvv = (p1 + p2).substring(0, 3);
      setRes({ block1: b1, block2: b2, enc, cvv });
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  return (
    <ScreenScroll>
      <ScreenCard>
        <MonoInput label="PAN" keyboardType="numeric" value={pan} onChangeText={(v) => setPan(v.replace(/\D/g, ''))} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <MonoInput label="Expiry (YYMM)" keyboardType="numeric" value={expiry} onChangeText={(v) => setExpiry(v.replace(/\D/g, ''))} maxLength={4} />
          </View>
          <View style={{ flex: 1 }}>
            <MonoInput label="Service Code (000=CVV2, 999=iCVV)" keyboardType="numeric" value={sc} onChangeText={(v) => setSc(v.replace(/\D/g, ''))} maxLength={3} />
          </View>
        </View>
        <MonoInput label="CVK (32 hex = CVK-A + CVK-B)" badge={kcv} value={cvk} onChangeText={(v) => setCvk(v.toUpperCase())} />
        <ActionButton label="Calculate CVV / CVC" onPress={calc} />
      </ScreenCard>
      <ErrorBanner message={err} />
      {res && (
        <>
          <CopyResultBox accent label="CVV / CVC Value" value={res.cvv} />
          <ScreenCard>
            <KeyValueRow k="Block 1" v={res.block1} />
            <KeyValueRow k="Block 2" v={res.block2} />
            <KeyValueRow k="3DES Output" v={res.enc} />
          </ScreenCard>
        </>
      )}
    </ScreenScroll>
  );
};
