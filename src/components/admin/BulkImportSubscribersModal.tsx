'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';

export interface ParsedSubscriberEntry {
  email: string;
  name?: string;
}

export function parseBulkSubscribers(raw: string): ParsedSubscriberEntry[] {
  const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const out: ParsedSubscriberEntry[] = [];
  const seen = new Set<string>();
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    // Supports "email, Name" or "Name <email>" or plain "email"
    const angleMatch = trimmed.match(/^(.*)<([^>]+)>$/);
    let email = '';
    let name: string | undefined;
    if (angleMatch) {
      name = angleMatch[1].trim().replace(/^["']|["']$/g, '') || undefined;
      email = angleMatch[2].trim().toLowerCase();
    } else if (trimmed.includes(',')) {
      const [first, ...rest] = trimmed.split(',');
      const a = first.trim();
      const b = rest.join(',').trim();
      if (emailRe.test(a)) {
        email = a.toLowerCase();
        name = b || undefined;
      } else if (emailRe.test(b)) {
        email = b.toLowerCase();
        name = a || undefined;
      }
    } else {
      email = trimmed.toLowerCase();
    }
    if (emailRe.test(email) && !seen.has(email)) {
      seen.add(email);
      out.push({ email, name });
    }
  }
  return out;
}

interface BulkImportSubscribersModalProps {
  isOpen: boolean;
  importing: boolean;
  onClose: () => void;
  onImport: (entries: ParsedSubscriberEntry[], sendWelcome: boolean) => Promise<boolean>;
}

export function BulkImportSubscribersModal({
  isOpen,
  importing,
  onClose,
  onImport,
}: BulkImportSubscribersModalProps) {
  const [bulkText, setBulkText] = useState('');
  const [sendWelcome, setSendWelcome] = useState(false);

  const parsedEntries = useMemo(
    () => (bulkText.trim() ? parseBulkSubscribers(bulkText) : []),
    [bulkText]
  );

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !importing) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, importing, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (parsedEntries.length === 0 || importing) return;
    const ok = await onImport(parsedEntries, sendWelcome);
    if (ok) {
      setBulkText('');
      setSendWelcome(false);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 sm:p-4 backdrop-blur-xs"
      onClick={() => !importing && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="bulk-import-modal-title"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900 space-y-4"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="bulk-import-modal-title" className="text-sm font-extrabold text-slate-950 dark:text-white">
                Bulk Import Subscribers
              </h2>
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-mono text-[10.5px] font-bold text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300">
                {parsedEntries.length} valid email{parsedEntries.length === 1 ? '' : 's'}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
              Paste one per line: <code className="font-mono">user@bank.com</code>,{' '}
              <code className="font-mono">user@bank.com, Jane Doe</code>, or{' '}
              <code className="font-mono">Jane Doe &lt;user@bank.com&gt;</code>.
            </p>
          </div>
          <button
            type="button"
            disabled={importing}
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-xs font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-zinc-800"
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-700 dark:text-zinc-300 mb-1">
            CSV / Multi-Line Addresses *
          </label>
          <textarea
            rows={6}
            autoFocus
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            placeholder={'alice@bank.com, Alice\nbob@switch.io\nCarol <carol@issuer.com>'}
            className="w-full rounded-lg border border-slate-300 bg-slate-50 p-2.5 font-mono text-xs text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
          />
        </div>

        <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-semibold text-slate-700 cursor-pointer dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-300">
          <input
            type="checkbox"
            checked={sendWelcome}
            onChange={(e) => setSendWelcome(e.target.checked)}
            className="h-3.5 w-3.5 rounded border-slate-300"
          />
          Send ZeptoMail welcome email to newly imported addresses
        </label>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-zinc-800">
          <button
            type="button"
            disabled={importing}
            onClick={onClose}
            className="h-9 rounded-lg border border-slate-200 px-3.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={importing || parsedEntries.length === 0}
            className="h-9 rounded-lg bg-emerald-600 px-4 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {importing ? 'Importing...' : `Import ${parsedEntries.length} Subscriber${parsedEntries.length === 1 ? '' : 's'}`}
          </button>
        </div>
      </form>
    </div>
  );
}
