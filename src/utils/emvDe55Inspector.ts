import {
  EMVTagCategory,
  parseEMVTLV,
  type EMVParseResult,
  type TLVData,
} from './iso8583VersionParser/emv-tlv';
import { cleanHex } from './paymentCrypto';

export interface DecodedBitFlag {
  byte: number;
  bit: number;
  label: string;
}

export interface De55DecodedSummary {
  rawHex: string;
  tlvResult: EMVParseResult;
  flatTags: Map<string, TLVData>;
  cryptogram?: {
    cidHex: string;
    type: 'AAC' | 'TC' | 'ARQC' | 'RFU';
    meaning: string;
    adviceRequired: boolean;
    arqcHex?: string;
    atcHex?: string;
    unpredictableNumber?: string;
  };
  amount?: {
    raw9F02?: string;
    formattedAmount?: string;
    raw9F03?: string;
    formattedOther?: string;
    currencyCode?: string;
    currencyAlpha?: string;
    countryCode?: string;
    txDate?: string;
    txType?: string;
    txTypeLabel?: string;
  };
  tvr?: { hex: string; activeFlags: DecodedBitFlag[] };
  tsi?: { hex: string; activeFlags: DecodedBitFlag[] };
  aip?: { hex: string; activeFlags: DecodedBitFlag[] };
  terminalCaps?: { hex: string; activeFlags: DecodedBitFlag[] };
  cvmResults?: {
    hex: string;
    method: string;
    condition: string;
    result: string;
    resultTone: 'success' | 'danger' | 'neutral';
  };
  iad?: {
    hex: string;
    dki?: string;
    cvrHex?: string;
    notes: string[];
  };
  aid?: string;
  panSeq?: string;
  warnings: string[];
}

const TVR_BITS: [number, number, string][] = [
  [1, 8, 'Offline data authentication was not performed'],
  [1, 7, 'SDA failed'],
  [1, 6, 'ICC data missing'],
  [1, 5, 'Card appears on terminal exception file'],
  [1, 4, 'DDA failed'],
  [1, 3, 'CDA failed'],
  [2, 8, 'ICC and terminal have different application versions'],
  [2, 7, 'Expired application'],
  [2, 6, 'Application not yet effective'],
  [2, 5, 'Requested service not allowed for card product'],
  [2, 4, 'New card'],
  [3, 8, 'Cardholder verification was not successful'],
  [3, 7, 'Unrecognised CVM'],
  [3, 6, 'PIN Try Limit exceeded'],
  [3, 5, 'PIN entry required and PIN pad not present or not working'],
  [3, 4, 'PIN entry required, PIN pad present, but PIN was not entered'],
  [3, 3, 'Online PIN entered'],
  [4, 8, 'Transaction exceeds floor limit'],
  [4, 7, 'Lower consecutive offline limit exceeded'],
  [4, 6, 'Upper consecutive offline limit exceeded'],
  [4, 5, 'Transaction selected randomly for online processing'],
  [4, 4, 'Merchant forced transaction online'],
  [5, 8, 'Default TDOL used'],
  [5, 7, 'Issuer authentication failed'],
  [5, 6, 'Script processing failed before final GENERATE AC'],
  [5, 5, 'Script processing failed after final GENERATE AC'],
];

const TSI_BITS: [number, number, string][] = [
  [1, 8, 'Offline data authentication was performed'],
  [1, 7, 'Cardholder verification was performed'],
  [1, 6, 'Card risk management was performed'],
  [1, 5, 'Issuer authentication was performed'],
  [1, 4, 'Terminal risk management was performed'],
  [1, 3, 'Script processing was performed'],
];

const AIP_BITS: [number, number, string][] = [
  [1, 7, 'SDA supported'],
  [1, 6, 'DDA supported'],
  [1, 5, 'Cardholder verification supported'],
  [1, 4, 'Terminal risk management to be performed'],
  [1, 3, 'Issuer authentication supported'],
  [1, 2, 'On-device CVM (CDCVM) supported'],
  [1, 1, 'CDA supported'],
  [2, 8, 'EMV mode contactless supported'],
];

const TERM_CAPS_BITS: [number, number, string][] = [
  [1, 8, 'Manual key entry'],
  [1, 7, 'Magnetic stripe'],
  [1, 6, 'IC with contacts'],
  [2, 8, 'Plaintext PIN for ICC verification'],
  [2, 7, 'Enciphered PIN for online verification'],
  [2, 6, 'Signature (paper)'],
  [2, 5, 'Enciphered PIN for offline verification'],
  [2, 4, 'No CVM required'],
  [3, 8, 'SDA'],
  [3, 7, 'DDA'],
  [3, 6, 'Card capture'],
  [3, 4, 'CDA'],
];

const CURRENCY_MAP: Record<string, string> = {
  '0050': 'BDT',
  '0840': 'USD',
  '0978': 'EUR',
  '0826': 'GBP',
  '0356': 'INR',
  '0784': 'AED',
  '0682': 'SAR',
  '0702': 'SGD',
  '0392': 'JPY',
  '0156': 'CNY',
  '0036': 'AUD',
  '0124': 'CAD',
  '0458': 'MYR',
};

const TX_TYPE_MAP: Record<string, string> = {
  '00': 'Purchase (Goods/Services)',
  '01': 'Cash Withdrawal',
  '09': 'Purchase with Cashback',
  '20': 'Refund',
  '30': 'Balance Inquiry',
  '31': 'Account Inquiry',
  '40': 'Account Transfer',
  '50': 'Payment',
};

const CVM_METHODS: Record<number, string> = {
  0x00: 'Fail CVM processing',
  0x01: 'Plaintext PIN verification by ICC',
  0x02: 'Enciphered PIN verified online',
  0x03: 'Plaintext PIN by ICC + Signature',
  0x04: 'Enciphered PIN verification by ICC',
  0x05: 'Enciphered PIN by ICC + Signature',
  0x1e: 'Signature (paper)',
  0x1f: 'No CVM required',
  0x3f: 'No CVM performed',
};

const CVM_CONDITIONS: Record<number, string> = {
  0x00: 'Always',
  0x01: 'If unattended cash',
  0x02: 'If not unattended cash & not manual cash & not purchase with cashback',
  0x03: 'If terminal supports the CVM',
  0x04: 'If manual cash',
  0x05: 'If purchase with cashback',
  0x06: 'If transaction is in application currency and under X value',
  0x07: 'If transaction is in application currency and over X value',
  0x08: 'If transaction is in application currency and under Y value',
  0x09: 'If transaction is in application currency and over Y value',
};

function decodeBitFlags(hex: string, table: [number, number, string][]): DecodedBitFlag[] {
  const c = cleanHex(hex);
  const flags: DecodedBitFlag[] = [];
  for (const [byteIdx, bitIdx, label] of table) {
    const start = (byteIdx - 1) * 2;
    if (start + 2 > c.length) continue;
    const byteVal = parseInt(c.substring(start, start + 2), 16);
    if ((byteVal & (1 << (bitIdx - 1))) !== 0) {
      flags.push({ byte: byteIdx, bit: bitIdx, label });
    }
  }
  return flags;
}

function flattenTags(tags: TLVData[], out: Map<string, TLVData>) {
  for (const t of tags) {
    const key = t.tag.toUpperCase();
    if (!out.has(key)) out.set(key, t);
    if (t.children && t.children.length > 0) {
      flattenTags(t.children, out);
    }
  }
}

function formatEmvAmount(raw12: string): string {
  const digits = raw12.replace(/\D/g, '');
  if (!digits) return raw12;
  const num = parseInt(digits, 10);
  if (Number.isNaN(num)) return raw12;
  return (num / 100).toFixed(2);
}

export const SAMPLE_DE55_HEX =
  '9F26084D8E7A21C091F4B29F2701809F100706010A03A020009F37041A2B3C4D9F36020042950500800480009A032612319C01009F02060000000125005F2A02005082025C009F1A0200509F34030203029F3303E0F8C89B02E8008407A00000000310105F340101';

export function inspectDe55(rawInput: string): De55DecodedSummary {
  const rawHex = cleanHex(rawInput);
  if (!rawHex) {
    throw new Error('Paste ISO 8583 Field 55 (EMV TLV) hex data to inspect');
  }
  if (rawHex.length % 2 !== 0 || !/^[0-9A-F]+$/.test(rawHex)) {
    throw new Error('Input must be valid even-length hexadecimal');
  }

  const tlvResult = parseEMVTLV(rawHex);
  const flatTags = new Map<string, TLVData>();
  flattenTags(tlvResult.tags, flatTags);

  const warnings: string[] = [];
  if (tlvResult.tags.length === 0) {
    warnings.push('No valid EMV TLV tags could be parsed from the input hex');
  }
  const getVal = (tag: string) => flatTags.get(tag)?.rawValue.toUpperCase();

  // Cryptogram (9F27, 9F26, 9F36, 9F37)
  const cidHex = getVal('9F27');
  const arqcHex = getVal('9F26');
  const atcHex = getVal('9F36');
  const unHex = getVal('9F37');
  let cryptogram: De55DecodedSummary['cryptogram'];
  if (cidHex || arqcHex) {
    const cidByte = cidHex ? parseInt(cidHex.substring(0, 2), 16) : 0x80;
    const typeBits = (cidByte >> 6) & 0x03;
    const typeMap: Record<number, { type: 'AAC' | 'TC' | 'ARQC' | 'RFU'; meaning: string }> = {
      0: { type: 'AAC', meaning: 'Application Authentication Cryptogram (Transaction Declined)' },
      1: { type: 'TC', meaning: 'Transaction Certificate (Approved Offline)' },
      2: { type: 'ARQC', meaning: 'Authorisation Request Cryptogram (Go Online)' },
      3: { type: 'RFU', meaning: 'Reserved for Future Use' },
    };
    const info = typeMap[typeBits];
    cryptogram = {
      cidHex: cidHex || '—',
      type: info.type,
      meaning: info.meaning,
      adviceRequired: (cidByte & 0x08) !== 0,
      arqcHex,
      atcHex,
      unpredictableNumber: unHex,
    };
  }

  // Amount & Currency
  const raw9F02 = getVal('9F02');
  const raw9F03 = getVal('9F03');
  const curCode = getVal('5F2A');
  const ctryCode = getVal('9F1A');
  const txDate = getVal('9A');
  const txType = getVal('9C');
  const amount: De55DecodedSummary['amount'] | undefined =
    raw9F02 || curCode || txDate || txType
      ? {
          raw9F02,
          formattedAmount: raw9F02 ? formatEmvAmount(raw9F02) : undefined,
          raw9F03,
          formattedOther: raw9F03 ? formatEmvAmount(raw9F03) : undefined,
          currencyCode: curCode,
          currencyAlpha: curCode ? CURRENCY_MAP[curCode.padStart(4, '0')] : undefined,
          countryCode: ctryCode,
          txDate:
            txDate && txDate.length === 6
              ? `20${txDate.slice(0, 2)}-${txDate.slice(2, 4)}-${txDate.slice(4, 6)}`
              : txDate,
          txType,
          txTypeLabel: txType ? TX_TYPE_MAP[txType] || `Code ${txType}` : undefined,
        }
      : undefined;

  // TVR (95)
  const tvrHex = getVal('95');
  const tvr = tvrHex ? { hex: tvrHex, activeFlags: decodeBitFlags(tvrHex, TVR_BITS) } : undefined;
  if (tvr && tvr.activeFlags.some((f) => f.label.includes('failed') || f.label.includes('Expired'))) {
    warnings.push('TVR indicates a verification failure or expired application flag');
  }

  // TSI (9B)
  const tsiHex = getVal('9B');
  const tsi = tsiHex ? { hex: tsiHex, activeFlags: decodeBitFlags(tsiHex, TSI_BITS) } : undefined;

  // AIP (82)
  const aipHex = getVal('82');
  const aip = aipHex ? { hex: aipHex, activeFlags: decodeBitFlags(aipHex, AIP_BITS) } : undefined;

  // Terminal Capabilities (9F33)
  const tcHex = getVal('9F33');
  const terminalCaps = tcHex
    ? { hex: tcHex, activeFlags: decodeBitFlags(tcHex, TERM_CAPS_BITS) }
    : undefined;

  // CVM Results (9F34)
  const cvmHex = getVal('9F34');
  let cvmResults: De55DecodedSummary['cvmResults'];
  if (cvmHex && cvmHex.length >= 6) {
    const b1 = parseInt(cvmHex.substring(0, 2), 16) & 0x3f;
    const b2 = parseInt(cvmHex.substring(2, 4), 16);
    const b3 = parseInt(cvmHex.substring(4, 6), 16);
    const resMap: Record<number, { label: string; tone: 'success' | 'danger' | 'neutral' }> = {
      0x00: { label: 'Unknown / Not Applicable', tone: 'neutral' },
      0x01: { label: 'Failed', tone: 'danger' },
      0x02: { label: 'Successful', tone: 'success' },
    };
    const resInfo = resMap[b3] || { label: `Code 0x${cvmHex.substring(4, 6)}`, tone: 'neutral' };
    cvmResults = {
      hex: cvmHex,
      method: CVM_METHODS[b1] || `Method 0x${b1.toString(16).toUpperCase().padStart(2, '0')}`,
      condition: CVM_CONDITIONS[b2] || `Condition 0x${cvmHex.substring(2, 4)}`,
      result: resInfo.label,
      resultTone: resInfo.tone,
    };
  }

  // IAD (9F10)
  const iadHex = getVal('9F10');
  let iad: De55DecodedSummary['iad'];
  if (iadHex) {
    const notes: string[] = [];
    let dki: string | undefined;
    let cvrHex: string | undefined;
    if (iadHex.length >= 14 && iadHex.startsWith('06')) {
      dki = iadHex.substring(2, 4);
      const cvn = iadHex.substring(4, 6);
      const cvr = iadHex.substring(6, 14);
      cvrHex = cvr;
      notes.push(`Visa/EMV Format A · DKI: 0x${dki} · CVN: 0x${cvn}`);
      const cvrB1 = parseInt(cvr.substring(2, 4), 16);
      if ((cvrB1 & 0x20) !== 0) notes.push('CVR: ARQC returned in 1st GENERATE AC');
      if ((cvrB1 & 0x10) !== 0) notes.push('CVR: TC returned in 1st GENERATE AC');
      if ((cvrB1 & 0x04) !== 0) notes.push('CVR: Offline PIN verification performed');
    } else if (iadHex.length >= 18) {
      dki = iadHex.substring(0, 2);
      const cvn = iadHex.substring(2, 4);
      cvrHex = iadHex.substring(4, 16);
      notes.push(`Mastercard M/Chip Format · DKI: 0x${dki} · CVN: 0x${cvn}`);
    } else {
      notes.push(`Proprietary Issuer Application Data (${iadHex.length / 2} bytes)`);
    }
    iad = { hex: iadHex, dki, cvrHex, notes };
  }

  return {
    rawHex,
    tlvResult,
    flatTags,
    cryptogram,
    amount,
    tvr,
    tsi,
    aip,
    terminalCaps,
    cvmResults,
    iad,
    aid: getVal('84') || getVal('4F') || getVal('9F06'),
    panSeq: getVal('5F34'),
    warnings,
  };
}

export { EMVTagCategory };
