import React, { useCallback, useMemo, useState } from 'react';

interface FieldDef {
  name: string;
  format: string;
  description: string;
}

// ISO 8583:1987 / 1993 / 2003 Data Element Definitions (1–128)
const ISO8583_FIELDS: Record<number, FieldDef> = {
  1: { name: 'Secondary Bitmap', format: 'b64', description: 'Presence of Secondary Bitmap (DE 65–128)' },
  2: { name: 'PAN', format: 'LLVAR..19', description: 'Primary Account Number' },
  3: { name: 'Processing Code', format: 'n6', description: 'Transaction & Account Type Code' },
  4: { name: 'Amount, Transaction', format: 'n12', description: 'Transaction Amount (minor units)' },
  5: { name: 'Amount, Settlement', format: 'n12', description: 'Settlement Amount' },
  6: { name: 'Amount, Billing', format: 'n12', description: 'Cardholder Billing Amount' },
  7: { name: 'Transmission Date/Time', format: 'n10', description: 'MMDDhhmmss (UTC)' },
  8: { name: 'Billing Fee Amount', format: 'n8', description: 'Cardholder Billing Fee' },
  9: { name: 'Settlement Conv. Rate', format: 'n8', description: 'Conversion Rate, Settlement' },
  10: { name: 'Billing Conv. Rate', format: 'n8', description: 'Conversion Rate, Cardholder Billing' },
  11: { name: 'STAN', format: 'n6', description: 'System Trace Audit Number' },
  12: { name: 'Local Time', format: 'n6', description: 'Local Transaction Time (hhmmss)' },
  13: { name: 'Local Date', format: 'n4', description: 'Local Transaction Date (MMDD)' },
  14: { name: 'Expiration Date', format: 'n4', description: 'Card Expiration Date (YYMM)' },
  15: { name: 'Settlement Date', format: 'n4', description: 'Settlement Date (MMDD)' },
  16: { name: 'Conversion Date', format: 'n4', description: 'Currency Conversion Date (MMDD)' },
  17: { name: 'Capture Date', format: 'n4', description: 'Capture Date (MMDD)' },
  18: { name: 'MCC', format: 'n4', description: 'Merchant Category Code' },
  19: { name: 'Acquiring Country', format: 'n3', description: 'Acquiring Institution Country Code' },
  20: { name: 'PAN Country', format: 'n3', description: 'PAN Extended Country Code' },
  21: { name: 'Forwarding Country', format: 'n3', description: 'Forwarding Institution Country Code' },
  22: { name: 'POS Entry Mode', format: 'n3', description: 'PAN Entry + PIN Capability' },
  23: { name: 'Card Sequence No.', format: 'n3', description: 'EMV Application PAN Sequence (5F34)' },
  24: { name: 'NII / Function Code', format: 'n3', description: 'Network International Identifier' },
  25: { name: 'POS Condition Code', format: 'n2', description: 'Point of Service Condition' },
  26: { name: 'PIN Capture Code', format: 'n2', description: 'Max PIN Length Captured' },
  27: { name: 'Auth ID Length', format: 'n1', description: 'Auth Identification Response Length' },
  28: { name: 'Transaction Fee', format: 'x+n8', description: 'Amount, Transaction Fee' },
  29: { name: 'Settlement Fee', format: 'x+n8', description: 'Amount, Settlement Fee' },
  30: { name: 'Processing Fee', format: 'x+n8', description: 'Amount, Transaction Processing Fee' },
  31: { name: 'Settlement Proc. Fee', format: 'x+n8', description: 'Amount, Settlement Processing Fee' },
  32: { name: 'Acquiring Inst. ID', format: 'LLVAR..11', description: 'Acquiring Institution ID Code' },
  33: { name: 'Forwarding Inst. ID', format: 'LLVAR..11', description: 'Forwarding Institution ID Code' },
  34: { name: 'PAN Extended', format: 'LLVAR..28', description: 'Primary Account Number Extended' },
  35: { name: 'Track 2 Data', format: 'LLVAR..37', description: 'ISO 7813 Track 2 Equivalent' },
  36: { name: 'Track 3 Data', format: 'LLLVAR..104', description: 'ISO 4909 Track 3 Data' },
  37: { name: 'RRN', format: 'an12', description: 'Retrieval Reference Number' },
  38: { name: 'Auth ID Response', format: 'an6', description: 'Approval / Authorization Code' },
  39: { name: 'Response Code', format: 'an2', description: 'Transaction Action / Decline Code' },
  40: { name: 'Service Code', format: 'an3', description: 'Service Restriction Code' },
  41: { name: 'Terminal ID (TID)', format: 'ans8', description: 'Card Acceptor Terminal ID' },
  42: { name: 'Merchant ID (MID)', format: 'ans15', description: 'Card Acceptor Identification Code' },
  43: { name: 'Acceptor Name/Loc', format: 'ans40', description: 'Merchant Name, City & Country' },
  44: { name: 'Additional Response', format: 'LLVAR..25', description: 'CVV2 / AVS / Issuer Response Data' },
  45: { name: 'Track 1 Data', format: 'LLVAR..76', description: 'ISO 7813 Track 1 Data' },
  46: { name: 'Additional Data ISO', format: 'LLLVAR..999', description: 'Additional Data — ISO' },
  47: { name: 'Additional Data Nat', format: 'LLLVAR..999', description: 'Additional Data — National' },
  48: { name: 'Additional Data Pvt', format: 'LLLVAR..999', description: 'Additional Data — Private / Scheme' },
  49: { name: 'Currency, Txn', format: 'a3/n3', description: 'ISO 4217 Transaction Currency' },
  50: { name: 'Currency, Settlement', format: 'a3/n3', description: 'ISO 4217 Settlement Currency' },
  51: { name: 'Currency, Billing', format: 'a3/n3', description: 'ISO 4217 Cardholder Billing Currency' },
  52: { name: 'PIN Data', format: 'b64', description: 'Encrypted 8-byte PIN Block' },
  53: { name: 'Security Control Info', format: 'n16', description: 'Key / PIN Security Parameters' },
  54: { name: 'Additional Amounts', format: 'LLLVAR..120', description: 'Balances / Cashback / Tips' },
  55: { name: 'ICC / EMV Data', format: 'LLLVAR..999', description: 'EMV Chip TLV Tags (ARQC/ARPC)' },
  56: { name: 'Reserved ISO', format: 'LLLVAR..999', description: 'Reserved ISO (1993: Original Data)' },
  57: { name: 'Reserved National', format: 'LLLVAR..999', description: 'Reserved for National Use' },
  58: { name: 'Reserved National', format: 'LLLVAR..999', description: 'Reserved for National Use' },
  59: { name: 'Reserved National', format: 'LLLVAR..999', description: 'National / Transport Data' },
  60: { name: 'Reserved Private', format: 'LLLVAR..999', description: 'Additional POS Info (Visa F60)' },
  61: { name: 'Reserved Private', format: 'LLLVAR..999', description: 'POS Data / Issuer Data (MC DE61)' },
  62: { name: 'Reserved Private', format: 'LLLVAR..999', description: 'Custom Payment Service (Visa F62)' },
  63: { name: 'Reserved Private', format: 'LLLVAR..999', description: 'Network / Private Data (F63)' },
  64: { name: 'Primary MAC', format: 'b64', description: 'Message Authentication Code (64-bit)' },
  65: { name: 'Tertiary Bitmap', format: 'b64', description: 'Extended Bitmap Indicator (DE 129–192)' },
  66: { name: 'Settlement Code', format: 'n1', description: 'Settlement Reconciliation Status' },
  67: { name: 'Extended Payment', format: 'n2', description: 'Extended Payment Code' },
  68: { name: 'Receiving Country', format: 'n3', description: 'Receiving Institution Country Code' },
  69: { name: 'Settlement Country', format: 'n3', description: 'Settlement Institution Country Code' },
  70: { name: 'Network Mgmt Code', format: 'n3', description: '001 Logon, 002 Logoff, 301 Echo' },
  71: { name: 'Message Number', format: 'n4', description: 'Message Sequence Number' },
  72: { name: 'Message No. Last', format: 'n4', description: 'Last Message Number' },
  73: { name: 'Action Date', format: 'n6', description: 'Date, Action (YYMMDD)' },
  74: { name: 'Credits, Number', format: 'n10', description: 'Reconciliation Credit Count' },
  75: { name: 'Credits Reversal No.', format: 'n10', description: 'Credit Reversal Count' },
  76: { name: 'Debits, Number', format: 'n10', description: 'Reconciliation Debit Count' },
  77: { name: 'Debits Reversal No.', format: 'n10', description: 'Debit Reversal Count' },
  78: { name: 'Transfer Number', format: 'n10', description: 'Transfer Count' },
  79: { name: 'Transfer Reversal No.', format: 'n10', description: 'Transfer Reversal Count' },
  80: { name: 'Inquiries Number', format: 'n10', description: 'Inquiry Count' },
  81: { name: 'Authorizations No.', format: 'n10', description: 'Authorization Count' },
  82: { name: 'Credits Proc. Fee', format: 'n12', description: 'Credits Processing Fee Amount' },
  83: { name: 'Credits Txn Fee', format: 'n12', description: 'Credits Transaction Fee Amount' },
  84: { name: 'Debits Proc. Fee', format: 'n12', description: 'Debits Processing Fee Amount' },
  85: { name: 'Debits Txn Fee', format: 'n12', description: 'Debits Transaction Fee Amount' },
  86: { name: 'Credits, Amount', format: 'n16', description: 'Total Credits Amount' },
  87: { name: 'Credits Reversal Amt', format: 'n16', description: 'Total Credits Reversal Amount' },
  88: { name: 'Debits, Amount', format: 'n16', description: 'Total Debits Amount' },
  89: { name: 'Debits Reversal Amt', format: 'n16', description: 'Total Debits Reversal Amount' },
  90: { name: 'Original Data Elem.', format: 'n42', description: 'Orig MTI + STAN + DateTime + Acq/Fwd ID' },
  91: { name: 'File Update Code', format: 'an1', description: 'File Maintenance Action Code' },
  92: { name: 'File Security Code', format: 'an2', description: 'File Security Code' },
  93: { name: 'Response Indicator', format: 'an5', description: 'Response Indicator' },
  94: { name: 'Service Indicator', format: 'an7', description: 'Service Indicator' },
  95: { name: 'Replacement Amounts', format: 'an42', description: 'Actual Txn/Settlement Amounts (Partial Rev)' },
  96: { name: 'Message Security Code', format: 'b64', description: 'Key Exchange / Security Data' },
  97: { name: 'Net Settlement Amt', format: 'x+n16', description: 'Amount, Net Settlement' },
  98: { name: 'Payee', format: 'ans25', description: 'Payee Identification' },
  99: { name: 'Settlement Inst. ID', format: 'LLVAR..11', description: 'Settlement Institution ID Code' },
  100: { name: 'Receiving Inst. ID', format: 'LLVAR..11', description: 'Receiving Institution ID Code' },
  101: { name: 'File Name', format: 'LLVAR..17', description: 'File Name' },
  102: { name: 'Account ID 1', format: 'LLVAR..28', description: 'From / Source Account Identification' },
  103: { name: 'Account ID 2', format: 'LLVAR..28', description: 'To / Destination Account Identification' },
  104: { name: 'Transaction Desc.', format: 'LLLVAR..100', description: 'Transaction Description / Scheme Data' },
  105: { name: 'Reserved ISO', format: 'LLLVAR..999', description: 'Reserved for ISO Use' },
  106: { name: 'Reserved ISO', format: 'LLLVAR..999', description: 'Reserved for ISO Use' },
  107: { name: 'Reserved ISO', format: 'LLLVAR..999', description: 'Reserved for ISO Use' },
  108: { name: 'Reserved ISO', format: 'LLLVAR..999', description: 'Reserved for ISO Use' },
  109: { name: 'Reserved ISO', format: 'LLLVAR..999', description: 'Reserved for ISO Use' },
  110: { name: 'Reserved ISO', format: 'LLLVAR..999', description: 'Reserved for ISO Use' },
  111: { name: 'Reserved ISO', format: 'LLLVAR..999', description: 'Reserved for ISO Use' },
  112: { name: 'Reserved National', format: 'LLLVAR..999', description: 'Reserved for National Use' },
  113: { name: 'Reserved National', format: 'LLLVAR..999', description: 'Reserved for National Use' },
  114: { name: 'Reserved National', format: 'LLLVAR..999', description: 'Reserved for National Use' },
  115: { name: 'Reserved National', format: 'LLLVAR..999', description: 'Reserved for National Use' },
  116: { name: 'Reserved National', format: 'LLLVAR..999', description: 'Reserved for National Use' },
  117: { name: 'Reserved National', format: 'LLLVAR..999', description: 'Reserved for National Use' },
  118: { name: 'Reserved National', format: 'LLLVAR..999', description: 'Reserved for National Use' },
  119: { name: 'Reserved National', format: 'LLLVAR..999', description: 'Reserved for National Use' },
  120: { name: 'Reserved Private', format: 'LLLVAR..999', description: 'Reserved for Private Use' },
  121: { name: 'Reserved Private', format: 'LLLVAR..999', description: 'Issuer / Acquirer Private Data' },
  122: { name: 'Reserved Private', format: 'LLLVAR..999', description: 'Additional Record Data' },
  123: { name: 'POS Data Code', format: 'LLLVAR..999', description: 'AVS / Verification Data' },
  124: { name: 'Info Text', format: 'LLLVAR..999', description: 'Member Defined / Scheme Text' },
  125: { name: 'Network Mgmt Info', format: 'LLLVAR..999', description: 'Supporting / Fraud Info' },
  126: { name: 'Switch Private Data', format: 'LLLVAR..999', description: 'Visa / Switch Private Field' },
  127: { name: 'Switch Private Data', format: 'LLLVAR..999', description: 'Postilion / Switch Structured Data' },
  128: { name: 'Secondary MAC', format: 'b64', description: 'Message Authentication Code (64-bit)' },
};

const MTI_VERSIONS = [
  { code: '0', label: '0 · 1987' },
  { code: '1', label: '1 · 1993' },
  { code: '2', label: '2 · 2003' },
  { code: '8', label: '8 · National' },
];

const MTI_CLASSES = [
  { code: '1', label: '1 · Auth' },
  { code: '2', label: '2 · Financial' },
  { code: '3', label: '3 · File Action' },
  { code: '4', label: '4 · Reversal' },
  { code: '5', label: '5 · Recon' },
  { code: '6', label: '6 · Admin' },
  { code: '8', label: '8 · Network' },
];

const MTI_FUNCTIONS = [
  { code: '00', label: '00 · Request' },
  { code: '01', label: '01 · Request Repeat' },
  { code: '10', label: '10 · Response' },
  { code: '20', label: '20 · Advice' },
  { code: '21', label: '21 · Advice Repeat' },
  { code: '30', label: '30 · Advice Resp' },
];

const MTI_DESCRIPTIONS: Record<string, string> = {
  '0100': 'Authorization Request',
  '0110': 'Authorization Response',
  '0120': 'Authorization Advice',
  '0130': 'Authorization Advice Response',
  '0200': 'Financial Transaction Request',
  '0210': 'Financial Transaction Response',
  '0220': 'Financial Advice (Completion)',
  '0230': 'Financial Advice Response',
  '0400': 'Reversal Request',
  '0410': 'Reversal Response',
  '0420': 'Reversal Advice',
  '0421': 'Reversal Advice Repeat',
  '0430': 'Reversal Advice Response',
  '0800': 'Network Management Request',
  '0810': 'Network Management Response',
  '1100': 'ISO 1993 Authorization Request',
  '1110': 'ISO 1993 Authorization Response',
  '1200': 'ISO 1993 Financial Request',
  '1420': 'ISO 1993 Reversal Advice',
  '1804': 'ISO 1993 Network Management',
};

interface MessagePreset {
  id: string;
  label: string;
  mti: string;
  fields: number[];
}

const MESSAGE_PRESETS: MessagePreset[] = [
  {
    id: 'auth',
    label: '0100 Auth',
    mti: '0100',
    fields: [2, 3, 4, 7, 11, 12, 13, 14, 18, 22, 25, 32, 35, 37, 41, 42, 43, 49, 52],
  },
  {
    id: 'emv',
    label: '0200 EMV Chip',
    mti: '0200',
    fields: [2, 3, 4, 7, 11, 12, 13, 14, 18, 22, 23, 25, 32, 35, 37, 41, 42, 43, 49, 52, 55, 64],
  },
  {
    id: 'resp',
    label: '0210 Resp',
    mti: '0210',
    fields: [2, 3, 4, 7, 11, 12, 13, 32, 37, 38, 39, 41, 42, 49, 54, 55],
  },
  {
    id: 'reversal',
    label: '0420 Reversal',
    mti: '0420',
    fields: [1, 2, 3, 4, 7, 11, 12, 13, 22, 25, 32, 37, 38, 39, 41, 42, 49, 90, 95, 128],
  },
  {
    id: 'echo',
    label: '0800 Echo',
    mti: '0800',
    fields: [1, 7, 11, 70],
  },
];

function bitsToHex(bits: string): string {
  const padded = bits.padEnd(64, '0').slice(0, 64);
  return BigInt('0b' + padded).toString(16).toUpperCase().padStart(16, '0');
}

function hexToBits(hex: string): string {
  const clean = hex.replace(/[^0-9A-Fa-f]/g, '').slice(0, 16).padEnd(16, '0');
  return BigInt('0x' + clean).toString(2).padStart(64, '0');
}

function fieldsToBitmaps(fields: number[]): { primary: string; secondary: string } {
  const p = Array(64).fill('0');
  const s = Array(64).fill('0');
  let hasSecondary = false;
  fields.forEach((f) => {
    if (f >= 1 && f <= 64) p[f - 1] = '1';
    else if (f >= 65 && f <= 128) {
      s[f - 65] = '1';
      hasSecondary = true;
    }
  });
  if (hasSecondary) p[0] = '1';
  return { primary: p.join(''), secondary: s.join('') };
}

const ZERO_64 = '0'.repeat(64);

const IsoBitmapEditor = ({ className = '' }: { className?: string }) => {
  const [activeTab, setActiveTab] = useState<'first' | 'second'>('first');
  const [showDescriptions, setShowDescriptions] = useState(true);
  const [activeOnly, setActiveOnly] = useState(false);
  const [fieldSearch, setFieldSearch] = useState('');
  const [highlightedByte, setHighlightedByte] = useState<number | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [hexDraft, setHexDraft] = useState<string | null>(null);

  const [mti, setMti] = useState('0100');
  const initial = useMemo(() => fieldsToBitmaps(MESSAGE_PRESETS[0].fields), []);
  const [firstBitmap, setFirstBitmap] = useState(initial.primary);
  const [secondBitmap, setSecondBitmap] = useState(initial.secondary);

  const currentBitmap = activeTab === 'first' ? firstBitmap : secondBitmap;

  const primaryHex = useMemo(() => bitsToHex(firstBitmap), [firstBitmap]);
  const secondaryHex = useMemo(() => bitsToHex(secondBitmap), [secondBitmap]);
  const hasSecondaryActive = useMemo(
    () => firstBitmap[0] === '1' || secondBitmap.includes('1'),
    [firstBitmap, secondBitmap]
  );

  const combinedHex = useMemo(
    () => (hasSecondaryActive ? primaryHex + secondaryHex : primaryHex),
    [hasSecondaryActive, primaryHex, secondaryHex]
  );

  const primarySelected = useMemo(() => {
    const out: number[] = [];
    for (let i = 0; i < 64; i++) if (firstBitmap[i] === '1') out.push(i + 1);
    return out;
  }, [firstBitmap]);

  const secondarySelected = useMemo(() => {
    const out: number[] = [];
    for (let i = 0; i < 64; i++) if (secondBitmap[i] === '1') out.push(i + 65);
    return out;
  }, [secondBitmap]);

  const allSelectedFields = useMemo(
    () => [...primarySelected, ...secondarySelected],
    [primarySelected, secondarySelected]
  );

  const currentHexFormatted = useMemo(() => {
    const hex = activeTab === 'first' ? primaryHex : secondaryHex;
    return hex.match(/.{1,2}/g)?.join(' ') || hex;
  }, [activeTab, primaryHex, secondaryHex]);

  const byteBreakdown = useMemo(() => {
    const offset = activeTab === 'second' ? 64 : 0;
    return Array.from({ length: 8 }, (_, byteIdx) => {
      const slice = currentBitmap.slice(byteIdx * 8, byteIdx * 8 + 8);
      const hex = parseInt(slice, 2).toString(16).toUpperCase().padStart(2, '0');
      const startDe = byteIdx * 8 + 1 + offset;
      const endDe = startDe + 7;
      const setCount = slice.split('1').length - 1;
      return { byteIdx, slice, hex, startDe, endDe, setCount };
    });
  }, [currentBitmap, activeTab]);

  const copyText = useCallback(async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1300);
    } catch {
      // Clipboard unavailable
    }
  }, []);

  const handleToggleBit = useCallback(
    (fieldNum: number) => {
      if (fieldNum <= 64) {
        const idx = fieldNum - 1;
        setFirstBitmap((prev) => {
          const bits = prev.split('');
          bits[idx] = bits[idx] === '1' ? '0' : '1';
          return bits.join('');
        });
      } else {
        const idx = fieldNum - 65;
        setSecondBitmap((prev) => {
          const bits = prev.split('');
          bits[idx] = bits[idx] === '1' ? '0' : '1';
          const nextSec = bits.join('');
          // Automatically sync Primary Bit 1 when Secondary bits change
          const anySec = nextSec.includes('1');
          setFirstBitmap((pPrev) => (anySec ? '1' : '0') + pPrev.slice(1));
          return nextSec;
        });
      }
      setHexDraft(null);
    },
    []
  );

  // Smart Hex Paste: accepts 16-hex (active bitmap), 32-hex (primary+secondary), or 4-digit MTI + 16/32 hex
  const handleCombinedHexChange = useCallback(
    (raw: string) => {
      setHexDraft(raw);
      const clean = raw.replace(/\s+/g, '').toUpperCase();
      if (!clean) {
        setFirstBitmap(ZERO_64);
        setSecondBitmap(ZERO_64);
        return;
      }

      // Check MTI (4 digits) + 16 or 32 hex
      if (/^\d{4}[0-9A-F]{16}$/.test(clean)) {
        setMti(clean.slice(0, 4));
        setFirstBitmap(hexToBits(clean.slice(4, 20)));
        setSecondBitmap(ZERO_64);
        setActiveTab('first');
        return;
      }
      if (/^\d{4}[0-9A-F]{32}$/.test(clean)) {
        setMti(clean.slice(0, 4));
        setFirstBitmap(hexToBits(clean.slice(4, 20)));
        setSecondBitmap(hexToBits(clean.slice(20, 36)));
        return;
      }

      const hexOnly = clean.replace(/[^0-9A-F]/g, '');
      if (hexOnly.length > 16) {
        setFirstBitmap(hexToBits(hexOnly.slice(0, 16)));
        setSecondBitmap(hexToBits(hexOnly.slice(16, 32)));
      } else {
        setFirstBitmap(hexToBits(hexOnly));
        if (hexOnly.length === 16 && hexToBits(hexOnly)[0] === '0') {
          setSecondBitmap(ZERO_64);
        }
      }
    },
    []
  );

  const handleBinaryChange = useCallback(
    (raw: string) => {
      const clean = raw.replace(/[^01]/g, '').slice(0, 64).padEnd(64, '0');
      if (activeTab === 'first') {
        setFirstBitmap(clean);
      } else {
        setSecondBitmap(clean);
        const anySec = clean.includes('1');
        setFirstBitmap((prev) => (anySec ? '1' : '0') + prev.slice(1));
      }
      setHexDraft(null);
    },
    [activeTab]
  );

  const handleApplyPreset = useCallback((preset: MessagePreset) => {
    const { primary, secondary } = fieldsToBitmaps(preset.fields);
    setMti(preset.mti);
    setFirstBitmap(primary);
    setSecondBitmap(secondary);
    setHexDraft(null);
    setHighlightedByte(null);
    setActiveTab('first');
  }, []);

  const handleClearAll = useCallback(() => {
    setFirstBitmap(ZERO_64);
    setSecondBitmap(ZERO_64);
    setHexDraft(null);
    setHighlightedByte(null);
  }, []);

  const visibleFields = useMemo(() => {
    const offset = activeTab === 'second' ? 64 : 0;
    const q = fieldSearch.trim().toLowerCase();
    const list: { fieldNumber: number; bitIndex: number; byteIdx: number; active: boolean; info: FieldDef }[] = [];

    for (let i = 0; i < 64; i++) {
      const fieldNumber = i + 1 + offset;
      const byteIdx = Math.floor(i / 8);
      const active = currentBitmap[i] === '1';
      const info = ISO8583_FIELDS[fieldNumber] || { name: 'Reserved', format: '-', description: 'Reserved field' };

      if (activeOnly && !active) continue;
      if (highlightedByte !== null && byteIdx !== highlightedByte) continue;
      if (q) {
        const numStr = String(fieldNumber);
        const padStr = numStr.padStart(3, '0');
        const matches =
          numStr === q ||
          padStr.includes(q) ||
          `de${numStr}`.includes(q) ||
          `de ${numStr}`.includes(q) ||
          info.name.toLowerCase().includes(q) ||
          info.format.toLowerCase().includes(q) ||
          info.description.toLowerCase().includes(q);
        if (!matches) continue;
      }

      list.push({ fieldNumber, bitIndex: i, byteIdx, active, info });
    }
    return list;
  }, [activeTab, currentBitmap, activeOnly, highlightedByte, fieldSearch]);

  const mtiDesc = MTI_DESCRIPTIONS[mti] || 'Custom MTI';

  return (
    <div className={`w-full space-y-4 ${className}`}>
      {/* Main Full-Width Editor Card */}
      <div className="w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-xs overflow-hidden">
        {/* Compact Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/50">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-zinc-950 flex items-center justify-center font-mono text-[11px] font-bold shrink-0">
              BMP
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-bold text-slate-900 dark:text-white leading-tight truncate">
                ISO 8583 Bitmap Editor
              </h1>
              <p className="text-[11px] font-mono text-slate-500 dark:text-zinc-400 leading-tight truncate">
                MTI {mti} · {hasSecondaryActive ? '128-bit (Primary + Secondary)' : '64-bit (Primary)'} · {allSelectedFields.length} DEs set
              </p>
            </div>
          </div>

          {/* Preset Quick-Load Pills + Clear */}
          <div className="flex flex-wrap items-center gap-1.5">
            {MESSAGE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleApplyPreset(preset)}
                className="px-2.5 py-1 text-[11px] font-medium rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-slate-700 dark:text-zinc-300 hover:border-blue-400 dark:hover:border-blue-600 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
              >
                {preset.label}
              </button>
            ))}
            <button
              type="button"
              onClick={handleClearAll}
              className="px-2.5 py-1 text-[11px] font-medium rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-slate-500 dark:text-zinc-400 hover:text-red-600 dark:hover:text-red-400 hover:border-red-300 dark:hover:border-red-900 transition-colors"
            >
              Clear
            </button>
          </div>
        </div>

        {/* MTI + Combined Wire Bitmap Workbench Strip */}
        <div className="grid grid-cols-1 xl:grid-cols-12 divide-y xl:divide-y-0 xl:divide-x divide-slate-200 dark:divide-zinc-800 border-b border-slate-200 dark:border-zinc-800">
          {/* MTI Builder (5 cols) */}
          <div className="xl:col-span-5 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                Message Type Indicator (MTI)
              </span>
              <span className="text-[11px] font-medium text-blue-600 dark:text-blue-400 truncate">
                {mtiDesc}
              </span>
            </div>

            <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5">
              <input
                type="text"
                inputMode="numeric"
                value={mti}
                onChange={(e) => setMti(e.target.value.replace(/\D/g, '').slice(0, 4))}
                maxLength={4}
                className="w-16 h-8 px-2 text-center font-mono text-sm font-bold rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 shrink-0"
              />
              <select
                value={mti[0] || '0'}
                onChange={(e) => setMti(e.target.value + mti.slice(1).padEnd(3, '0'))}
                className="flex-1 min-w-0 h-8 px-2 text-xs rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900 text-slate-700 dark:text-zinc-200 focus:outline-none focus:border-blue-500"
              >
                {MTI_VERSIONS.map((v) => (
                  <option key={v.code} value={v.code}>
                    {v.label}
                  </option>
                ))}
              </select>
              <select
                value={mti[1] || '1'}
                onChange={(e) => setMti((mti[0] || '0') + e.target.value + mti.slice(2).padEnd(2, '0'))}
                className="flex-1 min-w-0 h-8 px-2 text-xs rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900 text-slate-700 dark:text-zinc-200 focus:outline-none focus:border-blue-500"
              >
                {MTI_CLASSES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
              <select
                value={mti.slice(2, 4)}
                onChange={(e) => setMti(mti.slice(0, 2).padEnd(2, '0') + e.target.value)}
                className="flex-1 min-w-0 h-8 px-2 text-xs rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900 text-slate-700 dark:text-zinc-200 focus:outline-none focus:border-blue-500"
              >
                {MTI_FUNCTIONS.map((f) => (
                  <option key={f.code} value={f.code}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Hex & Binary Input/Output (7 cols) */}
          <div className="xl:col-span-7 p-3.5 space-y-2 bg-slate-50/40 dark:bg-zinc-900/20">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                Hex Bitmap <span className="font-normal normal-case text-slate-400">(paste 16 hex, 32 hex, or MTI+Hex)</span>
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => copyText('hex', combinedHex)}
                  className="px-2 py-0.5 text-[10px] font-mono font-semibold rounded border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800"
                >
                  {copiedKey === 'hex' ? 'Hex Copied ✓' : 'Copy Hex'}
                </button>
                <button
                  type="button"
                  onClick={() => copyText('mtihex', `${mti}${combinedHex}`)}
                  className="px-2 py-0.5 text-[10px] font-mono font-semibold rounded border border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50"
                >
                  {copiedKey === 'mtihex' ? 'Copied ✓' : 'Copy MTI+Hex'}
                </button>
                <button
                  type="button"
                  onClick={() => copyText('bin', currentBitmap)}
                  className="px-2 py-0.5 text-[10px] font-mono font-semibold rounded border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800"
                >
                  {copiedKey === 'bin' ? 'Bin Copied ✓' : 'Copy Bin'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
              <div className="md:col-span-6">
                <input
                  type="text"
                  value={hexDraft !== null ? hexDraft : combinedHex}
                  onChange={(e) => handleCombinedHexChange(e.target.value)}
                  onBlur={() => setHexDraft(null)}
                  placeholder="7234054128C08000"
                  className="w-full h-8 px-2.5 rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-mono text-xs font-bold tracking-wider text-slate-900 dark:text-emerald-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                />
              </div>
              <div className="md:col-span-6">
                <input
                  type="text"
                  value={currentBitmap}
                  onChange={(e) => handleBinaryChange(e.target.value)}
                  placeholder="64-bit binary (0/1)"
                  maxLength={64}
                  className="w-full h-8 px-2.5 rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 font-mono text-[11px] tracking-tight text-slate-600 dark:text-zinc-300 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Interactive 8-Byte Hex/Bit Breakdown Strip */}
        <div className="px-4 py-2.5 border-b border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/40">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                {activeTab === 'first' ? 'Primary' : 'Secondary'} 8-Byte Breakdown
              </span>
              <span className="font-mono text-[11px] text-slate-500 dark:text-zinc-400">
                ({currentHexFormatted})
              </span>
            </div>
            {highlightedByte !== null && (
              <button
                type="button"
                onClick={() => setHighlightedByte(null)}
                className="text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline"
              >
                Show all 8 bytes ×
              </button>
            )}
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
            {byteBreakdown.map((b) => {
              const isFiltered = highlightedByte === b.byteIdx;
              return (
                <button
                  key={b.byteIdx}
                  type="button"
                  onClick={() => setHighlightedByte((prev) => (prev === b.byteIdx ? null : b.byteIdx))}
                  title={`Filter DE ${b.startDe}–${b.endDe}`}
                  className={`px-2 py-1.5 rounded-lg border text-left transition-all ${
                    isFiltered
                      ? 'bg-blue-600 text-white border-blue-600'
                      : b.setCount > 0
                        ? 'bg-white dark:bg-zinc-900 border-blue-200 dark:border-blue-900/70 hover:border-blue-400'
                        : 'bg-white/60 dark:bg-zinc-950 border-slate-200 dark:border-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`font-mono text-xs font-bold ${
                        isFiltered
                          ? 'text-white'
                          : b.setCount > 0
                            ? 'text-blue-600 dark:text-blue-400'
                            : 'text-slate-400 dark:text-zinc-600'
                      }`}
                    >
                      {b.hex}
                    </span>
                    <span
                      className={`font-mono text-[9px] ${
                        isFiltered ? 'text-blue-100' : 'text-slate-400 dark:text-zinc-500'
                      }`}
                    >
                      {b.startDe}–{b.endDe}
                    </span>
                  </div>
                  <div
                    className={`font-mono text-[9.5px] tracking-tighter mt-0.5 ${
                      isFiltered ? 'text-blue-100' : 'text-slate-500 dark:text-zinc-400'
                    }`}
                  >
                    {b.slice.slice(0, 4)} {b.slice.slice(4)}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Controls Bar: Primary/Secondary Tabs + Search + Filters */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-200 dark:border-zinc-800">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setActiveTab('first');
                setHighlightedByte(null);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                activeTab === 'first'
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-zinc-950'
                  : 'bg-slate-100 dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <span>Primary (1–64)</span>
              <span
                className={`px-1.5 py-0.2 rounded font-mono text-[10px] ${
                  activeTab === 'first'
                    ? 'bg-white/20 dark:bg-zinc-900/15'
                    : 'bg-slate-200 dark:bg-zinc-800'
                }`}
              >
                {primarySelected.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('second');
                setHighlightedByte(null);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                activeTab === 'second'
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-zinc-950'
                  : 'bg-slate-100 dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <span>Secondary (65–128)</span>
              <span
                className={`px-1.5 py-0.2 rounded font-mono text-[10px] ${
                  activeTab === 'second'
                    ? 'bg-white/20 dark:bg-zinc-900/15'
                    : secondarySelected.length > 0
                      ? 'bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300'
                      : 'bg-slate-200 dark:bg-zinc-800'
                }`}
              >
                {secondarySelected.length}
              </span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <input
                type="text"
                value={fieldSearch}
                onChange={(e) => setFieldSearch(e.target.value)}
                placeholder="Filter DE #, name, format..."
                className="w-44 sm:w-56 h-8 px-2.5 pr-6 text-xs rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900 text-slate-800 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-blue-500"
              />
              {fieldSearch && (
                <button
                  type="button"
                  onClick={() => setFieldSearch('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200"
                >
                  ×
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setActiveOnly((v) => !v)}
              className={`h-8 px-2.5 rounded-lg text-xs font-medium border transition-colors ${
                activeOnly
                  ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-300 dark:border-blue-800 text-blue-700 dark:text-blue-300'
                  : 'bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-400 hover:border-slate-300'
              }`}
            >
              Set Only
            </button>

            <button
              type="button"
              onClick={() => setShowDescriptions((v) => !v)}
              className={`h-8 px-2.5 rounded-lg text-xs font-medium border transition-colors ${
                showDescriptions
                  ? 'bg-slate-100 dark:bg-zinc-800 border-slate-300 dark:border-zinc-700 text-slate-800 dark:text-zinc-200'
                  : 'bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-slate-500 dark:text-zinc-400'
              }`}
            >
              Details
            </button>
          </div>
        </div>

        {/* Compact 4-Column Data Element Grid */}
        <div className="p-3.5 bg-slate-50/40 dark:bg-zinc-950">
          {visibleFields.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500 dark:text-zinc-400">
              No matching data elements.{' '}
              <button
                type="button"
                onClick={() => {
                  setFieldSearch('');
                  setActiveOnly(false);
                  setHighlightedByte(null);
                }}
                className="text-blue-600 dark:text-blue-400 underline font-medium"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-1.5">
              {visibleFields.map(({ fieldNumber, active, info }) => (
                <button
                  key={fieldNumber}
                  type="button"
                  onClick={() => handleToggleBit(fieldNumber)}
                  className={`group flex items-start gap-2 px-2.5 py-2 rounded-lg border text-left transition-all ${
                    active
                      ? 'bg-blue-50/90 dark:bg-blue-950/40 border-blue-400/80 dark:border-blue-700 shadow-2xs'
                      : 'bg-white dark:bg-zinc-900/80 border-slate-200 dark:border-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700'
                  }`}
                >
                  <span
                    className={`mt-0.5 w-8 py-0.5 rounded font-mono text-[10px] font-bold text-center shrink-0 ${
                      active
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400 group-hover:text-slate-800 dark:group-hover:text-zinc-200'
                    }`}
                  >
                    {String(fieldNumber).padStart(3, '0')}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <span
                        className={`text-xs font-semibold truncate ${
                          active ? 'text-slate-900 dark:text-white' : 'text-slate-700 dark:text-zinc-300'
                        }`}
                      >
                        {info.name}
                      </span>
                      <span className="font-mono text-[9.5px] px-1 py-0.2 rounded bg-slate-100 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400 shrink-0">
                        {info.format}
                      </span>
                    </div>
                    {showDescriptions && (
                      <p className="text-[10.5px] text-slate-500 dark:text-zinc-500 truncate mt-0.5">
                        {info.description}
                      </p>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Active Fields Quick Strip */}
        {allSelectedFields.length > 0 && (
          <div className="px-4 py-2.5 border-t border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                Active Data Elements ({allSelectedFields.length}) — click to remove
              </span>
              <button
                type="button"
                onClick={() => copyText('des', allSelectedFields.map((f) => `DE${f}`).join(', '))}
                className="text-[10.5px] font-mono text-blue-600 dark:text-blue-400 hover:underline"
              >
                {copiedKey === 'des' ? 'DE List Copied ✓' : 'Copy DE List'}
              </button>
            </div>
            <div className="flex flex-wrap gap-1">
              {allSelectedFields.map((field) => {
                const info = ISO8583_FIELDS[field];
                return (
                  <button
                    key={field}
                    type="button"
                    onClick={() => handleToggleBit(field)}
                    title={`Click to unset DE ${field} (${info?.name || 'Reserved'})`}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-900 text-blue-800 dark:text-blue-200 hover:bg-red-50 hover:border-red-300 hover:text-red-700 dark:hover:bg-red-950/50 dark:hover:border-red-800 dark:hover:text-red-300 transition-colors"
                  >
                    <span className="font-mono font-bold">{field}</span>
                    <span className="text-[10px] opacity-80">{info?.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Full-Width Compact Theoretical Reference */}
      <div className="w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl overflow-hidden">
        <div className="px-4 py-2.5 border-b border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/50 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-zinc-200">
            ISO 8583 Bitmap Theory &amp; Wire Format
          </h2>
          <span className="text-[11px] font-mono text-slate-500 dark:text-zinc-400">
            ISO 8583:1987 · 1993 · 2003 · MSB-First Bit Indexing
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-zinc-800 text-xs">
          {/* Col 1: Bitmap Structure */}
          <div className="p-4 space-y-2">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white">
              1. Primary, Secondary &amp; Tertiary Bitmaps
            </h3>
            <p className="text-slate-600 dark:text-zinc-400 leading-relaxed">
              Every ISO 8583 message starts with a 4-digit <span className="font-mono font-semibold text-slate-800 dark:text-zinc-200">MTI</span>{' '}
              followed by a 64-bit <span className="font-semibold text-slate-800 dark:text-zinc-200">Primary Bitmap</span>{' '}
              (8 binary bytes or 16 ASCII hex chars). Each bit position <span className="font-mono">1–64</span> signals
              whether that Data Element is present in the payload.
            </p>
            <div className="rounded-lg bg-slate-50 dark:bg-zinc-900/70 border border-slate-200 dark:border-zinc-800 px-2.5 py-2 text-[11px] text-slate-600 dark:text-zinc-400">
              <span className="font-mono font-bold text-blue-600 dark:text-blue-400">Bit 1 = 1</span> (first hex digit{' '}
              <span className="font-mono">8–F</span>) means an 8-byte{' '}
              <span className="font-semibold text-slate-800 dark:text-zinc-200">Secondary Bitmap (DE 65–128)</span>{' '}
              immediately follows. <span className="font-mono">Bit 65 = 1</span> extends to Tertiary (DE 129–192).
            </div>
          </div>

          {/* Col 2: Bit-to-Hex Calculation */}
          <div className="p-4 space-y-2">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white">
              2. Byte &amp; Nibble Mapping (MSB-First)
            </h3>
            <p className="text-slate-600 dark:text-zinc-400 leading-relaxed">
              Bits are numbered left-to-right from the most-significant bit (<span className="font-mono">0x80</span>) to
              least-significant bit (<span className="font-mono">0x01</span>):
            </p>
            <div className="rounded-lg bg-slate-50 dark:bg-zinc-900/70 border border-slate-200 dark:border-zinc-800 p-2.5 font-mono text-[11px] space-y-1">
              <div className="text-slate-700 dark:text-zinc-200">
                Example Byte 1: <span className="text-blue-600 dark:text-blue-400 font-bold">0x72</span> ={' '}
                <span className="text-emerald-600 dark:text-emerald-400">0111 0010</span>
              </div>
              <div className="text-[10px] text-slate-500 dark:text-zinc-400">
                Bit 1=0 (no 2nd), Bit 2=1 (PAN), Bit 3=1 (Proc), Bit 4=1 (Amt), Bit 7=1 (DateTime)
              </div>
              <div className="text-[10px] text-slate-500 dark:text-zinc-400 pt-1 border-t border-slate-200 dark:border-zinc-800">
                Byte Index = ⌈DE / 8⌉ · Bit Weight = 2^(7 − ((DE − 1) mod 8))
              </div>
            </div>
          </div>

          {/* Col 3: Wire Representations & Typical DEs */}
          <div className="p-4 space-y-2">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white">
              3. Wire Encoding &amp; Common Flows
            </h3>
            <table className="w-full text-[11px] border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-zinc-800 text-slate-500 dark:text-zinc-400">
                  <th className="text-left py-1 font-semibold">Flow</th>
                  <th className="text-left py-1 font-semibold">Typical DEs</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/70 text-slate-600 dark:text-zinc-400">
                <tr>
                  <td className="py-1 font-mono font-semibold text-slate-800 dark:text-zinc-200">0100 / 0200</td>
                  <td className="py-1">DE 2, 3, 4, 7, 11, 22, 32, 35, 41, 42, 49, 52, 55</td>
                </tr>
                <tr>
                  <td className="py-1 font-mono font-semibold text-slate-800 dark:text-zinc-200">0400 / 0420</td>
                  <td className="py-1">Sets Bit 1 + DE 90 (Orig Data) &amp; DE 95 (Repl. Amt)</td>
                </tr>
                <tr>
                  <td className="py-1 font-mono font-semibold text-slate-800 dark:text-zinc-200">0800 / 0810</td>
                  <td className="py-1">Sets Bit 1 + DE 7, 11, 70 (001 Logon / 301 Echo)</td>
                </tr>
              </tbody>
            </table>
            <p className="text-[11px] text-slate-500 dark:text-zinc-400">
              <span className="font-semibold text-slate-700 dark:text-zinc-300">Binary vs ASCII:</span> Binary bitmaps
              occupy 8/16 bytes on the wire (Visa/MC/POS); ASCII hex bitmaps occupy 16/32 bytes (host-to-host switches).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default IsoBitmapEditor;
