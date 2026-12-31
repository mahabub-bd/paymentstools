const cleanHex = (input: string): string => input.replace(/\s+/g, '').toUpperCase();

const hexToBytes = (hex: string): Uint8Array => {
  const c = cleanHex(hex);
  const out = new Uint8Array(c.length / 2);
  for (let i = 0; i < c.length; i += 2) {
    out[i / 2] = parseInt(c.substring(i, i + 2), 16);
  }
  return out;
};

const B64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function base64ToHex(input: string): string {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/').replace(/\s+/g, '');
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(normalized) || normalized.length === 0) {
    throw new Error('Invalid Base64 CAVV/AAV value');
  }
  const clean = normalized.replace(/=+$/, '');
  const bytes: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (let i = 0; i < clean.length; i++) {
    const val = B64_CHARS.indexOf(clean[i]);
    if (val < 0) throw new Error('Invalid Base64 character in CAVV/AAV');
    buffer = (buffer << 6) | val;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >> bits) & 0xff);
    }
  }
  return bytes.map((b) => b.toString(16).toUpperCase().padStart(2, '0')).join('');
}

/**
 * EMV 3-D Secure (3DS 2.x — 2.1.0 / 2.2.0 / 2.3.1) Inspector
 * - Parses & validates AReq, ARes, CReq, CRes, RReq, RRes, Erro JSON payloads
 * - Decodes ECI codes per card network (Visa, Mastercard, Amex, JCB, UnionPay, Discover, TakaPay)
 * - Decodes transStatus & transStatusReason codes
 * - Decodes Base64 or Hex CAVV / AAV / AEVV (20 bytes = 40 hex chars)
 */

export type ThreeDsScheme = 'visa' | 'mastercard' | 'amex' | 'jcb' | 'unionpay' | 'discover' | 'takapay' | 'unknown';

export interface EciInfo {
  eci: string;
  scheme: ThreeDsScheme;
  schemeLabel: string;
  meaning: string;
  liabilityShift: 'issuer' | 'merchant' | 'partial' | 'unknown';
  liabilityLabel: string;
}

export interface TransStatusInfo {
  code: string;
  title: string;
  description: string;
  tone: 'success' | 'warning' | 'danger' | 'info';
}

export interface CavvDecodedInfo {
  rawInput: string;
  encoding: 'base64' | 'hex';
  hex: string;
  byteLength: number;
  controlByte: string;
  versionHint: string;
  schemeFormat: string;
  authResultCode?: string;
  authResultMeaning?: string;
  secondFactorCode?: string;
  secondFactorMeaning?: string;
  keyIndicator?: string;
  cvvOrMacHex?: string;
  unpredictableOrCounterHex?: string;
  fields: { label: string; value: string; note?: string }[];
}

export interface ThreeDsValidationIssue {
  severity: 'error' | 'warning';
  field: string;
  message: string;
}

export interface ThreeDsInspectionResult {
  messageType: string;
  messageVersion: string;
  scheme: ThreeDsScheme;
  schemeLabel: string;
  deviceChannelLabel?: string;
  messageCategoryLabel?: string;
  formattedAmount?: string;
  eciInfo?: EciInfo;
  transStatusInfo?: TransStatusInfo;
  transStatusReasonCode?: string;
  transStatusReasonMeaning?: string;
  cavvInfo?: CavvDecodedInfo;
  ids: { label: string; value: string; validUuid: boolean }[];
  keyFields: { label: string; value: string }[];
  issues: ThreeDsValidationIssue[];
  parsedJson: Record<string, unknown>;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const TRANS_STATUS_MAP: Record<string, TransStatusInfo> = {
  Y: {
    code: 'Y',
    title: 'Authentication / Account Verification Successful',
    description: 'Cardholder authenticated cleanly (frictionless or challenge passed). Proceed with authorization using ECI + CAVV.',
    tone: 'success',
  },
  N: {
    code: 'N',
    title: 'Not Authenticated / Account Not Verified',
    description: 'Transaction denied by issuer/ACS. Do not proceed with authorization.',
    tone: 'danger',
  },
  U: {
    code: 'U',
    title: 'Authentication Could Not Be Performed',
    description: 'Technical or system problem prevented authentication. Check transStatusReason and merchant risk policy.',
    tone: 'warning',
  },
  A: {
    code: 'A',
    title: 'Attempts Processing Performed',
    description: 'Cardholder was not enrolled or ACS unavailable, but proof of attempted authentication (CAVV/ECI) was generated.',
    tone: 'info',
  },
  C: {
    code: 'C',
    title: 'Challenge Required',
    description: 'ACS requires interactive cardholder authentication (OTP, biometric, app push). Send CReq to acsURL.',
    tone: 'warning',
  },
  D: {
    code: 'D',
    title: 'Challenge Required — Decoupled Confirmed',
    description: 'Decoupled authentication initiated (out-of-band banking app approval). Wait for RReq.',
    tone: 'warning',
  },
  R: {
    code: 'R',
    title: 'Authentication Rejected',
    description: 'Issuer rejected authentication and requests that authorization NOT be attempted.',
    tone: 'danger',
  },
  I: {
    code: 'I',
    title: 'Informational Only (3DS Requestor Challenge Preference Acknowledged)',
    description: '3RI / informational check only — no active authentication proof returned.',
    tone: 'info',
  },
};

export const TRANS_STATUS_REASON_MAP: Record<string, string> = {
  '01': 'Card authentication failed',
  '02': 'Unknown Device',
  '03': 'Unsupported Device',
  '04': 'Exceeds authentication frequency limit',
  '05': 'Expired card',
  '06': 'Invalid card number',
  '07': 'Invalid transaction',
  '08': 'No Card record',
  '09': 'Security failure',
  '10': 'Stolen card',
  '11': 'Suspected fraud',
  '12': 'Transaction not permitted to cardholder',
  '13': 'Cardholder not enrolled in service',
  '14': 'Transaction timed out at the ACS',
  '15': 'Low confidence',
  '16': 'Medium confidence',
  '17': 'High confidence',
  '18': 'Very High confidence',
  '19': 'Exceeds ACS maximum challenges',
  '20': 'Non-Payment transaction not supported',
  '21': '3RI transaction not supported',
  '22': 'ACS technical issue',
  '23': 'Decoupled Authentication required by ACS but not requested by 3DS Requestor',
  '24': '3DS Requestor Decoupled Max Expiry Time exceeded',
  '25': 'Decoupled Authentication was provided insufficient time to authenticate cardholder',
  '26': 'Authentication attempted but not performed by the cardholder',
  '80': 'DS / Scheme-specific reason (e.g., Visa/MC risk rule)',
  '81': 'DS / Scheme-specific reason (ACS timeout / fallback)',
};

const DEVICE_CHANNEL_MAP: Record<string, string> = {
  '01': '01 — App-based (APP)',
  '02': '02 — Browser-based (BRW)',
  '03': '03 — 3DS Requestor Initiated (3RI)',
};

const MESSAGE_CATEGORY_MAP: Record<string, string> = {
  '01': '01 — Payment Authentication (PA)',
  '02': '02 — Non-Payment Authentication (NPA)',
};

const ACS_UI_TYPE_MAP: Record<string, string> = {
  '01': '01 — Text (OTP / Password Input)',
  '02': '02 — Single Select',
  '03': '03 — Multi Select',
  '04': '04 — Out-of-Band (OOB / App Push)',
  '05': '05 — HTML Other (Browser / WebView)',
};

const RESULTS_STATUS_MAP: Record<string, string> = {
  '01': '01 — RReq received for further processing',
  '02': '02 — CRes could not be sent to 3DS Requestor',
  '03': '03 — RReq could not be processed / transaction mismatch',
};

const CURRENCY_ALPHA: Record<string, string> = {
  '050': 'BDT',
  '840': 'USD',
  '978': 'EUR',
  '826': 'GBP',
  '356': 'INR',
  '784': 'AED',
  '682': 'SAR',
  '702': 'SGD',
  '392': 'JPY',
};

const SCHEME_LABELS: Record<ThreeDsScheme, string> = {
  visa: 'Visa (Visa Secure)',
  mastercard: 'Mastercard (Identity Check)',
  amex: 'American Express (SafeKey)',
  jcb: 'JCB (J/Secure)',
  unionpay: 'UnionPay (3DS)',
  discover: 'Discover (ProtectBuy)',
  takapay: 'TakaPay (POS/ATM Only — No 3DS)',
  unknown: 'Generic / EMVCo 3DS',
};

export function detectSchemeFromPanOrEci(pan?: string, eci?: string): ThreeDsScheme {
  const digits = (pan || '').replace(/\D/g, '');
  if (/^4/.test(digits)) return 'visa';
  if (/^(5[1-5]|222[1-9]|22[3-9]\d|2[3-6]\d{2}|27[01]\d|2720)/.test(digits)) return 'mastercard';
  if (/^6400/.test(digits)) return 'takapay';
  if (/^3[47]/.test(digits)) return 'amex';
  if (/^62/.test(digits)) return 'unionpay';
  if (/^35(2[89]|[3-8]\d)/.test(digits)) return 'jcb';
  if (/^(6011|64[4-9]|65)/.test(digits)) return 'discover';
  const cleanEci = (eci || '').trim().padStart(2, '0');
  if (cleanEci === '01' || cleanEci === '02') return 'mastercard';
  if (cleanEci === '05' || cleanEci === '06') return 'visa';
  return 'unknown';
}

export function decodeEci(eciRaw: string, schemeHint: ThreeDsScheme = 'unknown'): EciInfo {
  const eci = eciRaw.trim().padStart(2, '0');
  const scheme: ThreeDsScheme =
    schemeHint !== 'unknown'
      ? schemeHint
      : eci === '01' || eci === '02'
        ? 'mastercard'
        : eci === '05' || eci === '06'
          ? 'visa'
          : 'unknown';
  const schemeLabel = SCHEME_LABELS[scheme];

  if (scheme === 'mastercard') {
    if (eci === '02') {
      return {
        eci,
        scheme,
        schemeLabel,
        meaning: 'Fully Authenticated (Mastercard Identity Check — SPA2/AAV verified)',
        liabilityShift: 'issuer',
        liabilityLabel: 'Issuer Liability Shift',
      };
    }
    if (eci === '01') {
      return {
        eci,
        scheme,
        schemeLabel,
        meaning: 'Attempts Authentication (Mastercard Merchant-Attempted / Non-participating Issuer)',
        liabilityShift: 'partial',
        liabilityLabel: 'Issuer Liability (Attempts)',
      };
    }
    if (eci === '00') {
      return {
        eci,
        scheme,
        schemeLabel,
        meaning: 'Not Authenticated / Authentication Failed or Not Performed',
        liabilityShift: 'merchant',
        liabilityLabel: 'Merchant Liability',
      };
    }
  }

  // Visa, Amex, JCB, UnionPay, Discover (05 / 06 / 07 convention)
  if (eci === '05') {
    return {
      eci,
      scheme,
      schemeLabel,
      meaning: 'Fully Authenticated (Cardholder verified by ACS — CAVV present)',
      liabilityShift: 'issuer',
      liabilityLabel: 'Issuer Liability Shift',
    };
  }
  if (eci === '06') {
    return {
      eci,
      scheme,
      schemeLabel,
      meaning: 'Authentication Attempted (Issuer/Cardholder not enrolled — Proof of Attempt CAVV)',
      liabilityShift: 'partial',
      liabilityLabel: 'Issuer Liability (Attempts)',
    };
  }
  if (eci === '07') {
    return {
      eci,
      scheme,
      schemeLabel,
      meaning: 'Not Authenticated / Standard SSL E-Commerce (No 3DS Liability Shift)',
      liabilityShift: 'merchant',
      liabilityLabel: 'Merchant Liability',
    };
  }
  if (eci === '00') {
    return {
      eci,
      scheme,
      schemeLabel,
      meaning: 'Not Authenticated / No 3DS Proof',
      liabilityShift: 'merchant',
      liabilityLabel: 'Merchant Liability',
    };
  }

  return {
    eci,
    scheme,
    schemeLabel,
    meaning: `Non-standard or regional ECI value (${eci})`,
    liabilityShift: 'unknown',
    liabilityLabel: 'Verify Scheme Spec',
  };
}

const VISA_CAVV_RESULT_CODES: Record<string, string> = {
  '0': '0 — Failed / Authentication Not Completed',
  '1': '1 — Failed (Attempts)',
  '2': '2 — Passed (Successful Cardholder Authentication)',
  '3': '3 — Passed (Attempts Authentication — DS generated)',
  '4': '4 — Passed (Attempts — ACS generated)',
  '5': '5 — Reserved',
  '6': '6 — Auth Not Performed (Error)',
  '7': '7 — Passed (Frictionless / Risk-Based)',
  '8': '8 — Passed (Biometric / FIDO)',
  '9': '9 — Passed (Out-of-Band / Decoupled)',
  A: 'A — Passed (Cardholder Authentication — 3DS 2.x)',
};

const SECOND_FACTOR_MAP: Record<string, string> = {
  '0': '0 — No Second Factor / Frictionless',
  '1': '1 — Password / Static KBA',
  '2': '2 — Dynamic OTP (SMS / Email / Token)',
  '3': '3 — Hardware / Software Token',
  '4': '4 — Biometric / FIDO / App Push',
  '5': '5 — Out-of-Band / Decoupled App',
  '6': '6 — Issuer Risk Engine (Frictionless RBA)',
  '7': '7 — Cardholder Exemption / Whitelist',
  '8': '8 — Delegated Authentication',
};

export function decodeBase64OrHexCavv(input: string, schemeHint: ThreeDsScheme = 'unknown'): CavvDecodedInfo {
  const trimmed = input.trim();
  if (!trimmed) throw new Error('Provide a Base64 (28 chars) or Hex (40 chars) CAVV / AAV value');

  let hex = '';
  let encoding: 'base64' | 'hex' = 'base64';

  const strippedHex = cleanHex(trimmed);
  if (/^[0-9A-F]{40}$/.test(strippedHex)) {
    hex = strippedHex;
    encoding = 'hex';
  } else {
    hex = base64ToHex(trimmed);
    encoding = 'base64';
  }

  if (hex.length < 4 || hex.length % 2 !== 0) {
    throw new Error('Decoded CAVV/AAV payload is empty or invalid length');
  }

  const bytes = hexToBytes(hex);
  const controlByte = hex.slice(0, 2);
  const versionNibble = hex[0];
  const fields: { label: string; value: string; note?: string }[] = [
    { label: 'Hex Value', value: hex, note: `${bytes.length} bytes (${bytes.length * 8} bits)` },
    { label: 'Byte 0 (Control / Version)', value: `0x${controlByte}`, note: `High nibble: 0x${versionNibble}` },
  ];

  // Standard 20-byte (40 hex) Visa / EMVCo 3DS 2.x CAVV (Format 7 / 3DS2 0x00..0x03)
  let versionHint = 'EMVCo 3DS 2.x Authentication Value';
  let schemeFormat = SCHEME_LABELS[schemeHint];
  let authResultCode: string | undefined;
  let authResultMeaning: string | undefined;
  let secondFactorCode: string | undefined;
  let secondFactorMeaning: string | undefined;
  let keyIndicator: string | undefined;
  let cvvOrMacHex: string | undefined;
  let unpredictableOrCounterHex: string | undefined;

  if (schemeHint === 'mastercard' || controlByte === '6A' || controlByte === '6B') {
    schemeFormat = 'Mastercard SPA2 / AAV (20 bytes)';
    versionHint = `SPA2 Control Byte 0x${controlByte}`;
    const hmacLen = Math.min(hex.length, 40);
    const acsCounter = hex.slice(2, 10);
    const macPart = hex.slice(10, hmacLen);
    unpredictableOrCounterHex = acsCounter;
    cvvOrMacHex = macPart;
    fields.push(
      { label: 'ACS / DS Counter & Flags', value: acsCounter || '—', note: 'Bytes 1–4' },
      { label: 'SPA2 Cryptogram / MAC', value: macPart || '—', note: 'Bytes 5–19' }
    );
  } else if (bytes.length === 20) {
    // Visa / EMVCo 3DS 2.x CAVV (20 bytes) — Control byte 00/01/02/03 or 07
    schemeFormat = 'Visa / EMVCo 3DS 2.x CAVV (20 bytes)';
    versionHint = controlByte === '00' || controlByte === '01' || controlByte === '02' || controlByte === '03'
      ? `3DS 2.x CAVV Version (0x${controlByte})`
      : `CAVV Control Byte 0x${controlByte}`;
    authResultCode = hex[2];
    authResultMeaning = VISA_CAVV_RESULT_CODES[authResultCode] || `Code 0x${authResultCode}`;
    secondFactorCode = hex[3];
    secondFactorMeaning = SECOND_FACTOR_MAP[secondFactorCode] || `Factor 0x${secondFactorCode}`;
    keyIndicator = hex.slice(4, 6);
    cvvOrMacHex = hex.slice(6, 14);
    unpredictableOrCounterHex = hex.slice(14, 22);
    const trailing = hex.slice(22, 40);
    fields.push(
      { label: 'Authentication Result Code', value: authResultCode, note: authResultMeaning },
      { label: 'Second Factor Auth Code', value: secondFactorCode, note: secondFactorMeaning },
      { label: 'CAVV Key Indicator', value: `0x${keyIndicator}`, note: 'Byte 2 (ACS Signing Key ID)' },
      { label: 'CAVV Cryptogram / CVV2-MAC', value: cvvOrMacHex, note: 'Bytes 3–6 (4 bytes)' },
      { label: 'Unpredictable Number / Nonce', value: unpredictableOrCounterHex, note: 'Bytes 7–10 (4 bytes)' },
      { label: 'Authentication Tracking / Reserved', value: trailing, note: 'Bytes 11–19 (9 bytes)' }
    );
  } else {
    fields.push({ label: 'Payload Body', value: hex.slice(2), note: `${bytes.length - 1} remaining bytes` });
  }

  return {
    rawInput: trimmed,
    encoding,
    hex,
    byteLength: bytes.length,
    controlByte,
    versionHint,
    schemeFormat,
    authResultCode,
    authResultMeaning,
    secondFactorCode,
    secondFactorMeaning,
    keyIndicator,
    cvvOrMacHex,
    unpredictableOrCounterHex,
    fields,
  };
}

const REQUIRED_FIELDS_BY_TYPE: Record<string, string[]> = {
  AReq: [
    'messageType',
    'messageVersion',
    'threeDSServerTransID',
    'acctNumber',
    'deviceChannel',
    'messageCategory',
    'purchaseAmount',
    'purchaseCurrency',
    'purchaseExponent',
    'merchantName',
    'mcc',
  ],
  ARes: ['messageType', 'messageVersion', 'threeDSServerTransID', 'dsTransID', 'acsTransID', 'transStatus'],
  CReq: ['messageType', 'messageVersion', 'threeDSServerTransID', 'acsTransID', 'challengeWindowSize'],
  CRes: ['messageType', 'messageVersion', 'threeDSServerTransID', 'acsTransID', 'challengeCompletionInd'],
  RReq: ['messageType', 'messageVersion', 'threeDSServerTransID', 'dsTransID', 'acsTransID', 'transStatus'],
  RRes: ['messageType', 'messageVersion', 'threeDSServerTransID', 'dsTransID', 'acsTransID', 'resultsStatus'],
};

export function inspectThreeDsMessage(rawJson: string): ThreeDsInspectionResult {
  const trimmed = rawJson.trim();
  if (!trimmed) throw new Error('Paste a 3DS 2.x JSON payload (AReq, ARes, CReq, CRes, RReq, or RRes)');

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch (err) {
    throw new Error(`Invalid JSON syntax: ${(err as Error).message}`);
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('3DS 2.x message must be a JSON object');
  }

  const obj = parsed as Record<string, unknown>;
  const getStr = (k: string) => (typeof obj[k] === 'string' ? (obj[k] as string) : typeof obj[k] === 'number' ? String(obj[k]) : '');

  const messageType = getStr('messageType') || 'Unknown';
  const messageVersion = getStr('messageVersion') || '—';
  const acctNumber = getStr('acctNumber');
  const eci = getStr('eci');
  const scheme = detectSchemeFromPanOrEci(acctNumber, eci);
  const schemeLabel = SCHEME_LABELS[scheme];

  const issues: ThreeDsValidationIssue[] = [];

  if (scheme === 'takapay') {
    issues.push({
      severity: 'error',
      field: 'acctNumber',
      message: 'TakaPay (6400xx) does not support 3DS 2.x / e-commerce transactions (domestic POS/ATM only)',
    });
  }

  // Required fields check
  const reqFields = REQUIRED_FIELDS_BY_TYPE[messageType];
  if (!reqFields) {
    issues.push({
      severity: 'warning',
      field: 'messageType',
      message: `Unrecognized messageType "${messageType}". Expected AReq, ARes, CReq, CRes, RReq, or RRes.`,
    });
  } else {
    for (const field of reqFields) {
      if (obj[field] === undefined || obj[field] === null || obj[field] === '') {
        issues.push({ severity: 'error', field, message: `Missing required ${messageType} field "${field}"` });
      }
    }
  }

  if (messageVersion && !/^2\.[123]\.\d+$/.test(messageVersion)) {
    issues.push({
      severity: 'warning',
      field: 'messageVersion',
      message: `Unusual messageVersion "${messageVersion}" (expected 2.1.0, 2.2.0, or 2.3.1)`,
    });
  }

  // UUID transaction IDs
  const idKeys: [string, string][] = [
    ['threeDSServerTransID', '3DS Server Trans ID'],
    ['dsTransID', 'DS Trans ID'],
    ['acsTransID', 'ACS Trans ID'],
    ['sdkTransID', 'SDK Trans ID'],
  ];
  const ids: ThreeDsInspectionResult['ids'] = [];
  for (const [key, label] of idKeys) {
    const val = getStr(key);
    if (val) {
      const validUuid = UUID_REGEX.test(val);
      ids.push({ label, value: val, validUuid });
      if (!validUuid) {
        issues.push({ severity: 'error', field: key, message: `${key} is not a valid canonical RFC 4122 UUID` });
      }
    }
  }

  // Amount formatting
  const rawAmt = getStr('purchaseAmount');
  const rawExp = getStr('purchaseExponent');
  const rawCur = getStr('purchaseCurrency');
  let formattedAmount: string | undefined;
  if (rawAmt) {
    const exp = rawExp ? parseInt(rawExp, 10) : 2;
    const num = Number(rawAmt) / Math.pow(10, Number.isNaN(exp) ? 2 : exp);
    const curAlpha = CURRENCY_ALPHA[rawCur.padStart(3, '0')] || (rawCur ? `ISO ${rawCur}` : '');
    formattedAmount = `${curAlpha ? curAlpha + ' ' : ''}${num.toLocaleString('en-US', {
      minimumFractionDigits: Number.isNaN(exp) ? 2 : exp,
      maximumFractionDigits: Number.isNaN(exp) ? 2 : exp,
    })}`;
  }

  // ECI
  const eciInfo = eci ? decodeEci(eci, scheme) : undefined;

  // transStatus & transStatusReason
  const ts = getStr('transStatus');
  const transStatusInfo = ts
    ? TRANS_STATUS_MAP[ts] || {
        code: ts,
        title: `Unknown transStatus (${ts})`,
        description: 'Non-standard EMVCo transStatus value.',
        tone: 'info' as const,
      }
    : undefined;

  const tsr = getStr('transStatusReason');
  const transStatusReasonMeaning = tsr ? TRANS_STATUS_REASON_MAP[tsr] || `Scheme / ACS specific reason (${tsr})` : undefined;

  // Note: CRes is front-channel (browser/SDK) and never carries CAVV/authenticationValue (sent back-channel in RReq)
  if ((ts === 'Y' || ts === 'A') && messageType !== 'CRes' && !getStr('authenticationValue')) {
    issues.push({
      severity: 'warning',
      field: 'authenticationValue',
      message: `transStatus="${ts}" normally requires a 20-byte Base64 authenticationValue (CAVV/AAV)`,
    });
  }
  if (messageType === 'CRes') {
    const cci = getStr('challengeCompletionInd');
    if (cci === 'Y' && !ts) {
      issues.push({
        severity: 'error',
        field: 'transStatus',
        message: 'Final CRes (challengeCompletionInd="Y") requires transStatus',
      });
    }
    if (cci === 'N' && !getStr('acsUiType') && !getStr('acsHTML')) {
      issues.push({
        severity: 'warning',
        field: 'acsUiType',
        message: 'In-progress CRes (challengeCompletionInd="N") should specify acsUiType or acsHTML',
      });
    }
  }
  if (ts === 'C' && messageType === 'ARes' && !getStr('acsURL')) {
    issues.push({
      severity: 'error',
      field: 'acsURL',
      message: 'Challenge flow (transStatus="C") requires acsURL in ARes',
    });
  }

  // CAVV / authenticationValue
  const authVal = getStr('authenticationValue');
  let cavvInfo: CavvDecodedInfo | undefined;
  if (authVal) {
    try {
      cavvInfo = decodeBase64OrHexCavv(authVal, scheme);
      if (cavvInfo.byteLength !== 20) {
        issues.push({
          severity: 'warning',
          field: 'authenticationValue',
          message: `Decoded CAVV/AAV is ${cavvInfo.byteLength} bytes (EMVCo 3DS 2.x standard is 20 bytes)`,
        });
      }
    } catch (err) {
      issues.push({ severity: 'error', field: 'authenticationValue', message: (err as Error).message });
    }
  }

  const deviceChannel = getStr('deviceChannel');
  const messageCategory = getStr('messageCategory');

  const keyFields: { label: string; value: string }[] = [];
  if (acctNumber) {
    const masked =
      acctNumber.length >= 12
        ? `${acctNumber.slice(0, 6)}${'*'.repeat(acctNumber.length - 10)}${acctNumber.slice(-4)}`
        : acctNumber;
    keyFields.push({ label: 'PAN (Masked)', value: masked });
  }
  if (getStr('cardExpiryDate')) keyFields.push({ label: 'Card Expiry (YYMM)', value: getStr('cardExpiryDate') });
  if (getStr('merchantName')) keyFields.push({ label: 'Merchant', value: `${getStr('merchantName')} (MCC ${getStr('mcc') || '—'})` });
  if (getStr('acquirerBIN')) keyFields.push({ label: 'Acquirer BIN / MID', value: `${getStr('acquirerBIN')} / ${getStr('acquirerMerchantID') || '—'}` });
  if (getStr('authenticationType')) keyFields.push({ label: 'Authentication Type', value: getStr('authenticationType') });
  if (getStr('acsChallengeMandated')) keyFields.push({ label: 'ACS Challenge Mandated', value: getStr('acsChallengeMandated') });
  if (getStr('acsURL')) keyFields.push({ label: 'ACS URL', value: getStr('acsURL') });
  if (getStr('challengeWindowSize')) keyFields.push({ label: 'Challenge Window Size', value: getStr('challengeWindowSize') });
  if (getStr('challengeCompletionInd')) {
    const cci = getStr('challengeCompletionInd');
    keyFields.push({
      label: 'Challenge Completion',
      value: cci === 'Y' ? 'Y — Final CRes (Challenge Completed)' : cci === 'N' ? 'N — Challenge In Progress (Show UI)' : cci,
    });
  }
  if (getStr('acsUiType')) {
    const ui = getStr('acsUiType');
    keyFields.push({ label: 'ACS UI Type', value: ACS_UI_TYPE_MAP[ui] || ui });
  }
  if (getStr('acsCounterAtoS')) keyFields.push({ label: 'ACS → SDK Counter', value: getStr('acsCounterAtoS') });
  if (getStr('challengeInfoHeader')) keyFields.push({ label: 'Challenge Header', value: getStr('challengeInfoHeader') });
  if (getStr('challengeInfoLabel')) keyFields.push({ label: 'Challenge Prompt', value: getStr('challengeInfoLabel') });
  if (getStr('resultsStatus')) {
    const rs = getStr('resultsStatus');
    keyFields.push({ label: 'Results Status (RRes)', value: RESULTS_STATUS_MAP[rs] || rs });
  }
  if (getStr('interactionCounter')) keyFields.push({ label: 'Interaction Counter', value: getStr('interactionCounter') });
  if (getStr('dsReferenceNumber')) keyFields.push({ label: 'DS Reference', value: getStr('dsReferenceNumber') });
  if (getStr('acsReferenceNumber')) keyFields.push({ label: 'ACS Reference', value: getStr('acsReferenceNumber') });

  return {
    messageType,
    messageVersion,
    scheme,
    schemeLabel,
    deviceChannelLabel: deviceChannel ? DEVICE_CHANNEL_MAP[deviceChannel] || deviceChannel : undefined,
    messageCategoryLabel: messageCategory ? MESSAGE_CATEGORY_MAP[messageCategory] || messageCategory : undefined,
    formattedAmount,
    eciInfo,
    transStatusInfo,
    transStatusReasonCode: tsr || undefined,
    transStatusReasonMeaning,
    cavvInfo,
    ids,
    keyFields,
    issues,
    parsedJson: obj,
  };
}

export const THREE_DS_SAMPLES: Record<string, { label: string; json: string }> = {
  areq: {
    label: 'AReq (2.2.0 Browser)',
    json: JSON.stringify(
      {
        messageType: 'AReq',
        messageVersion: '2.2.0',
        threeDSServerTransID: '8a880dc0-d2d2-4067-bcb1-b08d1690b26e',
        deviceChannel: '02',
        messageCategory: '01',
        acctNumber: '4532015112830366',
        cardExpiryDate: '2912',
        purchaseAmount: '250000',
        purchaseCurrency: '050',
        purchaseExponent: '2',
        purchaseDate: '20261231173000',
        merchantName: 'DHAKA TECH MART',
        mcc: '5732',
        merchantCountryCode: '050',
        acquirerBIN: '480177',
        acquirerMerchantID: 'MERCH000123456',
        threeDSRequestorChallengeInd: '01',
        browserIP: '103.112.54.18',
      },
      null,
      2
    ),
  },
  ares_y: {
    label: 'ARes (Approved Y)',
    json: JSON.stringify(
      {
        messageType: 'ARes',
        messageVersion: '2.2.0',
        threeDSServerTransID: '8a880dc0-d2d2-4067-bcb1-b08d1690b26e',
        dsTransID: 'f25084f0-5b16-4c0a-ae5d-b24808a95e4b',
        acsTransID: '13c701a3-5a88-4c45-89e9-ef65e50a8bf9',
        acsReferenceNumber: '3DS_LOA_ACS_020200_00412',
        dsReferenceNumber: 'EMVCo.DS.220.001',
        transStatus: 'Y',
        eci: '05',
        authenticationType: '01',
        authenticationValue: 'AAIBAgE3hZJxIhQAAAEAAAAAAAA=',
      },
      null,
      2
    ),
  },
  ares_c: {
    label: 'ARes (Challenge C)',
    json: JSON.stringify(
      {
        messageType: 'ARes',
        messageVersion: '2.2.0',
        threeDSServerTransID: '8a880dc0-d2d2-4067-bcb1-b08d1690b26e',
        dsTransID: 'f25084f0-5b16-4c0a-ae5d-b24808a95e4b',
        acsTransID: '13c701a3-5a88-4c45-89e9-ef65e50a8bf9',
        transStatus: 'C',
        acsChallengeMandated: 'Y',
        authenticationType: '02',
        acsURL: 'https://acs.issuer-sandbox.example/3ds/challenge',
      },
      null,
      2
    ),
  },
  creq: {
    label: 'CReq',
    json: JSON.stringify(
      {
        messageType: 'CReq',
        messageVersion: '2.2.0',
        threeDSServerTransID: '8a880dc0-d2d2-4067-bcb1-b08d1690b26e',
        acsTransID: '13c701a3-5a88-4c45-89e9-ef65e50a8bf9',
        challengeWindowSize: '04',
        messageExtension: [],
      },
      null,
      2
    ),
  },
  cres_ui: {
    label: 'CRes (OTP UI)',
    json: JSON.stringify(
      {
        messageType: 'CRes',
        messageVersion: '2.2.0',
        threeDSServerTransID: '8a880dc0-d2d2-4067-bcb1-b08d1690b26e',
        acsTransID: '13c701a3-5a88-4c45-89e9-ef65e50a8bf9',
        acsCounterAtoS: '001',
        acsUiType: '01',
        challengeCompletionInd: 'N',
        challengeInfoHeader: 'One-Time Passcode Verification',
        challengeInfoLabel: 'Enter the 6-digit SMS OTP sent to +88017****99',
        submitAuthenticationLabel: 'Verify & Pay',
      },
      null,
      2
    ),
  },
  cres_done: {
    label: 'CRes (Final Y)',
    json: JSON.stringify(
      {
        messageType: 'CRes',
        messageVersion: '2.2.0',
        threeDSServerTransID: '8a880dc0-d2d2-4067-bcb1-b08d1690b26e',
        acsTransID: '13c701a3-5a88-4c45-89e9-ef65e50a8bf9',
        acsCounterAtoS: '002',
        challengeCompletionInd: 'Y',
        transStatus: 'Y',
      },
      null,
      2
    ),
  },
  rreq: {
    label: 'RReq (MC Auth)',
    json: JSON.stringify(
      {
        messageType: 'RReq',
        messageVersion: '2.2.0',
        threeDSServerTransID: '8a880dc0-d2d2-4067-bcb1-b08d1690b26e',
        dsTransID: 'f25084f0-5b16-4c0a-ae5d-b24808a95e4b',
        acsTransID: '13c701a3-5a88-4c45-89e9-ef65e50a8bf9',
        messageCategory: '01',
        transStatus: 'Y',
        transStatusReason: '18',
        eci: '02',
        interactionCounter: '01',
        authenticationType: '02',
        authenticationValue: 'agEBAwRWeJCrze8SNFZ4kKvN7xI=',
      },
      null,
      2
    ),
  },
  rres: {
    label: 'RRes (Ack 01)',
    json: JSON.stringify(
      {
        messageType: 'RRes',
        messageVersion: '2.2.0',
        threeDSServerTransID: '8a880dc0-d2d2-4067-bcb1-b08d1690b26e',
        dsTransID: 'f25084f0-5b16-4c0a-ae5d-b24808a95e4b',
        acsTransID: '13c701a3-5a88-4c45-89e9-ef65e50a8bf9',
        resultsStatus: '01',
      },
      null,
      2
    ),
  },
};
