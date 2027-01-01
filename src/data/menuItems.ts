import { TOOL_CATEGORIES } from './categories';

export interface MenuItem {
  id: string;
  label: string;
  icon: string;
  category: keyof typeof TOOL_CATEGORIES;
  group?: string;
  description: string;
  shortcut: string;
}

export const menuItems: MenuItem[] = [
  // ISO 8583 Tools
  { id: 'bitmap', label: 'Bitmap Editor', icon: '🔢', category: 'iso8583', group: 'Message Tools', description: 'Create and edit ISO 8583 bitmaps', shortcut: '1' },
  { id: 'parser', label: 'Message Parser', icon: '📨', category: 'iso8583', group: 'Message Tools', description: 'Parse ISO 8583 messages', shortcut: '2' },
  { id: 'isobuilder', label: 'ISO 8583 Builder', icon: '🧱', category: 'iso8583', group: 'Message Tools', description: 'Build & pack ISO 8583 BCD/ASCII messages', shortcut: '' },
  { id: 'isocomparator', label: 'ISO 8583 Diff', icon: '⚖️', category: 'iso8583', group: 'Message Tools', description: 'Compare Request vs Response ISO 8583 messages field-by-field', shortcut: '' },
  { id: 'mtireference', label: 'MTI Reference', icon: '📋', category: 'iso8583', group: 'References', description: 'Message Type Identifier codes', shortcut: '3' },
  { id: 'isoresponse', label: 'DE 39 & DE 3 Ref', icon: '📑', category: 'iso8583', group: 'References', description: 'Response codes (DE 39) & Processing code (DE 3) decoder', shortcut: '' },
  { id: 'posentry', label: 'POS Entry Mode', icon: '🖥️', category: 'iso8583', group: 'POS & ATM', description: 'Decode Field 22 - POS Entry Mode', shortcut: '5' },
  { id: 'poscondition', label: 'POS Condition', icon: '📍', category: 'iso8583', group: 'POS & ATM', description: 'Decode Field 25 - POS Condition Code', shortcut: 'p' },
  { id: 'ndcparser', label: 'NDC Parser', icon: '🏧', category: 'iso8583', group: 'POS & ATM', description: 'Parse NDC+ messages and transaction logs', shortcut: 'h' },
  { id: 'maccalculator', label: 'MAC Calculator', icon: '🔐', category: 'iso8583', group: 'Security', description: 'Calculate ISO 8583 MAC', shortcut: 'm' },
  { id: 'thaleshsm', label: 'Thales HSM', icon: '🔒', category: 'iso8583', group: 'Security', description: 'Thales HSM Commands Reference', shortcut: '4' },

  // EMV Tools
  { id: 'de55inspector', label: 'DE 55 Chip Inspector', icon: '🔬', category: 'emv', group: 'All-in-One', description: 'One-click Field 55 TLV + inline TVR, TSI, AIP, CVM, IAD & CID decoder', shortcut: '' },
  { id: 'tlv', label: 'TLV Parser', icon: '📋', category: 'emv', group: 'TLV & APDU', description: 'Parse EMV TLV data', shortcut: '6' },
  { id: 'apduparser', label: 'APDU Parser', icon: '💬', category: 'emv', group: 'TLV & APDU', description: 'Parse EMV APDU transaction logs', shortcut: 'n' },
  { id: 'tlvbuilder', label: 'TLV Builder', icon: '🔧', category: 'emv', group: 'TLV & APDU', description: 'Build EMV TLV data structures', shortcut: 'b' },
  { id: 'tlvcomparator', label: 'TLV Comparator', icon: '🔍', category: 'emv', group: 'TLV & APDU', description: 'Compare two EMV TLV messages', shortcut: 'o' },
  { id: 'emvtags', label: 'EMV & NFC Tags', icon: '🏷️', category: 'emv', group: 'References', description: 'Complete EMV & NFC tag reference', shortcut: '7' },
  { id: 'emvrid', label: 'RID Reference', icon: '📇', category: 'emv', group: 'References', description: 'Registered Application Provider IDs', shortcut: 'r' },
  { id: 'emvcryptogram', label: 'Cryptogram Calc', icon: '🔐', category: 'emv', group: 'Cryptography', description: 'Calculate ARQC/ARPC for EMV', shortcut: 'a' },
  { id: 'emvkeyscript', label: 'EMV UDK & Scripts', icon: '🔑', category: 'emv', group: 'Cryptography', description: 'Derive UDK (Opt A/B), SK-AC/SMI/SMC & build Tag 91 ARPC + Tag 71/72 Scripts', shortcut: '' },
  { id: 'threeds2', label: '3DS 2.x Inspector', icon: '🛡️', category: 'emv', group: 'Cryptography', description: 'Parse AReq/ARes/CReq/CRes/RReq/RRes JSON, ECI, transStatus & CAVV', shortcut: '' },
  { id: 'cavv', label: 'CAVV Decoder', icon: '🔐', category: 'emv', group: 'Cryptography', description: 'Decode Cardholder Authentication Verification Value', shortcut: 'z' },
  { id: 'cavvcalc', label: 'CAVV v7 (PA) Calc', icon: '🛡️', category: 'emv', group: 'Cryptography', description: 'Calculate Visa 3DS 2.x CAVV Version 7 (PA) in Hex & Base64', shortcut: '' },
  { id: 'spaaav', label: 'SPA AAV (CVC2) Calc', icon: '🔐', category: 'emv', group: 'Cryptography', description: 'Calculate Mastercard SPA AAV (CVC2) 20-byte / Base64 UCAF token', shortcut: '' },
  { id: 'tvr', label: 'TVR', icon: '🧾', category: 'emv', group: 'Data Decoders', description: 'Tag 95 decoder', shortcut: 'v' },
  { id: 'cvmresults', label: 'CVM Results', icon: '✅', category: 'emv', group: 'Data Decoders', description: 'Tag 9F34 decoder', shortcut: 'y' },
  { id: 'aip', label: 'AIP', icon: '🧩', category: 'emv', group: 'Data Decoders', description: 'Tag 82 decoder', shortcut: 'u' },
  { id: 'iad', label: 'IAD', icon: '🧬', category: 'emv', group: 'Data Decoders', description: 'Tag 9F10 decoder', shortcut: 'd' },
  { id: 'cvr', label: 'CVR', icon: '✓', category: 'emv', group: 'Data Decoders', description: 'Card Verification Results decoder', shortcut: 'x' },
  { id: 'terminalcaps', label: 'Terminal Capabilities', icon: '🖲️', category: 'emv', group: 'Data Decoders', description: 'Tag 9F33 - Terminal Capabilities', shortcut: 'q' },
  { id: 'tsi', label: 'TSI Decoder', icon: '📊', category: 'emv', group: 'Data Decoders', description: 'Tag 9B - Transaction Status Information', shortcut: 's' },
  { id: 'emvdecoders', label: 'CVM List / AUC / 9F40', icon: '🎛️', category: 'emv', group: 'Data Decoders', description: 'Decode Tags 8E (CVM List), 9F07 (AUC), 9F40', shortcut: '' },
  { id: 'emvqr', label: 'EMVCo / BanglaQR', icon: '📱', category: 'emv', group: 'QR Payments', description: 'Decode & generate EMVCo / BanglaQR payloads with CRC-16 & QR preview', shortcut: '' },

  // Crypto & HSM Tools
  { id: 'keyceremony', label: 'Key Ceremony & KCV', icon: '🔑', category: 'crypto', group: 'Key Management', description: 'XOR key components, DES odd parity, 3DES & AES KCV', shortcut: '' },
  { id: 'desaes', label: 'DES / 3DES / AES Calc', icon: '🛡️', category: 'crypto', group: 'Symmetric Crypto', description: 'ECB/CBC encrypt, decrypt, padding & AES-CMAC', shortcut: '' },
  { id: 'dukpt', label: 'DUKPT (3DES & AES)', icon: '🗝️', category: 'crypto', group: 'Key Management', description: 'ANSI X9.24-1 3DES & X9.24-3 AES DUKPT + visual KSN decoder', shortcut: '' },
  { id: 'tr31', label: 'TR-31 Wrap & Verify', icon: '📦', category: 'crypto', group: 'Key Management', description: 'Build, wrap, decode & verify MAC on TR-31 Version B & D blocks', shortcut: '' },

  // PIN Tools
  { id: 'pinblock', label: 'PIN Block (Fmt 0/1/3/4)', icon: '🔐', category: 'pin', group: 'PIN Blocks', description: 'ISO 9564-1 Formats 0, 1, 3 (3DES) & Format 4 (AES) encode/decode', shortcut: '8' },
  { id: 'pinfromblock', label: 'PIN from Block', icon: '🔓', category: 'pin', group: 'PIN Blocks', description: 'Extract PIN from PIN block', shortcut: '9' },
  { id: 'visapvv', label: 'Visa PVV', icon: '💳', category: 'pin', group: 'Verification Values', description: 'Visa PIN Verification Value', shortcut: '0' },
  { id: 'ibm3624', label: 'IBM 3624 PIN Offset', icon: '🔢', category: 'pin', group: 'Verification Values', description: 'IBM 3624 Natural PIN, Offset & Verification', shortcut: '' },
  { id: 'cvvcalc', label: 'CVV Calculator', icon: '🔢', category: 'pin', group: 'Verification Values', description: 'Calculate CVV/CVC values', shortcut: 'c' },
  { id: 'dcvvcalc', label: 'dCVV Calculator', icon: '⚡', category: 'pin', group: 'Verification Values', description: 'Calculate dynamic CVV (dCVV) from PAN, Expiry, Service Code, ATC & MDK', shortcut: '' },

  // Reference
  { id: 'servicecode', label: 'Service Codes', icon: '🔑', category: 'reference', group: 'Card References', description: 'Card service codes reference', shortcut: 'w' },
  { id: 'mcclist', label: 'MCC List', icon: '🏪', category: 'reference', group: 'Card References', description: 'Merchant Category Codes', shortcut: 'e' },
  { id: 'aidlist', label: 'AID List', icon: '📋', category: 'reference', group: 'Card References', description: 'EMV Application Identifiers', shortcut: 'i' },
  { id: 'iso4217', label: 'Currency & Country', icon: '🌍', category: 'reference', group: 'ISO Codes', description: 'ISO 4217 currency & ISO 3166-1 country numeric codes', shortcut: '' },
  { id: 'paymentkeys', label: 'Payment Keys', icon: '🔑', category: 'reference', group: 'Key References', description: 'TMK, TPK, TAK, ZMK, ZPK, ZAK, LMK', shortcut: 'k' },
  { id: 'emvtestkeys', label: 'EMV Test Keys', icon: '🔐', category: 'reference', group: 'Key References', description: 'Issuer EMV test keys', shortcut: 'j' },
  { id: 'knowledgebase', label: 'Knowledge Base', icon: '📚', category: 'reference', group: 'Learning', description: 'Payment system articles & guides', shortcut: 'l' },

  // Utilities
  { id: 'panbin', label: 'PAN / BIN & Luhn', icon: '🔎', category: 'utilities', group: 'Card Inspection', description: 'Luhn validator, BIN/TakaPay detector, PCI mask & SHA-256 token', shortcut: '' },
  { id: 'batchgen', label: 'Batch Data Generator', icon: '📊', category: 'utilities', group: 'Generators', description: 'Generate 10–500 test cards, PVV, CVV & PIN blocks with Excel export', shortcut: '' },
  { id: 'profiles', label: 'Saved Test Profiles', icon: '🗂️', category: 'utilities', group: 'Workflow', description: 'Save & share reusable JSON test kits with 1-click Send To tool', shortcut: '' },
  { id: 'trackgen', label: 'Track Generator', icon: '💳', category: 'utilities', group: 'Generators', description: 'Generate card Track 1 & Track 2 data', shortcut: 'f' },
  { id: 'cardgen', label: 'Card Generator', icon: '🎴', category: 'utilities', group: 'Generators', description: 'Generate test card numbers', shortcut: 'g' },
  { id: 'converter', label: 'Converters', icon: '🔄', category: 'utilities', group: 'Converters', description: 'Hex, ASCII, Base64 converters', shortcut: 't' },
  { id: 'bitwise', label: 'Bitwise Calculator', icon: '⚡', category: 'utilities', group: 'Converters', description: 'AND, OR, XOR, NOT, shifts, rotates, endian swap & clickable 8–128b bit grid', shortcut: '' },
];
