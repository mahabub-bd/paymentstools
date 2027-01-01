'use client';

import { useEffect, useState, type FormEvent } from 'react';

interface AddSubscriberModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (payload: { email: string; name?: string }) => Promise<boolean>;
}

export function AddSubscriberModal({ isOpen, onClose, onSubmit }: AddSubscriberModalProps) {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, submitting, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || submitting) return;
    setSubmitting(true);
    try {
      const ok = await onSubmit({
        email: email.trim(),
        name: name.trim() || undefined,
      });
      if (ok) {
        setEmail('');
        setName('');
        onClose();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 sm:p-4 backdrop-blur-xs"
      onClick={() => !submitting && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-subscriber-modal-title"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900 space-y-4"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 id="add-subscriber-modal-title" className="text-sm font-extrabold text-slate-950 dark:text-white">
              Add Subscriber
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
              Adds the subscriber and automatically sends a ZeptoMail welcome email.
            </p>
          </div>
          <button
            type="button"
            disabled={submitting}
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
              Email Address *
            </label>
            <input
              type="email"
              required
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="email@company.com"
              className="w-full h-9 rounded-lg border border-slate-300 bg-slate-50 px-3 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 dark:text-zinc-300 mb-1">
              Name (optional)
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Jane Doe"
              className="w-full h-9 rounded-lg border border-slate-300 bg-slate-50 px-3 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-1 border-t border-slate-100 dark:border-zinc-800">
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="h-9 rounded-lg border border-slate-200 px-3.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || !email.trim()}
            className="h-9 rounded-lg bg-blue-600 px-4 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {submitting ? 'Adding...' : '+ Add Subscriber'}
          </button>
        </div>
      </form>
    </div>
  );
}
