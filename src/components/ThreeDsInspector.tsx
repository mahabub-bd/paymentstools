import { useMemo, useState } from 'react';
import {
  THREE_DS_SAMPLES,
  decodeBase64OrHexCavv,
  decodeEci,
  inspectThreeDsMessage,
  type ThreeDsScheme,
} from '../utils/threeDsInspector';

const TONE_BADGE: Record<string, string> = {
  success: 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/35 dark:border-emerald-800/60 dark:text-emerald-300',
  warning: 'bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-950/35 dark:border-amber-800/60 dark:text-amber-300',
  danger: 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/35 dark:border-rose-800/60 dark:text-rose-300',
  info: 'bg-blue-50 border-blue-200 text-blue-800 dark:bg-blue-950/35 dark:border-blue-800/60 dark:text-blue-300',
};

const LIABILITY_BADGE: Record<string, string> = {
  issuer: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300',
  partial: 'bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300',
  merchant: 'bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-300',
  unknown: 'bg-slate-100 text-slate-700 dark:bg-zinc-800 dark:text-zinc-300',
};

const ThreeDsInspector = ({ className = '' }: { className?: string }) => {
  const [tab, setTab] = useState<'json' | 'eci_cavv'>('json');
  const [rawJson, setRawJson] = useState(THREE_DS_SAMPLES.ares_y.json);
  const [copied, setCopied] = useState<string | null>(null);

  // Quick ECI & CAVV decoder state
  const [quickEci, setQuickEci] = useState('05');
  const [quickScheme, setQuickScheme] = useState<ThreeDsScheme>('visa');
  const [quickCavv, setQuickCavv] = useState('AAIBAgE3hZJxIhQAAAEAAAAAAAA=');

  const inspection = useMemo(() => {
    try {
      return { res: inspectThreeDsMessage(rawJson), err: '' };
    } catch (e) {
      return { res: null, err: (e as Error).message };
    }
  }, [rawJson]);

  const quickEciInfo = useMemo(() => decodeEci(quickEci || '05', quickScheme), [quickEci, quickScheme]);
  const quickCavvResult = useMemo(() => {
    if (!quickCavv.trim()) return { info: null, err: '' };
    try {
      return { info: decodeBase64OrHexCavv(quickCavv, quickScheme), err: '' };
    } catch (e) {
      return { info: null, err: (e as Error).message };
    }
  }, [quickCavv, quickScheme]);

  const copyText = (id: string, val: string) => {
    navigator.clipboard.writeText(val);
    setCopied(id);
    setTimeout(() => setCopied(null), 1400);
  };

  const formatJson = () => {
    try {
      const parsed = JSON.parse(rawJson);
      setRawJson(JSON.stringify(parsed, null, 2));
    } catch {
      // ignore invalid json
    }
  };

  const res = inspection.res;

  return (
    <div className={`w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-xs p-4 sm:p-5 ${className}`}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            3DS 2.x (EMV 3-D Secure) Inspector
          </h2>
          <p className="text-xs font-medium text-slate-600 dark:text-zinc-400 mt-1">
            Parse &amp; validate AReq / ARes / CReq / CRes / RReq / RRes JSON payloads, decode network ECI liability shift, inspect transStatus / reason codes, and decode Base64 CAVV/AAV.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900 p-0.5">
          <button
            type="button"
            onClick={() => setTab('json')}
            className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors ${
              tab === 'json'
                ? 'bg-slate-900 text-white dark:bg-white dark:text-zinc-950'
                : 'text-slate-600 dark:text-zinc-400'
            }`}
          >
            JSON Inspector
          </button>
          <button
            type="button"
            onClick={() => setTab('eci_cavv')}
            className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors ${
              tab === 'eci_cavv'
                ? 'bg-slate-900 text-white dark:bg-white dark:text-zinc-950'
                : 'text-slate-600 dark:text-zinc-400'
            }`}
          >
            ECI &amp; CAVV Decoder
          </button>
        </div>
      </div>

      {tab === 'json' ? (
        <div className="space-y-4">
          {/* Sample Presets */}
          <div className="flex flex-wrap items-center gap-1.5">
            {Object.entries(THREE_DS_SAMPLES).map(([key, sample]) => (
              <button
                key={key}
                type="button"
                onClick={() => setRawJson(sample.json)}
                className="px-2.5 py-1 text-xs font-semibold rounded-full border border-slate-200 bg-slate-50 text-slate-700 hover:bg-blue-50 hover:text-blue-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-blue-950/40"
              >
                {sample.label}
              </button>
            ))}
            <button
              type="button"
              onClick={formatJson}
              className="ml-auto px-2.5 py-1 text-xs font-semibold rounded-lg border border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800"
            >
              Prettify JSON
            </button>
          </div>

          <textarea
            value={rawJson}
            onChange={(e) => setRawJson(e.target.value)}
            rows={9}
            spellCheck={false}
            placeholder='{"messageType":"ARes","messageVersion":"2.2.0",...}'
            className="w-full p-3 rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 font-mono text-xs text-slate-950 dark:text-zinc-100 focus:outline-none focus:border-blue-500"
          />

          {inspection.err && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300">
              {inspection.err}
            </div>
          )}

          {res && (
            <div className="space-y-4">
              {/* Top Summary Bar */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/50 p-3">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">Message Type</div>
                  <div className="mt-1 font-mono text-sm font-bold text-slate-950 dark:text-white">
                    {res.messageType} <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">v{res.messageVersion}</span>
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/50 p-3">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">Network / Scheme</div>
                  <div className="mt-1 text-xs font-bold text-slate-950 dark:text-white">{res.schemeLabel}</div>
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/50 p-3">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">Channel / Amount</div>
                  <div className="mt-1 text-xs font-bold text-slate-950 dark:text-white">
                    {res.formattedAmount || res.deviceChannelLabel || '—'}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/50 p-3">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">Validation</div>
                  <div className={`mt-1 text-xs font-bold ${res.issues.length === 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                    {res.issues.length === 0 ? 'Valid EMVCo Structure ✓' : `${res.issues.length} issue(s) found`}
                  </div>
                </div>
              </div>

              {/* Validation Issues */}
              {res.issues.length > 0 && (
                <div className="rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/20 p-3 space-y-1.5">
                  <div className="text-xs font-bold text-amber-900 dark:text-amber-300">Schema &amp; Protocol Checks</div>
                  {res.issues.map((iss, idx) => (
                    <div key={idx} className="text-xs flex items-start gap-2">
                      <span
                        className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-bold uppercase ${
                          iss.severity === 'error'
                            ? 'bg-rose-600 text-white'
                            : 'bg-amber-500 text-white'
                        }`}
                      >
                        {iss.severity}
                      </span>
                      <span className="font-mono font-semibold text-slate-800 dark:text-zinc-200">{iss.field}:</span>
                      <span className="text-slate-700 dark:text-zinc-300">{iss.message}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* transStatus & ECI side-by-side */}
              {(res.transStatusInfo || res.eciInfo) && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                  {res.transStatusInfo && (
                    <div className={`rounded-xl border p-3.5 ${TONE_BADGE[res.transStatusInfo.tone]}`}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider opacity-80">transStatus</span>
                        <span className="px-2 py-0.5 rounded-full bg-white/80 dark:bg-black/30 font-mono text-xs font-extrabold">
                          {res.transStatusInfo.code}
                        </span>
                      </div>
                      <div className="mt-1.5 text-sm font-bold">{res.transStatusInfo.title}</div>
                      <p className="mt-1 text-xs opacity-90">{res.transStatusInfo.description}</p>
                      {res.transStatusReasonCode && (
                        <div className="mt-2.5 pt-2 border-t border-current/15 text-xs">
                          <span className="font-mono font-bold">transStatusReason {res.transStatusReasonCode}:</span>{' '}
                          {res.transStatusReasonMeaning}
                        </div>
                      )}
                    </div>
                  )}

                  {res.eciInfo && (
                    <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/40 p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                          ECI — {res.eciInfo.schemeLabel}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${LIABILITY_BADGE[res.eciInfo.liabilityShift]}`}>
                          {res.eciInfo.liabilityLabel}
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-baseline gap-2">
                        <span className="font-mono text-xl font-extrabold text-slate-950 dark:text-white">
                          ECI {res.eciInfo.eci}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-medium text-slate-700 dark:text-zinc-300">{res.eciInfo.meaning}</p>
                    </div>
                  )}
                </div>
              )}

              {/* Decoded Base64 CAVV / AAV */}
              {res.cavvInfo && (
                <div className="rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/40 dark:bg-blue-950/20 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-blue-900 dark:text-blue-300">
                        Decoded Authentication Value (CAVV / AAV)
                      </h3>
                      <p className="text-[11px] text-slate-600 dark:text-zinc-400">
                        {res.cavvInfo.schemeFormat} · {res.cavvInfo.versionHint}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyText('cavv-hex', res.cavvInfo!.hex)}
                      className="px-2.5 py-1 rounded-md border border-blue-200 dark:border-blue-800 bg-white dark:bg-zinc-900 font-mono text-[11px] font-semibold text-blue-700 dark:text-blue-300"
                    >
                      {copied === 'cavv-hex' ? 'Copied Hex ✓' : 'Copy 40-Hex'}
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {res.cavvInfo.fields.map((f, i) => (
                      <div key={i} className="rounded-lg border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-3 py-2">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">{f.label}</div>
                        <div className="font-mono text-xs font-bold text-slate-950 dark:text-white break-all mt-0.5">{f.value}</div>
                        {f.note && <div className="text-[11px] text-slate-600 dark:text-zinc-400 mt-0.5">{f.note}</div>}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* UUIDs & Key Fields */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                {res.ids.length > 0 && (
                  <div className="rounded-xl border border-slate-200 dark:border-zinc-800 p-3.5">
                    <div className="text-xs font-bold text-slate-900 dark:text-white mb-2">3DS Transaction Identifiers (UUID)</div>
                    <div className="space-y-2">
                      {res.ids.map((id) => (
                        <div key={id.label} className="flex items-center justify-between gap-2 text-xs border-b border-slate-100 dark:border-zinc-800 pb-1.5 last:border-0">
                          <span className="font-semibold text-slate-600 dark:text-zinc-400 shrink-0">{id.label}</span>
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="font-mono text-[11px] text-slate-900 dark:text-zinc-100 truncate">{id.value}</span>
                            <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${id.validUuid ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' : 'bg-rose-100 text-rose-700'}`}>
                              {id.validUuid ? 'UUID' : 'BAD'}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {res.keyFields.length > 0 && (
                  <div className="rounded-xl border border-slate-200 dark:border-zinc-800 p-3.5">
                    <div className="text-xs font-bold text-slate-900 dark:text-white mb-2">Parsed Transaction Metadata</div>
                    <div className="space-y-1.5">
                      {res.deviceChannelLabel && (
                        <div className="flex justify-between gap-2 text-xs border-b border-slate-100 dark:border-zinc-800 pb-1">
                          <span className="text-slate-500 dark:text-zinc-400">Device Channel</span>
                          <span className="font-mono font-semibold text-slate-900 dark:text-zinc-100">{res.deviceChannelLabel}</span>
                        </div>
                      )}
                      {res.messageCategoryLabel && (
                        <div className="flex justify-between gap-2 text-xs border-b border-slate-100 dark:border-zinc-800 pb-1">
                          <span className="text-slate-500 dark:text-zinc-400">Message Category</span>
                          <span className="font-mono font-semibold text-slate-900 dark:text-zinc-100">{res.messageCategoryLabel}</span>
                        </div>
                      )}
                      {res.keyFields.map((kf) => (
                        <div key={kf.label} className="flex justify-between gap-2 text-xs border-b border-slate-100 dark:border-zinc-800 pb-1 last:border-0">
                          <span className="text-slate-500 dark:text-zinc-400 shrink-0">{kf.label}</span>
                          <span className="font-mono font-semibold text-slate-900 dark:text-zinc-100 text-right break-all">{kf.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {/* Quick ECI Lookup */}
          <div className="rounded-xl border border-slate-200 dark:border-zinc-800 p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-zinc-200">
              ECI Liability Shift Decoder
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-zinc-400 mb-1">Card Scheme</label>
                <select
                  value={quickScheme}
                  onChange={(e) => setQuickScheme(e.target.value as ThreeDsScheme)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 text-xs font-semibold text-slate-900 dark:text-white"
                >
                  <option value="visa">Visa (05 / 06 / 07)</option>
                  <option value="mastercard">Mastercard (02 / 01 / 00)</option>
                  <option value="amex">American Express (05 / 06 / 07)</option>
                  <option value="jcb">JCB (05 / 06 / 07)</option>
                  <option value="unionpay">UnionPay (05 / 06 / 07)</option>
                  <option value="discover">Discover (05 / 06 / 07)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-zinc-400 mb-1">ECI Value</label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={quickEci}
                    onChange={(e) => setQuickEci(e.target.value.replace(/\D/g, '').slice(0, 2))}
                    className="w-20 h-9 px-3 rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 font-mono text-sm font-bold text-slate-900 dark:text-white"
                  />
                  {['05', '06', '07', '02', '01', '00'].map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setQuickEci(code)}
                      className={`px-2.5 h-9 rounded-lg border font-mono text-xs font-bold ${
                        quickEci === code
                          ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-zinc-950'
                          : 'bg-white dark:bg-zinc-950 text-slate-700 dark:text-zinc-300 border-slate-200 dark:border-zinc-800'
                      }`}
                    >
                      {code}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/50 p-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-mono text-sm font-bold text-slate-950 dark:text-white">
                  ECI {quickEciInfo.eci} · {quickEciInfo.schemeLabel}
                </div>
                <div className="text-xs text-slate-600 dark:text-zinc-300 mt-0.5">{quickEciInfo.meaning}</div>
              </div>
              <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${LIABILITY_BADGE[quickEciInfo.liabilityShift]}`}>
                {quickEciInfo.liabilityLabel}
              </span>
            </div>
          </div>

          {/* Standalone Base64 / Hex CAVV Decoder */}
          <div className="rounded-xl border border-slate-200 dark:border-zinc-800 p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-zinc-200">
              Base64 / Hex CAVV &amp; AAV Decoder
            </h3>
            <input
              type="text"
              value={quickCavv}
              onChange={(e) => setQuickCavv(e.target.value)}
              placeholder="Paste Base64 (28 chars) or 40-char Hex CAVV/AAV"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 font-mono text-xs text-slate-950 dark:text-white"
            />
            {quickCavvResult.err && (
              <div className="text-xs font-semibold text-rose-600 dark:text-rose-400">{quickCavvResult.err}</div>
            )}
            {quickCavvResult.info && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {quickCavvResult.info.fields.map((f, idx) => (
                  <div key={idx} className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/50 px-3 py-2">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">{f.label}</div>
                    <div className="font-mono text-xs font-bold text-slate-950 dark:text-white break-all mt-0.5">{f.value}</div>
                    {f.note && <div className="text-[11px] text-slate-600 dark:text-zinc-400 mt-0.5">{f.note}</div>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ThreeDsInspector;
