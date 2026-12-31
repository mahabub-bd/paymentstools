import CryptoJS from 'crypto-js';
import {
  adjustOddParity,
  calculateKeyKcv,
  cleanHex,
  desDecryptEcb,
  desEncryptEcb,
  isValidHex,
  tdesEncryptCbc,
  tdesEncryptEcb,
  xorHex,
} from './paymentCrypto';

/**
 * EMV Key Derivation (UDK Option A / B & Session Keys SK-AC / SK-SMI / SK-SMC)
 * + ARPC (Tag 91, Method 1 & Method 2)
 * + EMV Issuer Script Builder (Tags 71 & 72 with ISO 9797-1 Alg 3 Retail MAC)
 */

export type UdkOption = 'A' | 'B';
export type SessionKeyMethod = 'EMV_CSK' | 'MCHIP_UN' | 'VISA_CVN10';
export type ArpcMethod = '1' | '2';
export type IssuerScriptTag = '71' | '72';
export type IssuerScriptCommandType =
  | 'pin_unblock'
  | 'pin_change'
  | 'app_block'
  | 'app_unblock'
  | 'card_block';

export interface DerivedKeyTriple {
  imkHex: string;
  imkKcv: string;
  udkHex: string;
  udkKcv: string;
  sessionKeyHex: string;
  sessionKeyKcv: string;
}

export interface EmvKeyDerivationResult {
  panDigits: string;
  psn: string;
  udkOption: UdkOption;
  sessionMethod: SessionKeyMethod;
  atcHex: string;
  unHex: string;
  diversificationInputY: string;
  sessionInputLeft: string;
  sessionInputRight: string;
  ac: DerivedKeyTriple;
  smi?: DerivedKeyTriple;
  smc?: DerivedKeyTriple;
  steps: string[];
}

export interface ArpcBuildResult {
  method: ArpcMethod;
  arpcHex: string;
  tag91Value: string;
  tag91Tlv: string;
  steps: string[];
}

export interface IssuerScriptBuildResult {
  scriptTag: IssuerScriptTag;
  scriptId: string;
  commandLabel: string;
  apduHeader: string;
  commandDataHex: string;
  macInputHex: string;
  macHex: string;
  fullApduHex: string;
  tag86Tlv: string;
  tag9F18Tlv: string;
  scriptTlv: string;
  combinedDe55ResponseHex?: string;
  steps: string[];
}

/**
 * ISO/IEC 9797-1 Algorithm 3 Retail MAC (8-byte output, Method 2 0x80 padding)
 * Uses 16-byte (2-key) 3DES key K = KL || KR:
 *   1. Single-DES CBC over padded blocks using KL
 *   2. Single-DES Decrypt final block using KR
 *   3. Single-DES Encrypt final block using KL
 */
export function iso9797Alg3RetailMac(dataHex: string, keyHex32: string, padMethod2 = true): string {
  const key = cleanHex(keyHex32);
  if (key.length !== 32 || !isValidHex(key)) {
    throw new Error('Retail MAC key must be a 16-byte (32 hex char) double-length 3DES key');
  }
  let msg = cleanHex(dataHex);
  if (msg.length % 2 !== 0 || (msg.length > 0 && !/^[0-9A-F]+$/.test(msg))) {
    throw new Error('MAC data must be valid even-length hex');
  }
  if (padMethod2) {
    msg += '80';
    while (msg.length % 16 !== 0) msg += '00';
  } else {
    if (msg.length === 0) msg = '0000000000000000';
    while (msg.length % 16 !== 0) msg += '00';
  }

  const kl = key.slice(0, 16);
  const kr = key.slice(16, 32);

  let block = '0000000000000000';
  for (let i = 0; i < msg.length; i += 16) {
    const chunk = msg.slice(i, i + 16);
    block = desEncryptEcb(xorHex(block, chunk), kl);
  }
  const dec = desDecryptEcb(block, kr);
  return desEncryptEcb(dec, kl);
}

/**
 * EMV Book 2 Annex A1.4.2 decimalization of SHA-1 digest for UDK Option B
 */
function emvDecimalize(hexStr: string, count = 16): string {
  const upper = hexStr.toUpperCase();
  let digits = '';
  for (const ch of upper) {
    if (ch >= '0' && ch <= '9') {
      digits += ch;
      if (digits.length === count) return digits;
    }
  }
  for (const ch of upper) {
    if (ch >= 'A' && ch <= 'F') {
      digits += String(parseInt(ch, 16) - 10);
      if (digits.length === count) return digits;
    }
  }
  return digits.padEnd(count, '0').slice(0, count);
}

function buildUdkDiversificationY(panDigits: string, psn: string, option: UdkOption): { y: string; note: string } {
  const combined = panDigits + psn;
  if (option === 'A') {
    const y = combined.length >= 16 ? combined.slice(-16) : combined.padStart(16, '0');
    return {
      y,
      note: `Option A: right-most 16 digits of (PAN || PSN) = ${y}`,
    };
  }
  // Option B: odd-length padded with leading '0' to even bytes -> SHA-1 -> decimalize 16 digits
  const evenCombined = combined.length % 2 === 1 ? '0' + combined : combined;
  const sha1Hex = CryptoJS.SHA1(CryptoJS.enc.Hex.parse(evenCombined)).toString(CryptoJS.enc.Hex).toUpperCase();
  const y = emvDecimalize(sha1Hex, 16);
  return {
    y,
    note: `Option B: SHA-1(${evenCombined}) = ${sha1Hex} → decimalized Y = ${y}`,
  };
}

function deriveSingleUdk(imkHex: string, yHex16: string): string {
  const zl = tdesEncryptEcb(yHex16, imkHex);
  const yr = xorHex(yHex16, 'FFFFFFFFFFFFFFFF');
  const zr = tdesEncryptEcb(yr, imkHex);
  return adjustOddParity(zl + zr);
}

function deriveSingleSessionKey(
  udkHex: string,
  method: SessionKeyMethod,
  atcHex4: string,
  unHex8: string
): { skHex: string; rLeft: string; rRight: string } {
  if (method === 'VISA_CVN10') {
    return { skHex: udkHex, rLeft: 'Direct UDK (CVN10)', rRight: 'Direct UDK (CVN10)' };
  }
  let rLeft: string;
  let rRight: string;
  if (method === 'MCHIP_UN') {
    rLeft = `${atcHex4}F000${unHex8}`;
    rRight = `${atcHex4}0F00${unHex8}`;
  } else {
    // EMV Common Session Key (CSK)
    rLeft = `${atcHex4}F00000000000`;
    rRight = `${atcHex4}0F0000000000`;
  }
  const skl = tdesEncryptEcb(rLeft, udkHex);
  const skr = tdesEncryptEcb(rRight, udkHex);
  return {
    skHex: adjustOddParity(skl + skr),
    rLeft,
    rRight,
  };
}

function validate32HexKey(val: string, label: string): string {
  const c = cleanHex(val);
  if (c.length !== 32 || !isValidHex(c)) {
    throw new Error(`${label} must be 32 hex characters (16-byte double-length 3DES key)`);
  }
  return c;
}

export function deriveEmvKeys(params: {
  imkAcHex: string;
  imkSmiHex?: string;
  imkSmcHex?: string;
  pan: string;
  psn?: string;
  atcHex: string;
  unHex?: string;
  udkOption: UdkOption;
  sessionMethod: SessionKeyMethod;
}): EmvKeyDerivationResult {
  const imkAc = validate32HexKey(params.imkAcHex, 'IMK-AC');
  const imkSmi = params.imkSmiHex?.trim() ? validate32HexKey(params.imkSmiHex, 'IMK-SMI') : undefined;
  const imkSmc = params.imkSmcHex?.trim() ? validate32HexKey(params.imkSmcHex, 'IMK-SMC') : undefined;

  const panDigits = params.pan.replace(/\D/g, '');
  if (panDigits.length < 12 || panDigits.length > 19) {
    throw new Error('PAN must be 12–19 numeric digits');
  }
  const psn = (params.psn || '00').replace(/\D/g, '').padStart(2, '0').slice(-2);
  const atcHex = cleanHex(params.atcHex || '0001').padStart(4, '0').slice(-4);
  if (!/^[0-9A-F]{4}$/.test(atcHex)) {
    throw new Error('ATC (Tag 9F36) must be 4 hex chars (2 bytes)');
  }
  const unHex = cleanHex(params.unHex || '00000000').padStart(8, '0').slice(-8);
  if (!/^[0-9A-F]{8}$/.test(unHex)) {
    throw new Error('Unpredictable Number (Tag 9F37) must be 8 hex chars (4 bytes)');
  }

  const { y, note: yNote } = buildUdkDiversificationY(panDigits, psn, params.udkOption);

  const deriveTriple = (imk: string): { triple: DerivedKeyTriple; rLeft: string; rRight: string } => {
    const udk = deriveSingleUdk(imk, y);
    const { skHex, rLeft, rRight } = deriveSingleSessionKey(udk, params.sessionMethod, atcHex, unHex);
    return {
      triple: {
        imkHex: imk,
        imkKcv: calculateKeyKcv(imk, 'TDES').kcv6,
        udkHex: udk,
        udkKcv: calculateKeyKcv(udk, 'TDES').kcv6,
        sessionKeyHex: skHex,
        sessionKeyKcv: calculateKeyKcv(skHex, 'TDES').kcv6,
      },
      rLeft,
      rRight,
    };
  };

  const acRes = deriveTriple(imkAc);
  const smiRes = imkSmi ? deriveTriple(imkSmi) : undefined;
  const smcRes = imkSmc ? deriveTriple(imkSmc) : undefined;

  const steps: string[] = [
    `1. ${yNote}`,
    `2. UDK = oddParity( 3DES_ECB(IMK, Y) || 3DES_ECB(IMK, Y XOR FFFFFFFFFFFFFFFF) )`,
    `   UDK-AC  = ${acRes.triple.udkHex} (KCV ${acRes.triple.udkKcv})`,
  ];
  if (smiRes) steps.push(`   UDK-SMI = ${smiRes.triple.udkHex} (KCV ${smiRes.triple.udkKcv})`);
  if (smcRes) steps.push(`   UDK-SMC = ${smcRes.triple.udkHex} (KCV ${smcRes.triple.udkKcv})`);
  steps.push(
    `3. Session Key (${params.sessionMethod}): R_L = ${acRes.rLeft}, R_R = ${acRes.rRight}`,
    `   SK-AC   = ${acRes.triple.sessionKeyHex} (KCV ${acRes.triple.sessionKeyKcv})`
  );
  if (smiRes) steps.push(`   SK-SMI  = ${smiRes.triple.sessionKeyHex} (KCV ${smiRes.triple.sessionKeyKcv})`);
  if (smcRes) steps.push(`   SK-SMC  = ${smcRes.triple.sessionKeyHex} (KCV ${smcRes.triple.sessionKeyKcv})`);

  return {
    panDigits,
    psn,
    udkOption: params.udkOption,
    sessionMethod: params.sessionMethod,
    atcHex,
    unHex,
    diversificationInputY: y,
    sessionInputLeft: acRes.rLeft,
    sessionInputRight: acRes.rRight,
    ac: acRes.triple,
    smi: smiRes?.triple,
    smc: smcRes?.triple,
    steps,
  };
}

function encodeBerLength(byteLen: number): string {
  if (byteLen < 0x80) return byteLen.toString(16).toUpperCase().padStart(2, '0');
  if (byteLen <= 0xff) return '81' + byteLen.toString(16).toUpperCase().padStart(2, '0');
  return '82' + byteLen.toString(16).toUpperCase().padStart(4, '0');
}

function buildTlv(tagHex: string, valueHex: string): string {
  const val = cleanHex(valueHex);
  return tagHex.toUpperCase() + encodeBerLength(val.length / 2) + val;
}

export function buildArpcTag91(params: {
  method: ArpcMethod;
  skAcHex: string;
  arqcHex: string;
  arcHex?: string; // Method 1: 2 bytes ASCII hex, e.g. 3030 ('00')
  csuHex?: string; // Method 2: 4 bytes Card Status Update, e.g. 00820000
  propAuthDataHex?: string; // Method 2 optional 0-8 bytes
}): ArpcBuildResult {
  const skAc = validate32HexKey(params.skAcHex, 'SK-AC');
  const arqc = cleanHex(params.arqcHex);
  if (arqc.length !== 16 || !isValidHex(arqc)) {
    throw new Error('ARQC (Tag 9F26) must be 16 hex characters (8 bytes)');
  }

  if (params.method === '1') {
    const arc = cleanHex(params.arcHex || '3030');
    if (arc.length !== 4 || !isValidHex(arc)) {
      throw new Error('ARC (Authorisation Response Code) must be 4 hex chars (e.g. 3030 for "00")');
    }
    const paddedArc = arc + '000000000000';
    const xored = xorHex(arqc, paddedArc);
    const arpc = tdesEncryptEcb(xored, skAc);
    const tag91Value = arpc + arc;
    const tag91Tlv = buildTlv('91', tag91Value);
    return {
      method: '1',
      arpcHex: arpc,
      tag91Value,
      tag91Tlv,
      steps: [
        `1. Pad ARC (2B) with 6 zero bytes: ${paddedArc}`,
        `2. X = ARQC XOR (ARC || 000000000000) = ${xored}`,
        `3. ARPC (8B) = 3DES_ECB(SK-AC, X) = ${arpc}`,
        `4. Tag 91 TLV = ${tag91Tlv}`,
      ],
    };
  }

  // Method 2 (EMV Book 2 §8.2.2)
  const csu = cleanHex(params.csuHex || '00820000');
  if (csu.length !== 8 || !isValidHex(csu)) {
    throw new Error('CSU (Card Status Update) must be 8 hex characters (4 bytes)');
  }
  const prop = cleanHex(params.propAuthDataHex || '');
  if (prop && (!isValidHex(prop) || prop.length > 16)) {
    throw new Error('Proprietary Auth Data must be 0–8 bytes (up to 16 hex chars)');
  }
  const macInput = arqc + csu + prop;
  const fullMac = iso9797Alg3RetailMac(macInput, skAc, true);
  const arpc4 = fullMac.slice(0, 8);
  const tag91Value = arpc4 + csu + prop;
  const tag91Tlv = buildTlv('91', tag91Value);
  return {
    method: '2',
    arpcHex: arpc4,
    tag91Value,
    tag91Tlv,
    steps: [
      `1. Y = ARQC || CSU${prop ? ' || PropAuthData' : ''} = ${macInput}`,
      `2. Retail MAC (ISO 9797-1 Alg 3, 0x80 pad) with SK-AC = ${fullMac}`,
      `3. ARPC (4B) = left 4 bytes = ${arpc4}`,
      `4. Tag 91 TLV = ${tag91Tlv}`,
    ],
  };
}

export const ISSUER_SCRIPT_COMMANDS: Record<
  IssuerScriptCommandType,
  { label: string; cla: string; ins: string; p1: string; p2: string; description: string }
> = {
  pin_unblock: {
    label: 'PIN Unblock (Reset PTC)',
    cla: '84',
    ins: '24',
    p1: '00',
    p2: '00',
    description: 'Resets offline PIN Try Counter back to limit without changing PIN',
  },
  pin_change: {
    label: 'Offline PIN Change (Encrypted)',
    cla: '84',
    ins: '24',
    p1: '00',
    p2: '02',
    description: 'Updates offline PIN using SK-SMC encrypted PIN block + SK-SMI MAC',
  },
  app_block: {
    label: 'Application Block',
    cla: '84',
    ins: '1E',
    p1: '00',
    p2: '00',
    description: 'Temporarily blocks the EMV payment application on the chip',
  },
  app_unblock: {
    label: 'Application Unblock',
    cla: '84',
    ins: '18',
    p1: '00',
    p2: '00',
    description: 'Re-enables a previously blocked EMV application',
  },
  card_block: {
    label: 'Card Block (Permanent)',
    cla: '84',
    ins: '16',
    p1: '00',
    p2: '00',
    description: 'Permanently locks the chip card against further transactions',
  },
};

export function buildIssuerScript(params: {
  scriptTag: IssuerScriptTag;
  commandType: IssuerScriptCommandType;
  scriptIdHex?: string; // 4 bytes (8 hex)
  skSmiHex: string;
  skSmcHex?: string;
  atcHex: string;
  arqcHex: string;
  newPin?: string; // Required when commandType === 'pin_change'
  macLengthBytes?: 4 | 8;
  tag91Tlv?: string;
}): IssuerScriptBuildResult {
  const skSmi = validate32HexKey(params.skSmiHex, 'SK-SMI');
  const atc = cleanHex(params.atcHex).padStart(4, '0').slice(-4);
  if (!/^[0-9A-F]{4}$/.test(atc)) throw new Error('ATC must be 4 hex characters (2 bytes)');
  const arqc = cleanHex(params.arqcHex);
  if (arqc.length !== 16 || !isValidHex(arqc)) throw new Error('ARQC must be 16 hex characters (8 bytes)');

  const scriptId = cleanHex(params.scriptIdHex || '00000001').padStart(8, '0').slice(-8);
  if (!/^[0-9A-F]{8}$/.test(scriptId)) throw new Error('Script ID (Tag 9F18) must be 8 hex characters (4 bytes)');

  const cmd = ISSUER_SCRIPT_COMMANDS[params.commandType];
  const macLen = params.macLengthBytes || 4;
  let commandDataHex = '';
  const steps: string[] = [];

  if (params.commandType === 'pin_change') {
    const skSmc = validate32HexKey(params.skSmcHex || '', 'SK-SMC (for PIN Change encryption)');
    const pin = (params.newPin || '').trim();
    if (!/^\d{4,12}$/.test(pin)) throw new Error('New PIN must be 4–12 numeric digits');

    // EMV Book 2 Annex B / Visa VIS PIN Change Block (16 bytes encrypted under SK-SMC, CBC IV=0):
    // Format: 0x00 || PIN_LEN(1 nibble) || PIN digits || F padding -> 8B PIN block, prepended with 8B header (00..00) or 16B padded block
    const lenHex = pin.length.toString(16).toUpperCase();
    const clearPinBlock8 = ('0' + lenHex + pin).padEnd(16, 'F');
    // Standard EMV PIN block for PIN Change/Unblock (16 bytes): [00 00 00 00 00 00 00 00] XOR or 8B PIN block + 80 padding
    const paddedPinData16 = clearPinBlock8 + '8000000000000000';
    commandDataHex = tdesEncryptCbc(paddedPinData16, skSmc, '0000000000000000');
    steps.push(
      `1. Build PIN Data Block (16B): ${paddedPinData16}`,
      `2. Encrypt PIN Data with SK-SMC (3DES-CBC, IV=0): ${commandDataHex}`
    );
  }

  const dataBytes = commandDataHex.length / 2;
  const lcByte = (dataBytes + macLen).toString(16).toUpperCase().padStart(2, '0');
  const apduHeader = `${cmd.cla}${cmd.ins}${cmd.p1}${cmd.p2}${lcByte}`;

  // EMV Book 2 §9.2 Secure Messaging for Integrity (MAC input):
  // CLA || INS || P1 || P2 || Lc || ATC || ARQC || CommandData (padded with 80 00...)
  const macInputHex = `${apduHeader}${atc}${arqc}${commandDataHex}`;
  const fullMac = iso9797Alg3RetailMac(macInputHex, skSmi, true);
  const macHex = fullMac.slice(0, macLen * 2);
  const fullApduHex = `${apduHeader}${commandDataHex}${macHex}`;

  const tag9F18Tlv = buildTlv('9F18', scriptId);
  const tag86Tlv = buildTlv('86', fullApduHex);
  const scriptTlv = buildTlv(params.scriptTag, tag9F18Tlv + tag86Tlv);
  const combinedDe55ResponseHex = params.tag91Tlv ? params.tag91Tlv + scriptTlv : undefined;

  const stepOffset = steps.length;
  steps.push(
    `${stepOffset + 1}. APDU Header (CLA INS P1 P2 Lc): ${apduHeader} (Lc = ${dataBytes}B data + ${macLen}B MAC)`,
    `${stepOffset + 2}. MAC Input (Header || ATC || ARQC || Data): ${macInputHex}`,
    `${stepOffset + 3}. Retail MAC (SK-SMI, ISO 9797-1 Alg 3) = ${fullMac} → truncated (${macLen}B) = ${macHex}`,
    `${stepOffset + 4}. Tag 86 Command APDU = ${fullApduHex}`,
    `${stepOffset + 5}. Wrapped Tag ${params.scriptTag} Template = ${scriptTlv}`
  );

  return {
    scriptTag: params.scriptTag,
    scriptId,
    commandLabel: cmd.label,
    apduHeader,
    commandDataHex,
    macInputHex,
    macHex,
    fullApduHex,
    tag86Tlv,
    tag9F18Tlv,
    scriptTlv,
    combinedDe55ResponseHex,
    steps,
  };
}
