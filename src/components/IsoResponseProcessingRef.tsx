import { useMemo, useState } from 'react';

type ResponseCategory = 'approved' | 'soft' | 'hard' | 'fraud' | 'system';

interface ResponseCodeEntry {
  code: string;
  name: string;
  category: ResponseCategory;
  guidance: string;
}

const DE39_CODES: ResponseCodeEntry[] = [
  { code: '00', name: 'Approved or completed successfully', category: 'approved', guidance: 'Transaction authorized. Complete sale/dispense.' },
  { code: '01', name: 'Refer to card issuer', category: 'soft', guidance: 'Issuer requires voice referral or customer contact.' },
  { code: '02', name: 'Refer to card issuer, special condition', category: 'soft', guidance: 'Contact issuer for authorization.' },
  { code: '03', name: 'Invalid merchant / service provider', category: 'hard', guidance: 'Verify MID (DE 42), acquirer setup, and MCC.' },
  { code: '04', name: 'Pick up card (no fraud)', category: 'fraud', guidance: 'Do not retry. Retain card at ATM if supported.' },
  { code: '05', name: 'Do not honor', category: 'soft', guidance: 'Generic issuer decline. Cardholder should contact bank.' },
  { code: '06', name: 'Error', category: 'system', guidance: 'General processing error at issuer or switch.' },
  { code: '07', name: 'Pick up card, special condition (fraud)', category: 'fraud', guidance: 'Suspected fraud. Do not retry.' },
  { code: '08', name: 'Honor with identification', category: 'approved', guidance: 'Approved subject to ID verification.' },
  { code: '10', name: 'Partial approval', category: 'approved', guidance: 'Approved for partial amount returned in DE 4.' },
  { code: '11', name: 'Approved (VIP)', category: 'approved', guidance: 'VIP approval.' },
  { code: '12', name: 'Invalid transaction', category: 'hard', guidance: 'Check MTI, DE 3 processing code, or card product rules.' },
  { code: '13', name: 'Invalid amount', category: 'hard', guidance: 'Check DE 4 formatting, zero amount, or currency minor units.' },
  { code: '14', name: 'Invalid card number (no such number)', category: 'hard', guidance: 'PAN fails Luhn or is not on issuer file. Do not retry.' },
  { code: '15', name: 'No such issuer', category: 'hard', guidance: 'BIN routing missing at switch or network.' },
  { code: '19', name: 'Re-enter transaction', category: 'soft', guidance: 'Temporary issue; safe to retry once.' },
  { code: '21', name: 'No action taken (reversal not matched)', category: 'system', guidance: 'Original transaction not found for reversal/void.' },
  { code: '25', name: 'Unable to locate record on file', category: 'hard', guidance: 'Original transaction or account record missing.' },
  { code: '30', name: 'Format error', category: 'system', guidance: 'ISO 8583 message format/bitmap/field length error.' },
  { code: '39', name: 'No credit account', category: 'hard', guidance: 'Check DE 3 account type (credit vs savings/checking).' },
  { code: '41', name: 'Lost card, pick up', category: 'fraud', guidance: 'Card reported lost. Never retry.' },
  { code: '43', name: 'Stolen card, pick up', category: 'fraud', guidance: 'Card reported stolen. Never retry.' },
  { code: '51', name: 'Insufficient funds', category: 'soft', guidance: 'Cardholder lacks balance/credit limit.' },
  { code: '52', name: 'No checking account', category: 'hard', guidance: 'Account type in DE 3 does not exist on card.' },
  { code: '53', name: 'No savings account', category: 'hard', guidance: 'Account type in DE 3 does not exist on card.' },
  { code: '54', name: 'Expired card', category: 'hard', guidance: 'Check DE 14 expiry date. Request updated card.' },
  { code: '55', name: 'Incorrect PIN', category: 'soft', guidance: 'Wrong PIN entered (or PIN block / ZPK / PVK mismatch).' },
  { code: '57', name: 'Transaction not permitted to cardholder', category: 'hard', guidance: 'Channel/MCC/international/e-com restricted by issuer.' },
  { code: '58', name: 'Transaction not permitted to terminal', category: 'hard', guidance: 'Terminal not enabled for this transaction type.' },
  { code: '59', name: 'Suspected fraud', category: 'fraud', guidance: 'Blocked by issuer/network risk engine.' },
  { code: '61', name: 'Exceeds withdrawal amount limit', category: 'soft', guidance: 'Single/daily amount limit exceeded.' },
  { code: '62', name: 'Restricted card', category: 'hard', guidance: 'Card restricted by country, service code, or issuer rule.' },
  { code: '63', name: 'Security violation', category: 'fraud', guidance: 'MAC, CVV/CVV2, ARQC, or CAVV verification failed.' },
  { code: '65', name: 'Activity count limit exceeded (SCA / velocity)', category: 'soft', guidance: 'Exceeds daily count or requires strong customer auth (PIN/3DS).' },
  { code: '68', name: 'Response received too late (timeout)', category: 'system', guidance: 'Auto-reversal required if financial/ATM dispense.' },
  { code: '70', name: 'PIN data required', category: 'soft', guidance: 'Re-submit with online PIN (DE 52).' },
  { code: '75', name: 'Allowable number of PIN tries exceeded', category: 'hard', guidance: 'PIN locked. Cardholder must reset PIN.' },
  { code: '76', name: 'Invalid/nonexistent "To" account', category: 'hard', guidance: 'Destination account invalid.' },
  { code: '78', name: 'Blocked / first used (card not activated)', category: 'hard', guidance: 'Card has not been activated yet.' },
  { code: '80', name: 'Credit issuer unavailable / invalid date', category: 'system', guidance: 'Issuer unavailable or invalid date.' },
  { code: '81', name: 'PIN cryptographic error found', category: 'system', guidance: 'HSM PIN translation/verification crypto error (check ZPK/PVK/LMK).' },
  { code: '82', name: 'Negative CAM / dCVV / iCVV / CVV results', category: 'fraud', guidance: 'Cryptogram or CVV mismatch.' },
  { code: '83', name: 'Unable to verify PIN', category: 'system', guidance: 'PIN verification service/HSM offline.' },
  { code: '85', name: 'No reason to decline (Account Verification OK)', category: 'approved', guidance: 'Valid response for zero-amount account verification.' },
  { code: '91', name: 'Issuer or switch is inoperative', category: 'system', guidance: 'Host down or unreachable; safe to retry later.' },
  { code: '92', name: 'Destination cannot be found for routing', category: 'system', guidance: 'Check BIN table / network routing configuration.' },
  { code: '93', name: 'Transaction cannot be completed, violation of law', category: 'hard', guidance: 'Compliance/regulatory block.' },
  { code: '94', name: 'Duplicate transmission', category: 'system', guidance: 'Duplicate STAN/RRN detected.' },
  { code: '95', name: 'Reconcile error', category: 'system', guidance: 'Settlement totals out of balance.' },
  { code: '96', name: 'System malfunction', category: 'system', guidance: 'Internal switch/issuer/HSM failure.' },
  { code: 'N0', name: 'Force STIP', category: 'system', guidance: 'Stand-in processing requested.' },
  { code: 'N7', name: 'Decline for CVV2 failure', category: 'fraud', guidance: 'CVV2/CVC2 mismatch on CNP transaction.' },
];

const DE3_TX_TYPES: Record<string, string> = {
  '00': 'Purchase (Goods & Services)',
  '01': 'Cash Withdrawal / Cash Advance',
  '02': 'Debit Adjustment',
  '09': 'Purchase with Cashback',
  '11': 'Quasi-Cash',
  '20': 'Refund / Return',
  '21': 'Deposit',
  '22': 'Credit Adjustment',
  '28': 'Prepaid Activation / Load',
  '30': 'Available Funds / Balance Inquiry',
  '31': 'Balance Inquiry (ATM/POS)',
  '38': 'Mini Statement',
  '40': 'Account-to-Account Transfer',
  '50': 'Bill Payment',
  '70': 'PIN Change',
  '90': 'PIN Unblock',
  '92': 'Settlement / Batch Close',
  '93': 'Terminal Key / Parameter Download',
  '96': 'Batch / Key Management',
};

const DE3_ACCOUNTS: Record<string, string> = {
  '00': 'Default / Unspecified',
  '10': 'Savings Account',
  '20': 'Checking / Current Account',
  '30': 'Credit Account',
  '40': 'Universal Account',
  '50': 'Investment Account',
  '60': 'Electronic Purse / Prepaid',
};

const CATEGORY_BADGE: Record<ResponseCategory, string> = {
  approved: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800',
  soft: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800',
  hard: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-400 dark:border-red-800',
  fraud: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-800',
  system: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700',
};

const IsoResponseProcessingRef = ({ className = '' }: { className?: string }) => {
  const [tab, setTab] = useState<'de39' | 'de3'>('de39');
  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState<'all' | ResponseCategory>('all');
  const [de3Input, setDe3Input] = useState('011000');

  const filteredDe39 = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DE39_CODES.filter((item) => {
      if (catFilter !== 'all' && item.category !== catFilter) return false;
      if (!q) return true;
      return (
        item.code.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.guidance.toLowerCase().includes(q)
      );
    });
  }, [query, catFilter]);

  const cleanDe3 = de3Input.replace(/\D/g, '').padEnd(6, '0').slice(0, 6);
  const txCode = cleanDe3.slice(0, 2);
  const fromCode = cleanDe3.slice(2, 4);
  const toCode = cleanDe3.slice(4, 6);

  return (
    <div className={`w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-xs p-4 sm:p-5 ${className}`}>
      <div className="mb-5">
        <h2 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white">
          ISO 8583 DE 39 & DE 3 Reference
        </h2>
        <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
          Search Field 39 Response Codes with decline classification & retry guidance, or decode/build 6-digit Field 3 Processing Codes.
        </p>
      </div>

      {/* Tabs */}
      <div className="mb-5 flex gap-1.5 border-b border-slate-200 dark:border-zinc-800 pb-3">
        <button
          type="button"
          onClick={() => setTab('de39')}
          className={`px-3 py-1.5 text-xs font-medium rounded-lg border ${
            tab === 'de39'
              ? 'border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
              : 'border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-400'
          }`}
        >
          DE 39 — Response Codes ({DE39_CODES.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('de3')}
          className={`px-3 py-1.5 text-xs font-medium rounded-lg border ${
            tab === 'de3'
              ? 'border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
              : 'border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-400'
          }`}
        >
          DE 3 — Processing Code Decoder
        </button>
      </div>

      {tab === 'de39' ? (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search code (e.g. 55, 63, 91) or keyword (PIN, timeout, CVV)..."
              className="flex-1 h-9 px-3 border border-slate-300 dark:border-zinc-700 rounded-lg text-xs bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100"
            />
            <div className="flex flex-wrap gap-1">
              {(['all', 'approved', 'soft', 'hard', 'fraud', 'system'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCatFilter(cat)}
                  className={`h-9 px-2.5 text-xs rounded-lg border capitalize ${
                    catFilter === cat
                      ? 'border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                      : 'border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-400'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-zinc-800">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-zinc-900 border-b border-slate-200 dark:border-zinc-800">
                <tr>
                  <th className="text-left py-2 px-3 font-semibold text-slate-600 dark:text-zinc-400 w-16">Code</th>
                  <th className="text-left py-2 px-3 font-semibold text-slate-600 dark:text-zinc-400 w-24">Type</th>
                  <th className="text-left py-2 px-3 font-semibold text-slate-600 dark:text-zinc-400">Description</th>
                  <th className="text-left py-2 px-3 font-semibold text-slate-600 dark:text-zinc-400">Engineering Guidance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-900">
                {filteredDe39.map((item) => (
                  <tr key={item.code} className="hover:bg-slate-50 dark:hover:bg-zinc-900/50">
                    <td className="py-2 px-3 font-mono font-bold text-blue-600 dark:text-blue-400">{item.code}</td>
                    <td className="py-2 px-3">
                      <span className={`inline-block px-1.5 py-0.5 text-[10px] font-semibold uppercase rounded border ${CATEGORY_BADGE[item.category]}`}>
                        {item.category}
                      </span>
                    </td>
                    <td className="py-2 px-3 font-medium text-slate-800 dark:text-zinc-200">{item.name}</td>
                    <td className="py-2 px-3 text-slate-500 dark:text-zinc-400">{item.guidance}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                6-Digit DE 3 Code
              </label>
              <input
                type="text"
                maxLength={6}
                value={de3Input}
                onChange={(e) => setDe3Input(e.target.value.replace(/\D/g, ''))}
                className="w-full h-9 px-3 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-sm font-bold bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                Digits 1–2: Transaction Type
              </label>
              <select
                value={DE3_TX_TYPES[txCode] ? txCode : ''}
                onChange={(e) => e.target.value && setDe3Input(e.target.value + fromCode + toCode)}
                className="w-full h-9 px-2.5 border border-slate-300 dark:border-zinc-700 rounded-lg text-xs bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100"
              >
                <option value="">Custom ({txCode})</option>
                {Object.entries(DE3_TX_TYPES).map(([c, label]) => (
                  <option key={c} value={c}>{c} — {label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                Digits 3–4: From Account
              </label>
              <select
                value={DE3_ACCOUNTS[fromCode] ? fromCode : ''}
                onChange={(e) => e.target.value && setDe3Input(txCode + e.target.value + toCode)}
                className="w-full h-9 px-2.5 border border-slate-300 dark:border-zinc-700 rounded-lg text-xs bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100"
              >
                <option value="">Custom ({fromCode})</option>
                {Object.entries(DE3_ACCOUNTS).map(([c, label]) => (
                  <option key={c} value={c}>{c} — {label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                Digits 5–6: To Account
              </label>
              <select
                value={DE3_ACCOUNTS[toCode] ? toCode : ''}
                onChange={(e) => e.target.value && setDe3Input(txCode + fromCode + e.target.value)}
                className="w-full h-9 px-2.5 border border-slate-300 dark:border-zinc-700 rounded-lg text-xs bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100"
              >
                <option value="">Custom ({toCode})</option>
                {Object.entries(DE3_ACCOUNTS).map(([c, label]) => (
                  <option key={c} value={c}>{c} — {label}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-4 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900">
              <div className="text-[11px] font-mono uppercase text-slate-500">Digits 1–2 ({txCode})</div>
              <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                {DE3_TX_TYPES[txCode] || 'Proprietary / Custom Transaction Type'}
              </div>
            </div>
            <div className="p-4 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900">
              <div className="text-[11px] font-mono uppercase text-slate-500">Digits 3–4 ({fromCode})</div>
              <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                From: {DE3_ACCOUNTS[fromCode] || 'Proprietary Account Type'}
              </div>
            </div>
            <div className="p-4 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900">
              <div className="text-[11px] font-mono uppercase text-slate-500">Digits 5–6 ({toCode})</div>
              <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                To: {DE3_ACCOUNTS[toCode] || 'Proprietary Account Type'}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default IsoResponseProcessingRef;
