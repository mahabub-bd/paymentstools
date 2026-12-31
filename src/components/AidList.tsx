import React, { useState, useMemo, useCallback } from 'react';

const AID_GROUPS = [
  {
    category: 'Visa',
    range: 'A0000000',
    icon: '💳',
    logo: '/images/visa.png',
    description: 'Visa payment applications',
    codes: [
      { aid: 'A000000003', application: 'Visa Classic', priority: '01' },
      { aid: 'A0000000031010', application: 'Visa Credit', priority: '01' },
      { aid: 'A000000003101001', application: 'Visa Credit (Debit)', priority: '01' },
      { aid: 'A0000000031020', application: 'Visa Debit', priority: '02' },
      { aid: 'A0000000032010', application: 'Visa Electron', priority: '03' },
      { aid: 'A0000000032020', application: 'Visa Electron (Debit)', priority: '03' },
      { aid: 'A0000000033010', application: 'Visa Interlink', priority: '04' },
      { aid: 'A0000000034010', application: 'Visa Plus', priority: '05' },
      { aid: 'A0000000035010', application: 'Visa Quick Payment', priority: '06' },
      { aid: 'A0000000036010', application: 'Visa Money Transfer', priority: '07' },
      { aid: 'A0000000038010', application: 'Visa Platinum', priority: '08' },
      { aid: 'A0000000039010', application: 'Visa Signature', priority: '09' },
      { aid: 'A000000003A010', application: 'Visa Infinite', priority: '10' },
      { aid: 'A000000003B010', application: 'Visa Business', priority: '11' },
      { aid: 'A000000003C010', application: 'Visa Corporate', priority: '12' },
      { aid: 'A000000003D010', application: 'Visa Purchasing', priority: '13' },
      { aid: 'A000000003E010', application: 'Visa Government', priority: '14' },
      { aid: 'A000000003F010', application: 'Visa Travel Money', priority: '15' },
      { aid: 'A000000004', application: 'Visa (Generic)', priority: 'FF' },
      { aid: 'A000000005', application: 'Visa (Alternate)', priority: 'FF' },
    ]
  },
  {
    category: 'Mastercard',
    range: 'A000000004',
    icon: '🔴',
    logo: '/images/mastercard.png',
    description: 'Mastercard payment applications',
    codes: [
      { aid: 'A0000000041010', application: 'Mastercard Credit', priority: '01' },
      { aid: 'A000000004101001', application: 'Mastercard Credit (MC)', priority: '01' },
      { aid: 'A0000000041020', application: 'Mastercard Debit', priority: '02' },
      { aid: 'A0000000042010', application: 'Mastercard Electronic (Maestro)', priority: '03' },
      { aid: 'A0000000043010', application: 'Mastercard Maestro', priority: '04' },
      { aid: 'A0000000043060', application: 'Mastercard Maestro (Co-brand)', priority: '04' },
      { aid: 'A0000000044010', application: 'Mastercard Cirrus', priority: '05' },
      { aid: 'A0000000045010', application: 'Mastercard Business', priority: '06' },
      { aid: 'A0000000046010', application: 'Mastercard Corporate', priority: '07' },
      { aid: 'A0000000047010', application: 'Mastercard Purchasing', priority: '08' },
      { aid: 'A0000000048010', application: 'Mastercard Electronic (Debit)', priority: '09' },
      { aid: 'A0000000049010', application: 'Mastercard World', priority: '10' },
      { aid: 'A000000004A010', application: 'Mastercard World Elite', priority: '11' },
      { aid: 'A000000004B010', application: 'Mastercard Black', priority: '12' },
      { aid: 'A000000004C010', application: 'Mastercard Prepaid', priority: '13' },
      { aid: 'A000000004D010', application: 'Mastercard Platinum', priority: '14' },
      { aid: 'A000000004E010', application: 'Mastercard Titanium', priority: '15' },
      { aid: 'A000000004F010', application: 'Mastercard Gold', priority: '16' },
      { aid: 'A0000000050001', application: 'Mastercard (Common)', priority: 'FF' },
    ]
  },
  {
    category: 'American Express',
    range: 'A000000025',
    icon: '🔵',
    logo: '/images/amex.png',
    description: 'American Express payment applications',
    codes: [
      { aid: 'A00000002501', application: 'Amex (Generic)', priority: '01' },
      { aid: 'A0000000250101', application: 'Amex Credit', priority: '01' },
      { aid: 'A000000025010201', application: 'Amex Platinum', priority: '02' },
      { aid: 'A000000025010801', application: 'Amex Gold', priority: '03' },
      { aid: 'A000000025010401', application: 'Amex Corporate', priority: '04' },
      { aid: 'A000000025010701', application: 'Amex Small Business', priority: '05' },
      { aid: 'A000000025010901', application: 'Amex Centurion', priority: '06' },
      { aid: 'A000000025010A01', application: 'Amex Delta', priority: '07' },
      { aid: 'A000000025010B01', application: 'Amex Hilton', priority: '08' },
      { aid: 'A000000025010C01', application: 'Amex Marriott', priority: '09' },
      { aid: 'A000000025010D01', application: 'Amex Cashback', priority: '10' },
      { aid: 'A000000025010E01', application: 'Amex Bluebird', priority: '11' },
      { aid: 'A000000025010F01', application: 'Amex Serve', priority: '12' },
      { aid: 'A0000000250110', application: 'Amex ExpressPay', priority: '13' },
      { aid: 'A0000000250000', application: 'Amex (Alternate)', priority: 'FF' },
    ]
  },
  {
    category: 'Discover',
    range: 'A000000152',
    icon: '🟠',
    logo: '/images/Discover-Logo.jpg',
    description: 'Discover payment applications',
    codes: [
      { aid: 'A0000001524010', application: 'Discover Credit', priority: '01' },
      { aid: 'A000000154', application: 'Discover (Generic)', priority: '01' },
      { aid: 'A0000001541010', application: 'Discover Credit (US)', priority: '01' },
      { aid: 'A0000001542010', application: 'Discover Debit', priority: '02' },
      { aid: 'A0000001543010', application: 'Discover Prepaid', priority: '03' },
      { aid: 'A0000001544010', application: 'Discover Business', priority: '04' },
      { aid: 'A0000001545010', application: 'Discover Corporate', priority: '05' },
      { aid: 'A0000001546010', application: 'Discover NoAnnualFee', priority: '06' },
      { aid: 'A0000001547010', application: 'Discover Secured', priority: '07' },
      { aid: 'A0000001548010', application: 'Discover It', priority: '08' },
      { aid: 'A0000001549010', application: 'Discover More', priority: '09' },
      { aid: 'A000000154A010', application: 'Discover Miles', priority: '10' },
    ]
  },
  {
    category: 'JCB',
    range: 'A000000065',
    icon: '🟣',
    logo: '/images/jcb.png',
    description: 'JCB payment applications',
    codes: [
      { aid: 'A00000006510', application: 'JCB (Generic)', priority: '01' },
      { aid: 'A0000000651010', application: 'JCB Credit', priority: '01' },
      { aid: 'A000000065101001', application: 'JCB Credit (Standard)', priority: '01' },
      { aid: 'A0000000651020', application: 'JCB Debit', priority: '02' },
      { aid: 'A0000000652010', application: 'JCB J-Debit', priority: '03' },
      { aid: 'A0000000653010', application: 'JCB Prepaid', priority: '04' },
      { aid: 'A0000000654010', application: 'JCB Corporate', priority: '05' },
      { aid: 'A0000000655010', application: 'JCB Business', priority: '06' },
      { aid: 'A0000000656010', application: 'JCB Performance', priority: '07' },
      { aid: 'A0000000657010', application: 'JCB Plaza', priority: '08' },
      { aid: 'A0000000658010', application: 'JCB Meijikaihin', priority: '09' },
      { aid: 'A0000000659010', application: 'JCB Grazie', priority: '10' },
    ]
  },
  {
    category: 'UnionPay',
    range: 'A000000333',
    icon: '🔷',
    logo: '/images/unionpay.png',
    description: 'UnionPay payment applications',
    codes: [
      { aid: 'A0000003330101', application: 'UnionPay Credit', priority: '01' },
      { aid: 'A000000333010101', application: 'UnionPay Credit (QuickPass)', priority: '01' },
      { aid: 'A000000333010102', application: 'UnionPay Credit (Default)', priority: '01' },
      { aid: 'A000000333010201', application: 'UnionPay Debit', priority: '02' },
      { aid: 'A000000333010202', application: 'UnionPay Debit (QuickPass)', priority: '02' },
      { aid: 'A000000333010301', application: 'UnionPay Prepaid', priority: '03' },
      { aid: 'A000000333010401', application: 'UnionPay Secured', priority: '04' },
      { aid: 'A000000333010501', application: 'UnionPay Corporate', priority: '05' },
      { aid: 'A000000333010601', application: 'UnionPay Business', priority: '06' },
      { aid: 'A000000333010701', application: 'UnionPay Small Business', priority: '07' },
      { aid: 'A000000333010801', application: 'UnionPay Public Service', priority: '08' },
      { aid: 'A000000333010901', application: 'UnionPay Social Security', priority: '09' },
      { aid: 'A000000333010A01', application: 'UnionPay Transportation', priority: '10' },
    ]
  },
  {
    category: 'RuPay',
    range: 'A000000524',
    icon: '🟢',
    description: 'RuPay payment applications',
    codes: [
      { aid: 'A0000005241010', application: 'RuPay Credit', priority: '01' },
      { aid: 'A000000524101001', application: 'RuPay Classic', priority: '01' },
      { aid: 'A000000524101002', application: 'RuPay Platinum', priority: '01' },
      { aid: 'A000000524101003', application: 'RuPay Select', priority: '01' },
      { aid: 'A0000005241020', application: 'RuPay Debit', priority: '02' },
      { aid: 'A000000524102001', application: 'RuPay Debit (Classic)', priority: '02' },
      { aid: 'A000000524102002', application: 'RuPay Debit (Platinum)', priority: '02' },
      { aid: 'A0000005241030', application: 'RuPay Prepaid', priority: '03' },
      { aid: 'A0000005241040', application: 'RuPay Kisan', priority: '04' },
      { aid: 'A0000005241050', application: 'RuPay Classic', priority: '05' },
      { aid: 'A0000005241060', application: 'RuPay Platinum', priority: '06' },
      { aid: 'A0000005241070', application: 'RuPay Select', priority: '07' },
      { aid: 'A0000005241080', application: 'RuPay Corporate', priority: '08' },
      { aid: 'A0000005241090', application: 'RuPay Business', priority: '09' },
      { aid: 'A00000052410A0', application: 'RuPay Mudra', priority: '10' },
    ]
  },
  {
    category: 'Girocard',
    range: 'A000000067',
    icon: '🔸',
    description: 'Girocard (German debit card)',
    codes: [
      { aid: 'A0000000671010', application: 'Girocard (Electronic Cash)', priority: '01' },
      { aid: 'A0000000671020', application: 'Girocard (Debit)', priority: '02' },
      { aid: 'A0000000672010', application: 'Girocard (Maestro Co-brand)', priority: '03' },
      { aid: 'A0000000672020', application: 'Girocard (V Pay Co-brand)', priority: '04' },
      { aid: 'A0000000673010', application: 'Girocard (JCB Co-brand)', priority: '05' },
      { aid: 'A0000000674010', application: 'Girocard (VPay)', priority: '06' },
      { aid: 'A0000000675010', application: 'Girocard (Postbank)', priority: '07' },
      { aid: 'A0000000676010', application: 'Girocard (Sparkassen)', priority: '08' },
      { aid: 'A0000000677010', application: 'Girocard (Volksbanken)', priority: '09' },
    ]
  },
  {
    category: 'Bancontact',
    range: 'A000000402',
    icon: '🟡',
    description: 'Bancontact payment applications (Belgium)',
    codes: [
      { aid: 'A0000004021010', application: 'Bancontact', priority: '01' },
      { aid: 'A000000402101001', application: 'Bancontact (Standard)', priority: '01' },
      { aid: 'A0000004021020', application: 'Bancontact Debit', priority: '02' },
      { aid: 'A0000004022010', application: 'Bancontact Mr Cash', priority: '03' },
      { aid: 'A0000004023010', application: 'Bancontact CBC', priority: '04' },
      { aid: 'A0000004024010', application: 'Bancontact KBC', priority: '05' },
      { aid: 'A0000004025010', application: 'Bancontact ING', priority: '06' },
      { aid: 'A0000004026010', application: 'Bancontact Belfius', priority: '07' },
      { aid: 'A0000004027010', application: 'Bancontact BNP Paribas', priority: '08' },
    ]
  },
  {
    category: 'Proximity',
    range: 'A000000032',
    icon: '📡',
    description: 'Proximity payment applications',
    codes: [
      { aid: 'A0000000321010', application: 'Emv Contactless (Kernel 1)', priority: '01' },
      { aid: 'A0000000321020', application: 'Emv Contactless (Kernel 2)', priority: '02' },
      { aid: 'A0000000321030', application: 'Emv Contactless (Kernel 3)', priority: '03' },
      { aid: 'A0000000321040', application: 'Emv Contactless (Kernel 4)', priority: '04' },
      { aid: 'A0000000321050', application: 'Emv Contactless (Kernel 5)', priority: '05' },
      { aid: 'A0000000321060', application: 'Emv Contactless (Kernel 6)', priority: '06' },
      { aid: 'A0000000322010', application: 'Visa PayWave', priority: '07' },
      { aid: 'A0000000322020', application: 'Mastercard PayPass', priority: '08' },
      { aid: 'A0000000322030', application: 'Amex ExpressPay', priority: '09' },
      { aid: 'A0000000322040', application: 'Discover Zip', priority: '10' },
      { aid: 'A0000000322050', application: 'JCB Contactless', priority: '11' },
      { aid: 'A0000000322060', application: 'UnionPay QuickPass', priority: '12' },
      { aid: 'A0000000322070', application: 'RuPay Contactless', priority: '13' },
    ]
  },
  {
    category: 'Other Applications',
    range: 'Various',
    icon: '📋',
    description: 'Other payment and card applications',
    codes: [
      { aid: 'A000000080', application: 'Activation (Maestro)', priority: 'FF' },
      { aid: 'A0000000801010', application: 'Maestro Activation', priority: 'FF' },
      { aid: 'A000000141', application: 'Verve (Nigeria)', priority: '01' },
      { aid: 'A0000001410001', application: 'Verve Classic', priority: '01' },
      { aid: 'A0000001410002', application: 'Verve Global', priority: '01' },
      { aid: 'A0000001410003', application: 'Verve Prepaid', priority: '02' },
      { aid: 'A0000001410004', application: 'Verve Corporate', priority: '03' },
      { aid: 'A0000001541010', application: 'PULSE (Discover)', priority: '01' },
      { aid: 'A0000001543010', application: 'Star (Discover)', priority: '01' },
      { aid: 'A0000001545010', application: 'Affinity (Discover)', priority: '01' },
      { aid: 'A0000001546010', application: 'Novus (Discover)', priority: '01' },
      { aid: 'A000000173', application: 'Rupay (NPCI)', priority: '01' },
      { aid: 'A000000210', application: 'Shazam', priority: '01' },
      { aid: 'A0000002101010', application: 'Shazam Debit', priority: '01' },
      { aid: 'A0000002101020', application: 'Shazam Credit', priority: '02' },
      { aid: 'A000000229', application: 'Interac (Canada)', priority: '01' },
      { aid: 'A0000002291010', application: 'Interac Debit', priority: '01' },
      { aid: 'A0000002292010', application: 'Interac Flash', priority: '01' },
      { aid: 'A000000277', application: 'Mir (Russia)', priority: '01' },
      { aid: 'A0000002770001', application: 'Mir Debit', priority: '01' },
      { aid: 'A0000002770002', application: 'Mir Credit', priority: '02' },
      { aid: 'A0000002770003', application: 'Mir Prepaid', priority: '03' },
      { aid: 'A000000359', application: 'EFTPOS (Australia)', priority: '01' },
      { aid: 'A0000003591010', application: 'EFTPOS Debit', priority: '01' },
      { aid: 'A0000003591020', application: 'EFTPOS Credit', priority: '02' },
      { aid: 'A000000490', application: 'Link (UK)', priority: '01' },
      { aid: 'A0000004901010', application: 'Link Debit', priority: '01' },
      { aid: 'A000000496', application: 'V Pay (Visa)', priority: '01' },
      { aid: 'A0000004961010', application: 'V Pay Debit', priority: '01' },
      { aid: 'A000000540', application: 'Carte Bancaire (France)', priority: '01' },
      { aid: 'A0000005401010', application: 'Carte Bancaire Debit', priority: '01' },
      { aid: 'A000000541', application: 'Diners Club', priority: '01' },
      { aid: 'A0000005411010', application: 'Diners Club Credit', priority: '01' },
      { aid: 'A0000005412010', application: 'Diners Club Debit', priority: '02' },
      { aid: 'A000000680', application: 'Hipercard (Brazil)', priority: '01' },
      { aid: 'A0000006801010', application: 'Hipercard Credit', priority: '01' },
      { aid: 'A000000723', application: 'Elo (Brazil)', priority: '01' },
      { aid: 'A0000007231010', application: 'Elo Credit', priority: '01' },
      { aid: 'A0000007231020', application: 'Elo Debit', priority: '02' },
      { aid: 'A0000007231030', application: 'Elo Prepaid', priority: '03' },
    ]
  },
];

const AidList = ({ className = '' }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedAid, setSelectedAid] = useState(null);
  const [expandedCategories, setExpandedCategories] = useState(new Set());

  // Filter AIDs based on search
  const filteredGroups = useMemo(() => {
    if (!searchTerm) return AID_GROUPS;

    return AID_GROUPS.map(group => ({
      ...group,
      codes: group.codes.filter(aid =>
        aid.aid.toLowerCase().includes(searchTerm.toLowerCase()) ||
        aid.application.toLowerCase().includes(searchTerm.toLowerCase()) ||
        group.category.toLowerCase().includes(searchTerm.toLowerCase())
      )
    })).filter(group => group.codes.length > 0);
  }, [searchTerm]);

  const handleSearch = useCallback((e) => {
    setSearchTerm(e.target.value);
  }, []);

  const toggleCategory = useCallback((category) => {
    setExpandedCategories(prev => {
      const newSet = new Set(prev);
      if (newSet.has(category)) {
        newSet.delete(category);
      } else {
        newSet.add(category);
      }
      return newSet;
    });
  }, []);

  const handleAidClick = useCallback((aid) => {
    setSelectedAid(selectedAid === aid ? null : aid);
  }, [selectedAid]);

  const handleCopy = useCallback((text) => {
    navigator.clipboard.writeText(text);
  }, []);

  const expandAll = useCallback(() => {
    setExpandedCategories(new Set(AID_GROUPS.map(g => g.category)));
  }, []);

  const collapseAll = useCallback(() => {
    setExpandedCategories(new Set());
  }, []);

  // Get all unique categories
  const allCategories = useMemo(() => {
    return AID_GROUPS.map(g => g.category);
  }, []);

  // Count total AIDs
  const totalAids = useMemo(() => {
    return AID_GROUPS.reduce((sum, group) => sum + group.codes.length, 0);
  }, []);

  return (
    <div className={`w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-xs p-4 sm:p-5 ${className}`}>
      {/* Header */}
      <div className="mb-4">
        <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white mb-2">
          Application Identifier (AID) List
        </h1>
        <p className="text-slate-600 dark:text-slate-400 text-sm">
          EMV payment application AIDs grouped by payment network ({totalAids} AIDs total)
        </p>
      </div>

      {/* Info Box */}
      <div className="mb-4 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
        <h3 className="font-semibold text-blue-800 dark:text-blue-300 mb-2">What is an AID?</h3>
        <p className="text-sm text-blue-700 dark:text-blue-400 mb-2">
          An Application Identifier (AID) is a unique code used in EMV chip cards to identify payment applications.
          It consists of a Registered Application Provider Identifier (RID) and a Proprietary Application Identifier
          Extension (PIX).
        </p>
        <div className="text-xs text-blue-600 dark:text-blue-500 space-y-1">
          <p><strong>Format:</strong> RID (5 bytes) + PIX (variable)</p>
          <p><strong>Example:</strong> A0000000031010 (Visa Credit)</p>
        </div>
      </div>

      {/* Search */}
      <div className="mb-4">
        <input
          type="text"
          value={searchTerm}
          onChange={handleSearch}
          placeholder="Search by AID, application name, or network..."
          className="w-full px-4 py-3 border border-slate-300 dark:border-zinc-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-zinc-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500"
        />
      </div>

      {/* Controls */}
      <div className="mb-4 flex flex-wrap gap-2 items-center justify-between">
        <div className="flex gap-2">
          <button
            onClick={expandAll}
            className="px-3 py-1.5 text-sm bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-200 dark:hover:bg-zinc-700 transition-colors"
          >
            Expand All
          </button>
          <button
            onClick={collapseAll}
            className="px-3 py-1.5 text-sm bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-200 dark:hover:bg-zinc-700 transition-colors"
          >
            Collapse All
          </button>
        </div>
        <span className="text-sm text-slate-500 dark:text-slate-400">
          {filteredGroups.length} networks
        </span>
      </div>

      {/* Quick Category Filter */}
      <div className="mb-4">
        <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
          <button
            onClick={() => setSearchTerm('')}
            className={`px-3 py-1 text-sm rounded-full transition-colors whitespace-nowrap ${
              !searchTerm
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-zinc-700'
            }`}
          >
            All Networks
          </button>
          {allCategories.map(cat => (
            <button
              key={cat}
              onClick={() => setSearchTerm(cat)}
              className={`px-3 py-1 text-sm rounded-full transition-colors whitespace-nowrap ${
                searchTerm.toLowerCase() === cat.toLowerCase()
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-zinc-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* AID Groups */}
      <div className="space-y-3">
        {filteredGroups.map((group) => (
          <div
            key={group.category}
            className="border border-slate-200 dark:border-zinc-800 rounded-lg overflow-hidden"
          >
            {/* Category Header */}
            <button
              onClick={() => toggleCategory(group.category)}
              className="w-full px-4 py-3 flex items-center justify-between bg-slate-50 dark:bg-zinc-900 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
            >
              <div className="flex items-center gap-3">
                {group.logo ? (
                  <img src={group.logo} alt={group.category} className="h-10 w-auto object-contain" />
                ) : (
                  <span className="text-2xl">{group.icon}</span>
                )}
                <div className="text-left">
                  <h3 className="font-semibold text-slate-800 dark:text-white">{group.category}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{group.description} • {group.codes.length} AIDs</p>
                </div>
              </div>
              <svg
                className={`w-5 h-5 text-slate-400 transition-transform ${
                  expandedCategories.has(group.category) ? 'rotate-180' : ''
                }`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {/* AID Codes */}
            {expandedCategories.has(group.category) && (
              <div className="divide-y divide-slate-200 dark:divide-zinc-800 max-h-96 overflow-y-auto">
                {group.codes.map((aidItem) => (
                  <div
                    key={aidItem.aid}
                    onClick={() => handleAidClick(aidItem)}
                    className="px-4 py-3 hover:bg-slate-50 dark:hover:bg-zinc-900 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3 flex-1">
                        <code className="px-2 py-1 bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-300 text-sm font-mono rounded min-w-[120px] text-center">
                          {aidItem.aid}
                        </code>
                        <div className="flex-1">
                          <span className="text-sm text-slate-700 dark:text-slate-300">
                            {aidItem.application}
                          </span>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                              Priority: <span className="font-mono">{aidItem.priority}</span>
                            </span>
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCopy(aidItem.aid);
                        }}
                        className="p-1 text-slate-400 hover:text-green-600 dark:hover:text-green-400 transition-colors"
                        title="Copy AID"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                        </svg>
                      </button>
                    </div>

                    {/* AID Detail */}
                    {selectedAid === aidItem && (
                      <div className="mt-3 p-3 bg-slate-50 dark:bg-zinc-900 rounded-lg border border-slate-200 dark:border-zinc-800">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                          <div>
                            <span className="text-slate-500 dark:text-slate-400">AID:</span>
                            <span className="ml-2 font-mono font-semibold text-slate-800 dark:text-white">{aidItem.aid}</span>
                          </div>
                          <div>
                            <span className="text-slate-500 dark:text-slate-400">Application:</span>
                            <span className="ml-2 text-slate-800 dark:text-white">{aidItem.application}</span>
                          </div>
                          <div>
                            <span className="text-slate-500 dark:text-slate-400">Network:</span>
                            <span className="ml-2 text-slate-800 dark:text-white">{group.category}</span>
                          </div>
                          <div>
                            <span className="text-slate-500 dark:text-slate-400">Priority:</span>
                            <span className="ml-2 font-mono text-slate-800 dark:text-white">{aidItem.priority}</span>
                          </div>
                          {aidItem.aid.startsWith('A000000003') && (
                            <div className="col-span-2">
                              <span className="text-slate-500 dark:text-slate-400">RID:</span>
                              <span className="ml-2 font-mono text-slate-800 dark:text-white">A000000003 (Visa)</span>
                            </div>
                          )}
                          {aidItem.aid.startsWith('A000000004') && (
                            <div className="col-span-2">
                              <span className="text-slate-500 dark:text-slate-400">RID:</span>
                              <span className="ml-2 font-mono text-slate-800 dark:text-white">A000000004 (Mastercard)</span>
                            </div>
                          )}
                          {aidItem.aid.startsWith('A000000025') && (
                            <div className="col-span-2">
                              <span className="text-slate-500 dark:text-slate-400">RID:</span>
                              <span className="ml-2 font-mono text-slate-800 dark:text-white">A000000025 (American Express)</span>
                            </div>
                          )}
                          {aidItem.aid.startsWith('A000000152') && (
                            <div className="col-span-2">
                              <span className="text-slate-500 dark:text-slate-400">RID:</span>
                              <span className="ml-2 font-mono text-slate-800 dark:text-white">A000000152 (Discover)</span>
                            </div>
                          )}
                        </div>
                        <div className="mt-3 flex gap-2">
                          <button
                            onClick={() => handleCopy(aidItem.aid)}
                            className="flex-1 px-3 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                          >
                            Copy AID
                          </button>
                          <button
                            onClick={() => handleCopy(`${aidItem.aid} - ${aidItem.application}`)}
                            className="flex-1 px-3 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                          >
                            Copy AID Info
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* No Results */}
      {filteredGroups.length === 0 && (
        <div className="text-center py-12 text-slate-400 dark:text-zinc-500">
          <svg className="mx-auto h-12 w-12 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <p className="text-sm">No AIDs found matching "{searchTerm}"</p>
        </div>
      )}
    </div>
  );
};

export default AidList;
