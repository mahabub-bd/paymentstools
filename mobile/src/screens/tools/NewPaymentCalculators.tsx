import CryptoJS from 'crypto-js';
import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import {
  adjustOddParity,
  calculateKeyKcv,
  cleanHex,
  desDecryptEcb,
  desEncryptEcb,
  generateRandomHex,
  hexToBytes,
  tdesEncryptEcb,
  xorHex,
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
import { FONT } from '../../fonts';
import { triggerHaptic, useAppTheme } from '../../theme';

/* ============================================================================
 * Hermes-safe Base64 encoder & shared helpers
 * ============================================================================ */
const B64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function bytesToBase64(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const has1 = i + 1 < bytes.length;
    const has2 = i + 2 < bytes.length;
    const b1 = has1 ? bytes[i + 1] : 0;
    const b2 = has2 ? bytes[i + 2] : 0;
    const triple = (b0 << 16) | (b1 << 8) | b2;
    out += B64_ALPHABET[(triple >> 18) & 0x3f];
    out += B64_ALPHABET[(triple >> 12) & 0x3f];
    out += has1 ? B64_ALPHABET[(triple >> 6) & 0x3f] : '=';
    out += has2 ? B64_ALPHABET[triple & 0x3f] : '=';
  }
  return out;
}

function visaDecimalize(hex8Bytes: string): string {
  const upper = cleanHex(hex8Bytes);
  let digits = '';
  let letters = '';
  for (const ch of upper) {
    if (ch >= '0' && ch <= '9') digits += ch;
    else if (ch >= 'A' && ch <= 'F') letters += String(parseInt(ch, 16) - 10);
  }
  return digits + letters;
}

function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isoDateToJulianDay(isoDate: string): number {
  const match = isoDate.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return 0;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return 0;
  const utc = Date.UTC(year, month - 1, day);
  const start = Date.UTC(year, 0, 0);
  return Math.floor((utc - start) / 86_400_000);
}

/* ============================================================================
 * 1. BITWISE CALCULATOR SCREEN (8 / 16 / 32 / 64 / 128-bit)
 * ============================================================================ */
type InputBase = 'hex' | 'bin' | 'dec' | 'oct';
type BitWidth = 8 | 16 | 32 | 64 | 128;
type BitwiseOp =
  | 'AND'
  | 'OR'
  | 'XOR'
  | 'NAND'
  | 'NOR'
  | 'XNOR'
  | 'NOT'
  | 'NEG'
  | 'SHL'
  | 'SHR'
  | 'SAR'
  | 'ROL'
  | 'ROR'
  | 'BSWAP'
  | 'REV';

const BITWISE_OPS: { id: BitwiseOp; label: string; kind: 'binary' | 'unary' | 'shift'; symbol: string }[] = [
  { id: 'AND', label: 'AND', kind: 'binary', symbol: 'A & B' },
  { id: 'OR', label: 'OR', kind: 'binary', symbol: 'A | B' },
  { id: 'XOR', label: 'XOR', kind: 'binary', symbol: 'A ^ B' },
  { id: 'NAND', label: 'NAND', kind: 'binary', symbol: '~(A & B)' },
  { id: 'NOR', label: 'NOR', kind: 'binary', symbol: '~(A | B)' },
  { id: 'XNOR', label: 'XNOR', kind: 'binary', symbol: '~(A ^ B)' },
  { id: 'NOT', label: 'NOT', kind: 'unary', symbol: '~A' },
  { id: 'NEG', label: '2s Comp', kind: 'unary', symbol: '-A' },
  { id: 'SHL', label: 'SHL <<', kind: 'shift', symbol: 'A << n' },
  { id: 'SHR', label: 'SHR >>', kind: 'shift', symbol: 'A >> n' },
  { id: 'SAR', label: 'SAR >>>', kind: 'shift', symbol: 'A >>> n' },
  { id: 'ROL', label: 'ROL', kind: 'shift', symbol: 'ROL(A,n)' },
  { id: 'ROR', label: 'ROR', kind: 'shift', symbol: 'ROR(A,n)' },
  { id: 'BSWAP', label: 'BSWAP', kind: 'unary', symbol: 'BSWAP(A)' },
  { id: 'REV', label: 'Bit Rev', kind: 'unary', symbol: 'REV(A)' },
];

const BITWISE_PRESETS: {
  id: string;
  label: string;
  width: BitWidth;
  op: BitwiseOp;
  base: InputBase;
  a: string;
  b: string;
  shift?: number;
}[] = [
  { id: 'pin0', label: 'ISO-0 PIN XOR', width: 64, op: 'XOR', base: 'hex', a: '041234FFFFFFFFFF', b: '0000453201511283' },
  { id: 'bmp', label: 'ISO Bitmap OR', width: 64, op: 'OR', base: 'hex', a: '723000010A408000', b: '0000000002000000' },
  { id: 'des', label: 'DES Parity', width: 64, op: 'AND', base: 'hex', a: '0123456789ABCDEF', b: 'FEFEFEFEFEFEFEFE' },
  { id: 'aip', label: 'EMV Flag Mask', width: 16, op: 'AND', base: 'hex', a: '5C00', b: '4000' },
  { id: 'endian', label: '32b Endian', width: 32, op: 'BSWAP', base: 'hex', a: 'DEADBEEF', b: '00FF00FF' },
  { id: 'rol', label: '8b Rotate', width: 8, op: 'ROL', base: 'bin', a: '10110010', b: '00001111', shift: 2 },
];

function maskForWidth(width: BitWidth): bigint {
  return (1n << BigInt(width)) - 1n;
}

function parseBitwiseOperand(raw: string, base: InputBase, width: BitWidth): { value: bigint; error?: string } {
  const cleaned = raw.replace(/[\s_,]/g, '').trim();
  if (!cleaned) return { value: 0n };
  const mask = maskForWidth(width);
  let negative = false;
  let body = cleaned;
  let effectiveBase = base;

  if (body.startsWith('-')) {
    negative = true;
    body = body.slice(1);
  } else if (body.startsWith('+')) {
    body = body.slice(1);
  }

  if (body.startsWith('0x') || body.startsWith('0X')) {
    effectiveBase = 'hex';
    body = body.slice(2);
  } else if (body.startsWith('0b') || body.startsWith('0B')) {
    effectiveBase = 'bin';
    body = body.slice(2);
  } else if (body.startsWith('0o') || body.startsWith('0O')) {
    effectiveBase = 'oct';
    body = body.slice(2);
  }
  if (!body) return { value: 0n };

  const pattern =
    effectiveBase === 'hex'
      ? /^[0-9a-fA-F]+$/
      : effectiveBase === 'bin'
        ? /^[01]+$/
        : effectiveBase === 'oct'
          ? /^[0-7]+$/
          : /^[0-9]+$/;

  if (!pattern.test(body)) {
    return { value: 0n, error: `Invalid ${effectiveBase.toUpperCase()} characters` };
  }

  try {
    let parsed = 0n;
    if (effectiveBase === 'hex') parsed = BigInt(`0x${body}`);
    else if (effectiveBase === 'bin') parsed = BigInt(`0b${body}`);
    else if (effectiveBase === 'oct') parsed = BigInt(`0o${body}`);
    else parsed = BigInt(body);
    return { value: (negative ? -parsed : parsed) & mask };
  } catch {
    return { value: 0n, error: 'Unable to parse value' };
  }
}

function formatBitwise(val: bigint, base: InputBase, width: BitWidth, grouped = false): string {
  const v = val & maskForWidth(width);
  if (base === 'hex') {
    const raw = v.toString(16).toUpperCase().padStart(width / 4, '0');
    return grouped ? raw.match(/.{1,2}/g)?.join(' ') ?? raw : raw;
  }
  if (base === 'bin') {
    const raw = v.toString(2).padStart(width, '0');
    return grouped ? raw.match(/.{1,4}/g)?.join(' ') ?? raw : raw;
  }
  if (base === 'oct') return v.toString(8);
  return v.toString(10);
}

function toSignedDec(val: bigint, width: BitWidth): string {
  const mask = maskForWidth(width);
  const v = val & mask;
  const signBit = 1n << BigInt(width - 1);
  return ((v & signBit) !== 0n ? v - (1n << BigInt(width)) : v).toString(10);
}

function countOnes(val: bigint): number {
  let v = val;
  let c = 0;
  while (v > 0n) {
    v &= v - 1n;
    c += 1;
  }
  return c;
}

function computeBitwiseOp(a: bigint, b: bigint, op: BitwiseOp, width: BitWidth, shiftAmt: number): bigint {
  const mask = maskForWidth(width);
  const A = a & mask;
  const B = b & mask;
  const wBig = BigInt(width);
  const s = BigInt(Math.max(0, shiftAmt));
  const rot = s % wBig;

  switch (op) {
    case 'AND':
      return (A & B) & mask;
    case 'OR':
      return (A | B) & mask;
    case 'XOR':
      return (A ^ B) & mask;
    case 'NAND':
      return ~(A & B) & mask;
    case 'NOR':
      return ~(A | B) & mask;
    case 'XNOR':
      return ~(A ^ B) & mask;
    case 'NOT':
      return ~A & mask;
    case 'NEG':
      return (~A + 1n) & mask;
    case 'SHL':
      return s >= wBig ? 0n : (A << s) & mask;
    case 'SHR':
      return s >= wBig ? 0n : (A >> s) & mask;
    case 'SAR': {
      const signBit = 1n << BigInt(width - 1);
      const isNeg = (A & signBit) !== 0n;
      if (s >= wBig) return isNeg ? mask : 0n;
      const shifted = A >> s;
      if (!isNeg) return shifted & mask;
      const fillMask = mask ^ ((1n << (wBig - s)) - 1n);
      return (shifted | fillMask) & mask;
    }
    case 'ROL':
      return rot === 0n ? A : ((A << rot) | (A >> (wBig - rot))) & mask;
    case 'ROR':
      return rot === 0n ? A : ((A >> rot) | (A << (wBig - rot))) & mask;
    case 'BSWAP': {
      let out = 0n;
      for (let i = 0; i < width / 8; i++) {
        out = (out << 8n) | ((A >> BigInt(i * 8)) & 0xffn);
      }
      return out & mask;
    }
    case 'REV': {
      let out = 0n;
      for (let i = 0; i < width; i++) {
        out = (out << 1n) | ((A >> BigInt(i)) & 1n);
      }
      return out & mask;
    }
  }
}

export const BitwiseCalculatorScreen = () => {
  const { colors, showToast } = useAppTheme();
  const [width, setWidth] = useState<BitWidth>(64);
  const [op, setOp] = useState<BitwiseOp>('XOR');
  const [baseA, setBaseA] = useState<InputBase>('hex');
  const [baseB, setBaseB] = useState<InputBase>('hex');
  const [rawA, setRawA] = useState('041234FFFFFFFFFF');
  const [rawB, setRawB] = useState('0000453201511283');
  const [shiftStr, setShiftStr] = useState('1');
  const [gridTarget, setGridTarget] = useState<'A' | 'B' | 'RES'>('A');
  const [emvMode, setEmvMode] = useState(false);

  const opMeta = BITWISE_OPS.find((item) => item.id === op) || BITWISE_OPS[0];
  const shiftAmount = Math.max(0, Math.min(width, parseInt(shiftStr, 10) || 0));

  const parsedA = useMemo(() => parseBitwiseOperand(rawA, baseA, width), [rawA, baseA, width]);
  const parsedB = useMemo(() => parseBitwiseOperand(rawB, baseB, width), [rawB, baseB, width]);
  const result = useMemo(
    () => computeBitwiseOp(parsedA.value, parsedB.value, op, width, shiftAmount),
    [parsedA.value, parsedB.value, op, width, shiftAmount]
  );

  const hexCompact = useMemo(() => formatBitwise(result, 'hex', width, false), [result, width]);
  const hexGrouped = useMemo(() => formatBitwise(result, 'hex', width, true), [result, width]);
  const binGrouped = useMemo(() => formatBitwise(result, 'bin', width, true), [result, width]);
  const decUnsigned = useMemo(() => formatBitwise(result, 'dec', width, false), [result, width]);
  const decSigned = useMemo(() => toSignedDec(result, width), [result, width]);
  const octVal = useMemo(() => formatBitwise(result, 'oct', width, false), [result, width]);
  const ones = useMemo(() => countOnes(result), [result]);
  const hamming = useMemo(() => countOnes(parsedA.value ^ parsedB.value), [parsedA.value, parsedB.value]);

  const switchWidth = (w: BitWidth) => {
    const mask = maskForWidth(w);
    setWidth(w);
    if (!parsedA.error) setRawA(formatBitwise(parsedA.value & mask, baseA, w, false));
    if (!parsedB.error) setRawB(formatBitwise(parsedB.value & mask, baseB, w, false));
  };

  const switchBase = (which: 'A' | 'B', nextBase: InputBase) => {
    if (which === 'A') {
      if (!parsedA.error) setRawA(formatBitwise(parsedA.value, nextBase, width, false));
      setBaseA(nextBase);
    } else {
      if (!parsedB.error) setRawB(formatBitwise(parsedB.value, nextBase, width, false));
      setBaseB(nextBase);
    }
  };

  const toggleBit = (bitPosFromLsb: number) => {
    if (gridTarget === 'RES') return;
    triggerHaptic(6);
    const bitMask = 1n << BigInt(bitPosFromLsb);
    if (gridTarget === 'A') {
      setRawA(formatBitwise((parsedA.value ^ bitMask) & maskForWidth(width), baseA, width, false));
    } else {
      setRawB(formatBitwise((parsedB.value ^ bitMask) & maskForWidth(width), baseB, width, false));
    }
  };

  const gridValue = gridTarget === 'A' ? parsedA.value : gridTarget === 'B' ? parsedB.value : result;
  const byteCount = width / 8;

  return (
    <ScreenScroll>
      <ScreenCard>
        <SectionTitle title="Bit Width & Presets" subtitle="8 to 128-bit precision with EMV byte/bit view" />
        <PillTabs
          items={(['8', '16', '32', '64', '128'] as const).map((w) => ({ id: w, label: `${w}-bit` }))}
          active={String(width) as '8' | '16' | '32' | '64' | '128'}
          onChange={(w) => switchWidth(Number(w) as BitWidth)}
        />
        <View style={{ height: 8 }} />
        <PillTabs
          items={BITWISE_PRESETS.map((p) => ({ id: p.id, label: p.label }))}
          active=""
          onChange={(id) => {
            const p = BITWISE_PRESETS.find((x) => x.id === id);
            if (!p) return;
            setWidth(p.width);
            setOp(p.op);
            setBaseA(p.base);
            setBaseB(p.base);
            setRawA(p.a);
            setRawB(p.b);
            if (p.shift !== undefined) setShiftStr(String(p.shift));
          }}
        />
      </ScreenCard>

      <ScreenCard>
        <SectionTitle title={`Operation · ${opMeta.symbol}`} />
        <PillTabs
          items={BITWISE_OPS.map((o) => ({ id: o.id, label: o.label }))}
          active={op}
          onChange={setOp}
        />
      </ScreenCard>

      <ScreenCard>
        <SectionTitle title="Operand A" />
        <PillTabs
          items={(['hex', 'bin', 'dec', 'oct'] as InputBase[]).map((b) => ({ id: b, label: b.toUpperCase() }))}
          active={baseA}
          onChange={(b) => switchBase('A', b)}
        />
        <View style={{ height: 8 }} />
        <MonoInput
          label={`Value A (${baseA.toUpperCase()})`}
          value={rawA}
          onChangeText={setRawA}
          placeholder="e.g. 041234FFFFFFFFFF"
        />
        {parsedA.error ? <ErrorBanner message={parsedA.error} /> : null}

        {opMeta.kind === 'binary' ? (
          <>
            <View style={{ height: 6 }} />
            <SectionTitle title="Operand B" />
            <PillTabs
              items={(['hex', 'bin', 'dec', 'oct'] as InputBase[]).map((b) => ({ id: b, label: b.toUpperCase() }))}
              active={baseB}
              onChange={(b) => switchBase('B', b)}
            />
            <View style={{ height: 8 }} />
            <MonoInput
              label={`Value B (${baseB.toUpperCase()})`}
              value={rawB}
              onChangeText={setRawB}
              placeholder="e.g. 0000453201511283"
            />
            {parsedB.error ? <ErrorBanner message={parsedB.error} /> : null}
          </>
        ) : opMeta.kind === 'shift' ? (
          <>
            <View style={{ height: 6 }} />
            <MonoInput
              label={`Shift / Rotate Count (0–${width} bits)`}
              value={shiftStr}
              onChangeText={(v) => setShiftStr(v.replace(/\D/g, '').slice(0, 3))}
              keyboardType="number-pad"
              placeholder="1"
            />
            <PillTabs
              items={[1, 2, 4, 8, 16, 32]
                .filter((n) => n <= width)
                .map((n) => ({ id: String(n), label: `${n}b` }))}
              active={String(shiftAmount)}
              onChange={(n) => setShiftStr(n)}
            />
          </>
        ) : null}

        <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
          {opMeta.kind === 'binary' ? (
            <ActionButton
              label="Swap A ↔ B"
              variant="secondary"
              style={{ flex: 1 }}
              onPress={() => {
                setRawA(rawB);
                setRawB(rawA);
                setBaseA(baseB);
                setBaseB(baseA);
              }}
            />
          ) : null}
          <ActionButton
            label="Result → A"
            variant="secondary"
            style={{ flex: 1 }}
            onPress={() => {
              setRawA(formatBitwise(result, baseA, width, false));
              showToast('Moved result to Operand A', 'success');
            }}
          />
        </View>
      </ScreenCard>

      <ScreenCard>
        <SectionTitle
          title={`Result (${opMeta.symbol})`}
          subtitle={`${width}-bit · 1-bits: ${ones} · ${ones % 2 === 0 ? 'Even' : 'Odd'} parity${opMeta.kind === 'binary' ? ` · Hamming: ${hamming}` : ''}`}
        />
        <CopyResultBox label="Hexadecimal" value={hexCompact} subtext={hexGrouped} accent />
        <CopyResultBox label="Binary" value={binGrouped} />
        <CopyResultBox
          label="Decimal (Unsigned)"
          value={decUnsigned}
          subtext={decSigned !== decUnsigned ? `Signed (2's comp): ${decSigned}` : undefined}
        />
        <CopyResultBox label="Octal" value={octVal} />
      </ScreenCard>

      <ScreenCard>
        <SectionTitle
          title="Interactive Bit Grid"
          subtitle={gridTarget === 'RES' ? 'Read-only result bits' : 'Tap any bit to flip live'}
          right={
            <Pressable
              onPress={() => setEmvMode((v) => !v)}
              style={{
                paddingHorizontal: 9,
                paddingVertical: 4,
                borderRadius: 8,
                backgroundColor: emvMode ? colors.accentSoft : colors.surfaceAlt,
                borderWidth: 1,
                borderColor: emvMode ? colors.accent : colors.border,
              }}
            >
              <Text style={{ fontFamily: FONT.bold, fontSize: 11, color: emvMode ? colors.accent : colors.textSecondary }}>
                {emvMode ? 'EMV B1/b8' : 'Bit 0..N'}
              </Text>
            </Pressable>
          }
        />
        <PillTabs
          items={[
            { id: 'A', label: 'Operand A' },
            ...(opMeta.kind === 'binary' ? [{ id: 'B' as const, label: 'Operand B' }] : []),
            { id: 'RES', label: 'Result' },
          ]}
          active={gridTarget}
          onChange={setGridTarget}
        />
        <View style={{ height: 10 }} />
        <View style={{ gap: 8 }}>
          {Array.from({ length: byteCount }).map((_, byteIdxFromMsb) => {
            const byteShift = (byteCount - 1 - byteIdxFromMsb) * 8;
            const byteHex = Number((gridValue >> BigInt(byteShift)) & 0xffn)
              .toString(16)
              .toUpperCase()
              .padStart(2, '0');
            return (
              <View
                key={byteIdxFromMsb}
                style={{
                  borderRadius: 10,
                  borderWidth: 1,
                  borderColor: colors.border,
                  backgroundColor: colors.surfaceAlt,
                  padding: 8,
                }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                  <Text style={{ fontFamily: MONO_FONT, fontSize: 11, fontWeight: '700', color: colors.textMuted }}>
                    {emvMode ? `Byte ${byteIdxFromMsb + 1}` : `Bits ${byteShift + 7}..${byteShift}`}
                  </Text>
                  <Text style={{ fontFamily: MONO_FONT, fontSize: 11, fontWeight: '700', color: colors.text }}>
                    0x{byteHex}
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', gap: 4 }}>
                  {Array.from({ length: 8 }).map((__, bitOffsetFromMsb) => {
                    const bitPos = byteShift + (7 - bitOffsetFromMsb);
                    const isSet = ((gridValue >> BigInt(bitPos)) & 1n) === 1n;
                    return (
                      <Pressable
                        key={bitPos}
                        disabled={gridTarget === 'RES'}
                        onPress={() => toggleBit(bitPos)}
                        style={{
                          flex: 1,
                          alignItems: 'center',
                          paddingVertical: 6,
                          borderRadius: 7,
                          backgroundColor: isSet
                            ? gridTarget === 'RES'
                              ? colors.success
                              : colors.primaryBg
                            : colors.surface,
                          borderWidth: 1,
                          borderColor: isSet ? 'transparent' : colors.border,
                        }}
                      >
                        <Text
                          style={{
                            fontFamily: MONO_FONT,
                            fontSize: 12,
                            fontWeight: '800',
                            color: isSet ? '#FFFFFF' : colors.textMuted,
                          }}
                        >
                          {isSet ? '1' : '0'}
                        </Text>
                        <Text
                          style={{
                            fontFamily: MONO_FONT,
                            fontSize: 8.5,
                            color: isSet ? 'rgba(255,255,255,0.8)' : colors.textMuted,
                            marginTop: 1,
                          }}
                        >
                          {emvMode ? `b${8 - bitOffsetFromMsb}` : String(bitPos)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            );
          })}
        </View>
      </ScreenCard>
    </ScreenScroll>
  );
};

/* ============================================================================
 * 2. CAVV, VERSION 7 (PA) CALCULATOR SCREEN
 * ============================================================================ */
const CAVV_AUTH_RESULTS = [
  { id: '0', label: '0 - Auth Success (Y)' },
  { id: '2', label: '2 - TRA (I)' },
  { id: '3', label: '3 - Data Share (I)' },
  { id: '4', label: '4 - SCA Done (I)' },
  { id: '6', label: '6 - DAF Auth (Y)' },
  { id: '7', label: '7 - Attempt (A)' },
  { id: '8', label: '8 - STIP Attempt (A)' },
  { id: '9', label: '9 - Visa Attempt (A)' },
];

const CAVV_AUTH_METHODS = [
  { id: '00', label: '00 - Frictionless' },
  { id: '01', label: '01 - Static Passcode' },
  { id: '02', label: '02 - Dynamic Passcode' },
  { id: '03', label: '03 - OTP' },
  { id: '04', label: '04 - KBA' },
  { id: '05', label: '05 - OOB' },
  { id: '06', label: '06 - Biometric' },
  { id: '07', label: '07 - App Login' },
  { id: '08', label: '08 - OOB + App' },
  { id: '11', label: '11 - Push Confirm' },
  { id: '12', label: '12 - Decoupled' },
  { id: '13', label: '13 - WebAuthn/FIDO' },
  { id: '90', label: '90 - Frictionless RBA' },
];

const CAVV_KEY_SETS = [
  { id: '01', label: '01 - Issuer 1' },
  { id: '02', label: '02 - Issuer 2' },
  { id: '03', label: '03 - Issuer 3' },
  { id: '04', label: '04 - Issuer 4' },
  { id: '10', label: '10 - Attempts 1' },
  { id: '11', label: '11 - Attempts 2' },
];

const CAVV_ECIS = [
  { id: '05', label: '05 - Auth Success' },
  { id: '06', label: '06 - Attempted' },
  { id: '07', label: '07 - Not Auth' },
];

const CAVV_PROTOCOLS = [
  { id: '1', label: '1 - 3DS 1.0.2' },
  { id: '2', label: '2 - 3DS 2.0.x' },
  { id: '4', label: '4 - 3DS 2.1.x' },
  { id: '5', label: '5 - 3DS 2.2.x' },
  { id: '6', label: '6 - 3DS 2.3.x' },
];

export const CavvV7CalculatorScreen = () => {
  const { colors } = useAppTheme();
  const [pan, setPan] = useState('4123456789012345');
  const [authResult, setAuthResult] = useState('0');
  const [authMethod, setAuthMethod] = useState('00');
  const [keySet, setKeySet] = useState('01');
  const [eci, setEci] = useState('05');
  const [seed, setSeed] = useState('0000');
  const [txDate, setTxDate] = useState(() => getTodayIsoDate());
  const [amount, setAmount] = useState('1000');
  const [currency, setCurrency] = useState('840');
  const [protocol, setProtocol] = useState('4');
  const [cavvKey, setCavvKey] = useState('0123456789ABCDEFFEDCBA9876543210');
  const [error, setError] = useState('');
  const [res, setRes] = useState<{
    cavvHex: string;
    cavvBase64: string;
    julianDay: string;
    macFull: string;
    cavvVal: string;
    suppData: string;
  } | null>(null);

  const keyKcv = useMemo(() => {
    const k = cleanHex(cavvKey);
    if (!/^[0-9A-F]{32}$/.test(k)) return undefined;
    try {
      return `KCV ${calculateKeyKcv(k, 'TDES').kcv6}`;
    } catch {
      return undefined;
    }
  }, [cavvKey]);

  const handleCalculate = () => {
    setError('');
    setRes(null);
    try {
      const cleanPan = pan.replace(/\D/g, '');
      if (cleanPan.length < 13 || cleanPan.length > 19) throw new Error('PAN must be 13–19 digits');
      const cleanSeed = cleanHex(seed);
      if (!/^[0-9A-F]{4}$/.test(cleanSeed)) throw new Error('Seed must be 4 hex digits');
      const julian = isoDateToJulianDay(txDate);
      if (julian < 1 || julian > 366) throw new Error('Transaction Date must be YYYY-MM-DD');
      const julianDay = String(julian).padStart(3, '0');
      const cleanAmt = amount.replace(/\D/g, '');
      if (!cleanAmt || cleanAmt.length > 12) throw new Error('Amount must be 1–12 digits');
      const amtBig = BigInt(cleanAmt);
      if (amtBig > 0xffffffffffn) throw new Error('Amount exceeds 5-byte max (1099511627775)');
      const amountHex = amtBig.toString(16).toUpperCase().padStart(10, '0');
      const cleanCurr = currency.replace(/\D/g, '');
      if (!/^\d{3}$/.test(cleanCurr)) throw new Error('Currency Code must be 3 numeric digits');
      const cleanKey = cleanHex(cavvKey);
      if (!/^[0-9A-F]{32}$/.test(cleanKey)) throw new Error('CAVV Key must be 32 hex digits (16 bytes)');

      const pan16 = cleanPan.length >= 16 ? cleanPan.slice(-16) : cleanPan.padStart(16, '0');
      const authResByte = authResult.padStart(2, '0');
      const authMethodByte = authMethod.padStart(2, '0');
      const keySetByte = keySet.padStart(2, '0');
      const eciByte = eci.padStart(2, '0');
      const verByte = `7${protocol}`;
      const suppData = `${amountHex}${cleanCurr}${julianDay}`;

      const kA = cleanKey.substring(0, 16);
      const kB = cleanKey.substring(16, 32);
      const block1 = pan16;
      const block2 = `${authResByte}${authMethodByte}${keySetByte}${eciByte}${cleanSeed}${verByte}00`;
      const block3 = suppData;

      const h1 = desEncryptEcb(block1, kA);
      const h2 = desEncryptEcb(xorHex(h1, block2), kA);
      const h3 = desEncryptEcb(xorHex(h2, block3), kA);
      const macFull = desEncryptEcb(desDecryptEcb(h3, kB), kA);
      const cavvVal = macFull.substring(0, 4);

      const cavvHex = `${authResByte}${authMethodByte}${keySetByte}${cavvVal}${cleanSeed}${suppData}${verByte}00000000`;
      const cavvBase64 = bytesToBase64(hexToBytes(cavvHex));

      setRes({ cavvHex, cavvBase64, julianDay, macFull, cavvVal, suppData });
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <ScreenScroll>
      <ScreenCard>
        <SectionTitle
          title="CAVV, version 7 (PA) calculator"
          subtitle="Visa Secure / EMV 3DS 2.x (Usage 3, Version 7)"
        />
        <MonoInput
          label="PAN (16 digits)"
          value={pan}
          onChangeText={(v) => setPan(v.replace(/[^\d]/g, '').slice(0, 19))}
          keyboardType="number-pad"
          placeholder="4123456789012345"
        />

        <Text style={{ fontFamily: FONT.semibold, fontSize: 12, marginBottom: 4, color: colors.textSecondary }}>
          Authentication Results Code
        </Text>
        <PillTabs items={CAVV_AUTH_RESULTS} active={authResult} onChange={setAuthResult} />
        <View style={{ height: 8 }} />

        <Text style={{ fontFamily: FONT.semibold, fontSize: 12, marginBottom: 4, color: colors.textSecondary }}>
          Authentication Method
        </Text>
        <PillTabs items={CAVV_AUTH_METHODS} active={authMethod} onChange={setAuthMethod} />
        <View style={{ height: 8 }} />

        <Text style={{ fontFamily: FONT.semibold, fontSize: 12, marginBottom: 4, color: colors.textSecondary }}>
          CAVV Key Set
        </Text>
        <PillTabs items={CAVV_KEY_SETS} active={keySet} onChange={setKeySet} />
        <View style={{ height: 8 }} />

        <Text style={{ fontFamily: FONT.semibold, fontSize: 12, marginBottom: 4, color: colors.textSecondary }}>ECI</Text>
        <PillTabs items={CAVV_ECIS} active={eci} onChange={setEci} />
        <View style={{ height: 8 }} />

        <MonoInput
          label="Seed (4 hex digits)"
          value={seed}
          onChangeText={(v) => setSeed(v.replace(/[^0-9a-fA-F]/g, '').toUpperCase().slice(0, 4))}
          placeholder="0000"
        />
        <MonoInput
          label="Transaction Date (YYYY-MM-DD)"
          badge={`DDD ${String(isoDateToJulianDay(txDate) || 0).padStart(3, '0')}`}
          value={txDate}
          onChangeText={setTxDate}
          placeholder="2026-09-15"
        />
        <MonoInput
          label="Amount (up to 12 minor-unit digits)"
          value={amount}
          onChangeText={(v) => setAmount(v.replace(/\D/g, '').slice(0, 12))}
          keyboardType="number-pad"
          placeholder="1000"
        />
        <MonoInput
          label="Currency Code (numeric-3)"
          value={currency}
          onChangeText={(v) => setCurrency(v.replace(/\D/g, '').slice(0, 3))}
          keyboardType="number-pad"
          placeholder="840"
        />
        <PillTabs
          items={[
            { id: '840', label: '840 USD' },
            { id: '978', label: '978 EUR' },
            { id: '826', label: '826 GBP' },
            { id: '050', label: '050 BDT' },
            { id: '356', label: '356 INR' },
          ]}
          active={currency}
          onChange={setCurrency}
        />
        <View style={{ height: 8 }} />

        <Text style={{ fontFamily: FONT.semibold, fontSize: 12, marginBottom: 4, color: colors.textSecondary }}>
          Protocol Version
        </Text>
        <PillTabs items={CAVV_PROTOCOLS} active={protocol} onChange={setProtocol} />
        <View style={{ height: 8 }} />

        <MonoInput
          label="CAVV Key (32 hex digits / 16 bytes)"
          badge={keyKcv}
          value={cavvKey}
          onChangeText={(v) => setCavvKey(v.replace(/[^0-9a-fA-F]/g, '').toUpperCase().slice(0, 32))}
          placeholder="0123456789ABCDEFFEDCBA9876543210"
        />

        <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
          <ActionButton label="Calculate" onPress={handleCalculate} style={{ flex: 2 }} />
          <ActionButton
            label="Gen Key"
            variant="secondary"
            onPress={() => setCavvKey(generateRandomHex(16, true))}
            style={{ flex: 1 }}
          />
        </View>
      </ScreenCard>

      {error ? <ErrorBanner message={error} /> : null}

      {res && (
        <ScreenCard>
          <SectionTitle title="Generated CAVV v7 (20 bytes)" />
          <CopyResultBox label="CAVV Hex (40 chars)" value={res.cavvHex} accent />
          <CopyResultBox label="CAVV Base64 (28 chars)" value={res.cavvBase64} />
          <View style={{ height: 8 }} />
          <KeyValueRow k="CAVV Value (Bytes 3–4)" v={res.cavvVal} highlight />
          <KeyValueRow k="Full 8-Byte MAC" v={res.macFull} />
          <KeyValueRow k="Supplementary Data" v={res.suppData} />
          <KeyValueRow k="Julian Day (DDD)" v={res.julianDay} />
        </ScreenCard>
      )}
    </ScreenScroll>
  );
};

/* ============================================================================
 * 3. dCVV CALCULATOR SCREEN (Dynamic CVV with ATC & MDK)
 * ============================================================================ */
export const DcvvCalculatorScreen = () => {
  const [pan, setPan] = useState('4532015112830366');
  const [expiry, setExpiry] = useState('2912');
  const [serviceCode, setServiceCode] = useState('201');
  const [atc, setAtc] = useState('0000');
  const [mdk, setMdk] = useState('0123456789ABCDEFFEDCBA9876543210');
  const [error, setError] = useState('');
  const [res, setRes] = useState<{
    dcvv: string;
    udkHex: string;
    udkKcv: string;
    block1: string;
    block2: string;
    t4: string;
    decimalized: string;
  } | null>(null);

  const mdkKcv = useMemo(() => {
    const k = cleanHex(mdk);
    if (!/^[0-9A-F]{32}$/.test(k)) return undefined;
    try {
      return `KCV ${calculateKeyKcv(k, 'TDES').kcv6}`;
    } catch {
      return undefined;
    }
  }, [mdk]);

  const compute = (atcOverride?: string) => {
    setError('');
    setRes(null);
    try {
      const cleanPan = pan.replace(/\D/g, '');
      if (cleanPan.length < 13 || cleanPan.length > 19) throw new Error('PAN must be 13–19 digits');
      const cleanExp = expiry.replace(/\D/g, '');
      if (!/^\d{4}$/.test(cleanExp)) throw new Error('Expiration Date must be 4 digits (YYMM)');
      const mm = Number(cleanExp.slice(2, 4));
      if (mm < 1 || mm > 12) throw new Error('Month (MM) must be 01–12');
      const cleanSc = serviceCode.replace(/\D/g, '');
      if (!/^\d{3}$/.test(cleanSc)) throw new Error('Service Code must be 3 numeric digits');
      const cleanAtc = cleanHex(atcOverride ?? atc);
      if (!/^[0-9A-F]{4}$/.test(cleanAtc)) throw new Error('ATC must be 4 hex digits (e.g. 0000)');
      const cleanMdk = cleanHex(mdk);
      if (!/^[0-9A-F]{32}$/.test(cleanMdk)) throw new Error('MDK must be 32 hex digits (16 bytes)');

      // EMV Option A UDK derivation (PSN = 00)
      const panWithPsn = `${cleanPan}00`;
      const y = panWithPsn.length >= 16 ? panWithPsn.slice(-16) : panWithPsn.padStart(16, '0');
      const udkLeft = tdesEncryptEcb(y, cleanMdk);
      const udkRight = tdesEncryptEcb(xorHex(y, 'FFFFFFFFFFFFFFFF'), cleanMdk);
      const udkHex = adjustOddParity(`${udkLeft}${udkRight}`);
      const keyA = udkHex.substring(0, 16);
      const keyB = udkHex.substring(16, 32);

      const combined = `${cleanPan}${cleanExp}${cleanSc}${cleanAtc}`;
      const padded32 = combined.length >= 32 ? combined.slice(0, 32) : combined.padEnd(32, '0');
      const block1 = padded32.substring(0, 16);
      const block2 = padded32.substring(16, 32);

      const t1 = desEncryptEcb(block1, keyA);
      const t2 = desEncryptEcb(xorHex(t1, block2), keyA);
      const t3 = desDecryptEcb(t2, keyB);
      const t4 = desEncryptEcb(t3, keyA);

      const decimalized = visaDecimalize(t4);
      const dcvv = decimalized.substring(0, 3);
      const udkKcv = calculateKeyKcv(udkHex, 'TDES').kcv6;

      setRes({ dcvv, udkHex, udkKcv, block1, block2, t4, decimalized });
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <ScreenScroll>
      <ScreenCard>
        <SectionTitle
          title="dCVV calculator"
          subtitle="Visa Dynamic CVV (VCPS) with EMV UDK & ATC"
        />
        <MonoInput
          label="PAN (13–19 digits)"
          value={pan}
          onChangeText={(v) => setPan(v.replace(/\D/g, '').slice(0, 19))}
          keyboardType="number-pad"
          placeholder="4532015112830366"
        />
        <MonoInput
          label="Expiration Date (YYMM)"
          value={expiry}
          onChangeText={(v) => setExpiry(v.replace(/\D/g, '').slice(0, 4))}
          keyboardType="number-pad"
          placeholder="2912"
        />
        <MonoInput
          label="Service Code (3 digits)"
          value={serviceCode}
          onChangeText={(v) => setServiceCode(v.replace(/\D/g, '').slice(0, 3))}
          keyboardType="number-pad"
          placeholder="201"
        />
        <MonoInput
          label="ATC (4 hex digits)"
          value={atc}
          onChangeText={(v) => setAtc(v.replace(/[^0-9a-fA-F]/g, '').toUpperCase().slice(0, 4))}
          placeholder="0000"
        />
        <MonoInput
          label="MDK (32 hex digits / 16 bytes)"
          badge={mdkKcv}
          value={mdk}
          onChangeText={(v) => setMdk(v.replace(/[^0-9a-fA-F]/g, '').toUpperCase().slice(0, 32))}
          placeholder="0123456789ABCDEFFEDCBA9876543210"
        />

        <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
          <ActionButton label="Calculate" onPress={() => compute()} style={{ flex: 2 }} />
          <ActionButton
            label="ATC +1"
            variant="secondary"
            style={{ flex: 1 }}
            onPress={() => {
              const cur = /^[0-9A-F]{1,4}$/.test(cleanHex(atc)) ? parseInt(cleanHex(atc), 16) : 0;
              const next = ((cur + 1) & 0xffff).toString(16).toUpperCase().padStart(4, '0');
              setAtc(next);
              if (res) compute(next);
            }}
          />
          <ActionButton
            label="Gen MDK"
            variant="secondary"
            style={{ flex: 1 }}
            onPress={() => setMdk(generateRandomHex(16, true))}
          />
        </View>
      </ScreenCard>

      {error ? <ErrorBanner message={error} /> : null}

      {res && (
        <ScreenCard>
          <SectionTitle title="Calculated dCVV" />
          <CopyResultBox label="dCVV (3 digits)" value={res.dcvv} accent />
          <View style={{ height: 8 }} />
          <KeyValueRow k={`Derived UDK (KCV ${res.udkKcv})`} v={res.udkHex} highlight />
          <KeyValueRow k="Block 1" v={res.block1} />
          <KeyValueRow k="Block 2" v={res.block2} />
          <KeyValueRow k="3DES Output (T4)" v={res.t4} />
          <KeyValueRow k="Decimalized" v={res.decimalized} />
        </ScreenCard>
      )}
    </ScreenScroll>
  );
};

/* ============================================================================
 * 4. SPA AAV (CVC2) CALCULATOR SCREEN (Mastercard UCAF)
 * ============================================================================ */
const SPA_MODES = [
  { id: '86', label: "Attempted (x'86')" },
  { id: '8C', label: "Authenticated (x'8C')" },
  { id: '85', label: "Legacy (x'85')" },
  { id: '6A', label: "SPA2 Auth (x'6A')" },
  { id: '6B', label: "SPA2 Attempt (x'6B')" },
];

const SPA_METHODS = [
  { id: '0', label: '0 - No Auth' },
  { id: '1', label: '1 - Static PIN' },
  { id: '2', label: '2 - OTP' },
  { id: '3', label: '3 - Token' },
  { id: '4', label: '4 - EMV CAP' },
  { id: '5', label: '5 - Biometric' },
  { id: '6', label: '6 - OOB Push' },
  { id: '7', label: '7 - RBA' },
  { id: '8', label: '8 - FIDO' },
  { id: '9', label: '9 - Delegated' },
];

export const SpaAavCalculatorScreen = () => {
  const { colors } = useAppTheme();
  const [merchantName, setMerchantName] = useState('PAYMENT WORKBENCH STORE');
  const [pan, setPan] = useState('5413330089600012');
  const [mode, setMode] = useState('86');
  const [acsId, setAcsId] = useState('8');
  const [authMethod, setAuthMethod] = useState('0');
  const [seq, setSeq] = useState('00000000');
  const [keyId, setKeyId] = useState('0');
  const [keyHex, setKeyHex] = useState('0123456789ABCDEFFEDCBA9876543210');
  const [error, setError] = useState('');
  const [res, setRes] = useState<{
    aavBase64: string;
    aavHex: string;
    merchantHash8: string;
    macFull: string;
    cvc2: string;
  } | null>(null);

  const keyKcv = useMemo(() => {
    const k = cleanHex(keyHex);
    if (!/^[0-9A-F]{32}$/.test(k)) return undefined;
    try {
      return `KCV ${calculateKeyKcv(k, 'TDES').kcv6}`;
    } catch {
      return undefined;
    }
  }, [keyHex]);

  const handleCalculate = () => {
    setError('');
    setRes(null);
    try {
      if (merchantName.length > 40) throw new Error('Merchant Name max 40 ASCII chars');
      if (/[^\x20-\x7E]/.test(merchantName)) throw new Error('Merchant Name must be printable ASCII');
      const cleanPan = pan.replace(/\D/g, '');
      if (cleanPan.length < 13 || cleanPan.length > 19) throw new Error('PAN must be 13–19 digits');
      const cleanAcs = cleanHex(acsId);
      if (!/^[0-9A-F]{1,2}$/.test(cleanAcs)) throw new Error('ACS ID must be 1–2 hex digits');
      const cleanSeq = cleanHex(seq);
      if (!/^[0-9A-F]{8}$/.test(cleanSeq)) throw new Error('Sequence Number must be 8 hex digits');
      const cleanKeyId = cleanHex(keyId);
      if (!/^[0-9A-F]{1}$/.test(cleanKeyId)) throw new Error('Key Identifier must be 1 hex digit (0–F)');
      const cleanKey = cleanHex(keyHex);
      if (!/^[0-9A-F]{32}$/.test(cleanKey)) throw new Error('Key must be 32 hex digits (16 bytes)');

      const controlByte = mode.padStart(2, '0');
      const sha1 = CryptoJS.SHA1(CryptoJS.enc.Latin1.parse(merchantName))
        .toString(CryptoJS.enc.Hex)
        .toUpperCase();
      const merchantHash8 = merchantName.length > 0 ? sha1.substring(0, 16) : '0000000000000000';
      const acsByte = cleanAcs.padStart(2, '0');
      const authKeyByte = `${authMethod}${cleanKeyId}`;
      const header15 = `${controlByte}${merchantHash8}${acsByte}${authKeyByte}${cleanSeq}`;

      const kA = cleanKey.substring(0, 16);
      const kB = cleanKey.substring(16, 32);
      const pan16 = cleanPan.length >= 16 ? cleanPan.slice(-16) : cleanPan.padStart(16, '0');
      const block1 = pan16;
      const block2 = header15.substring(0, 16);
      const block3 = `${header15.substring(16, 30)}00`;

      const h1 = desEncryptEcb(block1, kA);
      const h2 = desEncryptEcb(xorHex(h1, block2), kA);
      const h3 = desEncryptEcb(xorHex(h2, block3), kA);
      const macFull = desEncryptEcb(desDecryptEcb(h3, kB), kA);
      const mac5 = macFull.substring(0, 10);
      const cvc2 = visaDecimalize(macFull).substring(0, 3);

      const aavHex = `${header15}${mac5}`;
      const aavBase64 = bytesToBase64(hexToBytes(aavHex));
      setRes({ aavBase64, aavHex, merchantHash8, macFull, cvc2 });
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <ScreenScroll>
      <ScreenCard>
        <SectionTitle
          title="SPA AAV (CVC2) calculator"
          subtitle="Mastercard SecureCode / Identity Check UCAF token"
        />
        <MonoInput
          label={`Merchant Name (${merchantName.length}/40 ASCII)`}
          value={merchantName}
          onChangeText={(v) => setMerchantName(v.slice(0, 40))}
          autoCapitalize="none"
          placeholder="max 40 ASCII characters"
        />
        <MonoInput
          label="PAN (16 digits)"
          value={pan}
          onChangeText={(v) => setPan(v.replace(/\D/g, '').slice(0, 19))}
          keyboardType="number-pad"
          placeholder="5413330089600012"
        />

        <Text style={{ fontFamily: FONT.semibold, fontSize: 12, marginBottom: 4, color: colors.textSecondary }}>Mode</Text>
        <PillTabs items={SPA_MODES} active={mode} onChange={setMode} />
        <View style={{ height: 8 }} />

        <MonoInput
          label="ACS ID"
          value={acsId}
          onChangeText={(v) => setAcsId(v.replace(/[^0-9a-fA-F]/g, '').toUpperCase().slice(0, 2))}
          placeholder="8"
        />

        <Text style={{ fontFamily: FONT.semibold, fontSize: 12, marginBottom: 4, color: colors.textSecondary }}>
          Authentication Method
        </Text>
        <PillTabs items={SPA_METHODS} active={authMethod} onChange={setAuthMethod} />
        <View style={{ height: 8 }} />

        <MonoInput
          label="Sequence Number (8 hex digits)"
          value={seq}
          onChangeText={(v) => setSeq(v.replace(/[^0-9a-fA-F]/g, '').toUpperCase().slice(0, 8))}
          placeholder="00000000"
        />
        <MonoInput
          label="Key Identifier (0–F)"
          value={keyId}
          onChangeText={(v) => setKeyId(v.replace(/[^0-9a-fA-F]/g, '').toUpperCase().slice(0, 1))}
          placeholder="0"
        />
        <MonoInput
          label="Key (32 hex digits / 16 bytes)"
          badge={keyKcv}
          value={keyHex}
          onChangeText={(v) => setKeyHex(v.replace(/[^0-9a-fA-F]/g, '').toUpperCase().slice(0, 32))}
          placeholder="0123456789ABCDEFFEDCBA9876543210"
        />

        <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
          <ActionButton label="Calculate" onPress={handleCalculate} style={{ flex: 2 }} />
          <ActionButton
            label="Seq +1"
            variant="secondary"
            style={{ flex: 1 }}
            onPress={() => {
              const cur = /^[0-9A-F]{1,8}$/.test(cleanHex(seq)) ? BigInt(`0x${cleanHex(seq)}`) : 0n;
              setSeq(((cur + 1n) & 0xffffffffn).toString(16).toUpperCase().padStart(8, '0'));
            }}
          />
          <ActionButton
            label="Gen Key"
            variant="secondary"
            style={{ flex: 1 }}
            onPress={() => setKeyHex(generateRandomHex(16, true))}
          />
        </View>
      </ScreenCard>

      {error ? <ErrorBanner message={error} /> : null}

      {res && (
        <ScreenCard>
          <SectionTitle title="Generated SPA AAV (20 bytes)" />
          <CopyResultBox label="AAV (Base64 · 28 chars)" value={res.aavBase64} accent />
          <CopyResultBox label="AAV Hex (40 chars)" value={res.aavHex} />
          <View style={{ height: 8 }} />
          <KeyValueRow k="Merchant Hash (8B)" v={res.merchantHash8} />
          <KeyValueRow k="Full 8-Byte MAC" v={res.macFull} />
          <KeyValueRow k="CVC2 Decimalized" v={res.cvc2} highlight />
        </ScreenCard>
      )}
    </ScreenScroll>
  );
};
