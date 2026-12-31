import { type ChangeEvent, useCallback, useMemo, useRef, useState } from 'react';
import {
  analyzeNdcLog,
  parseNdcMessage,
  type NdcAnalysis,
  type NdcMessage,
} from '../utils/ndcParser';

type DirectionMode = 'auto' | 'Terminal -> Host' | 'Host -> Terminal';
type LogSubTab = 'transactions' | 'devices' | 'inspector';

const SAMPLE_LOG = `12.07.2024 14:32:15.123 <Out
\x021\x01\x1c000\x1c12345678\x1c1\x1c\x1c\x1c\x1c000000010000\x1c\x1c\x1c\x03
12.07.2024 14:32:15.456 In>
\x024\x1c000\x1c12345678\x1c\x1c0001\x1c000000010100\x1c00\x1c\x03
12.07.2024 14:32:15.789 <Out
\x022\x02\x1c000\x1c12345678\x1c9\x1c\x03`;

const SAMPLE_SINGLE = `0211000012345678 1C 00000000 1C 1C 1C 1C 000000005000 1C 1C 1C 03`;

const LOG_MARKER_RE = /^\d{2}\.\d{2}\.\d{4}\s+\d{2}:\d{2}:\d{2}\.\d{3}/i;

const DIRECTION_OPTIONS: { id: DirectionMode; label: string }[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'Terminal -> Host', label: 'ATM → Host' },
  { id: 'Host -> Terminal', label: 'Host → ATM' },
];

const NdcParser = ({ className = '' }: { className?: string }) => {
  const [input, setInput] = useState('');
  const [direction, setDirection] = useState<DirectionMode>('auto');
  const [inputCollapsed, setInputCollapsed] = useState(false);
  const [parsedMessage, setParsedMessage] = useState<NdcMessage | null>(null);
  const [logAnalysis, setLogAnalysis] = useState<NdcAnalysis | null>(null);
  const [inspectedFrame, setInspectedFrame] = useState<{ label: string; msg: NdcMessage } | null>(null);
  const [logTab, setLogTab] = useState<LogSubTab>('transactions');
  const [selectedTxnIdx, setSelectedTxnIdx] = useState<number>(0);
  const [fieldFilter, setFieldFilter] = useState('');
  const [error, setError] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const detectedMode = useMemo(() => {
    const trimmed = input.trim();
    if (!trimmed) return null;
    return LOG_MARKER_RE.test(trimmed) ? 'log' : 'single';
  }, [input]);

  const copyText = useCallback(async (key: string, val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((p) => (p === key ? null : p)), 1300);
    } catch {
      // Clipboard unavailable
    }
  }, []);

  const runParse = useCallback(
    (raw = input, dir = direction) => {
      const trimmed = raw.trim();
      if (!trimmed) {
        setError('Paste an NDC+ message or ATM port log to analyze.');
        setParsedMessage(null);
        setLogAnalysis(null);
        return;
      }

      try {
        setError('');
        setInspectedFrame(null);
        setFieldFilter('');

        if (LOG_MARKER_RE.test(trimmed)) {
          const analysis = analyzeNdcLog(raw);
          setLogAnalysis(analysis);
          setParsedMessage(null);
          setSelectedTxnIdx(0);
          setLogTab(analysis.transactions.length > 0 ? 'transactions' : 'devices');
        } else {
          const msg = parseNdcMessage(raw, dir);
          setParsedMessage(msg);
          setLogAnalysis(null);
        }
      } catch (err) {
        setError((err as Error).message || 'Failed to parse NDC payload.');
        setParsedMessage(null);
        setLogAnalysis(null);
      }
    },
    [input, direction]
  );

  const handleLoadSample = useCallback(
    (type: 'log' | 'single') => {
      const sample = type === 'log' ? SAMPLE_LOG : SAMPLE_SINGLE;
      setInput(sample);
      setInputCollapsed(false);
      runParse(sample, direction);
    },
    [direction, runParse]
  );

  const handleFileUpload = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const text = typeof reader.result === 'string' ? reader.result : '';
        setInput(text);
        runParse(text, direction);
      };
      reader.readAsText(file);
      e.target.value = '';
    },
    [direction, runParse]
  );

  const handleClear = useCallback(() => {
    setInput('');
    setParsedMessage(null);
    setLogAnalysis(null);
    setInspectedFrame(null);
    setFieldFilter('');
    setError('');
    setInputCollapsed(false);
  }, []);

  const handleInspectTxnPayload = useCallback(
    (label: string, payload: string, dir: 'Terminal -> Host' | 'Host -> Terminal') => {
      try {
        const msg = parseNdcMessage(payload, dir);
        setInspectedFrame({ label, msg });
        setLogTab('inspector');
      } catch (err) {
        setError((err as Error).message);
      }
    },
    []
  );

  const selectedTransaction = logAnalysis?.transactions[selectedTxnIdx] || logAnalysis?.transactions[0] || null;

  const renderMessageDetails = (msg: NdcMessage, badgeTitle?: string) => {
    const q = fieldFilter.trim().toLowerCase();
    const filteredFields = q
      ? msg.fields.filter(
          (f) =>
            f.label.toLowerCase().includes(q) ||
            f.value.toLowerCase().includes(q) ||
            f.description.toLowerCase().includes(q)
        )
      : msg.fields;

    const isOutbound = msg.direction === 'Terminal -> Host';

    return (
      <div className="space-y-3">
        {/* Top Metadata Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
              {badgeTitle || 'Direction'}
            </div>
            <div className="mt-1 flex items-center gap-1.5">
              <span
                className={`inline-block h-2 w-2 rounded-full ${
                  isOutbound ? 'bg-blue-500' : 'bg-emerald-500'
                }`}
              />
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                {isOutbound ? 'ATM → Host' : 'Host → ATM'}
              </span>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
              Message Class
            </div>
            <div className="mt-1 text-xs font-bold text-slate-900 dark:text-white truncate">
              <span className="font-mono text-blue-600 dark:text-blue-400 mr-1.5">{msg.msgClass || '—'}</span>
              {msg.msgClassName}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
              Sub-Class
            </div>
            <div className="mt-1 text-xs font-semibold text-slate-800 dark:text-zinc-200 truncate">
              {msg.msgSub ? `${msg.msgSub} — ${msg.msgSubName || 'Standard'}` : 'N/A'}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
              Validation
            </div>
            <div className="mt-1 flex items-center gap-1.5">
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  msg.classValid && !msg.issue
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                    : 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300'
                }`}
              >
                {msg.classValid && !msg.issue ? 'Valid Frame ✓' : 'Issues Detected'}
              </span>
              <span className="font-mono text-[10px] text-slate-400 dark:text-zinc-500">
                {msg.fields.length}f · {msg.emvRows.length} TLV
              </span>
            </div>
          </div>
        </div>

        {/* Validation Issues */}
        {msg.issue && msg.issueNotes.length > 0 && (
          <div className="rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
            <div className="font-bold mb-1">Parser Diagnostics</div>
            <ul className="list-disc list-inside space-y-0.5 text-[11px]">
              {msg.issueNotes.map((note, idx) => (
                <li key={idx}>{note}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Printable Raw Frame */}
        <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-950 px-3 py-2.5">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Printable Frame (&lt;FS&gt; / &lt;GS&gt; Tokens)
            </span>
            <button
              type="button"
              onClick={() => copyText('raw', msg.rawPrintable)}
              className="px-2 py-0.5 rounded bg-zinc-800 text-[10px] font-mono font-semibold text-emerald-300 hover:bg-zinc-700"
            >
              {copiedKey === 'raw' ? 'Copied ✓' : 'Copy'}
            </button>
          </div>
          <code className="block font-mono text-[11.5px] text-emerald-300 break-all max-h-24 overflow-y-auto leading-relaxed">
            {msg.rawPrintable}
          </code>
        </div>

        {/* Decoded Fields Table */}
        {msg.fields.length > 0 && (
          <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/60">
              <span className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                Decoded Fields ({filteredFields.length}/{msg.fields.length})
              </span>
              <input
                type="text"
                value={fieldFilter}
                onChange={(e) => setFieldFilter(e.target.value)}
                placeholder="Filter fields..."
                className="h-7 w-44 px-2.5 rounded-md border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs text-slate-800 dark:text-zinc-100 placeholder:text-slate-400"
              />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50/60 dark:bg-zinc-900/50 border-b border-slate-200 dark:border-zinc-800">
                  <tr>
                    <th className="px-3 py-2 text-left text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                      Field
                    </th>
                    <th className="px-3 py-2 text-left text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                      Value
                    </th>
                    <th className="px-3 py-2 text-left text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                      Description
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
                  {filteredFields.map((field, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/70 dark:hover:bg-zinc-900/40">
                      <td className="px-3 py-1.5 font-mono font-semibold text-blue-600 dark:text-blue-400 whitespace-nowrap">
                        {field.label}
                      </td>
                      <td className="px-3 py-1.5 font-mono text-slate-900 dark:text-zinc-100 break-all">
                        {field.value || <span className="text-slate-400">—</span>}
                      </td>
                      <td className="px-3 py-1.5 text-slate-600 dark:text-zinc-400">{field.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Device Status Block */}
        {msg.deviceRows.length > 0 && (
          <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 overflow-hidden">
            <div className="px-3 py-2 border-b border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/60">
              <span className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                Device Status Block ({msg.deviceRows.length})
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50/60 dark:bg-zinc-900/50 border-b border-slate-200 dark:border-zinc-800">
                  <tr>
                    <th className="px-3 py-2 text-left text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                      Field
                    </th>
                    <th className="px-3 py-2 text-left text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                      Value
                    </th>
                    <th className="px-3 py-2 text-left text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                      Description
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
                  {msg.deviceRows.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/70 dark:hover:bg-zinc-900/40">
                      <td className="px-3 py-1.5 font-mono font-semibold text-amber-600 dark:text-amber-400 whitespace-nowrap">
                        {row.label}
                      </td>
                      <td className="px-3 py-1.5 font-mono text-slate-900 dark:text-zinc-100">{row.value || '—'}</td>
                      <td className="px-3 py-1.5 text-slate-600 dark:text-zinc-400">{row.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* EMV TLV Data */}
        {msg.emvRows.length > 0 && (
          <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 overflow-hidden">
            <div className="px-3 py-2 border-b border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/60">
              <span className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                Embedded EMV TLV Tags ({msg.emvRows.length})
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50/60 dark:bg-zinc-900/50 border-b border-slate-200 dark:border-zinc-800">
                  <tr>
                    <th className="px-3 py-2 text-left text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                      Tag
                    </th>
                    <th className="px-3 py-2 text-left text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                      Name
                    </th>
                    <th className="px-3 py-2 text-left text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                      Len
                    </th>
                    <th className="px-3 py-2 text-left text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                      Value (Hex)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
                  {msg.emvRows.map((row, idx) => (
                    <tr
                      key={idx}
                      className={row.depth > 0 ? 'bg-emerald-50/40 dark:bg-emerald-950/15' : 'hover:bg-slate-50/70 dark:hover:bg-zinc-900/40'}
                    >
                      <td className="px-3 py-1.5 font-mono font-bold text-blue-600 dark:text-blue-400 whitespace-nowrap">
                        {row.depth > 0 ? '↳ ' : ''}
                        {row.tag}
                      </td>
                      <td className="px-3 py-1.5 font-medium text-slate-800 dark:text-zinc-200">{row.name}</td>
                      <td className="px-3 py-1.5 font-mono text-slate-500 dark:text-zinc-400">{row.length}B</td>
                      <td className="px-3 py-1.5 font-mono text-slate-700 dark:text-zinc-300 break-all">{row.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className={`w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-xs overflow-hidden ${className}`}
    >
      {/* Compact Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/50">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-zinc-950 flex items-center justify-center font-mono text-[11px] font-bold shrink-0">
            NDC
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-bold text-slate-900 dark:text-white leading-tight truncate">
              NDC+ Parser &amp; ATM Log Analyzer
            </h1>
            <p className="text-[11px] font-mono text-slate-500 dark:text-zinc-400 leading-tight truncate">
              APTRA Advance NDC · &lt;FS&gt;/&lt;GS&gt; Framing · EMV TLV · Device DIG
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Direction Segmented Control */}
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-0.5 text-[11px]">
            {DIRECTION_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDirection(opt.id)}
                className={`px-2 py-1 rounded-md font-semibold transition-colors ${
                  direction === opt.id
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-zinc-950'
                    : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".log,.txt,.ndc"
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
          >
            Upload Log
          </button>
          <button
            type="button"
            onClick={() => handleLoadSample('log')}
            className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
          >
            Log Sample
          </button>
          <button
            type="button"
            onClick={() => handleLoadSample('single')}
            className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
          >
            Msg Sample
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-slate-500 dark:text-zinc-400 hover:text-red-600 dark:hover:text-red-400 transition-colors"
          >
            Clear
          </button>
        </div>
      </div>

      {/* Input Workbench Section */}
      <div className="p-4 border-b border-slate-200 dark:border-zinc-800 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              Raw NDC Payload / Port Log
            </span>
            {detectedMode && (
              <span className="px-2 py-0.5 rounded font-mono text-[10px] font-semibold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900/60">
                {detectedMode === 'log' ? 'Detected: Full Port Log' : 'Detected: Single Message'}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {(parsedMessage || logAnalysis) && (
              <button
                type="button"
                onClick={() => setInputCollapsed((v) => !v)}
                className="text-[11px] font-mono text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white"
              >
                {inputCollapsed ? '▼ Expand Input' : '▲ Collapse Input'}
              </button>
            )}
            <button
              type="button"
              onClick={() => runParse()}
              className="h-8 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold tracking-wide transition-colors"
            >
              Analyze NDC
            </button>
          </div>
        </div>

        {!inputCollapsed && (
          <>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Paste single raw/hex NDC message or timestamped ATM port log (<Out / In>)... Separators may be raw 0x1C/0x1D bytes, hex, or <FS>/<GS> tokens."
              rows={5}
              className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-slate-50/70 dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 resize-y"
            />
          </>
        )}

        {error && (
          <div className="px-3 py-2 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
            <span className="font-bold">!</span>
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* Results Area */}
      <div className="p-4 bg-slate-50/40 dark:bg-zinc-900/20">
        {!parsedMessage && !logAnalysis ? (
          <div className="py-10 text-center rounded-xl border border-dashed border-slate-200 dark:border-zinc-800">
            <div className="font-mono text-sm font-bold text-slate-400 dark:text-zinc-600 mb-1">
              &lt;STX&gt; 1 &lt;FS&gt; LUNO &lt;FS&gt; ... &lt;ETX&gt;
            </div>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              Paste raw NDC data above or load{' '}
              <button
                type="button"
                onClick={() => handleLoadSample('log')}
                className="underline text-blue-600 dark:text-blue-400 font-medium"
              >
                Log Sample
              </button>{' '}
              /{' '}
              <button
                type="button"
                onClick={() => handleLoadSample('single')}
                className="underline text-blue-600 dark:text-blue-400 font-medium"
              >
                Message Sample
              </button>
              .
            </p>
          </div>
        ) : parsedMessage ? (
          renderMessageDetails(parsedMessage)
        ) : logAnalysis ? (
          <div className="space-y-4">
            {/* Compact KPI Stats Ribbon */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {[
                { label: 'Total Frames', val: logAnalysis.totalMsgs, tone: 'text-slate-900 dark:text-white' },
                { label: 'Transactions', val: logAnalysis.transactions.length, tone: 'text-emerald-600 dark:text-emerald-400' },
                { label: 'Requests / Replies', val: `${logAnalysis.counts.requests} / ${logAnalysis.counts.replies}`, tone: 'text-blue-600 dark:text-blue-400' },
                { label: 'Solicited / Unsol.', val: `${logAnalysis.counts.solicited} / ${logAnalysis.counts.unsolicited}`, tone: 'text-slate-700 dark:text-zinc-200' },
                { label: 'Terminal Cmds', val: logAnalysis.counts.terminalCmd, tone: 'text-slate-700 dark:text-zinc-200' },
                { label: 'Device Events', val: logAnalysis.deviceEvents.length, tone: 'text-amber-600 dark:text-amber-400' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2"
                >
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                    {stat.label}
                  </div>
                  <div className={`mt-0.5 font-mono text-sm font-bold ${stat.tone}`}>{stat.val}</div>
                </div>
              ))}
            </div>

            {/* Sub-Tabs */}
            <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 dark:border-zinc-800 pb-2">
              <button
                type="button"
                onClick={() => setLogTab('transactions')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  logTab === 'transactions'
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-zinc-950'
                    : 'bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-400'
                }`}
              >
                Transactions ({logAnalysis.transactions.length})
              </button>
              <button
                type="button"
                onClick={() => setLogTab('devices')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  logTab === 'devices'
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-zinc-950'
                    : 'bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-400'
                }`}
              >
                Device Events ({logAnalysis.deviceEvents.length})
              </button>
              {inspectedFrame && (
                <button
                  type="button"
                  onClick={() => setLogTab('inspector')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    logTab === 'inspector'
                      ? 'bg-blue-600 text-white'
                      : 'bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300'
                  }`}
                >
                  Frame: {inspectedFrame.label}
                </button>
              )}
            </div>

            {/* Transactions View */}
            {logTab === 'transactions' && (
              <div className="space-y-3">
                {logAnalysis.transactions.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-500 dark:text-zinc-400">
                    No transaction pairs found in this log.
                  </div>
                ) : (
                  <>
                    <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead className="bg-slate-50 dark:bg-zinc-900 border-b border-slate-200 dark:border-zinc-800">
                            <tr>
                              <th className="px-3 py-2 text-left text-[10px] font-bold uppercase text-slate-500 dark:text-zinc-400">#</th>
                              <th className="px-3 py-2 text-left text-[10px] font-bold uppercase text-slate-500 dark:text-zinc-400">Time</th>
                              <th className="px-3 py-2 text-left text-[10px] font-bold uppercase text-slate-500 dark:text-zinc-400">PAN</th>
                              <th className="px-3 py-2 text-left text-[10px] font-bold uppercase text-slate-500 dark:text-zinc-400">TVN</th>
                              <th className="px-3 py-2 text-left text-[10px] font-bold uppercase text-slate-500 dark:text-zinc-400">ARC</th>
                              <th className="px-3 py-2 text-left text-[10px] font-bold uppercase text-slate-500 dark:text-zinc-400">Function</th>
                              <th className="px-3 py-2 text-left text-[10px] font-bold uppercase text-slate-500 dark:text-zinc-400">Verdict</th>
                              <th className="px-3 py-2 text-right text-[10px] font-bold uppercase text-slate-500 dark:text-zinc-400">Inspect</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
                            {logAnalysis.transactions.map((txn, idx) => {
                              const active = selectedTxnIdx === idx;
                              const isApproved = txn.verdict.startsWith('APPROVED');
                              const isDeclined = txn.verdict.startsWith('DECLINED');
                              return (
                                <tr
                                  key={idx}
                                  onClick={() => setSelectedTxnIdx(idx)}
                                  className={`cursor-pointer transition-colors ${
                                    active
                                      ? 'bg-blue-50/70 dark:bg-blue-950/30'
                                      : 'hover:bg-slate-50 dark:hover:bg-zinc-900/50'
                                  }`}
                                >
                                  <td className="px-3 py-2 font-mono text-slate-500 dark:text-zinc-400">{idx + 1}</td>
                                  <td className="px-3 py-2 font-mono text-slate-700 dark:text-zinc-300 whitespace-nowrap">{txn.ts}</td>
                                  <td className="px-3 py-2 font-mono text-slate-900 dark:text-zinc-100">{txn.pan || '—'}</td>
                                  <td className="px-3 py-2 font-mono text-slate-600 dark:text-zinc-400">{txn.tvn || '—'}</td>
                                  <td className="px-3 py-2">
                                    {txn.arc ? (
                                      <span className="px-1.5 py-0.5 rounded font-mono text-[10px] font-bold bg-slate-100 dark:bg-zinc-800 text-slate-800 dark:text-zinc-200">
                                        {txn.arc}
                                      </span>
                                    ) : (
                                      '—'
                                    )}
                                  </td>
                                  <td className="px-3 py-2 text-slate-700 dark:text-zinc-300">{txn.funcName || '—'}</td>
                                  <td className="px-3 py-2">
                                    <span
                                      className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                        isApproved
                                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                                          : isDeclined
                                            ? 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300'
                                            : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                                      }`}
                                    >
                                      {txn.verdict}
                                    </span>
                                  </td>
                                  <td className="px-3 py-2 text-right whitespace-nowrap">
                                    <div className="inline-flex gap-1">
                                      {txn.reqPayload && (
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleInspectTxnPayload(`Txn #${idx + 1} Req`, txn.reqPayload, 'Terminal -> Host');
                                          }}
                                          className="px-2 py-0.5 rounded text-[10px] font-semibold border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 hover:bg-blue-100"
                                        >
                                          Req
                                        </button>
                                      )}
                                      {txn.replyPayload && (
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleInspectTxnPayload(`Txn #${idx + 1} Reply`, txn.replyPayload!, 'Host -> Terminal');
                                          }}
                                          className="px-2 py-0.5 rounded text-[10px] font-semibold border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100"
                                        >
                                          Reply
                                        </button>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Selected Transaction Detail Card */}
                    {selectedTransaction && (
                      <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-3.5 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900 dark:text-white">
                            Transaction #{selectedTxnIdx + 1} Detail
                          </span>
                          <span className="font-mono text-[11px] text-slate-500 dark:text-zinc-400">
                            {selectedTransaction.ts}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                          <div>
                            <span className="text-[10px] uppercase tracking-wider text-slate-400 dark:text-zinc-500">TVN</span>
                            <p className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">
                              {selectedTransaction.tvn || '—'}
                            </p>
                          </div>
                          <div>
                            <span className="text-[10px] uppercase tracking-wider text-slate-400 dark:text-zinc-500">ARC / Approval</span>
                            <p className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">
                              {selectedTransaction.arc || '—'} / {selectedTransaction.approval || '—'}
                            </p>
                          </div>
                          <div>
                            <span className="text-[10px] uppercase tracking-wider text-slate-400 dark:text-zinc-500">Amount</span>
                            <p className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">
                              {selectedTransaction.amount !== null ? selectedTransaction.amount.toLocaleString() : '—'}
                            </p>
                          </div>
                          <div>
                            <span className="text-[10px] uppercase tracking-wider text-slate-400 dark:text-zinc-500">Function</span>
                            <p className="font-semibold text-slate-900 dark:text-white mt-0.5">
                              {selectedTransaction.funcId ? `[${selectedTransaction.funcId}] ` : ''}
                              {selectedTransaction.funcName || '—'}
                            </p>
                          </div>
                        </div>

                        {selectedTransaction.notes.length > 0 && (
                          <div className="pt-2 border-t border-slate-100 dark:border-zinc-800 text-[11px] text-amber-700 dark:text-amber-300">
                            <span className="font-bold mr-1.5">Notes:</span>
                            {selectedTransaction.notes.join(' · ')}
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* Device Events View */}
            {logTab === 'devices' && (
              <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 overflow-hidden">
                {logAnalysis.deviceEvents.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-500 dark:text-zinc-400">
                    No solicited or unsolicited device events recorded in this log.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead className="bg-slate-50 dark:bg-zinc-900 border-b border-slate-200 dark:border-zinc-800">
                        <tr>
                          <th className="px-3 py-2 text-left text-[10px] font-bold uppercase text-slate-500 dark:text-zinc-400">Time</th>
                          <th className="px-3 py-2 text-left text-[10px] font-bold uppercase text-slate-500 dark:text-zinc-400">DIG</th>
                          <th className="px-3 py-2 text-left text-[10px] font-bold uppercase text-slate-500 dark:text-zinc-400">Device</th>
                          <th className="px-3 py-2 text-left text-[10px] font-bold uppercase text-slate-500 dark:text-zinc-400">Status</th>
                          <th className="px-3 py-2 text-left text-[10px] font-bold uppercase text-slate-500 dark:text-zinc-400">Severity</th>
                          <th className="px-3 py-2 text-left text-[10px] font-bold uppercase text-slate-500 dark:text-zinc-400">Diagnostic</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
                        {logAnalysis.deviceEvents.map((ev, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/70 dark:hover:bg-zinc-900/40">
                            <td className="px-3 py-1.5 font-mono text-slate-600 dark:text-zinc-400 whitespace-nowrap">{ev.ts}</td>
                            <td className="px-3 py-1.5 font-mono font-bold text-blue-600 dark:text-blue-400">{ev.dig}</td>
                            <td className="px-3 py-1.5 font-medium text-slate-800 dark:text-zinc-200">{ev.device}</td>
                            <td className="px-3 py-1.5 text-slate-700 dark:text-zinc-300">
                              <span className="font-mono mr-1">{ev.status}</span>
                              {ev.statusText ? `(${ev.statusText})` : ''}
                            </td>
                            <td className="px-3 py-1.5">
                              <span className="px-1.5 py-0.5 rounded font-mono text-[10px] font-semibold bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300">
                                {ev.severityText || ev.severity || '—'}
                              </span>
                            </td>
                            <td className="px-3 py-1.5 font-mono text-slate-500 dark:text-zinc-400">
                              {ev.diagnostic || '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* Inspected Transaction Frame View */}
            {logTab === 'inspector' && inspectedFrame && renderMessageDetails(inspectedFrame.msg, inspectedFrame.label)}
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default NdcParser;
