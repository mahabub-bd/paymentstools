import { useState } from 'react';
import { Text } from 'react-native';
import { calculateKeyKcv } from '../../../../src/utils/paymentCrypto';
import {
  CopyResultBox,
  KeyValueRow,
  MonoInput,
  PillTabs,
  ScreenCard,
  ScreenScroll,
  SectionTitle,
} from '../../components/UiPrimitives';
import { useAppTheme } from '../../theme';

/* ===================== 1. SERVICE CODES ===================== */
const SC_D1: Record<string, string> = {
  '1': 'International interchange OK', '2': 'International interchange, use IC (EMV)',
  '5': 'National interchange only', '6': 'National interchange, use IC (EMV)', '7': 'No interchange except bilateral',
};
const SC_D2: Record<string, string> = {
  '0': 'Normal authorization', '2': 'Contact issuer via online means', '4': 'Contact issuer via online means except bilateral',
};
const SC_D3: Record<string, string> = {
  '0': 'No restrictions, PIN required', '1': 'No restrictions', '2': 'Goods and services only (no cash)',
  '3': 'ATM only, PIN required', '5': 'Goods & services only, PIN required', '6': 'No restrictions, prompt for PIN if PED present',
};

export const ServiceCodeScreen = () => {
  const [code, setCode] = useState('226');
  const c = code.replace(/\D/g, '').padStart(3, '0').slice(-3);
  return (
    <ScreenScroll>
      <ScreenCard>
        <MonoInput label="3-Digit Service Code" keyboardType="numeric" maxLength={3} value={code} onChangeText={setCode} />
        <KeyValueRow k={`Digit 1 (${c[0]})`} v={SC_D1[c[0]] || 'Reserved'} mono={false} highlight />
        <KeyValueRow k={`Digit 2 (${c[1]})`} v={SC_D2[c[1]] || 'Reserved'} mono={false} />
        <KeyValueRow k={`Digit 3 (${c[2]})`} v={SC_D3[c[2]] || 'Reserved'} mono={false} />
      </ScreenCard>
    </ScreenScroll>
  );
};

/* ===================== 2. MCC LIST ===================== */
const MCCS = [
  ['4111', 'Local & Suburban Commuter Transport'], ['4814', 'Telecommunication Services'],
  ['4900', 'Utilities — Electric, Gas, Water'], ['5311', 'Department Stores'],
  ['5411', 'Grocery Stores & Supermarkets'], ['5541', 'Service Stations / Fuel'],
  ['5812', 'Eating Places & Restaurants'], ['5814', 'Fast Food Restaurants'],
  ['5912', 'Drug Stores & Pharmacies'], ['5999', 'Miscellaneous & Specialty Retail'],
  ['6010', 'Financial Institutions — Manual Cash'], ['6011', 'Financial Institutions — Automated Cash (ATM)'],
  ['6012', 'Financial Institutions — Merchandise & Services'], ['7011', 'Hotels, Motels, Resorts'],
  ['7995', 'Betting / Gambling'], ['8062', 'Hospitals'], ['8220', 'Colleges & Universities'],
  ['9399', 'Government Services'],
];

export const MccListScreen = () => {
  const [q, setQ] = useState('');
  const list = MCCS.filter(([c, n]) => !q.trim() || c.includes(q) || n.toLowerCase().includes(q.toLowerCase()));
  return (
    <ScreenScroll>
      <ScreenCard>
        <MonoInput label="Search MCC Code or Category" value={q} onChangeText={setQ} placeholder="5411, 6011, Grocery, ATM..." autoCapitalize="none" />
        {list.map(([c, n]) => <KeyValueRow key={c} k={c} v={n} mono={false} />)}
      </ScreenCard>
    </ScreenScroll>
  );
};

/* ===================== 3. AID LIST ===================== */
const AIDS = [
  ['A0000000031010', 'Visa Credit / Debit'], ['A0000000032010', 'Visa Electron'],
  ['A0000000041010', 'Mastercard Credit / Debit'], ['A0000000043060', 'Maestro Debit'],
  ['A00000002501', 'American Express'], ['A0000000651010', 'JCB'],
  ['A0000001523010', 'Discover / Diners'], ['A000000333010101', 'UnionPay Debit'],
  ['A000000333010102', 'UnionPay Credit'], ['A0000009081010', 'TakaPay Domestic Debit'],
];

export const AidListScreen = () => {
  const [q, setQ] = useState('');
  const list = AIDS.filter(([a, n]) => !q.trim() || a.toLowerCase().includes(q.toLowerCase()) || n.toLowerCase().includes(q.toLowerCase()));
  return (
    <ScreenScroll>
      <ScreenCard>
        <MonoInput label="Search EMV AID" value={q} onChangeText={setQ} placeholder="A000000003, Visa, TakaPay..." autoCapitalize="none" />
        {list.map(([a, n]) => <KeyValueRow key={a} k={a} v={n} mono={false} />)}
      </ScreenCard>
    </ScreenScroll>
  );
};

/* ===================== 4. CURRENCY & COUNTRY CODES ===================== */
const CURRENCIES = [
  ['050', 'BDT', '2', 'Bangladeshi Taka'], ['840', 'USD', '2', 'US Dollar'],
  ['978', 'EUR', '2', 'Euro'], ['826', 'GBP', '2', 'Pound Sterling'],
  ['356', 'INR', '2', 'Indian Rupee'], ['784', 'AED', '2', 'UAE Dirham'],
  ['682', 'SAR', '2', 'Saudi Riyal'], ['634', 'QAR', '2', 'Qatari Rial'],
  ['414', 'KWD', '3', 'Kuwaiti Dinar'], ['702', 'SGD', '2', 'Singapore Dollar'],
  ['458', 'MYR', '2', 'Malaysian Ringgit'], ['156', 'CNY', '2', 'Chinese Yuan'],
  ['392', 'JPY', '0', 'Japanese Yen'], ['036', 'AUD', '2', 'Australian Dollar'],
  ['124', 'CAD', '2', 'Canadian Dollar'], ['756', 'CHF', '2', 'Swiss Franc'],
];
const COUNTRIES = [
  ['050', 'BD / BGD', 'Bangladesh'], ['840', 'US / USA', 'United States'],
  ['826', 'GB / GBR', 'United Kingdom'], ['356', 'IN / IND', 'India'],
  ['784', 'AE / ARE', 'United Arab Emirates'], ['682', 'SA / SAU', 'Saudi Arabia'],
  ['702', 'SG / SGP', 'Singapore'], ['458', 'MY / MYS', 'Malaysia'],
  ['156', 'CN / CHN', 'China'], ['392', 'JP / JPN', 'Japan'],
  ['276', 'DE / DEU', 'Germany'], ['250', 'FR / FRA', 'France'],
];

export const CurrencyCountryScreen = () => {
  const [tab, setTab] = useState<'cur' | 'cty'>('cur');
  const [q, setQ] = useState('');
  const ql = q.trim().toLowerCase();
  return (
    <ScreenScroll>
      <PillTabs items={[{ id: 'cur', label: 'ISO 4217 Currency' }, { id: 'cty', label: 'ISO 3166-1 Country' }]} active={tab} onChange={setTab} />
      <ScreenCard>
        <MonoInput label="Search Code or Name" value={q} onChangeText={setQ} placeholder="050, 840, BDT, USD..." autoCapitalize="none" />
        {tab === 'cur'
          ? CURRENCIES.filter((r) => !ql || r.some((x) => x.toLowerCase().includes(ql))).map(([n, a, d, name]) => (
            <KeyValueRow key={n} k={`${n} · ${a} (5F2A: 0${n})`} v={`${name} (${d} dec)`} mono={false} />
          ))
          : COUNTRIES.filter((r) => !ql || r.some((x) => x.toLowerCase().includes(ql))).map(([n, a, name]) => (
            <KeyValueRow key={n} k={`${n} · ${a} (9F1A: 0${n})`} v={name} mono={false} />
          ))}
      </ScreenCard>
    </ScreenScroll>
  );
};

/* ===================== 5. PAYMENT KEYS REFERENCE ===================== */
const KEYS_REF = [
  ['LMK', 'Local Master Key — Stored inside HSM; encrypts all other keys at rest'],
  ['ZMK / KEK', 'Zone Master Key — Shared between two hosts to exchange ZPK/ZAK'],
  ['ZPK', 'Zone PIN Key — Encrypts PIN blocks between acquirer, switch & issuer'],
  ['TMK', 'Terminal Master Key — Injected into POS/ATM to receive TPK/TAK'],
  ['TPK', 'Terminal PIN Key — Encrypts PIN blocks between POS/ATM and acquirer'],
  ['TAK / ZAK', 'Terminal / Zone Authentication Key — Generates ISO 8583 MACs'],
  ['PVK', 'PIN Verification Key — Generates & verifies Visa PVV or IBM 3624 Offset'],
  ['CVK', 'Card Verification Key — Generates & verifies CVV, CVV2, iCVV, CVC'],
  ['BDK / IPEK', 'Base Derivation / Initial PIN Encryption Key — ANSI X9.24 DUKPT'],
  ['MK-AC / MDK', 'EMV Issuer Master Key for Application Cryptogram (ARQC/ARPC)'],
];

export const PaymentKeysScreen = () => (
  <ScreenScroll>
    <ScreenCard>
      <SectionTitle title="Payment Key Hierarchy" />
      {KEYS_REF.map(([k, v]) => <KeyValueRow key={k} k={k} v={v} mono={false} />)}
    </ScreenCard>
  </ScreenScroll>
);

/* ===================== 6. EMV TEST KEYS ===================== */
const TEST_KEYS = [
  { label: 'Visa ADVT Test MK-AC', key: '15EA4CA20131C2FD15EA4CA20131C2FD' },
  { label: 'Mastercard MTIP Auth Key', key: '9E15204313F7318ACB79B90BD986AD29' },
  { label: 'Mastercard MTIP MAC Key', key: '4664942FE615FB02E5D57F292AA2B3B6' },
  { label: 'Mastercard MTIP Data Key', key: 'CE293B8CC12A977379EF256D76109492' },
  { label: 'ANSI X9.24 DUKPT Test BDK', key: '0123456789ABCDEFFEDCBA9876543210' },
];

export const EmvTestKeysScreen = () => (
  <ScreenScroll>
    {TEST_KEYS.map((item) => (
      <CopyResultBox
        key={item.label}
        label={`${item.label} · KCV ${calculateKeyKcv(item.key, 'TDES').kcv6}`}
        value={item.key}
      />
    ))}
  </ScreenScroll>
);

/* ===================== 7. KNOWLEDGE BASE ===================== */
const KB_TOPICS = [
  {
    title: 'ISO 8583 Transaction Flow',
    body: 'POS/ATM builds an 0100/0200 request with MTI, Primary/Secondary Bitmap, PAN (DE 2), Processing Code (DE 3), Amount (DE 4), STAN (DE 11), PIN Block (DE 52), and EMV TLV (DE 55). The switch translates the PIN block from TPK to ZPK in the HSM and routes by BIN to the issuer.',
  },
  {
    title: 'Visa PVV vs IBM 3624 Offset',
    body: 'Visa PVV builds a 64-bit TSP (11 rightmost PAN digits excluding check digit + 1-digit PVKI + 4 leftmost PIN digits), encrypts with 2-key 3DES PVK, and applies 2-pass decimalization. IBM 3624 encrypts 16-hex validation data, maps nibbles through a decimalization table for Natural PIN, and stores Offset = (PIN - NaturalPIN) mod 10.',
  },
  {
    title: 'EMV ARQC & ARPC Verification',
    body: 'The chip derives a session key from its UDK and ATC (Tag 9F36) and signs transaction data (CDOL1) to produce an 8-byte ARQC (Tag 9F26). The issuer HSM verifies ARQC with MK-AC and returns ARPC (Tag 91) so the chip authenticates the host response.',
  },
  {
    title: 'TR-31 Key Blocks (PCI PIN v3)',
    body: 'TR-31 binds cryptographic key attributes (Usage, Algorithm, Mode of Use, Exportability) to the encrypted key payload using a MAC computed under a Key Block Protection Key (KBPK), replacing legacy key-variant wrapping.',
  },
];

export const KnowledgeBaseScreen = () => {
  const { colors } = useAppTheme();
  return (
    <ScreenScroll>
      {KB_TOPICS.map((topic) => (
        <ScreenCard key={topic.title}>
          <SectionTitle title={topic.title} />
          <Text style={{ fontSize: 13, lineHeight: 20, color: colors.textSecondary }}>{topic.body}</Text>
        </ScreenCard>
      ))}
    </ScreenScroll>
  );
};
