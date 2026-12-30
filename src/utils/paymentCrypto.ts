import CryptoJS from 'crypto-js';

/**
 * Shared Payment Cryptography Utilities
 * - DES/3DES (1/2/3-key) ECB & CBC
 * - AES-128/192/256 ECB & CBC + AES-CMAC (RFC 4493) for ANSI/PCI AES KCV
 * - DES Odd Parity check & adjustment
 * - Key Component XOR combine & random split
 * - ANSI X9.24-1 3DES DUKPT IPEK & Working Key derivation
 * - CRC-16/CCITT-FALSE (EMVCo QR Tag 63)
 */

export function cleanHex(input: string): string {
  return input.replace(/\s+/g, '').toUpperCase();
}

export function isValidHex(input: string): boolean {
  const c = cleanHex(input);
  return c.length > 0 && c.length % 2 === 0 && /^[0-9A-F]+$/.test(c);
}

export function hexToBytes(hex: string): Uint8Array {
  const c = cleanHex(hex);
  const bytes = new Uint8Array(c.length / 2);
  for (let i = 0; i < c.length; i += 2) {
    bytes[i / 2] = parseInt(c.substring(i, i + 2), 16);
  }
  return bytes;
}

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).toUpperCase().padStart(2, '0'))
    .join('');
}

export function xorHex(a: string, b: string): string {
  const ca = cleanHex(a);
  const cb = cleanHex(b);
  if (ca.length !== cb.length) {
    throw new Error(`XOR operands must have equal length (${ca.length} vs ${cb.length} hex chars)`);
  }
  const ba = hexToBytes(ca);
  const bb = hexToBytes(cb);
  const out = new Uint8Array(ba.length);
  for (let i = 0; i < ba.length; i++) {
    out[i] = ba[i] ^ bb[i];
  }
  return bytesToHex(out);
}

export function xorHexList(hexList: string[]): string {
  if (hexList.length === 0) throw new Error('At least one component is required');
  return hexList.slice(1).reduce((acc, cur) => xorHex(acc, cur), cleanHex(hexList[0]));
}

/**
 * Count set bits in a byte
 */
function popcount8(byte: number): number {
  let count = 0;
  let v = byte & 0xff;
  while (v) {
    count += v & 1;
    v >>= 1;
  }
  return count;
}

/**
 * Check if every byte in a hex key has odd parity (standard DES key parity)
 */
export function hasOddParity(keyHex: string): boolean {
  const c = cleanHex(keyHex);
  if (!isValidHex(c)) return false;
  const bytes = hexToBytes(c);
  for (const b of bytes) {
    if (popcount8(b) % 2 === 0) return false;
  }
  return true;
}

/**
 * Adjust LSB of each byte so every byte has odd parity
 */
export function adjustOddParity(keyHex: string): string {
  const c = cleanHex(keyHex);
  if (!isValidHex(c)) throw new Error('Invalid hex key');
  const bytes = hexToBytes(c);
  const adjusted = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    adjusted[i] = popcount8(b) % 2 === 0 ? b ^ 0x01 : b;
  }
  return bytesToHex(adjusted);
}

/**
 * Generate random hex of `byteLength` bytes (uses WebCrypto when available, Hermes-safe fallback)
 */
export function generateRandomHex(byteLength: number, oddParity = false): string {
  const bytes = new Uint8Array(byteLength);
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < byteLength; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  const hex = bytesToHex(bytes);
  return oddParity ? adjustOddParity(hex) : hex;
}

/**
 * Single DES ECB encrypt (1 block or multiple 8-byte blocks, NoPadding)
 */
export function desEncryptEcb(dataHex: string, keyHex: string): string {
  const data = CryptoJS.enc.Hex.parse(cleanHex(dataHex));
  const key = CryptoJS.enc.Hex.parse(cleanHex(keyHex));
  return CryptoJS.DES.encrypt(data, key, {
    mode: CryptoJS.mode.ECB,
    padding: CryptoJS.pad.NoPadding,
  })
    .ciphertext.toString(CryptoJS.enc.Hex)
    .toUpperCase();
}

/**
 * Single DES ECB decrypt (NoPadding)
 */
export function desDecryptEcb(dataHex: string, keyHex: string): string {
  const cipherParams = CryptoJS.lib.CipherParams.create({
    ciphertext: CryptoJS.enc.Hex.parse(cleanHex(dataHex)),
  });
  const key = CryptoJS.enc.Hex.parse(cleanHex(keyHex));
  return CryptoJS.DES.decrypt(cipherParams, key, {
    mode: CryptoJS.mode.ECB,
    padding: CryptoJS.pad.NoPadding,
  })
    .toString(CryptoJS.enc.Hex)
    .toUpperCase();
}

/**
 * Normalize 8/16/24-byte DES/3DES key into K1, K2, K3 (8 bytes each)
 */
function splitTdesKeys(keyHex: string): [string, string, string] {
  const c = cleanHex(keyHex);
  if (c.length === 16) return [c, c, c];
  if (c.length === 32) return [c.substring(0, 16), c.substring(16, 32), c.substring(0, 16)];
  if (c.length === 48) return [c.substring(0, 16), c.substring(16, 32), c.substring(32, 48)];
  throw new Error('DES/3DES key must be 16, 32, or 48 hex characters (8, 16, or 24 bytes)');
}

/**
 * Triple DES (EDE) ECB Encrypt (supports 8, 16, or 24 byte keys; NoPadding)
 */
export function tdesEncryptEcb(dataHex: string, keyHex: string): string {
  const d = cleanHex(dataHex);
  if (d.length === 0 || d.length % 16 !== 0) {
    throw new Error('Data must be a multiple of 8 bytes (16 hex chars) for NoPadding DES/3DES');
  }
  const [k1, k2, k3] = splitTdesKeys(keyHex);
  if (k1 === k2 && k2 === k3) {
    return desEncryptEcb(d, k1);
  }
  const s1 = desEncryptEcb(d, k1);
  const s2 = desDecryptEcb(s1, k2);
  return desEncryptEcb(s2, k3);
}

/**
 * Triple DES (DED) ECB Decrypt (supports 8, 16, or 24 byte keys; NoPadding)
 */
export function tdesDecryptEcb(dataHex: string, keyHex: string): string {
  const d = cleanHex(dataHex);
  if (d.length === 0 || d.length % 16 !== 0) {
    throw new Error('Ciphertext must be a multiple of 8 bytes (16 hex chars)');
  }
  const [k1, k2, k3] = splitTdesKeys(keyHex);
  if (k1 === k2 && k2 === k3) {
    return desDecryptEcb(d, k1);
  }
  const s1 = desDecryptEcb(d, k3);
  const s2 = desEncryptEcb(s1, k2);
  return desDecryptEcb(s2, k1);
}

/**
 * Triple DES CBC Encrypt (NoPadding)
 */
export function tdesEncryptCbc(dataHex: string, keyHex: string, ivHex = '0000000000000000'): string {
  const d = cleanHex(dataHex);
  const iv = cleanHex(ivHex);
  if (iv.length !== 16) throw new Error('DES/3DES IV must be 16 hex characters (8 bytes)');
  if (d.length === 0 || d.length % 16 !== 0) {
    throw new Error('Data must be a multiple of 8 bytes (16 hex chars)');
  }
  let prev = iv;
  let out = '';
  for (let i = 0; i < d.length; i += 16) {
    const block = d.substring(i, i + 16);
    const xored = xorHex(block, prev);
    const enc = tdesEncryptEcb(xored, keyHex);
    out += enc;
    prev = enc;
  }
  return out;
}

/**
 * Triple DES CBC Decrypt (NoPadding)
 */
export function tdesDecryptCbc(dataHex: string, keyHex: string, ivHex = '0000000000000000'): string {
  const d = cleanHex(dataHex);
  const iv = cleanHex(ivHex);
  if (iv.length !== 16) throw new Error('DES/3DES IV must be 16 hex characters (8 bytes)');
  if (d.length === 0 || d.length % 16 !== 0) {
    throw new Error('Ciphertext must be a multiple of 8 bytes (16 hex chars)');
  }
  let prev = iv;
  let out = '';
  for (let i = 0; i < d.length; i += 16) {
    const block = d.substring(i, i + 16);
    const dec = tdesDecryptEcb(block, keyHex);
    out += xorHex(dec, prev);
    prev = block;
  }
  return out;
}

/**
 * AES-128/192/256 ECB Encrypt (NoPadding)
 */
export function aesEncryptEcb(dataHex: string, keyHex: string): string {
  const d = cleanHex(dataHex);
  const k = cleanHex(keyHex);
  if (![32, 48, 64].includes(k.length)) {
    throw new Error('AES key must be 32, 48, or 64 hex characters (128, 192, or 256 bits)');
  }
  if (d.length === 0 || d.length % 32 !== 0) {
    throw new Error('Data must be a multiple of 16 bytes (32 hex chars) for AES');
  }
  return CryptoJS.AES.encrypt(CryptoJS.enc.Hex.parse(d), CryptoJS.enc.Hex.parse(k), {
    mode: CryptoJS.mode.ECB,
    padding: CryptoJS.pad.NoPadding,
  })
    .ciphertext.toString(CryptoJS.enc.Hex)
    .toUpperCase();
}

/**
 * AES-128/192/256 ECB Decrypt (NoPadding)
 */
export function aesDecryptEcb(dataHex: string, keyHex: string): string {
  const d = cleanHex(dataHex);
  const k = cleanHex(keyHex);
  if (![32, 48, 64].includes(k.length)) {
    throw new Error('AES key must be 32, 48, or 64 hex characters (128, 192, or 256 bits)');
  }
  if (d.length === 0 || d.length % 32 !== 0) {
    throw new Error('Ciphertext must be a multiple of 16 bytes (32 hex chars) for AES');
  }
  const cipherParams = CryptoJS.lib.CipherParams.create({
    ciphertext: CryptoJS.enc.Hex.parse(d),
  });
  return CryptoJS.AES.decrypt(cipherParams, CryptoJS.enc.Hex.parse(k), {
    mode: CryptoJS.mode.ECB,
    padding: CryptoJS.pad.NoPadding,
  })
    .toString(CryptoJS.enc.Hex)
    .toUpperCase();
}

/**
 * AES-128/192/256 CBC Encrypt (NoPadding)
 */
export function aesEncryptCbc(
  dataHex: string,
  keyHex: string,
  ivHex = '00000000000000000000000000000000'
): string {
  const d = cleanHex(dataHex);
  const iv = cleanHex(ivHex);
  if (iv.length !== 32) throw new Error('AES IV must be 32 hex characters (16 bytes)');
  if (d.length === 0 || d.length % 32 !== 0) {
    throw new Error('Data must be a multiple of 16 bytes (32 hex chars)');
  }
  let prev = iv;
  let out = '';
  for (let i = 0; i < d.length; i += 32) {
    const block = d.substring(i, i + 32);
    const enc = aesEncryptEcb(xorHex(block, prev), keyHex);
    out += enc;
    prev = enc;
  }
  return out;
}

/**
 * AES-128/192/256 CBC Decrypt (NoPadding)
 */
export function aesDecryptCbc(
  dataHex: string,
  keyHex: string,
  ivHex = '00000000000000000000000000000000'
): string {
  const d = cleanHex(dataHex);
  const iv = cleanHex(ivHex);
  if (iv.length !== 32) throw new Error('AES IV must be 32 hex characters (16 bytes)');
  if (d.length === 0 || d.length % 32 !== 0) {
    throw new Error('Ciphertext must be a multiple of 16 bytes (32 hex chars)');
  }
  let prev = iv;
  let out = '';
  for (let i = 0; i < d.length; i += 32) {
    const block = d.substring(i, i + 32);
    const dec = aesDecryptEcb(block, keyHex);
    out += xorHex(dec, prev);
    prev = block;
  }
  return out;
}

/**
 * Left-shift 16-byte buffer by 1 bit and conditionally XOR with Rb (0x87) for AES-CMAC
 */
function cmacSubkeyShift(block: Uint8Array): Uint8Array {
  const out = new Uint8Array(16);
  let carry = 0;
  for (let i = 15; i >= 0; i--) {
    out[i] = ((block[i] << 1) | carry) & 0xff;
    carry = (block[i] & 0x80) !== 0 ? 1 : 0;
  }
  if ((block[0] & 0x80) !== 0) {
    out[15] ^= 0x87;
  }
  return out;
}

/**
 * AES-CMAC (RFC 4493) — used for ANSI X9.24 / PCI PIN AES KCV (first 5 or 3 bytes of CMAC of 16 zero bytes)
 */
export function aesCmac(messageHex: string, keyHex: string): string {
  const msg = cleanHex(messageHex);
  const L = hexToBytes(aesEncryptEcb('00000000000000000000000000000000', keyHex));
  const K1 = cmacSubkeyShift(L);
  const K2 = cmacSubkeyShift(K1);

  const msgBytes = msg.length === 0 ? new Uint8Array(0) : hexToBytes(msg);
  const n = Math.max(1, Math.ceil(msgBytes.length / 16));
  const complete = msgBytes.length > 0 && msgBytes.length % 16 === 0;

  const lastBlock = new Uint8Array(16);
  const lastStart = (n - 1) * 16;
  const rem = msgBytes.length - lastStart;
  for (let i = 0; i < rem; i++) {
    lastBlock[i] = msgBytes[lastStart + i];
  }
  if (!complete) {
    lastBlock[rem] = 0x80;
  }

  const subkey = complete ? K1 : K2;
  for (let i = 0; i < 16; i++) {
    lastBlock[i] ^= subkey[i];
  }

  let X = '00000000000000000000000000000000';
  for (let i = 0; i < n - 1; i++) {
    const blockHex = bytesToHex(msgBytes.slice(i * 16, (i + 1) * 16));
    X = aesEncryptEcb(xorHex(X, blockHex), keyHex);
  }
  return aesEncryptEcb(xorHex(X, bytesToHex(lastBlock)), keyHex);
}

/**
 * Calculate KCV for DES/3DES (legacy zero-block encrypt) or AES (CMAC of 16 zero bytes or legacy zero-block)
 */
export function calculateKeyKcv(
  keyHex: string,
  algorithm: 'TDES' | 'AES' = 'TDES'
): { kcv6: string; kcv10: string; fullBlock: string } {
  if (algorithm === 'AES') {
    const cmac = aesCmac('00000000000000000000000000000000', keyHex);
    return {
      kcv6: cmac.substring(0, 6),
      kcv10: cmac.substring(0, 10),
      fullBlock: cmac,
    };
  }
  const block = tdesEncryptEcb('0000000000000000', keyHex);
  return {
    kcv6: block.substring(0, 6),
    kcv10: block.substring(0, 10),
    fullBlock: block,
  };
}

/**
 * Apply block padding
 */
export type PaddingMode = 'none' | 'zero' | 'iso9797-m1' | 'iso9797-m2' | 'pkcs7';

export function padHex(dataHex: string, blockBytes: number, padding: PaddingMode): string {
  const c = cleanHex(dataHex);
  if (c.length % 2 !== 0) throw new Error('Hex data must have an even number of characters');
  const blockHexLen = blockBytes * 2;
  const rem = c.length % blockHexLen;

  if (padding === 'none') {
    if (c.length === 0 || rem !== 0) {
      throw new Error(`Input must be a multiple of ${blockBytes} bytes (${blockHexLen} hex chars) with No Padding`);
    }
    return c;
  }
  if (padding === 'zero' || padding === 'iso9797-m1') {
    if (c.length === 0) return '00'.repeat(blockBytes);
    if (rem === 0) return c;
    return c + '0'.repeat(blockHexLen - rem);
  }
  if (padding === 'iso9797-m2') {
    const with80 = c + '80';
    const rem80 = with80.length % blockHexLen;
    return rem80 === 0 ? with80 : with80 + '0'.repeat(blockHexLen - rem80);
  }
  // pkcs7
  const padByteCount = blockBytes - ((c.length / 2) % blockBytes);
  const padByteHex = padByteCount.toString(16).toUpperCase().padStart(2, '0');
  return c + padByteHex.repeat(padByteCount);
}

/**
 * ANSI X9.24-1 3DES DUKPT Derivation
 */
export interface Dukpt3DesResult {
  bdk?: string;
  ksn: string;
  ksnInitial: string;
  keySetId: string;
  deviceId: string;
  counter: number;
  counterHex: string;
  ipek: string;
  ipekKcv: string;
  sessionKey: string;
  sessionKeyKcv: string;
  pinKey: string;
  pinKeyKcv: string;
  macRequestKey: string;
  macRequestKeyKcv: string;
  macResponseKey: string;
  macResponseKeyKcv: string;
  dataRequestKey: string;
  dataRequestKeyKcv: string;
  dataResponseKey: string;
  dataResponseKeyKcv: string;
}

const DUKPT_KEY_REG_MASK = 'C0C0C0C000000000C0C0C0C000000000';

/**
 * Derive 16-byte IPEK from 16-byte BDK and 10-byte KSN (20 hex chars)
 */
export function deriveDukptIpek(bdkHex: string, ksnHex: string): string {
  const bdk = cleanHex(bdkHex);
  const ksn = cleanHex(ksnHex).padStart(20, 'F');
  if (bdk.length !== 32) throw new Error('BDK must be 32 hex characters (16 bytes)');
  if (ksn.length !== 20) throw new Error('KSN must be 20 hex characters (10 bytes)');

  // Zero out bottom 21 bits of KSN -> 8 leftmost bytes of masked KSN
  const ksnVal = BigInt('0x' + ksn) & ~BigInt(0x1fffff);
  const ksnMasked = ksnVal.toString(16).toUpperCase().padStart(20, '0');
  const ksn8 = ksnMasked.substring(0, 16);

  const left = tdesEncryptEcb(ksn8, bdk);
  const bdkMasked = xorHex(bdk, DUKPT_KEY_REG_MASK);
  const right = tdesEncryptEcb(ksn8, bdkMasked);
  return left + right;
}

/**
 * ANSI X9.24-1 Non-Reversible Key Generation Process (NRKGP)
 */
function dukptNrkgp(curKeyHex: string, ksnReg8Hex: string): string {
  const keyL = curKeyHex.substring(0, 16);
  const keyR = curKeyHex.substring(16, 32);

  // Right half
  const msgR = xorHex(ksnReg8Hex, keyR);
  const encR = desEncryptEcb(msgR, keyL);
  const newKeyR = xorHex(encR, keyR);

  // Left half
  const maskedKey = xorHex(curKeyHex, DUKPT_KEY_REG_MASK);
  const mKeyL = maskedKey.substring(0, 16);
  const mKeyR = maskedKey.substring(16, 32);
  const msgL = xorHex(ksnReg8Hex, mKeyR);
  const encL = desEncryptEcb(msgL, mKeyL);
  const newKeyL = xorHex(encL, mKeyR);

  return newKeyL + newKeyR;
}

/**
 * Derive all ANSI X9.24-1 3DES DUKPT keys from either (BDK + KSN) or (IPEK + KSN)
 */
export function deriveDukpt3Des(params: { bdk?: string; ipek?: string; ksn: string }): Dukpt3DesResult {
  const ksn = cleanHex(params.ksn).padStart(20, 'F');
  if (ksn.length !== 20 || !isValidHex(ksn)) {
    throw new Error('KSN must be 16–20 hex characters (padded left with F to 10 bytes)');
  }

  let ipek: string;
  let bdk: string | undefined;
  if (params.ipek && cleanHex(params.ipek).length > 0) {
    ipek = cleanHex(params.ipek);
    if (ipek.length !== 32 || !isValidHex(ipek)) {
      throw new Error('IPEK must be 32 hex characters (16 bytes)');
    }
  } else if (params.bdk && cleanHex(params.bdk).length > 0) {
    bdk = cleanHex(params.bdk);
    ipek = deriveDukptIpek(bdk, ksn);
  } else {
    throw new Error('Provide either a 32-hex BDK or a 32-hex IPEK');
  }

  const ksnBig = BigInt('0x' + ksn);
  const counterBig = ksnBig & BigInt(0x1fffff);
  const baseKsnBig = ksnBig & ~BigInt(0x1fffff);
  const ksnInitial = baseKsnBig.toString(16).toUpperCase().padStart(20, '0');

  // 64-bit KSN register uses rightmost 8 bytes (16 hex chars) of KSN
  let reg8Big = baseKsnBig & BigInt('0xFFFFFFFFFFFFFFFF');
  let curKey = ipek;

  for (let bit = 20; bit >= 0; bit--) {
    const mask = BigInt(1) << BigInt(bit);
    if ((counterBig & mask) !== BigInt(0)) {
      reg8Big |= mask;
      const reg8Hex = reg8Big.toString(16).toUpperCase().padStart(16, '0');
      curKey = dukptNrkgp(curKey, reg8Hex);
    }
  }

  const sessionKey = curKey;

  // Working key variants (ANSI X9.24-1)
  const pinKey = xorHex(sessionKey, '00000000000000FF00000000000000FF');
  const macRequestKey = xorHex(sessionKey, '000000000000FF00000000000000FF00');
  const macResponseKey = xorHex(sessionKey, '00000000FF00000000000000FF000000');

  // Data encryption keys require one-way TDES encryption of the variant with itself
  const dataReqVariant = xorHex(sessionKey, '0000000000FF00000000000000FF0000');
  const dataRequestKey =
    tdesEncryptEcb(dataReqVariant.substring(0, 16), dataReqVariant) +
    tdesEncryptEcb(dataReqVariant.substring(16, 32), dataReqVariant);

  const dataRespVariant = xorHex(sessionKey, '000000FF00000000000000FF00000000');
  const dataResponseKey =
    tdesEncryptEcb(dataRespVariant.substring(0, 16), dataRespVariant) +
    tdesEncryptEcb(dataRespVariant.substring(16, 32), dataRespVariant);

  return {
    bdk,
    ksn,
    ksnInitial,
    keySetId: ksn.substring(0, 10),
    deviceId: ksn.substring(10, 15),
    counter: Number(counterBig),
    counterHex: counterBig.toString(16).toUpperCase().padStart(6, '0'),
    ipek,
    ipekKcv: calculateKeyKcv(ipek, 'TDES').kcv6,
    sessionKey,
    sessionKeyKcv: calculateKeyKcv(sessionKey, 'TDES').kcv6,
    pinKey,
    pinKeyKcv: calculateKeyKcv(pinKey, 'TDES').kcv6,
    macRequestKey,
    macRequestKeyKcv: calculateKeyKcv(macRequestKey, 'TDES').kcv6,
    macResponseKey,
    macResponseKeyKcv: calculateKeyKcv(macResponseKey, 'TDES').kcv6,
    dataRequestKey,
    dataRequestKeyKcv: calculateKeyKcv(dataRequestKey, 'TDES').kcv6,
    dataResponseKey,
    dataResponseKeyKcv: calculateKeyKcv(dataResponseKey, 'TDES').kcv6,
  };
}

/**
 * CRC-16/CCITT-FALSE (poly 0x1021, init 0xFFFF) — used by EMVCo MPM QR (Tag 63)
 */
export function crc16CcittFalse(str: string): string {
  let crc = 0xffff;
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}
