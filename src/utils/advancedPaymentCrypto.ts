import CryptoJS from 'crypto-js';
import {
  aesCmac,
  aesDecryptCbc,
  aesDecryptEcb,
  aesEncryptCbc,
  aesEncryptEcb,
  bytesToHex,
  calculateKeyKcv,
  cleanHex,
  crc16CcittFalse,
  generateRandomHex,
  hexToBytes,
  isValidHex,
  tdesDecryptCbc,
  tdesDecryptEcb,
  tdesEncryptCbc,
  tdesEncryptEcb,
  xorHex,
} from './paymentCrypto';

/* ============================================================================
 * 1. ISO 9564-1 PIN BLOCK ENGINE (FORMATS 0, 1, 3, AND FORMAT 4 AES)
 * ============================================================================ */

export type IsoPinBlockFormat = '0' | '1' | '3' | '4';

export interface IsoPinBlockEncodeResult {
  format: IsoPinBlockFormat;
  algorithm: '3DES' | 'AES';
  pinField: string;
  panField?: string;
  clearBlock: string;
  encryptedBlock: string;
  keyKcv: string;
  steps: string[];
}

export interface IsoPinBlockDecodeResult {
  format: IsoPinBlockFormat;
  pin: string;
  pinLength: number;
  clearPinField: string;
  panField?: string;
  valid: boolean;
}

function randomHexNibbles(count: number, minVal = 0, maxVal = 15): string {
  const range = maxVal - minVal + 1;
  const bytes = new Uint8Array(count);
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < count; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes)
    .map((b) => (minVal + (b % range)).toString(16).toUpperCase())
    .join('');
}

function buildPanFieldFormat0Or3(pan: string): string {
  const digits = pan.replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) {
    throw new Error('PAN must be 13–19 digits');
  }
  const right12 = digits.slice(0, -1).slice(-12).padStart(12, '0');
  return '0000' + right12;
}

function buildPanFieldFormat4(pan: string): string {
  const digits = pan.replace(/\D/g, '');
  if (digits.length < 12 || digits.length > 19) {
    throw new Error('PAN must be 12–19 digits for ISO Format 4');
  }
  const m = Math.max(0, digits.length - 12);
  const mHex = m.toString(16).toUpperCase();
  const body = mHex + digits;
  return body.padEnd(32, '0').substring(0, 32);
}

export function encodeIsoPinBlock(params: {
  format: IsoPinBlockFormat;
  pin: string;
  pan?: string;
  keyHex: string;
}): IsoPinBlockEncodeResult {
  const pin = params.pin.trim();
  if (!/^\d{4,12}$/.test(pin)) {
    throw new Error('PIN must be 4–12 numeric digits');
  }
  const key = cleanHex(params.keyHex);
  const lenHex = pin.length.toString(16).toUpperCase();

  if (params.format === '4') {
    if (![32, 48, 64].includes(key.length) || !isValidHex(key)) {
      throw new Error('ISO Format 4 requires a 128/192/256-bit AES key (32, 48, or 64 hex chars)');
    }
    const panField = buildPanFieldFormat4(params.pan || '');
    const fixedFill = 'A'.repeat(14 - pin.length);
    const randomPad = randomHexNibbles(16, 0, 15);
    const pinField = '4' + lenHex + pin + fixedFill + randomPad; // 32 hex = 16 bytes
    const intermediateA = aesEncryptEcb(pinField, key);
    const intermediateB = xorHex(intermediateA, panField);
    const encryptedBlock = aesEncryptEcb(intermediateB, key);
    return {
      format: '4',
      algorithm: 'AES',
      pinField,
      panField,
      clearBlock: intermediateB,
      encryptedBlock,
      keyKcv: calculateKeyKcv(key, 'AES').kcv6,
      steps: [
        `1. PIN Field (16B): 4 || ${lenHex} || PIN || 'A' fill || 8B random = ${pinField}`,
        `2. PAN Field (16B): M || PAN || '0' pad = ${panField}`,
        `3. Block A = AES_ENC(PIN Field, PEK) = ${intermediateA}`,
        `4. Block B = Block A XOR PAN Field = ${intermediateB}`,
        `5. Encrypted Format 4 PIN Block = AES_ENC(Block B, PEK) = ${encryptedBlock}`,
      ],
    };
  }

  // Formats 0, 1, 3 (8-byte 3DES blocks)
  if (![16, 32, 48].includes(key.length) || !isValidHex(key)) {
    throw new Error('3DES PIN encryption key must be 16, 32, or 48 hex chars');
  }

  if (params.format === '1') {
    const randFill = randomHexNibbles(14 - pin.length, 0, 15);
    const pinField = '1' + lenHex + pin + randFill;
    const encryptedBlock = tdesEncryptEcb(pinField, key);
    return {
      format: '1',
      algorithm: '3DES',
      pinField,
      clearBlock: pinField,
      encryptedBlock,
      keyKcv: calculateKeyKcv(key, 'TDES').kcv6,
      steps: [
        `1. PIN Field (8B, no PAN): 1 || ${lenHex} || PIN || random nibbles = ${pinField}`,
        `2. Encrypted Format 1 PIN Block = 3DES_ENC(PIN Field, PEK) = ${encryptedBlock}`,
      ],
    };
  }

  const panField = buildPanFieldFormat0Or3(params.pan || '');
  const fill =
    params.format === '0'
      ? 'F'.repeat(14 - pin.length)
      : randomHexNibbles(14 - pin.length, 10, 15); // A–F random fill for Format 3
  const pinField = params.format + lenHex + pin + fill;
  const clearBlock = xorHex(pinField, panField);
  const encryptedBlock = tdesEncryptEcb(clearBlock, key);

  return {
    format: params.format,
    algorithm: '3DES',
    pinField,
    panField,
    clearBlock,
    encryptedBlock,
    keyKcv: calculateKeyKcv(key, 'TDES').kcv6,
    steps: [
      `1. PIN Field (8B): ${params.format} || ${lenHex} || PIN || ${params.format === '0' ? 'F-pad' : 'random A–F'} = ${pinField}`,
      `2. PAN Field (8B): 0000 || rightmost 12 PAN digits (excl. Luhn) = ${panField}`,
      `3. Clear Block = PIN Field XOR PAN Field = ${clearBlock}`,
      `4. Encrypted Format ${params.format} PIN Block = 3DES_ENC(Clear Block, PEK) = ${encryptedBlock}`,
    ],
  };
}

export function decodeIsoPinBlock(params: {
  format: IsoPinBlockFormat;
  encryptedBlockHex: string;
  pan?: string;
  keyHex: string;
}): IsoPinBlockDecodeResult {
  const cipher = cleanHex(params.encryptedBlockHex);
  const key = cleanHex(params.keyHex);

  if (params.format === '4') {
    if (cipher.length !== 32) throw new Error('ISO Format 4 encrypted block must be 32 hex chars (16 bytes)');
    const panField = buildPanFieldFormat4(params.pan || '');
    const intermediateB = aesDecryptEcb(cipher, key);
    const intermediateA = xorHex(intermediateB, panField);
    const pinField = aesDecryptEcb(intermediateA, key);
    const control = pinField[0];
    const pinLen = parseInt(pinField[1], 16);
    const pin = pinField.substring(2, 2 + pinLen);
    const valid = control === '4' && pinLen >= 4 && pinLen <= 12 && /^\d+$/.test(pin);
    return { format: '4', pin, pinLength: pinLen, clearPinField: pinField, panField, valid };
  }

  if (cipher.length !== 16) throw new Error('3DES encrypted PIN block must be 16 hex chars (8 bytes)');
  const decrypted = tdesDecryptEcb(cipher, key);
  const panField = params.format === '1' ? undefined : buildPanFieldFormat0Or3(params.pan || '');
  const pinField = panField ? xorHex(decrypted, panField) : decrypted;
  const control = pinField[0];
  const pinLen = parseInt(pinField[1], 16);
  const pin = pinField.substring(2, 2 + pinLen);
  const valid = control === params.format && pinLen >= 4 && pinLen <= 12 && /^\d+$/.test(pin);
  return { format: params.format, pin, pinLength: pinLen, clearPinField: pinField, panField, valid };
}

/* ============================================================================
 * 2. EMVCo / BANGLAQR PAYLOAD GENERATOR
 * ============================================================================ */

export interface EmvQrBuildInput {
  initiationMethod: '11' | '12'; // 11 = Static, 12 = Dynamic
  gui: string; // e.g. bd.gov.bb.banglaqr or A000000677010111
  merchantId: string;
  merchantAccountTag?: string; // 26..51, default 26
  mcc: string; // 4 digits e.g. 5411
  currency: string; // 3 digits ISO 4217 e.g. 050 (BDT) or 840 (USD)
  amount?: string;
  countryCode: string; // 2 chars e.g. BD
  merchantName: string;
  merchantCity: string;
  billNumber?: string;
  referenceLabel?: string;
  terminalLabel?: string;
}

function qrTlv(tag: string, value: string): string {
  if (!value) return '';
  const len = value.length.toString().padStart(2, '0');
  return `${tag}${len}${value}`;
}

export function buildEmvQrPayload(input: EmvQrBuildInput): {
  payload: string;
  crc: string;
  length: number;
  tags: { tag: string; name: string; value: string }[];
} {
  const maiTag = input.merchantAccountTag || '26';
  const maiValue = qrTlv('00', input.gui.trim()) + qrTlv('01', input.merchantId.trim());
  const addData =
    qrTlv('01', (input.billNumber || '').trim()) +
    qrTlv('05', (input.referenceLabel || '').trim()) +
    qrTlv('07', (input.terminalLabel || '').trim());

  const parts: { tag: string; name: string; value: string }[] = [
    { tag: '00', name: 'Payload Format Indicator', value: '01' },
    { tag: '01', name: 'Point of Initiation', value: input.initiationMethod },
    { tag: maiTag, name: 'Merchant Account Info', value: maiValue },
    { tag: '52', name: 'Merchant Category Code', value: input.mcc.trim() || '5411' },
    { tag: '53', name: 'Transaction Currency', value: input.currency.trim() || '050' },
  ];

  if (input.amount && input.amount.trim()) {
    parts.push({ tag: '54', name: 'Transaction Amount', value: input.amount.trim() });
  }

  parts.push(
    { tag: '58', name: 'Country Code', value: (input.countryCode || 'BD').trim().toUpperCase().slice(0, 2) },
    { tag: '59', name: 'Merchant Name', value: (input.merchantName || 'PAYMENT TOOLS').trim().slice(0, 25) },
    { tag: '60', name: 'Merchant City', value: (input.merchantCity || 'DHAKA').trim().slice(0, 15) }
  );

  if (addData) {
    parts.push({ tag: '62', name: 'Additional Data Field', value: addData });
  }

  const bodyWithoutCrc = parts.map((p) => qrTlv(p.tag, p.value)).join('') + '6304';
  const crc = crc16CcittFalse(bodyWithoutCrc);
  const payload = bodyWithoutCrc + crc;
  parts.push({ tag: '63', name: 'CRC-16/CCITT-FALSE', value: crc });

  return { payload, crc, length: payload.length, tags: parts };
}

/* ============================================================================
 * 3. PAN / BIN INSPECTOR & LUHN TOOLKIT
 * ============================================================================ */

export interface PanBinInspection {
  rawDigits: string;
  length: number;
  isValidLength: boolean;
  luhnValid: boolean;
  expectedCheckDigit: number;
  suggestedValidPan: string;
  bin6: string;
  bin8: string;
  scheme: string;
  schemeCategory: string;
  issuerHint: string;
  maskedPci: string;
  maskedLast4: string;
  formattedPan: string;
  sha256Hash: string;
  panBlockFormat0: string;
}

export function computeLuhnCheckDigit(partialDigits: string): number {
  const digits = partialDigits.replace(/\D/g, '');
  let sum = 0;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = parseInt(digits[i], 10);
    if ((digits.length - 1 - i) % 2 === 0) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return (10 - (sum % 10)) % 10;
}

export function isLuhnValid(digits: string): boolean {
  const c = digits.replace(/\D/g, '');
  if (c.length < 2) return false;
  return computeLuhnCheckDigit(c.slice(0, -1)) === parseInt(c[c.length - 1], 10);
}

export function detectCardScheme(digits: string): {
  scheme: string;
  category: string;
  issuerHint: string;
} {
  if (/^4/.test(digits)) {
    return { scheme: 'Visa', category: 'International Credit / Debit', issuerHint: 'Visa (ISO/IEC 7812 Major Industry 4)' };
  }
  if (/^(5[1-5]|222[1-9]|22[3-9]\d|2[3-6]\d{2}|27[01]\d|2720)/.test(digits)) {
    return { scheme: 'Mastercard', category: 'International Credit / Debit', issuerHint: 'Mastercard (51–55 & 2-series 2221–2720)' };
  }
  if (/^3[47]/.test(digits)) {
    return { scheme: 'American Express', category: 'International Charge / Credit (15 digits)', issuerHint: 'Amex (34 / 37 prefix, 4-digit CID)' };
  }
  if (/^50/.test(digits)) {
    return { scheme: 'TakaPay / Domestic NPSB', category: 'Bangladesh Domestic Debit Scheme', issuerHint: 'Bangladesh Bank NPSB TakaPay / Maestro range (50xxxx)' };
  }
  if (/^62/.test(digits)) {
    return { scheme: 'UnionPay', category: 'International / APAC Scheme', issuerHint: 'China UnionPay (62xxxx)' };
  }
  if (/^35(2[89]|[3-8]\d)/.test(digits)) {
    return { scheme: 'JCB', category: 'International Credit / Debit', issuerHint: 'JCB Co., Ltd. (3528–3589)' };
  }
  if (/^(6011|64[4-9]|65)/.test(digits)) {
    return { scheme: 'Discover', category: 'International Credit / Debit', issuerHint: 'Discover Network (6011 / 644–649 / 65)' };
  }
  if (/^(60|6521|6522|81|82)/.test(digits)) {
    return { scheme: 'RuPay / Domestic', category: 'Regional Debit / Credit', issuerHint: 'NPCI RuPay / Regional BIN range' };
  }
  return { scheme: 'Unknown / Private Label', category: 'Custom / Proprietary BIN', issuerHint: 'Unassigned or closed-loop private label BIN' };
}

export function inspectPanOrBin(input: string): PanBinInspection {
  const rawDigits = input.replace(/\D/g, '');
  if (rawDigits.length < 6) {
    throw new Error('Enter at least 6 digits (BIN) or a full 13–19 digit PAN');
  }
  const { scheme, category, issuerHint } = detectCardScheme(rawDigits);
  const bin6 = rawDigits.slice(0, 6);
  const bin8 = rawDigits.slice(0, Math.min(8, rawDigits.length));
  const isValidLength = rawDigits.length >= 13 && rawDigits.length <= 19;
  const luhnValid = isValidLength && isLuhnValid(rawDigits);
  const expectedCheckDigit = computeLuhnCheckDigit(
    isValidLength ? rawDigits.slice(0, -1) : rawDigits.padEnd(15, '0')
  );
  const suggestedValidPan = isValidLength
    ? rawDigits.slice(0, -1) + expectedCheckDigit
    : rawDigits.padEnd(15, '0') + expectedCheckDigit;

  const maskedPci =
    rawDigits.length >= 10
      ? rawDigits.slice(0, 6) + '*'.repeat(Math.max(0, rawDigits.length - 10)) + rawDigits.slice(-4)
      : rawDigits;
  const maskedLast4 =
    rawDigits.length >= 4
      ? '**** **** **** ' + rawDigits.slice(-4)
      : rawDigits;
  const formattedPan = rawDigits.replace(/(.{4})/g, '$1 ').trim();
  const sha256Hash = CryptoJS.SHA256(rawDigits).toString(CryptoJS.enc.Hex).toUpperCase();
  const panBlockFormat0 =
    rawDigits.length >= 13
      ? '0000' + rawDigits.slice(0, -1).slice(-12).padStart(12, '0')
      : '—';

  return {
    rawDigits,
    length: rawDigits.length,
    isValidLength,
    luhnValid,
    expectedCheckDigit,
    suggestedValidPan,
    bin6,
    bin8,
    scheme,
    schemeCategory: category,
    issuerHint,
    maskedPci,
    maskedLast4,
    formattedPan,
    sha256Hash,
    panBlockFormat0,
  };
}

/* ============================================================================
 * 4. ANSI X9.24-3:2017 AES DUKPT + VISUAL KSN BIT DECODER
 * ============================================================================ */

export interface KsnVisualBreakdown {
  standard: '3DES-10B' | 'AES-12B';
  paddedKsn: string;
  keySetId: string;
  deviceId: string;
  initialKeyId: string;
  counter: number;
  counterHex: string;
  counterBits: string;
  maxCounter: number;
  remainingPercent: number;
  activeBitCount: number;
}

export function decodeKsnBits(ksnInput: string, standard: '3DES-10B' | 'AES-12B' = '3DES-10B'): KsnVisualBreakdown {
  const raw = cleanHex(ksnInput);
  if (!raw || !/^[0-9A-F]+$/.test(raw)) {
    throw new Error('KSN must be valid hexadecimal');
  }
  if (standard === 'AES-12B') {
    const padded = raw.padStart(24, '0').slice(-24);
    const ikid = padded.slice(0, 16); // 8 bytes Initial Key ID (BDK ID + Derivation ID)
    const counterHex = padded.slice(16, 24); // 4 bytes = 32-bit transaction counter
    const counter = parseInt(counterHex, 16) >>> 0;
    const counterBits = counter.toString(2).padStart(32, '0');
    const activeBitCount = (counterBits.match(/1/g) || []).length;
    const maxCounter = 0xffffffff;
    return {
      standard: 'AES-12B',
      paddedKsn: padded,
      keySetId: padded.slice(0, 8),
      deviceId: padded.slice(8, 16),
      initialKeyId: ikid,
      counter,
      counterHex,
      counterBits,
      maxCounter,
      remainingPercent: Math.max(0, Number((((maxCounter - counter) / maxCounter) * 100).toFixed(2))),
      activeBitCount,
    };
  }

  const padded = raw.padStart(20, 'F').slice(-20);
  const ksnBig = BigInt('0x' + padded);
  const counter = Number(ksnBig & BigInt(0x1fffff));
  const counterHex = counter.toString(16).toUpperCase().padStart(6, '0');
  const counterBits = counter.toString(2).padStart(21, '0');
  const activeBitCount = (counterBits.match(/1/g) || []).length;
  const maxCounter = 0x1fffff;
  return {
    standard: '3DES-10B',
    paddedKsn: padded,
    keySetId: padded.slice(0, 10),
    deviceId: padded.slice(10, 15),
    initialKeyId: (ksnBig & ~BigInt(0x1fffff)).toString(16).toUpperCase().padStart(20, '0'),
    counter,
    counterHex,
    counterBits,
    maxCounter,
    remainingPercent: Math.max(0, Number((((maxCounter - counter) / maxCounter) * 100).toFixed(2))),
    activeBitCount,
  };
}

export interface DukptAesResult {
  keyLengthBits: 128 | 192 | 256;
  ksnBreakdown: KsnVisualBreakdown;
  initialKey: string;
  initialKeyKcv: string;
  intermediateKey: string;
  intermediateKeyKcv: string;
  pinKey: string;
  pinKeyKcv: string;
  macGenKey: string;
  macGenKeyKcv: string;
  macVerifyKey: string;
  macVerifyKeyKcv: string;
  dataEncryptKey: string;
  dataEncryptKeyKcv: string;
  dataDecryptKey: string;
  dataDecryptKeyKcv: string;
}

const AES_DUKPT_ALGO_ID: Record<128 | 192 | 256, string> = {
  128: '0002',
  192: '0003',
  256: '0004',
};

function aesDukptDeriveKey(
  derivationKeyHex: string,
  keyUsageHex: string,
  keyBits: 128 | 192 | 256,
  ikidHex: string,
  counterHex8: string
): string {
  const algoId = AES_DUKPT_ALGO_ID[keyBits];
  const lengthHex = keyBits.toString(16).toUpperCase().padStart(4, '0');
  const blocksNeeded = Math.ceil(keyBits / 128);
  let derived = '';
  for (let i = 1; i <= blocksNeeded; i++) {
    const version = '01';
    const blockCounter = i.toString(16).toUpperCase().padStart(2, '0');
    // 16-byte derivation data: Version(1) || BlockCounter(1) || Usage(2) || Algo(2) || Length(2) || IKID(4..8) / Counter(4)
    const right8 =
      keyUsageHex === '8001'
        ? ikidHex.slice(0, 16)
        : ikidHex.slice(8, 16) + counterHex8;
    const derivationData = version + blockCounter + keyUsageHex + algoId + lengthHex + right8;
    derived += aesEncryptEcb(derivationData, derivationKeyHex);
  }
  return derived.slice(0, keyBits / 4);
}

export function deriveDukptAes(params: {
  bdk?: string;
  initialKey?: string;
  ksn: string;
}): DukptAesResult {
  const ksnBreakdown = decodeKsnBits(params.ksn, 'AES-12B');
  const bdkClean = cleanHex(params.bdk || '');
  const ikClean = cleanHex(params.initialKey || '');

  const sourceKey = ikClean || bdkClean;
  if (![32, 48, 64].includes(sourceKey.length) || !isValidHex(sourceKey)) {
    throw new Error('AES BDK or Initial Key must be 32 (AES-128), 48 (AES-192), or 64 (AES-256) hex chars');
  }
  const keyBits = (sourceKey.length * 4) as 128 | 192 | 256;

  const initialKey = ikClean
    ? ikClean
    : aesDukptDeriveKey(bdkClean, '8001', keyBits, ksnBreakdown.initialKeyId, '00000000');

  let curKey = initialKey;
  let runningCounter = 0;
  for (let bit = 31; bit >= 0; bit--) {
    const mask = (1 << bit) >>> 0;
    if ((ksnBreakdown.counter & mask) !== 0) {
      runningCounter = (runningCounter | mask) >>> 0;
      const cHex = runningCounter.toString(16).toUpperCase().padStart(8, '0');
      curKey = aesDukptDeriveKey(curKey, '8000', keyBits, ksnBreakdown.initialKeyId, cHex);
    }
  }

  const finalCounterHex = ksnBreakdown.counterHex;
  const pinKey = aesDukptDeriveKey(curKey, '1000', keyBits, ksnBreakdown.initialKeyId, finalCounterHex);
  const macGenKey = aesDukptDeriveKey(curKey, '2000', keyBits, ksnBreakdown.initialKeyId, finalCounterHex);
  const macVerifyKey = aesDukptDeriveKey(curKey, '2001', keyBits, ksnBreakdown.initialKeyId, finalCounterHex);
  const dataEncryptKey = aesDukptDeriveKey(curKey, '3000', keyBits, ksnBreakdown.initialKeyId, finalCounterHex);
  const dataDecryptKey = aesDukptDeriveKey(curKey, '3001', keyBits, ksnBreakdown.initialKeyId, finalCounterHex);

  return {
    keyLengthBits: keyBits,
    ksnBreakdown,
    initialKey,
    initialKeyKcv: calculateKeyKcv(initialKey, 'AES').kcv6,
    intermediateKey: curKey,
    intermediateKeyKcv: calculateKeyKcv(curKey, 'AES').kcv6,
    pinKey,
    pinKeyKcv: calculateKeyKcv(pinKey, 'AES').kcv6,
    macGenKey,
    macGenKeyKcv: calculateKeyKcv(macGenKey, 'AES').kcv6,
    macVerifyKey,
    macVerifyKeyKcv: calculateKeyKcv(macVerifyKey, 'AES').kcv6,
    dataEncryptKey,
    dataEncryptKeyKcv: calculateKeyKcv(dataEncryptKey, 'AES').kcv6,
    dataDecryptKey,
    dataDecryptKeyKcv: calculateKeyKcv(dataDecryptKey, 'AES').kcv6,
  };
}

/* ============================================================================
 * 5. TR-31 KEY BLOCK BUILDER & VERIFIER (VERSIONS B & D)
 * ============================================================================ */

function tdesCmacSubkeyShift(block: Uint8Array): Uint8Array {
  const out = new Uint8Array(8);
  let carry = 0;
  for (let i = 7; i >= 0; i--) {
    out[i] = ((block[i] << 1) | carry) & 0xff;
    carry = (block[i] & 0x80) !== 0 ? 1 : 0;
  }
  if ((block[0] & 0x80) !== 0) {
    out[7] ^= 0x1b;
  }
  return out;
}

export function tdesCmac(messageHex: string, keyHex: string): string {
  const msg = cleanHex(messageHex);
  const L = hexToBytes(tdesEncryptEcb('0000000000000000', keyHex));
  const K1 = tdesCmacSubkeyShift(L);
  const K2 = tdesCmacSubkeyShift(K1);

  const msgBytes = msg.length === 0 ? new Uint8Array(0) : hexToBytes(msg);
  const n = Math.max(1, Math.ceil(msgBytes.length / 8));
  const complete = msgBytes.length > 0 && msgBytes.length % 8 === 0;

  const lastBlock = new Uint8Array(8);
  const lastStart = (n - 1) * 8;
  const rem = msgBytes.length - lastStart;
  for (let i = 0; i < rem; i++) lastBlock[i] = msgBytes[lastStart + i];
  if (!complete) lastBlock[rem] = 0x80;

  const subkey = complete ? K1 : K2;
  for (let i = 0; i < 8; i++) lastBlock[i] ^= subkey[i];

  let X = '0000000000000000';
  for (let i = 0; i < n - 1; i++) {
    const bHex = bytesToHex(msgBytes.slice(i * 8, (i + 1) * 8));
    X = tdesEncryptEcb(xorHex(X, bHex), keyHex);
  }
  return tdesEncryptEcb(xorHex(X, bytesToHex(lastBlock)), keyHex);
}

function asciiToHexStr(ascii: string): string {
  return Array.from(ascii)
    .map((ch) => ch.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0'))
    .join('');
}

function deriveTr31Keys(kbpkHex: string, version: 'B' | 'D'): { kbek: string; kbac: string } {
  const kbpk = cleanHex(kbpkHex);
  if (version === 'D') {
    if (![32, 48, 64].includes(kbpk.length) || !isValidHex(kbpk)) {
      throw new Error('TR-31 Version D requires a 128/192/256-bit AES KBPK (32, 48, or 64 hex chars)');
    }
    const bits = kbpk.length * 4;
    const algoCode = bits === 128 ? '0002' : bits === 192 ? '0003' : '0004';
    const lenHex = bits.toString(16).toUpperCase().padStart(4, '0');
    const blocks = Math.ceil(bits / 128);
    let kbek = '';
    let kbac = '';
    for (let i = 1; i <= blocks; i++) {
      const ctr = i.toString(16).toUpperCase().padStart(2, '0');
      kbek += aesCmac(`${ctr}000000${algoCode}${lenHex}`, kbpk);
      kbac += aesCmac(`${ctr}000100${algoCode}${lenHex}`, kbpk);
    }
    return { kbek: kbek.slice(0, kbpk.length), kbac: kbac.slice(0, kbpk.length) };
  }

  // Version B (TDES)
  if (![32, 48].includes(kbpk.length) || !isValidHex(kbpk)) {
    throw new Error('TR-31 Version B requires a 2-key or 3-key TDES KBPK (32 or 48 hex chars)');
  }
  const bits = kbpk.length * 4;
  const algoCode = bits === 128 ? '0000' : '0001';
  const lenHex = bits.toString(16).toUpperCase().padStart(4, '0');
  const blocks = kbpk.length / 16;
  let kbek = '';
  let kbac = '';
  for (let i = 1; i <= blocks; i++) {
    const ctr = i.toString(16).toUpperCase().padStart(2, '0');
    kbek += tdesCmac(`${ctr}000000${algoCode}${lenHex}`, kbpk);
    kbac += tdesCmac(`${ctr}000100${algoCode}${lenHex}`, kbpk);
  }
  return { kbek: kbek.slice(0, kbpk.length), kbac: kbac.slice(0, kbpk.length) };
}

export interface Tr31BuildResult {
  keyBlock: string;
  header: string;
  encryptedData: string;
  mac: string;
  kbek: string;
  kbac: string;
  keyKcv: string;
}

export function buildTr31KeyBlock(params: {
  version: 'B' | 'D';
  kbpkHex: string;
  keyHex: string;
  keyUsage: string; // e.g. P0
  algorithm: string; // e.g. A or T
  modeOfUse: string; // e.g. E or B
  keyVersion?: string; // e.g. 00
  exportability?: string; // e.g. E
}): Tr31BuildResult {
  const key = cleanHex(params.keyHex);
  if (!isValidHex(key) || key.length < 16) {
    throw new Error('Plaintext key must be valid hex (at least 8 bytes)');
  }

  const { kbek, kbac } = deriveTr31Keys(params.kbpkHex, params.version);
  const blockSizeBytes = params.version === 'D' ? 16 : 8;
  const macBytes = params.version === 'D' ? 16 : 8;

  // Confidential payload = 2-byte key length in bits || key || random padding to blockSizeBytes
  const keyBitLenHex = (key.length * 4).toString(16).toUpperCase().padStart(4, '0');
  let clearPayload = keyBitLenHex + key;
  const remBytes = (clearPayload.length / 2) % blockSizeBytes;
  if (remBytes !== 0) {
    clearPayload += generateRandomHex(blockSizeBytes - remBytes);
  }

  const totalLen = 16 + clearPayload.length + macBytes * 2;
  const lenStr = totalLen.toString().padStart(4, '0');
  const header =
    params.version +
    lenStr +
    params.keyUsage.slice(0, 2).toUpperCase().padEnd(2, '0') +
    params.algorithm.slice(0, 1).toUpperCase() +
    params.modeOfUse.slice(0, 1).toUpperCase() +
    (params.keyVersion || '00').slice(0, 2).padStart(2, '0') +
    (params.exportability || 'E').slice(0, 1).toUpperCase() +
    '0000';

  const headerHex = asciiToHexStr(header);

  let mac: string;
  let encryptedData: string;
  if (params.version === 'D') {
    // Version D: MAC = AES-CMAC(KBAC, Header || ClearPayload); Enc = AES-CBC(KBEK, IV=MAC, ClearPayload)
    mac = aesCmac(headerHex + clearPayload, kbac);
    encryptedData = aesEncryptCbc(clearPayload, kbek, mac);
  } else {
    // Version B: MAC = TDES-CMAC(KBAC, Header || ClearPayload); Enc = TDES-CBC(KBEK, IV=MAC, ClearPayload)
    mac = tdesCmac(headerHex + clearPayload, kbac);
    encryptedData = tdesEncryptCbc(clearPayload, kbek, mac);
  }

  const keyAlgo = params.algorithm.toUpperCase() === 'A' ? 'AES' : 'TDES';
  return {
    keyBlock: header + encryptedData + mac,
    header,
    encryptedData,
    mac,
    kbek,
    kbac,
    keyKcv: calculateKeyKcv(key, keyAlgo).kcv6,
  };
}

export interface Tr31VerifyResult {
  version: 'B' | 'D';
  macValid: boolean;
  expectedMac: string;
  receivedMac: string;
  kbek: string;
  kbac: string;
  recoveredKey: string;
  keyLengthBits: number;
  recoveredKeyKcv: string;
}

export function verifyAndUnwrapTr31(keyBlockInput: string, kbpkHex: string): Tr31VerifyResult {
  const raw = keyBlockInput.replace(/\s+/g, '');
  if (raw.length < 48) throw new Error('Key block is too short');
  const version = raw[0] as 'B' | 'D';
  if (version !== 'B' && version !== 'D') {
    throw new Error('Cryptographic unwrap & MAC verify currently supports TR-31 Versions B (TDES) and D (AES)');
  }

  const optCount = parseInt(raw.substring(12, 14), 10) || 0;
  let headerEnd = 16;
  for (let i = 0; i < optCount; i++) {
    const lenHex = raw.substring(headerEnd + 2, headerEnd + 4);
    const len = parseInt(lenHex, 16);
    if (Number.isNaN(len) || len < 4) throw new Error('Invalid optional block length');
    headerEnd += len;
  }

  const macHexLen = version === 'D' ? 32 : 16;
  const header = raw.substring(0, headerEnd);
  const encryptedData = raw.substring(headerEnd, raw.length - macHexLen).toUpperCase();
  const receivedMac = raw.substring(raw.length - macHexLen).toUpperCase();

  const { kbek, kbac } = deriveTr31Keys(kbpkHex, version);
  const headerHex = asciiToHexStr(header);

  let clearPayload: string;
  let expectedMac: string;
  if (version === 'D') {
    clearPayload = aesDecryptCbc(encryptedData, kbek, receivedMac);
    expectedMac = aesCmac(headerHex + clearPayload, kbac);
  } else {
    clearPayload = tdesDecryptCbc(encryptedData, kbek, receivedMac);
    expectedMac = tdesCmac(headerHex + clearPayload, kbac);
  }

  const keyLengthBits = parseInt(clearPayload.substring(0, 4), 16);
  const keyHexLen = Math.min(clearPayload.length - 4, Math.max(0, Math.floor(keyLengthBits / 4)));
  const recoveredKey = clearPayload.substring(4, 4 + keyHexLen);
  const algo = raw[7] === 'A' ? 'AES' : 'TDES';

  return {
    version,
    macValid: expectedMac === receivedMac,
    expectedMac,
    receivedMac,
    kbek,
    kbac,
    recoveredKey,
    keyLengthBits,
    recoveredKeyKcv:
      recoveredKey.length >= 16 && (algo === 'TDES' || [32, 48, 64].includes(recoveredKey.length))
        ? calculateKeyKcv(recoveredKey, algo).kcv6
        : '—',
  };
}

/* ============================================================================
 * 6. BATCH / BULK TEST DATA GENERATOR
 * ============================================================================ */

export interface BatchCardRow {
  index: number;
  scheme: string;
  pan: string;
  expiry: string;
  serviceCode: string;
  cvv: string;
  pin: string;
  pinBlockFormat0: string;
  pvv: string;
  track2: string;
}

const SCHEME_PREFIX_MAP: Record<string, { label: string; prefix: string; length: number }> = {
  visa: { label: 'Visa', prefix: '453201', length: 16 },
  mastercard: { label: 'Mastercard', prefix: '542523', length: 16 },
  amex: { label: 'Amex', prefix: '378282', length: 15 },
  takapay: { label: 'TakaPay', prefix: '502199', length: 16 },
  unionpay: { label: 'UnionPay', prefix: '622126', length: 16 },
  discover: { label: 'Discover', prefix: '601100', length: 16 },
};

function computeSimpleCvv(pan: string, expiryYYMM: string, serviceCode: string, cvkHex: string): string {
  const key = cleanHex(cvkHex).padEnd(32, '0').slice(0, 32);
  const data = (pan + expiryYYMM + serviceCode).padEnd(32, '0').slice(0, 32);
  const b1 = data.slice(0, 16);
  const b2 = data.slice(16, 32);
  const k1 = key.slice(0, 16);
  const enc1 = tdesEncryptEcb(b1, k1);
  const xored = xorHex(enc1, b2);
  const enc2 = tdesEncryptEcb(xored, key);
  const digits = enc2.replace(/[A-F]/g, '') + enc2.replace(/[0-9]/g, '').replace(/[A-F]/g, (c) => String(parseInt(c, 16) - 10));
  return digits.slice(0, 3).padEnd(3, '0');
}

function computeSimplePvv(pan: string, pvki: string, pin: string, pvkHex: string): string {
  const key = cleanHex(pvkHex).padEnd(32, '0').slice(0, 32);
  const pan11 = pan.slice(0, -1).slice(-11).padStart(11, '0');
  const tsp = pan11 + pvki.slice(0, 1) + pin.slice(0, 4).padEnd(4, '0');
  const enc = tdesEncryptEcb(tsp, key);
  const dec = enc.replace(/[A-F]/g, '') + enc.replace(/[0-9]/g, '').replace(/[A-F]/g, (c) => String(parseInt(c, 16) - 10));
  return dec.slice(0, 4).padEnd(4, '0');
}

export function generateBatchCards(params: {
  scheme: string;
  customBin?: string;
  count: number;
  serviceCode?: string;
  pikHex?: string;
  pvkHex?: string;
  cvkHex?: string;
}): BatchCardRow[] {
  const cfg = SCHEME_PREFIX_MAP[params.scheme] || SCHEME_PREFIX_MAP.visa;
  const prefix = (params.customBin || '').replace(/\D/g, '') || cfg.prefix;
  const totalLen = cfg.length;
  const safeCount = Math.max(1, Math.min(500, params.count));
  const sc = (params.serviceCode || '201').replace(/\D/g, '').padEnd(3, '1').slice(0, 3);
  const pik = cleanHex(params.pikHex || '0123456789ABCDEFFEDCBA9876543210');
  const pvk = cleanHex(params.pvkHex || '11111111111111112222222222222222');
  const cvk = cleanHex(params.cvkHex || '0123456789ABCDEFFEDCBA9876543210');

  const rows: BatchCardRow[] = [];
  for (let i = 0; i < safeCount; i++) {
    let body = prefix.slice(0, totalLen - 1);
    while (body.length < totalLen - 1) {
      body += Math.floor(Math.random() * 10).toString();
    }
    const check = computeLuhnCheckDigit(body);
    const pan = body + check;
    const mm = String((i % 12) + 1).padStart(2, '0');
    const yy = String(28 + (i % 4));
    const expiry = `${mm}/${yy}`;
    const yymm = `${yy}${mm}`;
    const pin = String(1000 + Math.floor(Math.random() * 9000));
    const cvv = computeSimpleCvv(pan, yymm, sc, cvk);
    const pvv = computeSimplePvv(pan, '1', pin, pvk);
    const pinBlockFormat0 = encodeIsoPinBlock({ format: '0', pin, pan, keyHex: pik }).encryptedBlock;
    const track2 = `${pan}=${yymm}${sc}1${pvv}${cvv}00000`;

    rows.push({
      index: i + 1,
      scheme: cfg.label,
      pan,
      expiry,
      serviceCode: sc,
      cvv,
      pin,
      pinBlockFormat0,
      pvv,
      track2,
    });
  }
  return rows;
}
