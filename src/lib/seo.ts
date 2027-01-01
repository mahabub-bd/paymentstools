import type { Metadata } from 'next';
import { menuItems, TOOL_CATEGORIES, type MenuItem } from '../data';
import { getToolTheory } from '../data/toolTheory';

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://paybench.dev').replace(/\/+$/, '');
export const SITE_NAME = 'Payment Workbench';
export const SITE_AUTHOR = 'Mahabub Hossain';

export type CategoryId = keyof typeof TOOL_CATEGORIES;

export const BASE_KEYWORDS = [
  'Payment Workbench',
  'paybench.dev',
  'ISO 8583 parser',
  'ISO 8583 bitmap editor',
  'EMV TLV parser',
  'DE 55 inspector',
  'Visa PVV calculator',
  'PIN block calculator',
  'ISO 9564-1 Format 4 AES',
  'DUKPT calculator',
  'AES DUKPT',
  'TR-31 key block',
  'EMV cryptogram ARQC ARPC',
  'EMV UDK session key derivation',
  '3DS 2.x inspector',
  'BanglaQR generator',
  'EMVCo QR decoder',
  'Thales HSM commands',
  'Key Ceremony KCV',
  'TakaPay BIN inspector',
  'CVV CVC calculator',
  'payment systems engineering tools',
];

export interface CategorySeoInfo {
  id: CategoryId;
  title: string;
  headline: string;
  description: string;
  intro: string;
  keywords: string[];
  accent: string;
}

export const CATEGORY_SEO: Record<CategoryId, CategorySeoInfo> = {
  iso8583: {
    id: 'iso8583',
    title: 'ISO 8583 Online Tools — Parser, Bitmap Editor, Builder & Diff',
    headline: 'ISO 8583 Message & Switch Engineering Tools',
    description:
      'Free online ISO 8583 tools: 1987/1993/2003 message parser, primary & secondary bitmap editor, message builder, request/response diff, MAC calculator, NDC+, and Thales HSM reference.',
    intro:
      'Parse, build, compare, and debug ISO 8583 financial transaction messages across ASCII, BCD, and Binary encodings. Decode MTI, DE 3 processing codes, DE 22 POS entry mode, DE 25 condition codes, DE 39 response codes, and ANSI X9.9/X9.19 MACs directly in your browser.',
    keywords: [
      'ISO 8583 tools',
      'ISO 8583 parser online',
      'ISO 8583 bitmap calculator',
      'ISO 8583 builder',
      'ISO 8583 diff comparator',
      'ISO 8583:1987',
      'ISO 8583:1993',
      'ISO 8583:2003',
      'DE 39 response codes',
      'NDC+ ATM parser',
      'Thales payShield HSM',
    ],
    accent: '#2563EB',
  },
  emv: {
    id: 'emv',
    title: 'EMV Online Decoders — DE 55 Inspector, TLV Parser, ARQC, 3DS 2.x & BanglaQR',
    headline: 'EMV Chip, Contactless, 3DS 2.x & QR Tools',
    description:
      'Complete online EMV toolkit: all-in-one DE 55 chip inspector, BER-TLV parser/builder/comparator, APDU log parser, ARQC/ARPC cryptogram, UDK & issuer scripts, TVR/TSI/AIP/CVM/IAD decoders, 3DS 2.x, and EMVCo/BanglaQR.',
    intro:
      'Inspect raw ISO 8583 Field 55 hex, decode every EMV bitfield (TVR Tag 95, TSI Tag 9B, AIP Tag 82, CVM Results 9F34, Terminal Capabilities 9F33, IAD 9F10, CVR), derive EMV UDK and session keys, build Tag 91 ARPC and Tag 71/72 Issuer Scripts, validate 3DS 2.x payloads, and generate EMVCo/BanglaQR codes locally.',
    keywords: [
      'EMV TLV parser online',
      'DE 55 inspector',
      'EMV Field 55 decoder',
      'TVR decoder Tag 95',
      'AIP decoder Tag 82',
      'CVM Results 9F34',
      'EMV ARQC ARPC calculator',
      'EMV UDK session key derivation',
      '3DS 2.x inspector',
      'EMVCo QR generator',
      'BanglaQR decoder',
    ],
    accent: '#059669',
  },
  crypto: {
    id: 'crypto',
    title: 'Payment Cryptography & HSM Tools — KCV, 3DES, AES, DUKPT & TR-31',
    headline: 'HSM & Payment Cryptography Workbench',
    description:
      'Browser-based payment cryptography calculators: Key Ceremony XOR & KCV, DES/3DES/AES ECB/CBC & AES-CMAC, ANSI X9.24-1 3DES & X9.24-3 AES DUKPT with KSN decoder, and TR-31 Version B/D key block wrap & verify.',
    intro:
      'Perform day-to-day HSM key management and cryptographic verification without exposing test keys to remote servers. Split and combine XOR key components with DES odd parity, compute 3DES/AES KCVs, derive DUKPT IPEK and transaction keys, and wrap/unwrap TR-31 Version B and D key blocks.',
    keywords: [
      'payment cryptography tools',
      'HSM key ceremony KCV',
      '3DES AES calculator',
      'AES-CMAC calculator',
      'DUKPT calculator 3DES AES',
      'ANSI X9.24-3 AES DUKPT',
      'KSN decoder',
      'TR-31 key block decoder',
      'TR-31 Version B Version D',
    ],
    accent: '#0891B2',
  },
  pin: {
    id: 'pin',
    title: 'PIN Block, Visa PVV, IBM 3624 & CVV/CVC Online Calculators',
    headline: 'PIN Block, PVV, Offset & CVV Tools',
    description:
      'Online ISO 9564-1 PIN Block calculator (Formats 0, 1, 3 3DES & Format 4 AES), PIN extraction, Visa PVV calculator, IBM 3624 PIN Offset, and Visa/Mastercard CVV, CVV2, iCVV, CVC, and dCVV calculators.',
    intro:
      'Encode and decode ISO 9564-1 PIN blocks including PCI-mandated AES Format 4, compute Visa PVV and IBM 3624 natural PIN offsets, and generate or verify CVV, CVV2, iCVV, CVC1, CVC2, and dynamic CVV values 100% locally in your browser.',
    keywords: [
      'PIN block calculator',
      'ISO 9564-1 Format 0',
      'ISO 9564-1 Format 4 AES PIN block',
      'Visa PVV calculator',
      'IBM 3624 PIN offset',
      'CVV calculator online',
      'iCVV CVV2 CVC2 calculator',
      'extract PIN from PIN block',
    ],
    accent: '#7C3AED',
  },
  reference: {
    id: 'reference',
    title: 'Payment Systems Reference — MCC, EMV AID, Service Codes, ISO 4217 & Keys',
    headline: 'Payment Industry Code & Key References',
    description:
      'Searchable payment engineering reference tables: Card Service Codes (e.g., 201, 226), MCC Merchant Category Codes, EMV AID list, ISO 4217 currency & ISO 3166 country codes, payment key hierarchy, EMV test keys, and knowledge base.',
    intro:
      'Quickly look up ISO 18245 Merchant Category Codes (MCC), EMV Application Identifiers (AID), magnetic stripe and chip Service Codes, ISO 4217 numeric currency codes (BDT 050, USD 840, EUR 978), HSM key hierarchy (LMK, ZMK, ZPK, TMK, TPK), and issuer EMV test keys.',
    keywords: [
      'MCC list lookup',
      'EMV AID list',
      'card service code 226 201',
      'ISO 4217 currency codes',
      'ISO 3166 country codes',
      'payment key hierarchy ZMK ZPK LMK',
      'EMV issuer test keys',
      'payment switch knowledge base',
    ],
    accent: '#D97706',
  },
  utilities: {
    id: 'utilities',
    title: 'Payment Utilities — PAN/BIN Inspector, Luhn, Test Card, Track & Batch Generator',
    headline: 'Card Testing, BIN Inspection & Encoding Utilities',
    description:
      'Payment QA utilities: PAN/BIN inspector with Luhn check & TakaPay/NPSB detection, realistic test card & Track 1/2 generator, bulk batch generator with Excel (.xlsx) export, saved JSON test profiles, and Hex/ASCII/Base64 converters.',
    intro:
      'Generate Luhn-valid test PANs (Visa, Mastercard, TakaPay 6400, Amex, UnionPay, JCB, Discover), construct ISO/IEC 7813 Track 1 and Track 2 strings, inspect PCI-masked PANs and SHA-256 tokens, export up to 500 batch test cards/PVVs/PIN blocks to Excel, and convert Hex, ASCII, Binary, and Base64.',
    keywords: [
      'PAN BIN inspector',
      'Luhn check digit calculator',
      'TakaPay BIN 6400',
      'test card generator',
      'Track 1 Track 2 generator',
      'bulk test card Excel export',
      'Hex ASCII Base64 converter',
      'payment test profiles JSON',
    ],
    accent: '#E11D48',
  },
};

interface ToolSeoOverride {
  title: string;
  description: string;
  keywords: string[];
}

export const TOOL_SEO_OVERRIDES: Record<string, ToolSeoOverride> = {
  bitmap: {
    title: 'ISO 8583 Bitmap Editor & Hex/Binary Calculator Online',
    description:
      'Create, toggle, and decode ISO 8583 Primary (DE 1–64) and Secondary (DE 65–128) bitmaps between Hex and Binary with live field definitions.',
    keywords: ['ISO 8583 bitmap editor', 'ISO 8583 bitmap decoder', 'primary secondary bitmap', 'hex to binary bitmap'],
  },
  parser: {
    title: 'ISO 8583 Message Parser Online (1987, 1993 & 2003)',
    description:
      'Parse raw ISO 8583 hex, ASCII, BCD, and Binary messages into structured Data Elements (DE 1–128) with MTI, bitmap, and LLVAR/LLLVAR decoding.',
    keywords: ['ISO 8583 parser online', 'ISO 8583 decoder', 'ISO 8583 1987 1993 2003', 'LLVAR LLLVAR parser'],
  },
  isobuilder: {
    title: 'ISO 8583 Message Builder & Packer Online (ASCII / BCD)',
    description:
      'Build and pack valid ISO 8583 financial messages with automatic Primary/Secondary bitmap calculation, LLVAR/LLLVAR prefixes, and TCP length header.',
    keywords: ['ISO 8583 builder', 'ISO 8583 message generator', 'pack ISO 8583', 'ISO 8583 ASCII BCD'],
  },
  isocomparator: {
    title: 'ISO 8583 Message Comparator — Request vs Response Diff',
    description:
      'Compare two ISO 8583 messages (e.g., 0100 vs 0110 or working vs failing switch logs) side-by-side and highlight added, missing, and changed Data Elements.',
    keywords: ['ISO 8583 diff', 'ISO 8583 comparator', 'compare ISO 8583 request response', '0100 vs 0110 diff'],
  },
  mtireference: {
    title: 'ISO 8583 MTI Reference & Message Type Identifier Decoder',
    description:
      'Decode 4-digit ISO 8583 Message Type Identifiers (0100, 0200, 0420, 0800) by version, message class, function, and origin.',
    keywords: ['ISO 8583 MTI', 'MTI decoder', '0100 0200 0420 0800', 'Message Type Identifier'],
  },
  isoresponse: {
    title: 'ISO 8583 DE 39 Response Codes & DE 3 Processing Code Decoder',
    description:
      'Look up ISO 8583 Field 39 response codes (00, 05, 51, 55, 91) and decode 6-digit Field 3 Processing Codes (transaction type, source & target accounts).',
    keywords: ['ISO 8583 response codes', 'DE 39 decoder', 'DE 3 processing code', 'ISO 8583 field 39 list'],
  },
  posentry: {
    title: 'ISO 8583 DE 22 POS Entry Mode Decoder Online',
    description:
      'Decode ISO 8583 Field 22 (POS Entry Mode) PAN input mode (chip 05, contactless 07, magstripe 90, e-comm 81) and PIN entry capability.',
    keywords: ['DE 22 decoder', 'POS Entry Mode', 'ISO 8583 field 22', '051 071 901 POS entry'],
  },
  poscondition: {
    title: 'ISO 8583 DE 25 POS Condition Code Decoder',
    description:
      'Decode ISO 8583 Field 25 (Point of Service Condition Code) for card-present, ATM, MOTO, e-commerce, and unattended terminal transactions.',
    keywords: ['DE 25 decoder', 'POS Condition Code', 'ISO 8583 field 25'],
  },
  ndcparser: {
    title: 'NCR NDC / NDC+ ATM Message Parser Online',
    description:
      'Parse NCR NDC and NDC+ ATM protocol messages, transaction requests, solicited/unsolicited status frames, and field separators in your browser.',
    keywords: ['NDC parser', 'NDC+ ATM message parser', 'NCR NDC protocol decoder', 'ATM switch log parser'],
  },
  maccalculator: {
    title: 'ISO 8583 MAC Calculator — ANSI X9.9, X9.19 Retail MAC & ISO 9797',
    description:
      'Calculate and verify ISO 8583 Field 64/128 Message Authentication Codes using ANSI X9.9 (DES), ANSI X9.19 Retail MAC (ISO 9797-1 Alg 3), and CMAC.',
    keywords: ['ISO 8583 MAC calculator', 'ANSI X9.19 retail MAC', 'ISO 9797-1 algorithm 3', 'ANSI X9.9 MAC'],
  },
  thaleshsm: {
    title: 'Thales payShield 9000 / 10K HSM Host Commands Reference',
    description:
      'Searchable reference of Thales payShield HSM host commands (A0, BA, CA, CW, CY, DC, DG, EA, EC, G0, KQ, M0, NC) with request/response formats and error codes.',
    keywords: ['Thales HSM commands', 'payShield 10K commands', 'Thales HSM error codes', 'KQ CW CY CA BA command'],
  },
  de55inspector: {
    title: 'EMV DE 55 / Field 55 Chip Inspector & All-in-One TLV Decoder',
    description:
      'Paste raw ISO 8583 Field 55 hex once to parse EMV TLV tags and inline-decode TVR (95), TSI (9B), AIP (82), Terminal Caps (9F33), CVM (9F34), IAD (9F10) & CID (9F27).',
    keywords: ['DE 55 inspector', 'EMV Field 55 decoder', 'ISO 8583 DE 55 parser', 'EMV chip data analyzer'],
  },
  tlv: {
    title: 'EMV BER-TLV Parser & Hex Tag Decoder Online',
    description:
      'Parse raw EMV BER-TLV hex strings into hierarchical tag-length-value trees with tag definitions, length byte decoding, and nested constructed templates.',
    keywords: ['EMV TLV parser', 'BER-TLV decoder', 'EMV hex parser', 'TLV tag length value'],
  },
  apduparser: {
    title: 'EMV APDU Transaction Log Parser (C-APDU & R-APDU)',
    description:
      'Parse smart card ISO 7816-4 / EMV APDU command and response traces (SELECT, GPO, READ RECORD, GENERATE AC) with SW1/SW2 status word lookup.',
    keywords: ['APDU parser', 'EMV APDU decoder', 'SW1 SW2 status words', 'ISO 7816-4 APDU trace'],
  },
  tlvbuilder: {
    title: 'EMV TLV Builder & Hex Payload Assembler',
    description:
      'Construct valid EMV BER-TLV byte streams with automatic short and extended length encoding (81/82) for ISO 8583 DE 55 and smart card testing.',
    keywords: ['EMV TLV builder', 'build BER-TLV hex', 'DE 55 TLV generator'],
  },
  tlvcomparator: {
    title: 'EMV TLV Comparator — Side-by-Side Tag Diff Tool',
    description:
      'Compare two EMV TLV or Field 55 hex payloads tag-by-tag to pinpoint missing tags, changed cryptograms, or mismatched terminal verification results.',
    keywords: ['EMV TLV comparator', 'TLV diff tool', 'compare DE 55 payloads'],
  },
  emvtags: {
    title: 'Complete EMV & NFC Tag Reference Dictionary (Hex Tags)',
    description:
      'Searchable catalog of EMV, Contactless NFC, Visa, Mastercard, and Amex BER-TLV tags (4F, 5A, 82, 95, 9A, 9B, 9C, 9F02, 9F10, 9F26, 9F33, 9F34).',
    keywords: ['EMV tags list', 'EMV tag dictionary', '9F26 9F10 9F34 95 tags', 'NFC EMV tag reference'],
  },
  emvrid: {
    title: 'EMV RID Reference — Registered Application Provider Identifiers',
    description:
      'Look up 5-byte EMV RID prefixes (A000000003 Visa, A000000004 Mastercard, A000000025 Amex, A000000333 UnionPay) and payment scheme AIDs.',
    keywords: ['EMV RID list', 'A000000003 Visa', 'A000000004 Mastercard', 'Registered Application Provider ID'],
  },
  emvcryptogram: {
    title: 'EMV Cryptogram Calculator — ARQC, TC, AAC & ARPC Generator',
    description:
      'Compute and verify EMV Application Cryptograms (ARQC, TC, AAC) and ARPC responses using IMK/UDK session keys and Visa CVN10/18 or Mastercard M/Chip.',
    keywords: ['EMV cryptogram calculator', 'ARQC calculator', 'ARPC generator', 'CVN10 CVN18 MChip'],
  },
  emvkeyscript: {
    title: 'EMV UDK & Session Key Derivation + Tag 91 ARPC & Tag 71/72 Script Builder',
    description:
      'Derive EMV UDK (Option A & B) and Session Keys (SK-AC, SK-SMI, SK-SMC) from IMK + PAN + PSN, and build Tag 91 ARPC and MAC-protected Tag 71/72 Issuer Scripts.',
    keywords: ['EMV UDK derivation', 'EMV session key SK-AC SK-SMI', 'Tag 91 ARPC builder', 'Tag 71 72 issuer script'],
  },
  threeds2: {
    title: 'EMV 3DS 2.x Inspector — AReq, ARes, CReq, CRes, RReq, RRes & CAVV',
    description:
      'Inspect and validate EMV 3-D Secure 2.x JSON messages (AReq, ARes, CReq, CRes, RReq, RRes), decode ECI liability shift, transStatusReason codes, and Base64 CAVV/AAV.',
    keywords: ['3DS 2.x inspector', 'EMV 3DS JSON validator', 'AReq ARes CReq CRes RReq RRes', 'ECI transStatusReason CAVV'],
  },
  cavv: {
    title: 'CAVV / AAV Decoder Online (Visa 3DS & Mastercard SPA2)',
    description:
      'Decode Base64 and Hex 3-D Secure CAVV (Cardholder Authentication Verification Value) and Mastercard AAV fields including control byte, result code, and ATN.',
    keywords: ['CAVV decoder', 'AAV decoder', '3DS CAVV Base64 hex', 'Visa CAVV Mastercard AAV'],
  },
  cavvcalc: {
    title: 'CAVV Version 7 (PA) Calculator Online — Visa 3DS 2.x Hex & Base64',
    description:
      'Calculate Visa Secure / EMV 3DS 2.x CAVV Version 7 (PA) cryptograms in 40-char Hex and 28-char Base64 from PAN, Authentication Results Code, Method, Key Set, ECI, Seed, Date, Amount, Currency, Protocol Version & 16-byte CAVV Key.',
    keywords: ['CAVV version 7 calculator', 'CAVV PA calculator', 'Visa 3DS CAVV generator', 'CAVV Base64 hex calculator'],
  },
  spaaav: {
    title: 'Mastercard SPA AAV (CVC2) Calculator Online — UCAF Base64 & Hex',
    description:
      'Calculate Mastercard SecureCode / Identity Check SPA AAV (CVC2) in 28-char Base64 and 40-char Hex from Merchant Name, PAN, Mode (x86 / x8C), ACS ID, Auth Method, Sequence Number, Key ID & 16-byte Key.',
    keywords: ['SPA AAV calculator', 'Mastercard AAV CVC2 generator', 'UCAF AAV calculator', 'SPA AAV x86 x8C Base64'],
  },
  tvr: {
    title: 'EMV TVR Decoder Online (Tag 95 — Terminal Verification Results)',
    description:
      'Decode 5-byte EMV Tag 95 (Terminal Verification Results / TVR) bit-by-bit across offline data auth, cardholder verification, floor limits, and issuer auth.',
    keywords: ['TVR decoder', 'EMV Tag 95', 'Terminal Verification Results', 'decode TVR hex'],
  },
  cvmresults: {
    title: 'EMV CVM Results Decoder (Tag 9F34 — Cardholder Verification)',
    description:
      'Decode 3-byte EMV Tag 9F34 (CVM Results) showing the CVM rule applied (Online PIN, Offline PIN, CDCVM, Signature, No CVM), condition code, and outcome.',
    keywords: ['CVM Results decoder', 'EMV Tag 9F34', 'Cardholder Verification Method', 'CDCVM online PIN'],
  },
  aip: {
    title: 'EMV AIP Decoder (Tag 82 — Application Interchange Profile)',
    description:
      'Decode 2-byte EMV Tag 82 (AIP) bits for SDA, DDA, CDA, Cardholder Verification, Terminal Risk Management, Issuer Authentication, and Contactless/CDCVM.',
    keywords: ['AIP decoder', 'EMV Tag 82', 'Application Interchange Profile', 'SDA DDA CDA bits'],
  },
  iad: {
    title: 'EMV IAD Decoder (Tag 9F10 — Issuer Application Data)',
    description:
      'Decode EMV Tag 9F10 (Issuer Application Data / IAD) for Visa CVN10/18/22 and Mastercard M/Chip, extracting DKI, CVN, CVR, and DAC/Counters.',
    keywords: ['IAD decoder', 'EMV Tag 9F10', 'Issuer Application Data', 'CVN10 CVN18 DKI'],
  },
  cvr: {
    title: 'EMV CVR Decoder (Card Verification Results — Visa & Mastercard)',
    description:
      'Decode EMV Card Verification Results (CVR) bytes inside Tag 9F10 to inspect cryptogram type, offline PIN tries, script counts, and velocity checks.',
    keywords: ['CVR decoder', 'Card Verification Results', 'EMV CVR Visa Mastercard'],
  },
  terminalcaps: {
    title: 'EMV Terminal Capabilities Decoder (Tag 9F33)',
    description:
      'Decode 3-byte EMV Tag 9F33 (Terminal Capabilities) for card data input modes, CVM capabilities (Plaintext/Enciphered PIN, Signature), and security (SDA/DDA/CDA).',
    keywords: ['Terminal Capabilities decoder', 'EMV Tag 9F33', 'E0F8C8 decoder'],
  },
  tsi: {
    title: 'EMV TSI Decoder (Tag 9B — Transaction Status Information)',
    description:
      'Decode 2-byte EMV Tag 9B (Transaction Status Information / TSI) showing whether ODA, CVM, Card Risk Management, Issuer Auth, and Scripts ran.',
    keywords: ['TSI decoder', 'EMV Tag 9B', 'Transaction Status Information', 'E800 TSI'],
  },
  emvdecoders: {
    title: 'EMV Tag 8E (CVM List), Tag 9F07 (AUC) & Tag 9F40 Decoder',
    description:
      'Decode EMV CVM List (Tag 8E), Application Usage Control (Tag 9F07), and Additional Terminal Capabilities (Tag 9F40) bit-by-bit in your browser.',
    keywords: ['EMV Tag 8E CVM List', 'Tag 9F07 AUC decoder', 'Tag 9F40 Additional Terminal Capabilities'],
  },
  emvqr: {
    title: 'EMVCo QR & BanglaQR Generator and Decoder (CRC-16/CCITT-FALSE)',
    description:
      'Decode and generate valid EMVCo Merchant-Presented QR and Bangladesh BanglaQR payloads (BDT 050, USD 840, MCC, Merchant Info) with live CRC-16 check and scannable QR SVG.',
    keywords: ['EMVCo QR decoder', 'BanglaQR generator', 'BanglaQR decoder', 'EMVCo MPM CRC-16 QR'],
  },
  keyceremony: {
    title: 'HSM Key Ceremony XOR Component Combiner & 3DES / AES KCV Calculator',
    description:
      'Combine or split 2–3 clear HSM key components via XOR, enforce DES odd parity, and calculate 6-hex 3DES and AES-CMAC Key Check Values (KCV).',
    keywords: ['Key Ceremony calculator', 'XOR key components', 'KCV calculator 3DES AES', 'DES odd parity'],
  },
  desaes: {
    title: 'DES, 3DES & AES Encrypt/Decrypt + AES-CMAC Calculator Online',
    description:
      'Run raw hex DES, Triple DES (2-key/3-key TDEA), and AES-128/192/256 ECB/CBC encryption/decryption with ISO 9797 padding and NIST SP 800-38B AES-CMAC.',
    keywords: ['3DES calculator online', 'AES-CMAC calculator', 'DES ECB CBC hex', 'Triple DES encrypt decrypt'],
  },
  dukpt: {
    title: 'DUKPT Calculator Online — 3DES (X9.24-1) & AES (X9.24-3) + KSN Decoder',
    description:
      'Derive IPEK, PIN, MAC, and Data transaction keys from BDK + KSN for ANSI X9.24-1 (3DES DUKPT) and ANSI X9.24-3 (AES DUKPT) with visual KSN bit breakdown.',
    keywords: ['DUKPT calculator', 'AES DUKPT X9.24-3', '3DES DUKPT X9.24-1', 'BDK IPEK KSN decoder'],
  },
  tr31: {
    title: 'TR-31 Key Block Builder, Decoder & MAC Verifier (Version B & D)',
    description:
      'Decode TR-31 headers, derive KBEK/KBAC from KBPK, and wrap, unwrap, and verify MAC on ANSI X9.143 / TR-31 Version B (3DES) and Version D (AES) key blocks.',
    keywords: ['TR-31 key block decoder', 'TR-31 Version B Version D', 'ANSI X9.143 KBPK wrap unwrap', 'TR-31 MAC verifier'],
  },
  pinblock: {
    title: 'ISO 9564-1 PIN Block Calculator (Format 0, 1, 3 & Format 4 AES)',
    description:
      'Generate and encrypt ISO 9564-1 Format 0, Format 1, Format 3 (3DES), and Format 4 (AES-128) PIN blocks with step-by-step XOR and ZPK/TPK encryption.',
    keywords: ['PIN block calculator', 'ISO 9564-1 Format 0', 'ISO 9564-1 Format 4 AES', 'PIN block Format 1 3'],
  },
  pinfromblock: {
    title: 'Extract PIN from PIN Block Decoder (ISO 9564-1 Fmt 0/1/3/4)',
    description:
      'Decrypt and decode clear PINs from encrypted or clear ISO 9564-1 PIN blocks using your test ZPK/TPK and PAN directly in your browser.',
    keywords: ['PIN from PIN block', 'decrypt PIN block', 'decode ISO 9564 PIN block'],
  },
  visapvv: {
    title: 'Visa PVV Calculator Online (PIN Verification Value)',
    description:
      'Calculate 4-digit Visa PVV (PIN Verification Value) from PAN, PIN, PVKI, and 3DES PVK key with full TSP (Transformed Security Parameter) breakdown.',
    keywords: ['Visa PVV calculator', 'PIN Verification Value', 'PVK PVKI TSP calculator'],
  },
  ibm3624: {
    title: 'IBM 3624 PIN Offset & Natural PIN Calculator',
    description:
      'Compute IBM 3624 Natural PIN, PIN Offset, and verify customer PINs using PVK, validation data, and decimalization table.',
    keywords: ['IBM 3624 PIN offset', 'IBM 3624 natural PIN', 'decimalization table PIN calculator'],
  },
  cvvcalc: {
    title: 'CVV, CVV2, iCVV & CVC Calculator Online (Visa / Mastercard)',
    description:
      'Calculate 3-digit CVV, CVV2 (service code 000), iCVV (service code 999), and CVC1/CVC2 from PAN, expiry, service code, and CVK A/B.',
    keywords: ['CVV calculator', 'iCVV calculator', 'CVV2 CVC2 generator', 'CVK A CVK B'],
  },
  dcvvcalc: {
    title: 'dCVV Calculator Online — Dynamic CVV with ATC & MDK (Visa Contactless)',
    description:
      'Calculate 3-digit Visa Dynamic CVV (dCVV) from PAN (13–19 digits), Expiration Date (YYMM), Service Code, ATC, and 16-byte MDK with full UDK derivation and 3DES crypto trace.',
    keywords: ['dCVV calculator', 'dynamic CVV calculator', 'Visa dCVV ATC MDK', 'contactless dCVV generator'],
  },
  servicecode: {
    title: 'Card Service Code Reference & Decoder (201, 226, 101, 601)',
    description:
      'Decode 3-digit ISO/IEC 7813 card service codes (e.g., 201, 226, 101) covering interchange rules, authorization processing, and PIN/usage restrictions.',
    keywords: ['card service code', 'service code 226', 'service code 201', 'ISO 7813 service code'],
  },
  mcclist: {
    title: 'ISO 18245 MCC List — Searchable Merchant Category Codes',
    description:
      'Search all ISO 18245 / Visa / Mastercard 4-digit Merchant Category Codes (MCC) by code or business description for acquiring, switching, and QR setup.',
    keywords: ['MCC list', 'Merchant Category Codes', 'ISO 18245 MCC lookup', 'Visa Mastercard MCC'],
  },
  aidlist: {
    title: 'EMV AID List — Visa, Mastercard, Amex, UnionPay & JCB Application IDs',
    description:
      'Complete reference of EMV Application Identifiers (AID) including A0000000031010 (Visa), A0000000041010 (Mastercard), UnionPay, Discover, and Amex.',
    keywords: ['EMV AID list', 'A0000000031010', 'A0000000041010', 'Application Identifier reference'],
  },
  iso4217: {
    title: 'ISO 4217 Currency Codes & ISO 3166-1 Country Numeric Codes',
    description:
      'Search ISO 4217 3-digit currency codes (BDT 050, USD 840, EUR 978, GBP 826) and ISO 3166-1 country codes for ISO 8583 DE 49 and EMV Tags 5F2A / 9F1A.',
    keywords: ['ISO 4217 currency codes', 'BDT 050 USD 840', 'Tag 5F2A 9F1A', 'ISO 3166 numeric country codes'],
  },
  paymentkeys: {
    title: 'Payment Keys Hierarchy Reference — LMK, ZMK, ZPK, TMK, TPK, TAK, ZAK',
    description:
      'Visual guide to HSM and payment network key types (LMK, ZMK, ZPK, ZAK, TMK, TPK, TAK, PVK, CVK, BDK, IMK) and how keys protect PINs and MACs.',
    keywords: ['payment keys hierarchy', 'ZMK ZPK TMK TPK LMK', 'HSM key types explained'],
  },
  emvtestkeys: {
    title: 'EMV Issuer & CA Public Test Keys Reference (IMK, Test Cards)',
    description:
      'Standard EMV test Issuer Master Keys (IMK-AC, IMK-SMI, IMK-SMC) and CA public key indexes for Visa, Mastercard, and EMVCo lab certification.',
    keywords: ['EMV test keys', 'issuer master key IMK', 'EMV CA public key index'],
  },
  knowledgebase: {
    title: 'Payment Systems Engineering Knowledge Base & Switch Guides',
    description:
      'In-depth engineering articles on ISO 8583 switches, EMV chip transaction flows, HSM key ceremonies, PIN block security, DUKPT, and card network clearing.',
    keywords: ['payment systems guide', 'ISO 8583 tutorial', 'EMV flow explained', 'HSM architecture'],
  },
  panbin: {
    title: 'PAN / BIN Inspector, Luhn Validator & TakaPay (6400) Detector',
    description:
      'Validate and generate Luhn check digits, inspect BIN scheme metadata (Visa, Mastercard, TakaPay/NPSB 6400, Amex, UnionPay), format PCI-masked PANs, and hash SHA-256 tokens.',
    keywords: ['PAN BIN inspector', 'Luhn validator online', 'TakaPay BIN 6400', 'PCI masked PAN SHA-256'],
  },
  batchgen: {
    title: 'Bulk Test Card, PVV, CVV & PIN Block Batch Generator (.xlsx / .csv)',
    description:
      'Generate 10 to 500 Luhn-valid test cards with Visa PVV, CVV, Track 2, and encrypted PIN blocks in one click and export directly to Excel (.xlsx) or CSV.',
    keywords: ['batch test card generator', 'bulk CVV PVV generator', 'export test cards Excel xlsx'],
  },
  profiles: {
    title: 'Saved Payment Test Profiles Manager (JSON Export / Import)',
    description:
      'Save, export, and share reusable JSON test kits (PAN, Expiry, PIN, ZPK, DE 55 hex) locally and send values to any workbench tool in one click.',
    keywords: ['payment test profiles', 'reusable ISO 8583 EMV test kit', 'export import JSON test data'],
  },
  trackgen: {
    title: 'Card Track 1 & Track 2 Data Generator (ISO/IEC 7813)',
    description:
      'Generate valid ISO/IEC 7813 Track 1 (IATA) and Track 2 (ABA) magnetic stripe and chip equivalent data with custom PAN, expiry, service code 226, and discretionary data.',
    keywords: ['Track 1 Track 2 generator', 'ISO 7813 track data', 'DE 35 Track 2 equivalent'],
  },
  cardgen: {
    title: 'Test Payment Card Generator — Visa, Mastercard, TakaPay, Amex & UnionPay',
    description:
      'Generate Luhn-valid test card numbers with realistic front/back card visuals, Track 1/2, CVV, and custom BINs for Visa, Mastercard, TakaPay (6400), Amex, JCB, Discover, and UnionPay.',
    keywords: ['test card generator', 'Visa Mastercard test PAN', 'TakaPay 6400 card generator', 'Luhn valid card numbers'],
  },
  converter: {
    title: 'Hex, ASCII, Binary, Base64, BCD & EBCDIC Converter for Payment Engineers',
    description:
      'Convert payment payloads between Hex, ASCII, EBCDIC, Binary, Base64, Decimal, and packed BCD with byte-length and XOR helpers.',
    keywords: ['Hex to ASCII converter', 'Hex to EBCDIC', 'BCD converter', 'Base64 to Hex payment tool'],
  },
  bitwise: {
    title: 'Bitwise Calculator (8–128 Bit) — AND, OR, XOR, NOT, Shifts, Rotates & Bit Grid',
    description:
      'Interactive 8 to 128-bit bitwise calculator with Hex, Binary, Decimal, and Octal support, AND/OR/XOR/NAND/NOR/XNOR, shifts, rotates, endian byte-swap, and click-to-toggle EMV byte/bit grid.',
    keywords: [
      'bitwise calculator',
      'hex bitwise XOR calculator',
      '64-bit 128-bit binary calculator',
      'EMV bitmask calculator',
      'rotate left right shift calculator',
    ],
  },
};

export function findMenuItem(toolId: string): MenuItem | undefined {
  return menuItems.find((item) => item.id === toolId);
}

export function isCategoryId(value: string): value is CategoryId {
  return Object.prototype.hasOwnProperty.call(TOOL_CATEGORIES, value);
}

export function getToolsByCategory(categoryId: CategoryId): MenuItem[] {
  return menuItems.filter((item) => item.category === categoryId);
}

export function buildCategoryMetadata(categoryId: CategoryId): Metadata {
  const cat = CATEGORY_SEO[categoryId];
  const canonicalUrl = `${SITE_URL}/category/${categoryId}`;

  return {
    title: cat.title,
    description: cat.description,
    keywords: [...cat.keywords, SITE_NAME, 'paybench.dev'],
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: 'website',
      url: canonicalUrl,
      siteName: SITE_NAME,
      title: `${cat.title} | ${SITE_NAME}`,
      description: cat.description,
    },
    twitter: {
      card: 'summary_large_image',
      title: `${cat.title} | ${SITE_NAME}`,
      description: cat.description,
    },
  };
}

export function buildToolMetadata(toolId: string): Metadata {
  const item = findMenuItem(toolId);
  if (!item) {
    return {
      title: 'Tool Not Found',
      robots: { index: false, follow: false },
    };
  }

  const category = TOOL_CATEGORIES[item.category];
  const catSeo = CATEGORY_SEO[item.category];
  const override = TOOL_SEO_OVERRIDES[item.id];
  const theory = getToolTheory(item.id, item.category);

  const title = override?.title || `${item.label} — Online ${category.label} Tool`;
  const rawDescription =
    override?.description ||
    `${item.description}${theory?.standard ? ` (${theory.standard})` : ''}. Free, open-source, 100% browser-based ${category.label} tool on Payment Workbench.`;
  const description =
    rawDescription.length > 160 ? `${rawDescription.slice(0, 157).trimEnd()}...` : rawDescription;

  const canonicalUrl = `${SITE_URL}/app/${item.id}`;
  const keywords = Array.from(
    new Set([
      ...(override?.keywords || []),
      item.label,
      `${item.label} online`,
      ...(item.group ? [item.group] : []),
      ...catSeo.keywords.slice(0, 5),
      SITE_NAME,
      'paybench.dev',
    ])
  );

  return {
    title,
    description,
    keywords,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: 'website',
      url: canonicalUrl,
      siteName: SITE_NAME,
      title: `${title} | ${SITE_NAME}`,
      description,
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | ${SITE_NAME}`,
      description,
    },
  };
}

export function buildHomeJsonLd() {
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: SITE_NAME,
      url: SITE_URL,
      logo: `${SITE_URL}/apple-touch-icon.png`,
      sameAs: ['https://github.com/mahabub-bd/paymentstools'],
      founder: {
        '@type': 'Person',
        name: SITE_AUTHOR,
        email: 'mailto:contact@mahabub.bd',
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: SITE_NAME,
      alternateName: 'paybench.dev',
      url: SITE_URL,
      description:
        'Open-source ISO 8583, EMV, HSM, DUKPT, TR-31, 3DS 2.x, BanglaQR, and PIN engineering workbench running 100% locally in your browser.',
      potentialAction: {
        '@type': 'SearchAction',
        target: `${SITE_URL}/app/{search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: SITE_NAME,
      applicationCategory: 'DeveloperApplication',
      operatingSystem: 'Web, Android',
      url: SITE_URL,
      isAccessibleForFree: true,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
      featureList: menuItems.map((m) => m.label),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'Payment Workbench Engineering Tools',
      numberOfItems: menuItems.length,
      itemListElement: menuItems.map((item, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: item.label,
        description: item.description,
        url: `${SITE_URL}/app/${item.id}`,
      })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'Does Payment Workbench send keys, PANs, or ISO 8583 messages to a server?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'No. Every cryptographic calculation, ISO 8583 parse, EMV DE 55 decode, PIN block operation, and QR generation runs 100% locally inside your browser (and offline via PWA or Android APK). Always use test keys and test PANs.',
          },
        },
        {
          '@type': 'Question',
          name: 'Which payment standards does Payment Workbench support?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Payment Workbench supports ISO 8583 (1987, 1993, 2003), EMVCo Book 1–4 BER-TLV and DE 55, ISO 9564-1 PIN Blocks (Formats 0, 1, 3 & Format 4 AES), ANSI X9.24-1/3 DUKPT (3DES & AES), ANSI X9.143 TR-31 (Versions B & D), EMV 3DS 2.x, EMVCo Merchant-Presented QR / BanglaQR, Visa PVV, IBM 3624, and Thales payShield HSM references.',
          },
        },
        {
          '@type': 'Question',
          name: 'Does Payment Workbench support Bangladesh TakaPay and BanglaQR?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Yes. Payment Workbench includes TakaPay (NPSB 6400 BIN) detection and test card generation alongside a full EMVCo / BanglaQR (BDT 050) payload generator, decoder, and CRC-16/CCITT-FALSE verifier.',
          },
        },
      ],
    },
  ];
}

export function buildCategoryJsonLd(categoryId: CategoryId) {
  const cat = CATEGORY_SEO[categoryId];
  const category = TOOL_CATEGORIES[categoryId];
  const tools = getToolsByCategory(categoryId);
  const categoryUrl = `${SITE_URL}/category/${categoryId}`;

  return [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: cat.headline,
      description: cat.description,
      url: categoryUrl,
      isPartOf: {
        '@type': 'WebSite',
        name: SITE_NAME,
        url: SITE_URL,
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
        { '@type': 'ListItem', position: 2, name: category.label, item: categoryUrl },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: `${category.label} Tools`,
      numberOfItems: tools.length,
      itemListElement: tools.map((tool, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: tool.label,
        description: tool.description,
        url: `${SITE_URL}/app/${tool.id}`,
      })),
    },
  ];
}

export function buildToolJsonLd(toolId: string) {
  const item = findMenuItem(toolId);
  if (!item) return [];

  const category = TOOL_CATEGORIES[item.category];
  const override = TOOL_SEO_OVERRIDES[item.id];
  const theory = getToolTheory(item.id, item.category);
  const toolUrl = `${SITE_URL}/app/${item.id}`;
  const categoryUrl = `${SITE_URL}/category/${item.category}`;

  const schemas: Record<string, unknown>[] = [
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: override?.title || `${item.label} — ${SITE_NAME}`,
      description: override?.description || item.description,
      url: toolUrl,
      applicationCategory: 'DeveloperApplication',
      applicationSubCategory: `${category.label} Payment Tool`,
      operatingSystem: 'Web',
      isAccessibleForFree: true,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: SITE_URL,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: category.label,
          item: categoryUrl,
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: item.label,
          item: toolUrl,
        },
      ],
    },
  ];

  if (theory?.columns?.length) {
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: theory.columns.map((col) => ({
        '@type': 'Question',
        name: `${item.label}: ${col.heading.replace(/^\d+\.\s*/, '')}`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: col.highlights?.length ? `${col.body} Key points: ${col.highlights.join('; ')}.` : col.body,
        },
      })),
    });
  }

  return schemas;
}
