import { useMemo, useState } from 'react';

interface CurrencyRow {
  numeric: string;
  alpha: string;
  decimals: number;
  name: string;
  country: string;
}

interface CountryRow {
  numeric: string;
  alpha2: string;
  alpha3: string;
  name: string;
}

const CURRENCIES: CurrencyRow[] = [
  { numeric: '050', alpha: 'BDT', decimals: 2, name: 'Bangladeshi Taka', country: 'Bangladesh' },
  { numeric: '840', alpha: 'USD', decimals: 2, name: 'US Dollar', country: 'United States' },
  { numeric: '978', alpha: 'EUR', decimals: 2, name: 'Euro', country: 'Eurozone' },
  { numeric: '826', alpha: 'GBP', decimals: 2, name: 'Pound Sterling', country: 'United Kingdom' },
  { numeric: '356', alpha: 'INR', decimals: 2, name: 'Indian Rupee', country: 'India' },
  { numeric: '784', alpha: 'AED', decimals: 2, name: 'UAE Dirham', country: 'United Arab Emirates' },
  { numeric: '682', alpha: 'SAR', decimals: 2, name: 'Saudi Riyal', country: 'Saudi Arabia' },
  { numeric: '634', alpha: 'QAR', decimals: 2, name: 'Qatari Rial', country: 'Qatar' },
  { numeric: '414', alpha: 'KWD', decimals: 3, name: 'Kuwaiti Dinar', country: 'Kuwait' },
  { numeric: '048', alpha: 'BHD', decimals: 3, name: 'Bahraini Dinar', country: 'Bahrain' },
  { numeric: '512', alpha: 'OMR', decimals: 3, name: 'Omani Rial', country: 'Oman' },
  { numeric: '702', alpha: 'SGD', decimals: 2, name: 'Singapore Dollar', country: 'Singapore' },
  { numeric: '458', alpha: 'MYR', decimals: 2, name: 'Malaysian Ringgit', country: 'Malaysia' },
  { numeric: '764', alpha: 'THB', decimals: 2, name: 'Thai Baht', country: 'Thailand' },
  { numeric: '156', alpha: 'CNY', decimals: 2, name: 'Chinese Yuan Renminbi', country: 'China' },
  { numeric: '392', alpha: 'JPY', decimals: 0, name: 'Japanese Yen', country: 'Japan' },
  { numeric: '410', alpha: 'KRW', decimals: 0, name: 'South Korean Won', country: 'South Korea' },
  { numeric: '344', alpha: 'HKD', decimals: 2, name: 'Hong Kong Dollar', country: 'Hong Kong' },
  { numeric: '036', alpha: 'AUD', decimals: 2, name: 'Australian Dollar', country: 'Australia' },
  { numeric: '124', alpha: 'CAD', decimals: 2, name: 'Canadian Dollar', country: 'Canada' },
  { numeric: '756', alpha: 'CHF', decimals: 2, name: 'Swiss Franc', country: 'Switzerland' },
  { numeric: '586', alpha: 'PKR', decimals: 2, name: 'Pakistani Rupee', country: 'Pakistan' },
  { numeric: '144', alpha: 'LKR', decimals: 2, name: 'Sri Lankan Rupee', country: 'Sri Lanka' },
  { numeric: '524', alpha: 'NPR', decimals: 2, name: 'Nepalese Rupee', country: 'Nepal' },
  { numeric: '360', alpha: 'IDR', decimals: 2, name: 'Indonesian Rupiah', country: 'Indonesia' },
  { numeric: '608', alpha: 'PHP', decimals: 2, name: 'Philippine Peso', country: 'Philippines' },
  { numeric: '704', alpha: 'VND', decimals: 0, name: 'Vietnamese Dong', country: 'Vietnam' },
  { numeric: '949', alpha: 'TRY', decimals: 2, name: 'Turkish Lira', country: 'Turkey' },
  { numeric: '986', alpha: 'BRL', decimals: 2, name: 'Brazilian Real', country: 'Brazil' },
  { numeric: '484', alpha: 'MXN', decimals: 2, name: 'Mexican Peso', country: 'Mexico' },
  { numeric: '710', alpha: 'ZAR', decimals: 2, name: 'South African Rand', country: 'South Africa' },
  { numeric: '818', alpha: 'EGP', decimals: 2, name: 'Egyptian Pound', country: 'Egypt' },
  { numeric: '554', alpha: 'NZD', decimals: 2, name: 'New Zealand Dollar', country: 'New Zealand' },
  { numeric: '752', alpha: 'SEK', decimals: 2, name: 'Swedish Krona', country: 'Sweden' },
  { numeric: '578', alpha: 'NOK', decimals: 2, name: 'Norwegian Krone', country: 'Norway' },
  { numeric: '208', alpha: 'DKK', decimals: 2, name: 'Danish Krone', country: 'Denmark' },
  { numeric: '985', alpha: 'PLN', decimals: 2, name: 'Polish Zloty', country: 'Poland' },
  { numeric: '643', alpha: 'RUB', decimals: 2, name: 'Russian Ruble', country: 'Russia' },
];

const COUNTRIES: CountryRow[] = [
  { numeric: '050', alpha2: 'BD', alpha3: 'BGD', name: 'Bangladesh' },
  { numeric: '840', alpha2: 'US', alpha3: 'USA', name: 'United States' },
  { numeric: '826', alpha2: 'GB', alpha3: 'GBR', name: 'United Kingdom' },
  { numeric: '356', alpha2: 'IN', alpha3: 'IND', name: 'India' },
  { numeric: '784', alpha2: 'AE', alpha3: 'ARE', name: 'United Arab Emirates' },
  { numeric: '682', alpha2: 'SA', alpha3: 'SAU', name: 'Saudi Arabia' },
  { numeric: '634', alpha2: 'QA', alpha3: 'QAT', name: 'Qatar' },
  { numeric: '414', alpha2: 'KW', alpha3: 'KWT', name: 'Kuwait' },
  { numeric: '048', alpha2: 'BH', alpha3: 'BHR', name: 'Bahrain' },
  { numeric: '512', alpha2: 'OM', alpha3: 'OMN', name: 'Oman' },
  { numeric: '702', alpha2: 'SG', alpha3: 'SGP', name: 'Singapore' },
  { numeric: '458', alpha2: 'MY', alpha3: 'MYS', name: 'Malaysia' },
  { numeric: '764', alpha2: 'TH', alpha3: 'THA', name: 'Thailand' },
  { numeric: '156', alpha2: 'CN', alpha3: 'CHN', name: 'China' },
  { numeric: '392', alpha2: 'JP', alpha3: 'JPN', name: 'Japan' },
  { numeric: '410', alpha2: 'KR', alpha3: 'KOR', name: 'South Korea' },
  { numeric: '344', alpha2: 'HK', alpha3: 'HKG', name: 'Hong Kong' },
  { numeric: '036', alpha2: 'AU', alpha3: 'AUS', name: 'Australia' },
  { numeric: '124', alpha2: 'CA', alpha3: 'CAN', name: 'Canada' },
  { numeric: '276', alpha2: 'DE', alpha3: 'DEU', name: 'Germany' },
  { numeric: '250', alpha2: 'FR', alpha3: 'FRA', name: 'France' },
  { numeric: '380', alpha2: 'IT', alpha3: 'ITA', name: 'Italy' },
  { numeric: '724', alpha2: 'ES', alpha3: 'ESP', name: 'Spain' },
  { numeric: '528', alpha2: 'NL', alpha3: 'NLD', name: 'Netherlands' },
  { numeric: '756', alpha2: 'CH', alpha3: 'CHE', name: 'Switzerland' },
  { numeric: '586', alpha2: 'PK', alpha3: 'PAK', name: 'Pakistan' },
  { numeric: '144', alpha2: 'LK', alpha3: 'LKA', name: 'Sri Lanka' },
  { numeric: '524', alpha2: 'NP', alpha3: 'NPL', name: 'Nepal' },
  { numeric: '360', alpha2: 'ID', alpha3: 'IDN', name: 'Indonesia' },
  { numeric: '608', alpha2: 'PH', alpha3: 'PHL', name: 'Philippines' },
  { numeric: '704', alpha2: 'VN', alpha3: 'VNM', name: 'Vietnam' },
  { numeric: '792', alpha2: 'TR', alpha3: 'TUR', name: 'Turkey' },
  { numeric: '076', alpha2: 'BR', alpha3: 'BRA', name: 'Brazil' },
  { numeric: '484', alpha2: 'MX', alpha3: 'MEX', name: 'Mexico' },
  { numeric: '710', alpha2: 'ZA', alpha3: 'ZAF', name: 'South Africa' },
  { numeric: '818', alpha2: 'EG', alpha3: 'EGY', name: 'Egypt' },
  { numeric: '554', alpha2: 'NZ', alpha3: 'NZL', name: 'New Zealand' },
  { numeric: '372', alpha2: 'IE', alpha3: 'IRL', name: 'Ireland' },
];

const CurrencyCountryRef = ({ className = '' }: { className?: string }) => {
  const [tab, setTab] = useState<'currency' | 'country'>('currency');
  const [query, setQuery] = useState('');

  const filteredCurrencies = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return CURRENCIES;
    return CURRENCIES.filter(
      (c) =>
        c.numeric.includes(q) ||
        `0${c.numeric}`.includes(q) ||
        c.alpha.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.country.toLowerCase().includes(q)
    );
  }, [query]);

  const filteredCountries = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return COUNTRIES;
    return COUNTRIES.filter(
      (c) =>
        c.numeric.includes(q) ||
        `0${c.numeric}`.includes(q) ||
        c.alpha2.toLowerCase().includes(q) ||
        c.alpha3.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <div className={`w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-xs p-4 sm:p-5 ${className}`}>
      <div className="mb-5">
        <h2 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white">
          ISO 4217 Currency & ISO 3166-1 Country Codes
        </h2>
        <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
          Numeric, alpha, decimal exponent, and EMV/ISO 8583 2-byte BCD hex (DE 49 / Tag 5F2A / DE 19 / Tag 9F1A).
        </p>
      </div>

      <div className="mb-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setTab('currency')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border ${
              tab === 'currency'
                ? 'border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                : 'border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-400'
            }`}
          >
            ISO 4217 Currencies ({CURRENCIES.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('country')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border ${
              tab === 'country'
                ? 'border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                : 'border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-400'
            }`}
          >
            ISO 3166-1 Countries ({COUNTRIES.length})
          </button>
        </div>

        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search 050, 840, BDT, USD, Bangladesh..."
          className="h-9 sm:w-72 px-3 border border-slate-300 dark:border-zinc-700 rounded-lg text-xs bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100"
        />
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-zinc-800">
        {tab === 'currency' ? (
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-zinc-900 border-b border-slate-200 dark:border-zinc-800">
              <tr>
                <th className="text-left py-2 px-3">Numeric</th>
                <th className="text-left py-2 px-3">Alpha-3</th>
                <th className="text-left py-2 px-3">EMV 5F2A / BCD</th>
                <th className="text-left py-2 px-3">Decimals</th>
                <th className="text-left py-2 px-3">Currency</th>
                <th className="text-left py-2 px-3">Region</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-900">
              {filteredCurrencies.map((c) => (
                <tr key={c.numeric} className="hover:bg-slate-50 dark:hover:bg-zinc-900/50">
                  <td className="py-2 px-3 font-mono font-bold text-blue-600 dark:text-blue-400">{c.numeric}</td>
                  <td className="py-2 px-3 font-mono font-semibold text-slate-900 dark:text-zinc-100">{c.alpha}</td>
                  <td className="py-2 px-3 font-mono text-emerald-600 dark:text-emerald-400">0{c.numeric}</td>
                  <td className="py-2 px-3 font-mono text-slate-600 dark:text-zinc-400">{c.decimals}</td>
                  <td className="py-2 px-3 font-medium text-slate-800 dark:text-zinc-200">{c.name}</td>
                  <td className="py-2 px-3 text-slate-500 dark:text-zinc-400">{c.country}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-zinc-900 border-b border-slate-200 dark:border-zinc-800">
              <tr>
                <th className="text-left py-2 px-3">Numeric</th>
                <th className="text-left py-2 px-3">Alpha-2</th>
                <th className="text-left py-2 px-3">Alpha-3</th>
                <th className="text-left py-2 px-3">EMV 9F1A / BCD</th>
                <th className="text-left py-2 px-3">Country</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-900">
              {filteredCountries.map((c) => (
                <tr key={c.numeric} className="hover:bg-slate-50 dark:hover:bg-zinc-900/50">
                  <td className="py-2 px-3 font-mono font-bold text-blue-600 dark:text-blue-400">{c.numeric}</td>
                  <td className="py-2 px-3 font-mono font-semibold text-slate-900 dark:text-zinc-100">{c.alpha2}</td>
                  <td className="py-2 px-3 font-mono text-slate-600 dark:text-zinc-400">{c.alpha3}</td>
                  <td className="py-2 px-3 font-mono text-emerald-600 dark:text-emerald-400">0{c.numeric}</td>
                  <td className="py-2 px-3 font-medium text-slate-800 dark:text-zinc-200">{c.name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default CurrencyCountryRef;
