export interface ToolTheorySection {
  heading: string;
  body: string;
  highlights?: string[];
}

export interface ToolTheoryEntry {
  standard: string;
  columns: [ToolTheorySection, ToolTheorySection, ToolTheorySection];
}

export const TOOL_THEORY: Record<string, ToolTheoryEntry> = {
  parser: {
    standard: 'ISO 8583:1987 · 1993 · 2003 · ASCII / BCD / Binary',
    columns: [
      {
        heading: '1. Message Framing',
        body: 'An ISO 8583 wire packet consists of an optional transport header (2-byte length / TPDU), 4-digit MTI, 64/128-bit Bitmap, and sequential Data Elements.',
        highlights: ['Header: 2B binary or 4B ASCII length', 'MTI: 4 numeric chars (e.g. 0100, 0200)', 'Bitmap: 8B binary or 16B ASCII hex'],
      },
      {
        heading: '2. Fixed vs Variable Lengths',
        body: 'Fixed fields consume exact byte counts (n/a/ans/b). Variable fields carry a 2-digit (LLVAR) or 3-digit (LLLVAR) length prefix in ASCII or packed BCD.',
        highlights: ['LLVAR: 00–99 length prefix (e.g. DE 2 PAN, DE 35 Track 2)', 'LLLVAR: 000–999 prefix (e.g. DE 48, DE 55 EMV)', 'Odd BCD numeric fields pad left or right with 0'],
      },
      {
        heading: '3. Debugging Tips',
        body: 'Misaligned field parsing almost always stems from bitmap encoding (Binary vs ASCII), BCD vs ASCII length prefixes, or Secondary Bitmap Bit 1 mismatch.',
        highlights: ['Check Bit 1 (first hex nibble 8–F) for DE 65–128', 'Verify DE 55 length in bytes vs hex chars', 'Inspect DE 64 / DE 128 MAC trailing 8 bytes'],
      },
    ],
  },
  isobuilder: {
    standard: 'ISO 8583 Message Assembly · Auto-Bitmap & LLVAR/LLLVAR',
    columns: [
      {
        heading: '1. Deterministic Assembly',
        body: 'Assembling an ISO 8583 frame computes the Primary (and Secondary if any DE > 64) bitmap automatically from populated Data Elements.',
        highlights: ['Bit 1 set automatically when DE 65–128 present', 'Field order strictly ascending (DE 2 → DE 128)', 'Optional 2-byte big-endian TCP length header'],
      },
      {
        heading: '2. Mandatory Core Fields',
        body: 'Switch authorization/financial messages require DE 2/35, DE 3 (Processing Code), DE 4 (Amount), DE 7 (Date/Time), DE 11 (STAN), DE 22, DE 41/42, and DE 49.',
        highlights: ['DE 4: 12-digit minor units (10000 = 100.00)', 'DE 11 STAN: unique 6-digit trace per terminal', 'DE 37 RRN: 12-char reference linking req/rev'],
      },
      {
        heading: '3. Switch Interop',
        body: 'Match your target host dialect (Visa Base I, MasterCard CIS/IPM, Postilion, Way4, Base24) for binary vs ASCII bitmaps and BCD numeric padding.',
        highlights: ['POS terminals typically use BCD + TPDU', 'Host-to-host switches often use ASCII hex', 'Validate built output in ISO 8583 Parser'],
      },
    ],
  },
  isocomparator: {
    standard: 'ISO 8583 Diff · Request vs Response / Scheme Comparison',
    columns: [
      {
        heading: '1. Field-by-Field Diffing',
        body: 'Compares two ISO 8583 messages at the Data Element level to spot missing mandatory fields, changed amounts, altered DE 22/25 flags, or EMV tag drops.',
        highlights: ['Highlights added, removed, and modified DEs', 'Normalizes bitmap differences automatically', 'Ideal for certification & regression triage'],
      },
      {
        heading: '2. Echoed vs Response DEs',
        body: 'In 0100→0110 or 0200→0210 pairs, DE 3, 4, 7, 11, 32, 37, 41, 42, and 49 should echo identically while DE 38 (Auth ID) and DE 39 (RC) are added.',
        highlights: ['DE 39 = 00 indicates Approval', 'DE 55 response carries Tag 91 (ARPC) & 71/72', 'DE 90 in 0420 must match original MTI/STAN/DT'],
      },
      {
        heading: '3. Common Mismatch Causes',
        body: 'Acquirer-to-issuer switches frequently normalize DE 22, strip Track 2 in responses, or re-encrypt DE 52 PIN blocks under outbound ZPK.',
        highlights: ['DE 52 changes across every ZPK hop', 'DE 48/60/62/63 carry scheme-specific subfields', 'Compare DE 55 tags using EMV TLV Comparator'],
      },
    ],
  },
  maccalculator: {
    standard: 'ISO 9797-1 Algorithm 3 · Retail MAC · ANSI X9.9 / X9.19',
    columns: [
      {
        heading: '1. ANSI X9.9 vs X9.19 Retail MAC',
        body: 'ANSI X9.9 runs single-DES CBC across all 8-byte blocks. ANSI X9.19 (ISO 9797-1 Alg 3) encrypts intermediate blocks with K1, then applies D(K2) → E(K1) on the final block.',
        highlights: ['X9.9: Single DES (8-byte key, legacy)', 'X9.19: 2-Key 3DES final block (industry standard)', 'Output: Leftmost 4 bytes (8 hex) or 8 bytes'],
      },
      {
        heading: '2. Padding Methods',
        body: 'ISO 9797-1 Padding Method 1 appends 0x00 bytes to an 8-byte boundary. Method 2 (ISO/IEC 7816-4) always appends 0x80 followed by 0x00 bytes.',
        highlights: ['Method 1: 00-pad (if exact multiple, no extra block)', 'Method 2: Mandatory 80 + 00s (prevents length extension)', 'CMAC (AES) uses subkeys K1/K2 instead of padding oracle'],
      },
      {
        heading: '3. ISO 8583 DE 64 / DE 128',
        body: 'The MAC is computed over the MTI, Bitmap (with DE 64/128 bit set), and selected MAB (MAC Authentication Block) fields using the active TAK or ZAK.',
        highlights: ['DE 64: Primary MAC (64-bit)', 'DE 128: Secondary MAC when secondary bitmap active', 'Thales payShield: M6/M8 (Generate/Verify MAC)'],
      },
    ],
  },
  posentry: {
    standard: 'ISO 8583 DE 22 · 3-Digit POS Entry Mode',
    columns: [
      {
        heading: '1. Structure (Positions 1–3)',
        body: 'DE 22 encodes how the PAN was captured (positions 1–2) and whether the terminal can accept an online/offline PIN (position 3).',
        highlights: ['Pos 1–2: PAN Entry Mode (05=EMV, 07=Contactless, 90=Mag)', 'Pos 3: PIN Entry Capability (1=Can enter PIN, 2=No PIN)', '051 = Contact Chip + PIN Capable'],
      },
      {
        heading: '2. Fallback & Contactless',
        body: 'Issuers scrutinize DE 22 for fraud controls: 80 indicates EMV-to-magstripe technical fallback, while 07 (EMV Contactless) and 91 (MSD Contactless) denote tap transactions.',
        highlights: ['071 / 072: Contactless EMV Chip (NFC / Apple/Google Pay)', '801 / 802: Chip Fallback to Magstripe (high risk)', '012: Manual Key Entry (MOTO / eCom)'],
      },
      {
        heading: '3. Interaction with DE 55 & DE 52',
        body: 'When DE 22 starts with 05 or 07, issuers expect DE 55 (EMV ICC data) to be present. When DE 52 is sent, position 3 should indicate PIN capability (1).',
        highlights: ['Missing DE 55 on 05x/07x triggers issuer decline', '02x (partial mag) vs 90x (full unaltered Track 2)', 'MasterCard uses DE 22 + DE 61 for full POS profile'],
      },
    ],
  },
  ndcparser: {
    standard: 'NCR APTRA Advance NDC / NDC+ · ATM-to-Host Framing',
    columns: [
      {
        heading: '1. NDC Message Framing',
        body: 'NCR Direct Connect (NDC+) frames ATM messages with ASCII control bytes: <STX> (0x02) start, <FS> (0x1C) field separator, <GS> (0x1D) subfield/group separator, and <ETX> (0x03) end.',
        highlights: ['Class 1 (ATM→Host): Transaction Request / Unsolicited Status', 'Class 2 (ATM→Host): Solicited Status', 'Class 4 (Host→ATM): Transaction Reply · Class 1/3: Terminal/Data Cmd'],
      },
      {
        heading: '2. Device Identifier Graphics (DIG)',
        body: 'Solicited and unsolicited status blocks carry a 1-char DIG identifying the ATM hardware module alongside its error severity and M-status diagnostic bytes.',
        highlights: ['D = Card Reader · E = Cash Dispenser (CDM) · F = Depository', 'G = Receipt Printer · H = Journal Printer · L = Encryptor (EPP)', 'Severity 0=No Error · 1=Routine · 2=Warning · 3=Suspend · 4=Fatal'],
      },
      {
        heading: '3. EMV Chip Data in NDC+',
        body: 'EMV chip transactions pass smart-card BER-TLV tags inside NDC+ Transaction Request Buffer 5 (CAM / ICC data) and return Issuer Auth (Tag 91) and Scripts (71/72) in the Class 4 Reply.',
        highlights: ['LUNO identifies the logical ATM unit number', 'TVN / Time Variant Number ties reply to request', 'Upload full port logs (<Out / In>) for end-to-end txn triage'],
      },
    ],
  },
  poscondition: {
    standard: 'ISO 8583 DE 25 · 2-Digit POS Condition Code',
    columns: [
      {
        heading: '1. Transaction Environment',
        body: 'DE 25 specifies the physical or logical condition under which the transaction occurred at the point of service.',
        highlights: ['00: Normal Presentment (Card & Customer Present)', '01: Customer Not Present', '08: Mail / Telephone Order (MOTO)'],
      },
      {
        heading: '2. E-Commerce & Pre-Auth',
        body: 'Code 59 identifies E-Commerce transactions, while 06 marks Pre-Authorized requests (hotels, car rentals) and 51 indicates Account Verification.',
        highlights: ['59: E-Commerce (pair with 3DS CAVV / ECI)', '02: Unattended / ATM / Kiosk Terminal', '06: Pre-Authorization Request'],
      },
      {
        heading: '3. Issuer Risk & Routing',
        body: 'Fraud engines combine DE 25 with DE 22 and DE 18 (MCC) to enforce card-present vs card-not-present velocity limits and 3DS requirements.',
        highlights: ['Card-Not-Present (01/08/59) requires CVV2 or 3DS', 'ATM cash withdrawal typically uses 00 or 02', 'Recurring billing often pairs 08 with scheme indicators'],
      },
    ],
  },
  pinblock: {
    standard: 'ISO 9564-1 · Format 0 (ANSI X9.8), Format 1, Format 3 & Format 4',
    columns: [
      {
        heading: '1. ISO Format 0 (Most Common)',
        body: 'Constructs an 8-byte PIN Field (0 + Len + PIN + F-pad) and XORs it with the 8-byte PAN Field (0000 + 12 rightmost PAN digits excluding Luhn check digit).',
        highlights: ['PIN Field: 0 | L | P1..Pn | F..F (16 hex)', 'PAN Field: 0000 | 12 PAN digits excl. check digit', 'Clear Block = PIN Field ⊕ PAN Field → 3DES(ZPK/TPK)'],
      },
      {
        heading: '2. Format 1, 3 & AES Format 4',
        body: 'Format 1 omits PAN (uses random fill). Format 3 mirrors Format 0 but uses random A–F fill digits. Format 4 uses 128-bit AES with two-step encryption.',
        highlights: ['Format 1: No PAN binding (random fill)', 'Format 3: Random A–F fill prevents known-plaintext', 'Format 4: 16-byte AES-128 PIN block (PCI mandate)'],
      },
      {
        heading: '3. PIN Translation in Switches',
        body: 'Acquirer switches never decrypt PINs to clear memory—HSMs translate inbound TPK/BDK PIN blocks to outbound ZPK PIN blocks inside hardware.',
        highlights: ['Thales payShield: CA (TPK→ZPK), CC (ZPK→ZPK)', 'Never log cleartext PINs in production', 'Verify ZPK KCV before every key exchange'],
      },
    ],
  },
  pinfromblock: {
    standard: 'ISO 9564-1 Clear & 3DES-Encrypted PIN Block Extraction',
    columns: [
      {
        heading: '1. Reverse Extraction Flow',
        body: 'If encrypted, decrypt the 8-byte PIN block with TPK/ZPK (3DES ECB), then XOR with the 16-hex PAN field (0000 + 12 rightmost PAN digits excl. check digit).',
        highlights: ['Step 1: ClearBlock = 3DES_Dec(EncBlock, ZPK)', 'Step 2: PinField = ClearBlock ⊕ PanField', 'Step 3: Validate nibble 0 = format, nibble 1 = PIN len'],
      },
      {
        heading: '2. Format Validation Checks',
        body: 'A valid ISO-0 decoded PIN field begins with 0, followed by PIN length 4–C (4–12), numeric PIN digits, and trailing F padding to 16 nibbles.',
        highlights: ['Wrong ZPK yields garbage non-0/non-F nibbles', 'Wrong PAN produces plausible-looking wrong digits', 'Always cross-check ZPK KCV first'],
      },
      {
        heading: '3. PCI PIN Security Rule',
        body: 'PIN block decryption to clear text is strictly for test labs, simulators, and UAT keys—never enter live production PANs or ZPKs into browser tools.',
        highlights: ['Runs 100% locally in browser memory', 'Zero network transmission of keys or PINs', 'Use synthetic test keys (e.g. Visa/MC test keys)'],
      },
    ],
  },
  cavvcalc: {
    standard: 'Visa Secure · EMV 3DS 2.x · CAVV Usage 3, Version 7 (PA)',
    columns: [
      {
        heading: '1. Dynamic Linking (PSD2 / SCA)',
        body: 'CAVV Version 7 (Payment Authentication) binds the PAN, authentication result & method, ECI, 2-byte Seed, 12-digit minor-unit Amount (5-byte hex), 3-digit ISO currency, Julian Day (DDD), and 3DS protocol version into a 20-byte cryptogram.',
        highlights: ['Output is 20 bytes = 40 hex chars or 28 Base64 chars', 'Carried in 3DS ARes/RReq authenticationValue & ISO 8583 DE 126.9', 'Byte 15 encodes Version 7 + Protocol Version (e.g. 0x74 = EMV 3DS 2.1.x)'],
      },
      {
        heading: '2. Retail MAC Computation',
        body: 'Uses a 16-byte (32 hex) double-length 3DES CAVV Key (KA || KB) with ISO/IEC 9797-1 Algorithm 3 Retail MAC across the PAN, auth/ECI/seed metadata, and supplementary amount/currency/date block.',
        highlights: ['Single-DES CBC with KA over all 8-byte blocks', 'Final block: DES Decrypt with KB, then DES Encrypt with KA', 'Key Set 01–08 = Issuer Keys · 10–11 = Visa Attempts Server Keys'],
      },
      {
        heading: '3. Verification & Liability Shift',
        body: 'During authorization, the issuer or VisaNet re-computes the CAVV using the matching Key Set and verifies dynamic linking against the authorization amount, currency, and date.',
        highlights: ['ECI 05 = Authenticated (Status Y) — Issuer liability shift', 'ECI 06 = Attempted (Status A) — Attempts proof', 'ECI 07 = Not authenticated — Merchant liability'],
      },
    ],
  },
  spaaav: {
    standard: 'Mastercard SecureCode / Identity Check · SPA AAV (CVC2) · UCAF',
    columns: [
      {
        heading: '1. 20-Byte SPA AAV Layout',
        body: 'Mastercard SPA AAV packs a 1-byte Control Byte (Mode), 8-byte SHA-1 Merchant Name hash, 1-byte ACS ID, 1-byte Authentication Method & Key ID, 4-byte Sequence Number, and 5-byte cryptographic MAC into 20 bytes (28 Base64 chars).',
        highlights: ["x'86' = Attempted (UCAF Indicator 1 / ECI 01)", "x'8C' = Authenticated (UCAF Indicator 2 / ECI 02)", 'Carried in ISO 8583 DE 48 Subfield 43 (UCAF)'],
      },
      {
        heading: '2. Merchant Binding & Sequence Counter',
        body: 'Hashing the ASCII Merchant Name (up to 40 chars) via SHA-1 binds the AAV to the specific merchant storefront, while the 4-byte ACS Sequence Number prevents replay attacks.',
        highlights: ['ACS ID 8 typically designates Mastercard Attempts Server', 'Key Identifier (0–F) selects the issuer SPA key slot', 'Base64 encoding converts 20 bytes into 28 printable characters'],
      },
      {
        heading: '3. 3DES Retail MAC & CVC2',
        body: 'Uses a 16-byte double-length 3DES key (KA || KB) to compute an ISO/IEC 9797-1 Algorithm 3 Retail MAC across the PAN and 15-byte AAV header, binding cardholder identity to the UCAF cryptogram.',
        highlights: ['Single-DES CBC with KA, followed by DES_DEC(KB) and DES_ENC(KA)', 'Leftmost 5 bytes form Bytes 15–19 of the AAV', 'Verify 16-byte key integrity via 6-hex-digit 3DES KCV'],
      },
    ],
  },
  dcvvcalc: {
    standard: 'Visa Contactless Payment Specification (VCPS) · Dynamic CVV (dCVV)',
    columns: [
      {
        heading: '1. Why Dynamic CVV?',
        body: 'Static Track 2 CVV1 never changes and can be skimmed or replayed. dCVV injects the card\'s monotonically increasing Application Transaction Counter (ATC, Tag 9F36) so every contactless tap produces a unique 3-digit code.',
        highlights: ['Used in Visa contactless MSD / dynamic Track 2 & display cards', 'ATC is a 2-byte (4 hex) counter incremented on each tap', 'Prevents replay attacks if Track 2 data is intercepted'],
      },
      {
        heading: '2. MDK → UDK Key Derivation',
        body: 'Derives a card-unique 16-byte 3DES key (UDK) from the issuer\'s 16-byte MDK using EMV Option A over the rightmost 16 digits of PAN || PSN (00) and its bitwise complement, adjusted to DES odd parity.',
        highlights: ['UDK_L = 3DES_ENC(Y, MDK) · UDK_R = 3DES_ENC(Y ⊕ FF..FF, MDK)', 'Split into 8-byte Key A and 8-byte Key B', 'Verify key integrity via 6-hex-digit 3DES KCV'],
      },
      {
        heading: '3. 3DES CBC-MAC & Decimalization',
        body: 'Concatenates PAN + Expiry (YYMM) + Service Code + ATC, zero-pads to 16 bytes (Block 1 || Block 2), runs Visa 3DES CBC-MAC with Key A/B, and applies standard Visa decimalization (0–9 first, then A–F minus 10).',
        highlights: ['First 3 decimalized digits form the 3-digit dCVV', 'Matches Visa / Thales payShield CVV decimalization rules', 'Use ATC +1 to simulate consecutive contactless taps'],
      },
    ],
  },
  cvvcalc: {
    standard: 'Visa CVV / CVV2 / iCVV · MasterCard CVC / CVC2 · 3DES',
    columns: [
      {
        heading: '1. CVV / CVC Algorithm',
        body: 'Concatenates PAN (16d), Expiry (YYMM), and Service Code (3d), zero-pads to 128 bits (Block A + Block B), encrypts Block A with CVK-A, XORs with Block B, then 3DES-encrypts with CVK-A/B.',
        highlights: ['CVV1 / CVC1: Uses card actual Service Code (e.g. 201)', 'CVV2 / CVC2: Uses Service Code 000 (printed on back)', 'iCVV: Uses Service Code 999 (stored in EMV Track 2 Eq)'],
      },
      {
        heading: '2. Two-Pass Decimalization',
        body: 'Identical to Visa PVV: scan the 64-bit ciphertext left-to-right for digits 0–9; if fewer than 3 digits, scan A–F and subtract 10 (A→0..F→5). Take first 3 digits.',
        highlights: ['Output is always 3 digits (4 digits for Amex CSC)', 'Same CVK pair generates CVV1, CVV2 & iCVV', 'Service Code difference isolates magstripe vs chip'],
      },
      {
        heading: '3. HSM Commands',
        body: 'Issuers generate CVV during card personalization and verify online during authorization using double-length CVK pairs stored under LMK.',
        highlights: ['Thales payShield: CW (Generate CVV), CY (Verify CVV)', 'iCVV stops magstripe skimming from EMV data', 'Verify CVK KCV matches personalization bureau'],
      },
    ],
  },
  ibm3624: {
    standard: 'IBM 3624 / 3624+ PIN Offset · Custom Decimalization Table',
    columns: [
      {
        heading: '1. Natural PIN Derivation',
        body: 'Encrypts 16-hex Validation Data (typically PAN digits padded with F) using PDK/PVK in DES/3DES ECB, then maps every hex nibble (0–F) through a 16-digit Decimalization Table.',
        highlights: ['Default Table: 0123456789012345', 'Natural PIN = leftmost N digits (4–12)', 'Supports custom bank-specific decimalization tables'],
      },
      {
        heading: '2. Modulo-10 PIN Offset',
        body: 'Allows customer-selected PINs by storing an Offset = (CustomerPIN − NaturalPIN) mod 10 digit-by-digit. Verification recomputes NaturalPIN + Offset (mod 10).',
        highlights: ['Offset = (Customer − Natural + 10) mod 10', 'Customer = (Natural + Offset) mod 10', 'No carry between digits (pure digitwise mod 10)'],
      },
      {
        heading: '3. HSM Commands',
        body: 'Widely used by legacy banking cores, ATM networks, and domestic switches alongside or instead of Visa PVV.',
        highlights: ['Thales payShield: DE (Generate Offset), DA/EA (Verify)', 'Store Offset safely in host DB or Track 2', 'Never expose PDK or custom decimalization table'],
      },
    ],
  },
  keyceremony: {
    standard: 'PCI PIN Key Ceremony · XOR Components · Odd Parity · KCV',
    columns: [
      {
        heading: '1. Split-Knowledge Key Components',
        body: 'Clear keys (ZMK/TMK/BDK) are split across 2 or 3 key custodians. The combined key is the bitwise XOR of all components: Key = C1 ⊕ C2 (⊕ C3).',
        highlights: ['No single custodian knows the final key', 'Each component has its own 6-hex KCV', 'Combined KCV proves exact assembly on both sides'],
      },
      {
        heading: '2. DES Odd Parity Adjustment',
        body: 'In DES/3DES, the least-significant bit of every byte is a parity bit adjusted so each byte has an odd number of 1-bits. Parity does not alter DES encryption.',
        highlights: ['Each byte has 1, 3, 5, or 7 set bits', 'HSMs often reject keys with bad parity', 'KCV remains identical before/after parity fix'],
      },
      {
        heading: '3. Key Check Value (KCV)',
        body: 'For 3DES keys, KCV is the first 6 hex chars (3 bytes) of 3DES_ECB(0000000000000000, Key). For AES keys, PCI/X9.24 uses AES-CMAC over 16 zero bytes.',
        highlights: ['3DES Legacy KCV: E(K, 8 zero bytes)[0..5]', 'AES CMAC KCV: AES_CMAC(K, 16 zero bytes)[0..5]', 'Always verify KCV out-of-band with partner bank'],
      },
    ],
  },
  desaes: {
    standard: 'DES · 2K/3K 3DES (EDE) · AES-128/192/256 · ECB / CBC',
    columns: [
      {
        heading: '1. Block Sizes & Key Lengths',
        body: 'DES/3DES operate on 64-bit (8-byte / 16-hex) blocks. AES operates on 128-bit (16-byte / 32-hex) blocks with 128, 192, or 256-bit keys.',
        highlights: ['3DES-2K (16B): E(K1) → D(K2) → E(K1)', '3DES-3K (24B): E(K1) → D(K2) → E(K3)', 'AES: 16B (128b), 24B (192b), or 32B (256b) key'],
      },
      {
        heading: '2. Modes & Padding',
        body: 'ECB encrypts each block independently (used for key wrapping, PIN blocks, KCV). CBC chains blocks via an IV (default all zeros in many payment specs).',
        highlights: ['NoPadding: Input must be exact block multiple', 'Zero / ISO 7816-4 (80 00..) / PKCS#7 padding', 'CBC IV = 8 bytes (3DES) or 16 bytes (AES)'],
      },
      {
        heading: '3. Payment Use Cases',
        body: '3DES ECB wraps working keys under ZMK/TMK and derives EMV session keys. AES is mandated for ISO 9564 Format 4 PIN blocks, AES DUKPT, and TR-31 Version D.',
        highlights: ['Key wrapping: Encrypt working key under ZMK', 'Check KCV on decrypted clear key immediately', 'Verify parity after 3DES key exchange'],
      },
    ],
  },
  dukpt: {
    standard: 'ANSI X9.24-1 · 3DES DUKPT · IPEK & Transaction Key Derivation',
    columns: [
      {
        heading: '1. Per-Transaction Unique Keys',
        body: 'DUKPT (Derived Unique Key Per Transaction) derives a brand-new working key for every single swipe/dip using a 10-byte KSN (Key Serial Number) without key exchange.',
        highlights: ['KSN (20 hex): Key Set ID + Device ID + 21-bit Counter', 'BDK (Base Derivation Key) stays inside HSM only', 'Terminal receives only its device-specific IPEK'],
      },
      {
        heading: '2. Derivation Pipeline',
        body: 'IPEK is derived from BDK + Initial KSN (counter zeroed). For each transaction, the HSM iterates over each set bit in the 21-bit counter via non-reversible black-box steps.',
        highlights: ['Max ~1M transactions per IPEK (up to 10 bits set)', 'Compromising one transaction key reveals no past keys', 'Base Key → XOR variant masks for PIN / MAC / Data'],
      },
      {
        heading: '3. Variant Masks (3DES DUKPT)',
        body: 'The derived transaction key is XORed with fixed ANSI X9.24 variant masks to produce cryptographically separated keys for PIN, MAC, and Data encryption.',
        highlights: ['PIN Variant: XOR 00000000000000FF (both halves)', 'MAC Variant: XOR 000000000000FF00 (both halves)', 'Data Variant: XOR 0000000000FF0000 + 3DES self-enc'],
      },
    ],
  },
  tr31: {
    standard: 'ANSI X9.143 (TR-31) · Interoperable Secure Key Block',
    columns: [
      {
        heading: '1. Key Block Anatomy',
        body: 'TR-31 binds a cryptographic key together with its security attributes (usage, algorithm, mode, exportability) inside an authenticated ASCII header + encrypted payload + MAC.',
        highlights: ['Header: Fixed 16 ASCII bytes + optional blocks', 'Payload: Encrypted key (hex ASCII)', 'Authenticator: 8/16-hex MAC covering header + key'],
      },
      {
        heading: '2. Version IDs',
        body: 'Version B (3DES key derivation) and Version D (AES-CMAC / AES-CBC) are the current PCI-approved TR-31 key block formats replacing legacy variant key wrapping.',
        highlights: ['Version B: TDEA Key Derivation Binding (8B MAC)', 'Version D: AES Key Derivation Binding (16B MAC)', 'Versions A & C are deprecated by PCI PIN'],
      },
      {
        heading: '3. Key Usage & Mode Codes',
        body: 'Header bytes 5–8 enforce strict HSM policy so a PIN key can never be misused as a Data key or exported without authorization.',
        highlights: ['P0 = PIN Encryption, V0/V1/V2 = PVV/CVV/IBM', 'K0 = Key Encryption (ZMK), B1 = BDK', 'Mode: B (Both), E (Encrypt), D (Decrypt), G/V (MAC)'],
      },
    ],
  },
  tlv: {
    standard: 'EMV Book 3 · BER-TLV Tag-Length-Value Encoding',
    columns: [
      {
        heading: '1. Tag Byte Rules',
        body: 'Bits 8–7 encode Class (Universal/Application/Context/Private), Bit 6 signals Constructed (nested TLVs) vs Primitive, and Bits 5–1 = 11111 (0x1F) signals a multi-byte tag.',
        highlights: ['Single-byte tags: e.g. 82 (AIP), 95 (TVR), 9A (Date)', 'Two-byte tags: e.g. 9F26 (AC), 9F27 (CID), 5F2A', 'Constructed templates: 6F, A5, 70, 77, BF0C'],
      },
      {
        heading: '2. Definite Length Encoding',
        body: 'Lengths 0–127 (0x00–0x7F) use 1 byte. Lengths ≥ 128 set bit 8 of the first length byte: 0x81 LL (1-byte length up to 255) or 0x82 LL LL (2-byte length).',
        highlights: ['00–7F: Direct 1-byte length in bytes', '81 XX: Next 1 byte gives length (128–255)', '82 XX XX: Next 2 bytes give length (up to 65535)'],
      },
      {
        heading: '3. ISO 8583 DE 55',
        body: 'DE 55 carries concatenated EMV BER-TLV tags (typically 9F26, 9F27, 9F10, 9F37, 9F36, 95, 9A, 9C, 9F02, 5F2A, 82, 9F1A, 9F34) from chip to issuer.',
        highlights: ['All lengths are in BYTES (1 byte = 2 hex chars)', 'Tag 9F26 = 8-byte ARQC cryptogram', 'Response DE 55 carries Tag 91 (ARPC) & 71/72 scripts'],
      },
    ],
  },
  de55inspector: {
    standard: 'ISO 8583 DE 55 · End-to-End EMV Tag & Bitfield Inspector',
    columns: [
      {
        heading: '1. Mandatory Authorization Tags',
        body: 'Online chip authorizations require 9F26 (ARQC), 9F27 (CID), 9F10 (IAD), 9F37 (Unpredictable Number), 9F36 (ATC), 95 (TVR), 9A, 9C, 9F02, 5F2A, 82 (AIP), and 9F1A.',
        highlights: ['Missing 9F26/9F36/9F10 fails ARQC verification', 'Check 9F27 CID: 80=ARQC, 40=TC, 00=AAC', 'Compare 9F02 Amount with ISO DE 4'],
      },
      {
        heading: '2. Embedded Bitfields',
        body: 'DE 55 bundles critical bit-level flags inside Tag 95 (TVR), Tag 82 (AIP), Tag 9F34 (CVM Results), Tag 9F33 (Terminal Caps), and CVR inside Tag 9F10 (IAD).',
        highlights: ['Tag 95 (5B): Terminal risk & CVM outcomes', 'Tag 82 (2B): Card SDA/DDA/CDA/CVM capabilities', 'Tag 9F10: Contains scheme-specific CVR bytes'],
      },
      {
        heading: '3. Issuer Response DE 55',
        body: 'Issuers return Tag 91 (Issuer Auth Data / ARPC) and optional Tag 71/72 (Issuer Scripts) for PIN unblock, limit update, or card blocking.',
        highlights: ['Tag 91: 8–16B ARPC (Method 1 or Method 2)', 'Tag 71: Executed BEFORE 2nd GENERATE AC', 'Tag 72: Executed AFTER 2nd GENERATE AC'],
      },
    ],
  },
  tvr: {
    standard: 'EMV Tag 95 · Terminal Verification Results (5 Bytes / 40 Bits)',
    columns: [
      {
        heading: '1. Purpose of Tag 95',
        body: 'TVR records every check and failure observed by the terminal during an EMV transaction, then is compared against TAC (Terminal) and IAC (Issuer) Action Codes.',
        highlights: ['5 bytes (10 hex chars), MSB = Bit 8', 'All-zero 0000000000 = clean transaction', 'Included directly in ARQC/TC cryptogram input'],
      },
      {
        heading: '2. Byte-by-Byte Map',
        body: 'Byte 1: Offline Data Auth (SDA/DDA/CDA). Byte 2: App Version/Expiry. Byte 3: CVM/PIN status. Byte 4: Floor Limit/Random Online. Byte 5: Issuer Auth/Scripts.',
        highlights: ['B1b8 (80): ODA not performed', 'B3b3 (04): Online PIN entered', 'B4b8 (80): Exceeds terminal floor limit'],
      },
      {
        heading: '3. Action Analysis (TAC/IAC)',
        body: 'If (TVR & IAC_Denial) ≠ 0 → Decline (AAC). Else if (TVR & IAC_Online) ≠ 0 → Go Online (ARQC). Else offline approval (TC) is permitted.',
        highlights: ['Evaluated right before 1st GENERATE AC', 'Online PIN (B3b3) forces ARQC when configured', 'Always check B1/B3/B4 bits on unexpected declines'],
      },
    ],
  },
  aip: {
    standard: 'EMV Tag 82 · Application Interchange Profile (2 Bytes / 16 Bits)',
    columns: [
      {
        heading: '1. Card Capabilities Advertisement',
        body: 'Returned by the card in GET PROCESSING OPTIONS (GPO), AIP tells the terminal which EMV functions the chip application supports.',
        highlights: ['2 bytes (4 hex chars)', 'Byte 1 advertises SDA, DDA, CVM, TRM, Issuer Auth, CDA', 'Byte 2 bit 8 indicates EMV Contactless / MSD mode'],
      },
      {
        heading: '2. Key Byte 1 Bits',
        body: 'Bit 7: SDA, Bit 6: DDA, Bit 5: Cardholder Verification (CVM), Bit 4: Terminal Risk Management, Bit 3: Issuer Authentication, Bit 1: CDA.',
        highlights: ['1C00 = DDA + CVM + TRM (common contact)', '3900 = SDA + DDA + CVM + Issuer Auth + CDA', '1980 = Contactless EMV mode + CVM + CDA'],
      },
      {
        heading: '3. Cryptogram Role',
        body: 'Tag 82 (AIP) is part of the mandatory CDOL1 data hashed into the ARQC/TC cryptogram so a man-in-the-middle cannot silently downgrade card capabilities.',
        highlights: ['Directly feeds ARQC session calculation', 'Must match GPO response in DE 55', 'Byte 2 bits 7–1 are RFU on standard contact cards'],
      },
    ],
  },
  tsi: {
    standard: 'EMV Tag 9B · Transaction Status Information (2 Bytes)',
    columns: [
      {
        heading: '1. What TSI Tracks',
        body: 'Unlike TVR (which flags anomalies/failures), TSI simply records which EMV processing stages were actually executed by the terminal.',
        highlights: ['Byte 1 Bit 8 (80): Offline Data Auth performed', 'Byte 1 Bit 7 (40): Cardholder Verification performed', 'Byte 1 Bit 6 (20): Card Risk Management performed'],
      },
      {
        heading: '2. Online & Script Bits',
        body: 'Byte 1 Bit 5 (10): Issuer Authentication performed. Byte 1 Bit 4 (08): Terminal Risk Management performed. Byte 1 Bit 3 (04): Script processing performed.',
        highlights: ['E800 = ODA + CVM + CRM + TRM performed', 'F800 = All above + Issuer Auth performed', 'Byte 2 is RFU (always 00)'],
      },
      {
        heading: '3. Certification Debugging',
        body: 'TSI is normally kept on the terminal/receipt log (rarely sent in DE 55) and is essential during Visa ADVT / MasterCard MTIP L2/L3 certification.',
        highlights: ['Verify CVM bit (B1b7) when testing PIN/CDCVM', 'Verify Issuer Auth bit (B1b5) after Tag 91 ARPC', 'Verify Script bit (B1b3) after Tag 71/72 execution'],
      },
    ],
  },
  cvr: {
    standard: 'Card Verification Results · Embedded Inside Tag 9F10 (IAD)',
    columns: [
      {
        heading: '1. Card-Side Twin of TVR',
        body: 'While TVR reflects the terminal view, CVR (Card Verification Results) is generated inside the chip and embedded inside Tag 9F10 (Issuer Application Data) to tell the issuer what the card saw.',
        highlights: ['Visa CVN10/18/22: 4-byte CVR inside 9F10', 'MasterCard M/Chip: 6-byte CVR inside 9F10', 'Protected cryptographically inside ARQC'],
      },
      {
        heading: '2. Critical Issuer Checks',
        body: 'Issuers inspect CVR bits for Offline PIN verification passed/failed, PIN Try Limit exceeded, Velocity limits exceeded, and 1st/2nd AC cryptogram type.',
        highlights: ['Verifies whether Offline PIN truly succeeded on chip', 'Reports Issuer Auth & Script execution outcome', 'Detects offline counter breaches (LCOL/UCOL)'],
      },
      {
        heading: '3. Scheme Layout Differences',
        body: 'Visa VSDC places 4-byte CVR starting at byte 4 of 9F10 (length byte 03). MasterCard M/Chip 4 places 6-byte CVR starting at byte 3 of 9F10.',
        highlights: ['Always check Derivation Key Index (DKI) & CVN in 9F10', 'Use IAD Decoder for full Tag 9F10 breakdown', 'CVR mismatch causes HSM ARQC verification failure'],
      },
    ],
  },
  cvmresults: {
    standard: 'EMV Tag 9F34 · Cardholder Verification Method Results (3 Bytes)',
    columns: [
      {
        heading: '1. 3-Byte Format',
        body: 'Byte 1 = CVM Code performed (bits 6–1) + Fail/Continue flag (bit 7). Byte 2 = CVM Condition Code (when rule applied). Byte 3 = Result (00 Unknown, 01 Failed, 02 Successful).',
        highlights: ['020300: Enciphered Online PIN · Terminal supports · Unknown', '420300: Online PIN + Continue if fails', '1E0300: Signature (Paper), 1F0302: No CVM Success'],
      },
      {
        heading: '2. Common CVM Codes',
        body: '01 = Plaintext Offline PIN, 02 = Online PIN, 04 = Enciphered Offline PIN, 1E = Signature, 1F = No CVM, 2F/CDCVM = Mobile Consumer Device CVM.',
        highlights: ['Online PIN result is always 00 (verified by issuer)', 'Offline PIN result is 02 (Success) or 01 (Failed)', 'Contactless phones use CDCVM (Biometric/Passcode)'],
      },
      {
        heading: '3. Liability & Dispute Impact',
        body: 'Chargeback rules rely on Tag 9F34 and TVR Byte 3 to establish whether PIN, CDCVM, or Signature was properly enforced for the transaction amount.',
        highlights: ['Cross-check 9F34 with DE 52 (Online PIN present)', 'Check TVR B3b3 = Online PIN entered', 'Check CVM List (Tag 8E) for card priority order'],
      },
    ],
  },
  terminalcaps: {
    standard: 'EMV Tag 9F33 · Terminal Capabilities (3 Bytes)',
    columns: [
      {
        heading: '1. Three Functional Bytes',
        body: 'Byte 1: Card Data Input (Manual, Magstripe, IC with contacts). Byte 2: CVM Capabilities (Plain/Enc Offline PIN, Online PIN, Signature, No CVM). Byte 3: Security (SDA, DDA, Card Capture, CDA).',
        highlights: ['E0F8C8: Full POS (Manual+Mag+Chip, all CVMs, SDA/DDA/CDA)', 'E0B0C8: Online PIN + Signature + No CVM', '6040C8: ATM (Mag+Chip, Online PIN only, SDA/DDA/CDA)'],
      },
      {
        heading: '2. Drives CVM Selection',
        body: 'During CVM List (Tag 8E) evaluation, the terminal skips any rule requiring a CVM capability not set in Byte 2 of Tag 9F33.',
        highlights: ['Byte 2 Bit 7 (40) required for Online PIN', 'Byte 2 Bit 5 (10) required for Enciphered Offline PIN', 'Byte 2 Bit 4 (08) required for No CVM'],
      },
      {
        heading: '3. Pair with Tag 9F40',
        body: 'Additional Terminal Capabilities (Tag 9F40, 5 bytes) extends 9F33 with transaction types (Cash, Goods, Services, Cashback) and keypad/display capabilities.',
        highlights: ['Inspect Tag 9F40 in EMV Extended Decoders', 'Sent in DE 55 for issuer risk scoring', 'Must match L2 kernel ICS configuration'],
      },
    ],
  },
  emvcryptogram: {
    standard: 'EMV Book 2 · ARQC / TC / AAC & ARPC Cryptogram Calculation',
    columns: [
      {
        heading: '1. Key Derivation Chain',
        body: 'Issuer Master Key (IMK-AC) derives the Card-Unique Key (UDK) from PAN + PAN Sequence Number (5F34), then derives the Session Key (SK) using ATC (9F36) per CVN (EMV Option A / CSK).',
        highlights: ['IMK-AC → UDK = 3DES(IMK, PAN‖PSN)', 'UDK → Session Key (via ATC 9F36 / R)', 'ARQC = 8-byte MAC over CDOL1 + IAD/CVR'],
      },
      {
        heading: '2. Cryptogram Types (Tag 9F27 CID)',
        body: '0x80 = ARQC (Go Online), 0x40 = TC (Approve Offline), 0x00 = AAC (Decline Offline). The card returns the 8-byte value in Tag 9F26.',
        highlights: ['ARQC: Online Authorization Request Cryptogram', 'TC: Transaction Certificate (clearing proof)', 'AAC: Application Authentication Cryptogram (decline)'],
      },
      {
        heading: '3. ARPC Response (Tag 91)',
        body: 'Issuer proves authenticity back to the chip via ARPC Method 1 (3DES(SK, ARQC ⊕ ARC‖00..00)) or Method 2 (MAC over ARQC‖CSU‖PropData).',
        highlights: ['Method 1: 8-byte ARPC + 2-byte ARC (e.g. 3030)', 'Method 2: 4-byte ARPC + 4-byte CSU (CVN18/22)', 'Thales payShield: KQ (Verify ARQC / Gen ARPC)'],
      },
    ],
  },
  emvqr: {
    standard: 'EMVCo MPM QR v1.0 · BanglaQR · CRC-16/CCITT-FALSE',
    columns: [
      {
        heading: '1. EMVCo Tag-Length-Value String',
        body: 'Merchant-Presented Mode (MPM) QR codes use ASCII 2-digit Tag + 2-digit decimal Length + UTF-8 Value, always starting with Tag 00 (01) and ending with Tag 63 (CRC).',
        highlights: ['Tag 00: Payload Format Indicator ("01")', 'Tag 01: Point of Initiation (11=Static, 12=Dynamic)', 'Tag 53/54: Currency (050=BDT) & Amount'],
      },
      {
        heading: '2. Merchant Account & BanglaQR',
        body: 'Tags 26–51 carry Merchant Account Info templates (GUI + Merchant ID). BanglaQR uses Bangladesh Bank / NPSB scheme identifiers alongside Visa/MC/UnionPay rails.',
        highlights: ['Tag 52: 4-digit Merchant Category Code (MCC)', 'Tag 58/59/60: Country (BD), Merchant Name & City', 'Tag 62: Bill/Ref/Terminal sub-tags'],
      },
      {
        heading: '3. CRC-16 Integrity Check',
        body: 'Tag 6304 is always the final 8 characters: 4 uppercase hex digits computed over the entire preceding string (including "6304") with CRC-16/CCITT-FALSE (poly 0x1021, init 0xFFFF).',
        highlights: ['Any 1-char edit invalidates Tag 63 CRC', 'Dynamic QR (01=12) embeds exact Tag 54 amount', 'Static QR (01=11) prompts payer for amount'],
      },
    ],
  },
  cardgen: {
    standard: 'ISO/IEC 7812 (Luhn Mod-10) · ISO/IEC 7810 ID-1 (85.6 × 53.98 mm)',
    columns: [
      {
        heading: '1. PAN & BIN Structure',
        body: 'A PAN consists of a 6–8 digit Issuer Identification Number (IIN/BIN), variable account number, and final Luhn Mod-10 check digit.',
        highlights: ['Visa: 4 (16d) · MasterCard: 51–55 / 2221–2720', 'Amex: 34 / 37 (15d) · TakaPay: 6400 (16d)', 'ISO 7812-1 expanded BINs from 6 to 8 digits'],
      },
      {
        heading: '2. Luhn Check Digit (Mod-10)',
        body: 'Starting from the rightmost payload digit, double every second digit (subtract 9 if > 9), sum all digits, and pick check digit = (10 − (sum mod 10)) mod 10.',
        highlights: ['Catches all single-digit typos & adjacent swaps', 'Synthetic cards are for QA/UAT testing only', 'No real account or balance exists behind test PANs'],
      },
      {
        heading: '3. Physical ID-1 Dimensions',
        body: 'Standard payment cards follow ISO/IEC 7810 ID-1: exactly 85.60 mm × 53.98 mm with 3.18 mm corner radius (1.586 aspect ratio).',
        highlights: ['Front: EMV contact chip + contactless symbol + PAN', 'Back: ISO 7813 magstripe + signature panel + CVV2', 'Pair with Track Generator & Visa PVV for full UAT'],
      },
    ],
  },
  trackgen: {
    standard: 'ISO/IEC 7813 · Track 1 (IATA) & Track 2 (ABA) Magnetic Stripe',
    columns: [
      {
        heading: '1. Track 2 Format (Primary Payment)',
        body: 'Numeric-only up to 40 chars: Start Sentinel (;) + PAN + Field Separator (=) + Expiry (YYMM) + Service Code (3d) + Discretionary Data (PVKI+PVV+CVV) + End Sentinel (?) + LRC.',
        highlights: ['Example: ;4801773548390223=281220112460123?', 'ISO 8583 DE 35 omits sentinels (; and ?)', 'EMV Tag 57 uses D instead of = as separator'],
      },
      {
        heading: '2. Track 1 Format (Alphanumeric)',
        body: 'Up to 79 chars: %B + PAN + ^ + CARDHOLDER/NAME (2–26 chars) + ^ + YYMM + Service Code + Discretionary Data + ? + LRC.',
        highlights: ['Format code B = Financial / Bank card', 'Surname/First separated by / character', 'Carried in ISO 8583 DE 45 when swiped'],
      },
      {
        heading: '3. Service Code & Discretionary Data',
        body: 'Service Code digit 1: 2/6 = IC Chip card (triggers chip-preferred rule), 1/5 = Magstripe. Discretionary data typically carries PVKI (1d) + PVV (4d) + CVV1 (3d).',
        highlights: ['201 = IC Chip, International, Normal auth', '101 = Magstripe only, International', 'Chip cards must use iCVV (SC 999) in Tag 57'],
      },
    ],
  },
  converter: {
    standard: 'ASCII · Hex · Binary · EBCDIC · BCD · Base64 · XOR',
    columns: [
      {
        heading: '1. Payment Encodings',
        body: 'Payment switches mix ASCII (host protocols), EBCDIC (IBM mainframes / Visa Base I / Base II), Packed BCD (POS / ISO 8583 numeric), and raw Hex/Binary.',
        highlights: ['ASCII "0" = 0x30 · EBCDIC "0" = 0xF0', 'Packed BCD: 2 decimal digits per byte (e.g. 12 → 0x12)', 'Hex: 2 uppercase chars per byte (00–FF)'],
      },
      {
        heading: '2. Bitwise & XOR Operations',
        body: 'XOR (⊕) is foundational across payment crypto: combining key components, ISO-0 PIN blocks, CBC chaining, and DUKPT variant masks.',
        highlights: ['A ⊕ B ⊕ B = A (self-inverse property)', 'Inputs must be equal hex length', 'Used for LRC calculation across Track 1/2'],
      },
      {
        heading: '3. Byte Order & Padding',
        body: 'Network protocols (ISO 8583 TCP headers, EMV BER-TLV lengths, HSM payloads) use Big-Endian (network byte order, MSB first).',
        highlights: ['2-byte length 0x0100 = 256 bytes', 'UTF-8 / ASCII matches 1:1 for 0x20–0x7E', 'Verify EBCDIC codepage CP037/CP500 on mainframe logs'],
      },
    ],
  },
  bitwise: {
    standard: 'IEEE / ISO Bitwise Logic · 8–128 Bit · Two\'s Complement · EMV Byte/Bit',
    columns: [
      {
        heading: '1. Bitmasking in Payment Protocols',
        body: 'EMV flags (TVR Tag 95, TSI Tag 9B, AIP Tag 82, CVR) and ISO 8583 bitmaps pack boolean flags into individual bits. Use AND (&) to test masks, OR (|) to set flags, and NOT (~) to invert.',
        highlights: ['EMV specs number bytes 1..N and bits b8 (MSB) down to b1 (LSB)', 'ISO 8583 Primary Bitmap = 64 bits (8 bytes); bit 1 signals Secondary Bitmap', 'DES odd parity uses bitmask 0xFE to clear LSB parity bits'],
      },
      {
        heading: '2. XOR, Shifts & Rotates',
        body: 'XOR (^) underpins ISO 9564-1 Format 0 PIN blocks, key-component ceremonies, CBC chaining, and LRC checksums. Logical/arithmetic shifts and circular rotates (ROL/ROR) appear in symmetric ciphers and checksums.',
        highlights: ['Self-inverse: (A ^ B) ^ B = A', 'Hamming distance = popcount(A ^ B) (count of differing bits)', 'SAR preserves the MSB sign bit; SHR zero-fills from the left'],
      },
      {
        heading: '3. Endianness & Two\'s Complement',
        body: 'Financial networks transmit multi-byte integers in Big-Endian (network byte order), whereas x86/ARM CPUs store values Little-Endian. Use BSWAP to convert byte order and Two\'s Complement (-A) for signed integers.',
        highlights: ['BSWAP(0xDEADBEEF) = 0xEFBEADDE', 'Two\'s complement: -A = (~A + 1) mod 2^N', 'Supports 8, 16, 32, 64, and 128-bit unsigned & signed inspection'],
      },
    ],
  },
};

const CATEGORY_FALLBACK_THEORY: Record<string, ToolTheoryEntry> = {
  iso8583: {
    standard: 'ISO 8583 Financial Transaction Card Originated Messages',
    columns: [
      {
        heading: '1. Protocol Overview',
        body: 'ISO 8583 defines the global messaging standard between POS/ATM acquirers, payment switches, card networks, and issuing banks.',
        highlights: ['MTI (4d) + Bitmap (64/128b) + Data Elements', 'Versions: 1987 (0xxx), 1993 (1xxx), 2003 (2xxx)', 'Supports Auth, Financial, Reversal & Network flows'],
      },
      {
        heading: '2. Switch & Host Interop',
        body: 'Real-world network implementations customize length headers, character encoding (ASCII/EBCDIC/BCD), and private fields (DE 48, 60–63, 120–127).',
        highlights: ['Always verify Binary vs ASCII bitmap format', 'DE 39 conveys ISO response/decline reason', 'DE 55 carries EMV chip BER-TLV payload'],
      },
      {
        heading: '3. Engineering Workflow',
        body: 'Combine Bitmap Editor, ISO Builder, Parser, and Comparator to author test cases, inspect wire dumps, and debug certification failures offline.',
        highlights: ['100% local client-side processing', 'Zero external API calls or logging', 'Cross-check DE 3, DE 22, DE 25 & DE 39 specs'],
      },
    ],
  },
  emv: {
    standard: 'EMVCo Integrated Circuit Card Specifications (Books 1–4)',
    columns: [
      {
        heading: '1. EMV Transaction Lifecycle',
        body: 'Chip transactions flow through Application Selection (SELECT/PPSE), GPO (AIP/AFL), Read Records, Offline Data Auth, Processing Restrictions, CVM, Risk Management, and GENERATE AC.',
        highlights: ['APDU command/response pairs (CLA INS P1 P2 Lc Data Le)', 'BER-TLV encodes every card & terminal object', '1st AC produces ARQC/TC/AAC; 2nd AC finalizes'],
      },
      {
        heading: '2. Cryptographic Integrity',
        body: 'Dynamic per-transaction cryptograms (ARQC) prevent card cloning, while Issuer Authentication (Tag 91 ARPC) and Scripts (Tag 71/72) secure post-issuance updates.',
        highlights: ['Tag 9F26 (AC), 9F27 (CID), 9F36 (ATC), 9F10 (IAD)', 'Tag 95 (TVR) & Tag 82 (AIP) lock risk & capabilities', 'CDA binds chip RSA signature to the AC'],
      },
      {
        heading: '3. Debugging L2/L3 Issues',
        body: 'Inspect Tag 95 (TVR), Tag 9B (TSI), Tag 9F34 (CVM Results), and Tag 9F10 (IAD/CVR) together to pinpoint why a chip declined offline or requested online PIN.',
        highlights: ['Verify AID (4F/84) matches terminal table', 'Check Tag 9F33 & 9F40 terminal capability bits', 'Validate Tag 55 hex lengths in bytes'],
      },
    ],
  },
  pin: {
    standard: 'ISO 9564 PIN Management & PCI PIN Security',
    columns: [
      {
        heading: '1. Hardware-Protected PINs',
        body: 'Production PINs are encrypted at the PIN-pad (PED) immediately upon entry and translated between keys strictly inside FIPS 140-2/3 / PCI-HSM hardware.',
        highlights: ['Never store or transmit cleartext PINs', 'ZPK/TPK/BDK protect PINs in transit', 'PVK/PDK verify PINs without storing them'],
      },
      {
        heading: '2. Verification Methods',
        body: 'Issuers verify online PINs via Visa PVV (4-digit value + PVKI), IBM 3624 PIN Offset (decimalization table + mod-10 offset), or encrypted PIN comparison.',
        highlights: ['Visa PVV: 11 PAN + PVKI + 4 PIN → 3DES → 2-pass', 'IBM 3624: Validation Data → 3DES → Dec Table + Offset', 'Always verify key KCV before testing'],
      },
      {
        heading: '3. Lab & UAT Best Practice',
        body: 'Use synthetic test PANs and test keys (Visa ADVT / MasterCard MTIP) for integration testing; never input production keys or customer PINs.',
        highlights: ['All crypto runs locally in browser', 'Cross-check results with HSM simulator / BP-Tools', 'Confirm odd parity & 6-hex KCV on all keys'],
      },
    ],
  },
  crypto: {
    standard: 'ANSI X9.24 · ANSI X9.143 (TR-31) · NIST SP 800-38',
    columns: [
      {
        heading: '1. Symmetric Payment Cryptography',
        body: 'Payment systems rely on 2-Key/3-Key Triple DES (legacy & EMV) and AES-128/192/256 (ISO-4 PIN, TR-31 Version D, AES DUKPT) for key wrapping and MACs.',
        highlights: ['Verify 6-hex KCV on every key load', 'Use CMAC-based KCV for AES keys', 'Maintain strict key separation by usage'],
      },
      {
        heading: '2. Key Lifecycle & Hygiene',
        body: 'Keys are generated inside HSMs, exchanged via split-knowledge components or TR-31 key blocks under ZMK/KBPK, and rotated periodically.',
        highlights: ['ZMK/TMK/KBPK wrap working keys (ZPK/TPK/TAK)', 'TR-31 binds key usage & export rules via MAC', 'DUKPT eliminates static terminal working keys'],
      },
      {
        heading: '3. Parity & Hex Conventions',
        body: 'DES/3DES keys are 16, 32, or 48 uppercase hex characters with odd byte parity; AES keys are 32, 48, or 64 hex characters without parity bits.',
        highlights: ['1 byte = 2 hex chars = 8 bits', 'No spaces on wire; grouped in 8-hex chunks for display', 'Runs 100% client-side with zero network IO'],
      },
    ],
  },
  utilities: {
    standard: 'Payment QA, Card Testing & Encoding Utilities',
    columns: [
      {
        heading: '1. Test Data Engineering',
        body: 'Generate syntactically valid Luhn PANs, Track 1/2 strings, and batch datasets to accelerate POS, switch, and issuer host regression testing.',
        highlights: ['ISO/IEC 7812 Mod-10 Luhn validation', 'ISO/IEC 7813 Track 1 & Track 2 formatting', 'Export clean CSV/JSON payloads for QA harnesses'],
      },
      {
        heading: '2. Encoding & Inspection',
        body: 'Payment traces combine Hex, Binary, ASCII, EBCDIC, BCD, and Base64—converting accurately eliminates manual byte-offset errors.',
        highlights: ['Verify byte vs character counts on variable fields', 'Big-endian network byte order for headers', 'Save reusable test profiles locally in browser'],
      },
      {
        heading: '3. Local-First Privacy',
        body: 'All calculations, card generations, and saved profiles remain strictly inside your browser storage with zero server uploads.',
        highlights: ['Works completely offline after load', 'Safe for internal QA & certification workflows', 'Use synthetic BINs/keys for all test data'],
      },
    ],
  },
  reference: {
    standard: 'ISO · EMVCo · PCI · Scheme Engineering Reference',
    columns: [
      {
        heading: '1. Industry Specifications',
        body: 'Quick-lookup reference tables for ISO 8583 MTI/DE 39/DE 3, ISO 4217/3166 currencies & countries, EMV AIDs/RIDs/Tags, Service Codes, MCCs, and Thales HSM commands.',
        highlights: ['Instant filter & search across every table', 'Copy hex codes & identifiers in 1 click', 'Aligned with Visa, MasterCard, Amex & NPSB specs'],
      },
      {
        heading: '2. Certification & Triage',
        body: 'Keep reference tables open alongside parsers to rapidly decode unfamiliar response codes, AIDs, service restriction digits, or HSM error codes.',
        highlights: ['Use Ctrl+K anywhere to jump between tools', 'Pin frequent reference sheets to your sidebar', 'Cross-reference with interactive calculators'],
      },
      {
        heading: '3. Key & Scheme Standards',
        body: 'Includes standard EMV test keys, payment key hierarchy definitions (LMK/ZMK/ZPK/TPK/PVK/CVK/IMK), and Thales payShield host command syntax.',
        highlights: ['Covers ISO 8583, EMVCo, PCI PIN & ANSI X9', 'Updated for modern contactless & BanglaQR rails', '100% offline reference availability'],
      },
    ],
  },
};

export function getToolTheory(toolId: string, category?: string): ToolTheoryEntry | null {
  // Tools that already render their own dedicated rich inline theory/knowledge views
  if (toolId === 'visapvv' || toolId === 'bitmap' || toolId === 'knowledgebase') {
    return null;
  }
  if (TOOL_THEORY[toolId]) {
    return TOOL_THEORY[toolId];
  }
  if (category && CATEGORY_FALLBACK_THEORY[category]) {
    return CATEGORY_FALLBACK_THEORY[category];
  }
  return null;
}
