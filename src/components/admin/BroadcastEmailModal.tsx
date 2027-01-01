'use client';

import { useEffect, useState, type FormEvent } from 'react';

interface BroadcastEmailModalProps {
  isOpen: boolean;
  activeSubscriberCount: number;
  sending: boolean;
  onClose: () => void;
  onRequestBroadcast: (payload: { subject: string; message: string }, onSuccess: () => void) => void;
}

export function BroadcastEmailModal({
  isOpen,
  activeSubscriberCount,
  sending,
  onClose,
  onRequestBroadcast,
}: BroadcastEmailModalProps) {
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !sending) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, sending, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !body.trim() || sending) return;
    onRequestBroadcast(
      { subject: subject.trim(), message: body.trim() },
      () => {
        setSubject('');
        setBody('');
        setShowPreview(false);
        onClose();
      }
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 sm:p-4 backdrop-blur-xs"
      onClick={() => !sending && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="broadcast-email-modal-title"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900 space-y-4"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="broadcast-email-modal-title" className="text-sm font-extrabold text-slate-950 dark:text-white">
                Broadcast Email to Active Subscribers
              </h2>
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                ZeptoMail · {activeSubscriberCount} active
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
              Compose a release note or newsletter update. You will be asked to confirm before sending.
            </p>
          </div>
          <button
            type="button"
            disabled={sending}
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-xs font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-zinc-800"
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 dark:text-zinc-300 mb-1">
              Subject *
            </label>
            <input
              type="text"
              required
              autoFocus
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Subject (e.g., Payment Workbench v1.1 — 3DS 2.x & EMV Scripts)"
              className="w-full h-9 rounded-lg border border-slate-300 bg-slate-50 px-3 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 dark:text-zinc-300 mb-1">
              Message *
            </label>
            <textarea
              required
              rows={5}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write your release update message..."
              className="w-full rounded-lg border border-slate-300 bg-slate-50 p-2.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
            />
          </div>
        </div>

        {showPreview && (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-zinc-700 dark:bg-zinc-950">
            <div className="bg-slate-900 px-4 py-3 text-white">
              <div className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-sky-400">
                Payment Workbench
              </div>
              <div className="mt-0.5 text-xs font-extrabold">
                {subject.trim() || '(Subject preview)'}
              </div>
            </div>
            <div className="p-3.5 text-xs leading-relaxed text-slate-700 dark:text-zinc-300 space-y-2">
              <p>
                Hi <strong>Payment Engineer</strong>,
              </p>
              <p className="whitespace-pre-wrap">
                {body.trim() || 'Your release update message will appear here...'}
              </p>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-zinc-800">
          <button
            type="button"
            onClick={() => setShowPreview((v) => !v)}
            className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            {showPreview ? 'Hide Preview' : 'Preview Email'}
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={sending}
              onClick={onClose}
              className="h-9 rounded-lg border border-slate-200 px-3.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={sending || !subject.trim() || !body.trim()}
              className="h-9 rounded-lg bg-slate-900 px-4 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
            >
              {sending ? 'Broadcasting...' : 'Send Broadcast via ZeptoMail'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
