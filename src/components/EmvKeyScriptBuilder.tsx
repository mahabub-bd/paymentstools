'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ISSUER_SCRIPT_COMMANDS,
  buildArpcTag91,
  buildIssuerScript,
  deriveEmvKeys,
  type ArpcMethod,
  type IssuerScriptCommandType,
  type IssuerScriptTag,
  type SessionKeyMethod,
  type UdkOption,
} from '../utils/emvKeyDerivationScript';
import { consumeWebHandoff, saveWebHandoff } from '../utils/toolChaining';

const EmvKeyScriptBuilder = ({ className = '' }: { className?: string }) => {
  const router = useRouter();
  const [tab, setTab] = useState<'keys' | 'script'>('keys');
  const [copied, setCopied] = useState<string | null>(null);

  // Key Derivation State
  const [imkAc, setImkAc] = useState('0123456789ABCDEFFEDCBA9876543210');
  const [imkSmi, setImkSmi] = useState('11111111111111112222222222222222');
  const [imkSmc, setImkSmc] = useState('33333333333333334444444444444444');
  const [pan, setPan] = useState('6400000012345677');
  const [psn, setPsn] = useState('00');
  const [atc, setAtc] = useState('0042');
  const [un, setUn] = useState('1A2B3C4D');
  const [udkOption, setUdkOption] = useState<UdkOption>('A');
  const [sessionMethod, setSessionMethod] = useState<SessionKeyMethod>('EMV_CSK');

  // ARPC & Issuer Script State
  const [arqc, setArqc] = useState('4D8E7A21C091F4B2');
  const [arpcMethod, setArpcMethod] = useState<ArpcMethod>('1');
  const [arcHex, setArcHex] = useState('3030'); // '00' Approved
  const [csuHex, setCsuHex] = useState('00820000');
  const [propAuthData, setPropAuthData] = useState('');
  const [scriptTag, setScriptTag] = useState<IssuerScriptTag>('72');
  const [cmdType, setCmdType] = useState<IssuerScriptCommandType>('pin_unblock');
  const [scriptId, setScriptId] = useState('00000001');
  const [newPin, setNewPin] = useState('4321');
  const [macLen, setMacLen] = useState<4 | 8>(4);

  useEffect(() => {
    const handoff = consumeWebHandoff();
    if (handoff?.pan) setPan(handoff.pan);
  }, []);

  const derived = useMemo(() => {
    try {
      return {
        res: deriveEmvKeys({
          imkAcHex: imkAc,
          imkSmiHex: imkSmi,
          imkSmcHex: imkSmc,
          pan,
          psn,
          atcHex: atc,
          unHex: un,
          udkOption,
          sessionMethod,
        }),
        err: '',
      };
    } catch (e) {
      return { res: null, err: (e as Error).message };
    }
  }, [imkAc, imkSmi, imkSmc, pan, psn, atc, un, udkOption, sessionMethod]);

  const arpcOut = useMemo(() => {
    if (!derived.res) return { res: null, err: derived.err };
    try {
      return {
        res: buildArpcTag91({
          method: arpcMethod,
          skAcHex: derived.res.ac.sessionKeyHex,
          arqcHex: arqc,
          arcHex,
          csuHex,
          propAuthDataHex: propAuthData,
        }),
        err: '',
      };
    } catch (e) {
      return { res: null, err: (e as Error).message };
    }
  }, [derived.res, derived.err, arpcMethod, arqc, arcHex, csuHex, propAuthData]);

  const scriptOut = useMemo(() => {
    if (!derived.res?.smi) return { res: null, err: 'Provide IMK-SMI in Key Derivation to derive SK-SMI' };
    try {
      return {
        res: buildIssuerScript({
          scriptTag,
          commandType: cmdType,
          scriptIdHex: scriptId,
          skSmiHex: derived.res.smi.sessionKeyHex,
          skSmcHex: derived.res.smc?.sessionKeyHex,
          atcHex: atc,
          arqcHex: arqc,
          newPin,
          macLengthBytes: macLen,
          tag91Tlv: arpcOut.res?.tag91Tlv,
        }),
        err: '',
      };
    } catch (e) {
      return { res: null, err: (e as Error).message };
    }
  }, [derived.res, scriptTag, cmdType, scriptId, atc, arqc, newPin, macLen, arpcOut.res]);

  const copyVal = (id: string, val: string) => {
    navigator.clipboard.writeText(val);
    setCopied(id);
    setTimeout(() => setCopied(null), 1400);
  };

  const sendToDe55 = (hex: string) => {
    saveWebHandoff({ sourceTool: 'emvkeyscript', timestamp: Date.now(), tlvHex: hex });
    router.push('/app/de55inspector');
  };

  return (
    <div className={`w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-xs p-4 sm:p-5 ${className}`}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            EMV Key Derivation (UDK / SK) &amp; Issuer Script Builder
          </h2>
          <p className="text-xs font-medium text-slate-600 dark:text-zinc-400 mt-1">
            Derive UDK (Option A/B) &amp; Session Keys (SK-AC, SK-SMI, SK-SMC), calculate Tag 91 ARPC (Method 1 &amp; 2), and wrap authenticated Tag 71/72 Issuer Scripts with Retail MAC.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900 p-0.5">
          <button
            type="button"
            onClick={() => setTab('keys')}
            className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors ${
              tab === 'keys'
                ? 'bg-slate-900 text-white dark:bg-white dark:text-zinc-950'
                : 'text-slate-600 dark:text-zinc-400'
            }`}
          >
            1. UDK &amp; Session Keys
          </button>
          <button
            type="button"
            onClick={() => setTab('script')}
            className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors ${
              tab === 'script'
                ? 'bg-slate-900 text-white dark:bg-white dark:text-zinc-950'
                : 'text-slate-600 dark:text-zinc-400'
            }`}
          >
            2. Tag 91 ARPC &amp; Tag 71/72 Script
          </button>
        </div>
      </div>

      {tab === 'keys' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">IMK-AC (32 hex, 3DES)</label>
              <input
                type="text"
                value={imkAc}
                onChange={(e) => setImkAc(e.target.value.toUpperCase())}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 font-mono text-xs text-slate-950 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">IMK-SMI (Integrity / MAC)</label>
              <input
                type="text"
                value={imkSmi}
                onChange={(e) => setImkSmi(e.target.value.toUpperCase())}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 font-mono text-xs text-slate-950 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">IMK-SMC (Confidentiality / PIN)</label>
              <input
                type="text"
                value={imkSmc}
                onChange={(e) => setImkSmc(e.target.value.toUpperCase())}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 font-mono text-xs text-slate-950 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">PAN (Tag 5A)</label>
              <input
                type="text"
                value={pan}
                onChange={(e) => setPan(e.target.value.replace(/\D/g, '').slice(0, 19))}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 font-mono text-xs text-slate-950 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">PSN (5F34)</label>
              <input
                type="text"
                value={psn}
                onChange={(e) => setPsn(e.target.value.replace(/\D/g, '').slice(0, 2))}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 font-mono text-xs text-slate-950 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">ATC (9F36)</label>
              <input
                type="text"
                value={atc}
                onChange={(e) => setAtc(e.target.value.replace(/[^0-9a-fA-F]/g, '').toUpperCase().slice(0, 4))}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 font-mono text-xs text-slate-950 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">UDK Option</label>
              <select
                value={udkOption}
                onChange={(e) => setUdkOption(e.target.value as UdkOption)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 text-xs font-semibold text-slate-950 dark:text-white"
              >
                <option value="A">Option A (EMV)</option>
                <option value="B">Option B (SHA-1)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">SK Method</label>
              <select
                value={sessionMethod}
                onChange={(e) => setSessionMethod(e.target.value as SessionKeyMethod)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 text-xs font-semibold text-slate-950 dark:text-white"
              >
                <option value="EMV_CSK">EMV CSK</option>
                <option value="MCHIP_UN">M/Chip (UN)</option>
                <option value="VISA_CVN10">Visa CVN10</option>
              </select>
            </div>
          </div>

          {sessionMethod === 'MCHIP_UN' && (
            <div className="max-w-xs">
              <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">Unpredictable Number (Tag 9F37, 8 hex)</label>
              <input
                type="text"
                value={un}
                onChange={(e) => setUn(e.target.value.replace(/[^0-9a-fA-F]/g, '').toUpperCase().slice(0, 8))}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 font-mono text-xs text-slate-950 dark:text-white"
              />
            </div>
          )}

          {derived.err && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300">
              {derived.err}
            </div>
          )}

          {derived.res && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                {(
                  [
                    { label: 'Cryptogram (AC)', key: 'ac', triple: derived.res.ac, tone: 'border-blue-200 bg-blue-50/40 dark:border-blue-900/60 dark:bg-blue-950/20' },
                    ...(derived.res.smi
                      ? [{ label: 'Script Integrity (SMI)', key: 'smi', triple: derived.res.smi, tone: 'border-emerald-200 bg-emerald-50/40 dark:border-emerald-900/60 dark:bg-emerald-950/20' }]
                      : []),
                    ...(derived.res.smc
                      ? [{ label: 'Script Encryption (SMC)', key: 'smc', triple: derived.res.smc, tone: 'border-violet-200 bg-violet-50/40 dark:border-violet-900/60 dark:bg-violet-950/20' }]
                      : []),
                  ] as const
                ).map((item) => (
                  <div key={item.key} className={`rounded-xl border p-3.5 space-y-2.5 ${item.tone}`}>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">{item.label}</span>
                      <span className="font-mono text-[10px] font-bold text-slate-500 dark:text-zinc-400">
                        IMK KCV {item.triple.imkKcv}
                      </span>
                    </div>

                    <div className="rounded-lg bg-white dark:bg-zinc-950 border border-slate-200/80 dark:border-zinc-800 p-2.5">
                      <div className="flex items-center justify-between text-[10px] font-bold uppercase text-slate-500 dark:text-zinc-400">
                        <span>UDK-{item.key.toUpperCase()} (KCV {item.triple.udkKcv})</span>
                        <button
                          type="button"
                          onClick={() => copyVal(`udk-${item.key}`, item.triple.udkHex)}
                          className="text-blue-600 dark:text-blue-400 hover:underline"
                        >
                          {copied === `udk-${item.key}` ? 'Copied ✓' : 'Copy'}
                        </button>
                      </div>
                      <div className="mt-1 font-mono text-xs font-bold break-all text-slate-950 dark:text-white">
                        {item.triple.udkHex}
                      </div>
                    </div>

                    <div className="rounded-lg bg-slate-900 dark:bg-black border border-slate-800 p-2.5">
                      <div className="flex items-center justify-between text-[10px] font-bold uppercase text-slate-400">
                        <span>SK-{item.key.toUpperCase()} (KCV {item.triple.sessionKeyKcv})</span>
                        <button
                          type="button"
                          onClick={() => copyVal(`sk-${item.key}`, item.triple.sessionKeyHex)}
                          className="text-emerald-400 hover:underline"
                        >
                          {copied === `sk-${item.key}` ? 'Copied ✓' : 'Copy'}
                        </button>
                      </div>
                      <div className="mt-1 font-mono text-xs font-bold break-all text-emerald-300">
                        {item.triple.sessionKeyHex}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/50 px-3.5 py-2.5">
                <span className="text-xs font-medium text-slate-600 dark:text-zinc-300">
                  Derived <strong className="font-mono text-slate-950 dark:text-white">SK-AC</strong>, <strong className="font-mono text-slate-950 dark:text-white">SK-SMI</strong>, and <strong className="font-mono text-slate-950 dark:text-white">SK-SMC</strong> are automatically linked to the ARPC &amp; Issuer Script tab.
                </span>
                <button
                  type="button"
                  onClick={() => setTab('script')}
                  className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
                >
                  Build Tag 91 ARPC &amp; Scripts →
                </button>
              </div>

              <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/40 p-3">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-1.5">
                  Derivation Steps
                </div>
                <pre className="font-mono text-[11px] text-slate-700 dark:text-zinc-300 whitespace-pre-wrap leading-relaxed">
                  {derived.res.steps.join('\n')}
                </pre>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {/* Shared Transaction Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/60 dark:bg-zinc-900/40">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">ARQC (Tag 9F26, 16 hex)</label>
              <input
                type="text"
                value={arqc}
                onChange={(e) => setArqc(e.target.value.replace(/[^0-9a-fA-F]/g, '').toUpperCase().slice(0, 16))}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 font-mono text-xs text-slate-950 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">ATC (Tag 9F36, 4 hex)</label>
              <input
                type="text"
                value={atc}
                onChange={(e) => setAtc(e.target.value.replace(/[^0-9a-fA-F]/g, '').toUpperCase().slice(0, 4))}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 font-mono text-xs text-slate-950 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">Active Session Keys</label>
              <div className="h-9 px-3 rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 flex items-center justify-between font-mono text-[11px] text-slate-700 dark:text-zinc-300">
                <span>SK-AC: {derived.res?.ac.sessionKeyKcv || '—'}</span>
                <span>SMI: {derived.res?.smi?.sessionKeyKcv || '—'}</span>
                <span>SMC: {derived.res?.smc?.sessionKeyKcv || '—'}</span>
              </div>
            </div>
          </div>

          {/* Section A: Tag 91 ARPC */}
          <div className="rounded-xl border border-slate-200 dark:border-zinc-800 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                Tag 91 — Issuer Authentication Data (ARPC)
              </h3>
              <div className="inline-flex rounded-lg border border-slate-200 dark:border-zinc-800 p-0.5 bg-slate-50 dark:bg-zinc-900">
                {(['1', '2'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setArpcMethod(m)}
                    className={`px-2.5 py-1 rounded text-xs font-bold ${
                      arpcMethod === m
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-600 dark:text-zinc-400'
                    }`}
                  >
                    Method {m}
                  </button>
                ))}
              </div>
            </div>

            {arpcMethod === '1' ? (
              <div className="flex flex-wrap items-end gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-zinc-400 mb-1">ARC Hex (2B ASCII)</label>
                  <input
                    type="text"
                    value={arcHex}
                    onChange={(e) => setArcHex(e.target.value.replace(/[^0-9a-fA-F]/g, '').toUpperCase().slice(0, 4))}
                    className="w-28 h-9 px-3 rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 font-mono text-xs text-slate-950 dark:text-white"
                  />
                </div>
                {[
                  { label: '00 (Approve)', hex: '3030' },
                  { label: '05 (Decline)', hex: '3035' },
                  { label: '55 (Bad PIN)', hex: '3535' },
                ].map((preset) => (
                  <button
                    key={preset.hex}
                    type="button"
                    onClick={() => setArcHex(preset.hex)}
                    className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-zinc-700 text-xs font-semibold text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-zinc-400 mb-1">CSU — Card Status Update (8 hex)</label>
                  <input
                    type="text"
                    value={csuHex}
                    onChange={(e) => setCsuHex(e.target.value.replace(/[^0-9a-fA-F]/g, '').toUpperCase().slice(0, 8))}
                    className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 font-mono text-xs text-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-zinc-400 mb-1">Proprietary Auth Data (Optional, 0–16 hex)</label>
                  <input
                    type="text"
                    value={propAuthData}
                    onChange={(e) => setPropAuthData(e.target.value.replace(/[^0-9a-fA-F]/g, '').toUpperCase().slice(0, 16))}
                    className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 font-mono text-xs text-slate-950 dark:text-white"
                  />
                </div>
              </div>
            )}

            {arpcOut.err && <div className="text-xs font-semibold text-rose-600 dark:text-rose-400">{arpcOut.err}</div>}
            {arpcOut.res && (
              <div className="rounded-lg bg-slate-900 dark:bg-black p-3 flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Tag 91 TLV (ARPC = {arpcOut.res.arpcHex})
                  </div>
                  <div className="font-mono text-xs font-bold text-emerald-300 break-all mt-0.5">{arpcOut.res.tag91Tlv}</div>
                </div>
                <button
                  type="button"
                  onClick={() => copyVal('tag91', arpcOut.res!.tag91Tlv)}
                  className="px-2.5 py-1 rounded bg-slate-800 text-xs font-semibold text-white hover:bg-slate-700"
                >
                  {copied === 'tag91' ? 'Copied ✓' : 'Copy Tag 91'}
                </button>
              </div>
            )}
          </div>

          {/* Section B: Tag 71 / 72 Issuer Script */}
          <div className="rounded-xl border border-slate-200 dark:border-zinc-800 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                Tag 71 / 72 — Authenticated Issuer Script Builder
              </h3>
              <div className="inline-flex rounded-lg border border-slate-200 dark:border-zinc-800 p-0.5 bg-slate-50 dark:bg-zinc-900">
                {(['71', '72'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setScriptTag(t)}
                    className={`px-2.5 py-1 rounded text-xs font-bold ${
                      scriptTag === t
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-600 dark:text-zinc-400'
                    }`}
                  >
                    Tag {t} ({t === '71' ? 'Before 2nd GAC' : 'After 2nd GAC'})
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 dark:text-zinc-400 mb-1">Issuer Script Command</label>
                <select
                  value={cmdType}
                  onChange={(e) => setCmdType(e.target.value as IssuerScriptCommandType)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 text-xs font-semibold text-slate-950 dark:text-white"
                >
                  {(Object.keys(ISSUER_SCRIPT_COMMANDS) as IssuerScriptCommandType[]).map((k) => (
                    <option key={k} value={k}>
                      {ISSUER_SCRIPT_COMMANDS[k].label} ({ISSUER_SCRIPT_COMMANDS[k].cla} {ISSUER_SCRIPT_COMMANDS[k].ins})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-zinc-400 mb-1">Script ID (Tag 9F18)</label>
                <input
                  type="text"
                  value={scriptId}
                  onChange={(e) => setScriptId(e.target.value.replace(/[^0-9a-fA-F]/g, '').toUpperCase().slice(0, 8))}
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 font-mono text-xs text-slate-950 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-zinc-400 mb-1">MAC Length</label>
                <select
                  value={macLen}
                  onChange={(e) => setMacLen(Number(e.target.value) as 4 | 8)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 text-xs font-semibold text-slate-950 dark:text-white"
                >
                  <option value={4}>4 Bytes (Standard)</option>
                  <option value={8}>8 Bytes (Full MAC)</option>
                </select>
              </div>
            </div>

            {cmdType === 'pin_change' && (
              <div className="max-w-xs">
                <label className="block text-xs font-semibold text-slate-600 dark:text-zinc-400 mb-1">New Offline PIN (4–12 digits, encrypted with SK-SMC)</label>
                <input
                  type="text"
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 12))}
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 font-mono text-xs text-slate-950 dark:text-white"
                />
              </div>
            )}

            {scriptOut.err && <div className="text-xs font-semibold text-rose-600 dark:text-rose-400">{scriptOut.err}</div>}
            {scriptOut.res && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/50 p-3">
                    <div className="flex items-center justify-between text-[10px] font-bold uppercase text-slate-500 dark:text-zinc-400">
                      <span>Tag 86 Command APDU (MAC: {scriptOut.res.macHex})</span>
                      <button type="button" onClick={() => copyVal('apdu', scriptOut.res!.fullApduHex)} className="text-blue-600 dark:text-blue-400">
                        {copied === 'apdu' ? 'Copied ✓' : 'Copy'}
                      </button>
                    </div>
                    <div className="mt-1 font-mono text-xs font-bold break-all text-slate-950 dark:text-white">
                      {scriptOut.res.fullApduHex}
                    </div>
                  </div>
                  <div className="rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20 p-3">
                    <div className="flex items-center justify-between text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                      <span>Wrapped Tag {scriptOut.res.scriptTag} TLV</span>
                      <button type="button" onClick={() => copyVal('script', scriptOut.res!.scriptTlv)} className="text-emerald-700 dark:text-emerald-300">
                        {copied === 'script' ? 'Copied ✓' : 'Copy'}
                      </button>
                    </div>
                    <div className="mt-1 font-mono text-xs font-bold break-all text-slate-950 dark:text-white">
                      {scriptOut.res.scriptTlv}
                    </div>
                  </div>
                </div>

                {scriptOut.res.combinedDe55ResponseHex && (
                  <div className="rounded-xl bg-slate-900 dark:bg-black p-3.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Complete DE 55 Issuer Response (Tag 91 + Tag {scriptOut.res.scriptTag})
                      </div>
                      <div className="mt-1 font-mono text-xs font-bold text-cyan-300 break-all">
                        {scriptOut.res.combinedDe55ResponseHex}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => copyVal('de55', scriptOut.res!.combinedDe55ResponseHex!)}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-xs font-semibold text-white hover:bg-slate-700"
                      >
                        {copied === 'de55' ? 'Copied ✓' : 'Copy'}
                      </button>
                      <button
                        type="button"
                        onClick={() => sendToDe55(scriptOut.res!.combinedDe55ResponseHex!)}
                        className="px-2.5 py-1.5 rounded-lg bg-cyan-600 text-xs font-semibold text-white hover:bg-cyan-500"
                      >
                        → DE 55 Inspector
                      </button>
                    </div>
                  </div>
                )}

                <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/40 p-3">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-1.5">
                    MAC &amp; TLV Trace
                  </div>
                  <pre className="font-mono text-[11px] text-slate-700 dark:text-zinc-300 whitespace-pre-wrap leading-relaxed">
                    {scriptOut.res.steps.join('\n')}
                  </pre>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default EmvKeyScriptBuilder;
