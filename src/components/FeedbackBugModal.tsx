import { useEffect, useState, type FormEvent } from 'react';
import { useToast } from '../contexts/ToastContext';
import { menuItems } from '../data';
import { API_BASE_URL as API_BASE } from '../utils/apiBase';

interface FeedbackBugModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultTab?: 'bug' | 'feedback';
  defaultToolId?: string;
}

export const FeedbackBugModal = ({
  isOpen,
  onClose,
  defaultTab = 'bug',
  defaultToolId = '',
}: FeedbackBugModalProps) => {
  const toast = useToast();
  const [type, setType] = useState<'bug' | 'feedback'>(defaultTab);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [toolId, setToolId] = useState(defaultToolId);
  const [severity, setSeverity] = useState<'low' | 'medium' | 'high' | 'critical'>('medium');
  const [category, setCategory] = useState('Feature Request');
  const [rating, setRating] = useState<number>(5);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      setType(defaultTab);
      setToolId(defaultToolId);
      setError('');
      setSuccessMsg('');
    }
  }, [isOpen, defaultTab, defaultToolId]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    if (title.trim().length < 3) {
      setError('Please enter a brief title (at least 3 characters).');
      return;
    }
    if (description.trim().length < 5) {
      setError('Please provide details (at least 5 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/api/reports`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          title: title.trim(),
          description: description.trim(),
          toolId: toolId || undefined,
          category: type === 'feedback' ? category : 'Bug Report',
          severity: type === 'bug' ? severity : 'low',
          rating: type === 'feedback' ? rating : undefined,
          name: name.trim() || undefined,
          email: email.trim() || undefined,
          platform: 'web',
          pageUrl: typeof window !== 'undefined' ? window.location.href : undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = Array.isArray(data.message) ? data.message.join(', ') : data.message || data.error;
        throw new Error(msg || `Submission failed (HTTP ${res.status})`);
      }
      const okMessage = data.message || 'Submitted successfully! Thank you.';
      setSuccessMsg(okMessage);
      toast.success(type === 'bug' ? 'Bug report submitted' : 'Feedback sent', okMessage);
      setTitle('');
      setDescription('');
    } catch (err) {
      const errMessage =
        (err as Error).message || 'Could not reach backend API. Make sure NestJS server is running on port 8080.';
      setError(errMessage);
      toast.error('Submission failed', errMessage);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Report Bug or Send Feedback"
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-950"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-zinc-800">
          <div>
            <h2 className="text-sm font-bold text-slate-950 dark:text-white">
              {type === 'bug' ? 'Report a Bug' : 'Share Feedback'}
            </h2>
            <p className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
              Help improve Payment Workbench across ISO 8583, EMV &amp; HSM tools.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-white"
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="px-5 pt-4">
          <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-zinc-800 dark:bg-zinc-900">
            <button
              type="button"
              onClick={() => {
                setType('bug');
                setSuccessMsg('');
                setError('');
              }}
              className={`rounded-lg py-1.5 text-xs font-bold transition-all ${
                type === 'bug'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-950 dark:text-zinc-400 dark:hover:text-white'
              }`}
            >
              Bug Report
            </button>
            <button
              type="button"
              onClick={() => {
                setType('feedback');
                setSuccessMsg('');
                setError('');
              }}
              className={`rounded-lg py-1.5 text-xs font-bold transition-all ${
                type === 'feedback'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-950 dark:text-zinc-400 dark:hover:text-white'
              }`}
            >
              Feedback / Feature
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 px-5 py-4">
          {type === 'bug' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-zinc-300 mb-1">
                  Affected Tool
                </label>
                <select
                  value={toolId}
                  onChange={(e) => setToolId(e.target.value)}
                  className="w-full h-9 rounded-lg border border-slate-300 bg-slate-50 px-2.5 text-xs font-semibold text-slate-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                >
                  <option value="">General / Homepage</option>
                  {menuItems.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-zinc-300 mb-1">
                  Severity
                </label>
                <div className="grid grid-cols-4 gap-1">
                  {(['low', 'medium', 'high', 'critical'] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSeverity(s)}
                      className={`h-9 rounded-lg border text-[11px] font-bold capitalize transition-colors ${
                        severity === s
                          ? s === 'critical' || s === 'high'
                            ? 'border-rose-600 bg-rose-600 text-white'
                            : 'border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-zinc-950'
                          : 'border-slate-200 bg-white text-slate-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-zinc-300 mb-1">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full h-9 rounded-lg border border-slate-300 bg-slate-50 px-2.5 text-xs font-semibold text-slate-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                >
                  <option value="Feature Request">Feature Request</option>
                  <option value="UI / UX">UI / UX Improvement</option>
                  <option value="Calculation Accuracy">Crypto / Spec Accuracy</option>
                  <option value="General">General Feedback</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-zinc-300 mb-1">
                  Rating ({rating}/5)
                </label>
                <div className="flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 dark:border-zinc-800 dark:bg-zinc-900">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className={`text-lg leading-none transition-transform hover:scale-110 ${
                        star <= rating ? 'text-amber-400' : 'text-slate-300 dark:text-zinc-700'
                      }`}
                      aria-label={`Rate ${star} stars`}
                    >
                      ★
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-bold text-slate-700 dark:text-zinc-300 mb-1">
              {type === 'bug' ? 'Bug Summary *' : 'Title *'}
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                type === 'bug'
                  ? 'e.g., TR-31 Version D MAC mismatch with 24-byte key'
                  : 'e.g., Add ISO 20022 pacs.008 parser'
              }
              className="w-full h-9 rounded-lg border border-slate-300 bg-slate-50 px-3 text-xs font-medium text-slate-950 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 dark:text-zinc-300 mb-1">
              {type === 'bug' ? 'Steps to Reproduce & Expected Output *' : 'Details *'}
            </label>
            <textarea
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={
                type === 'bug'
                  ? 'Include sample test input (no live PANs/keys), what happened, and what you expected...'
                  : 'Tell us what would make Payment Workbench more useful for your daily workflow...'
              }
              className="w-full rounded-lg border border-slate-300 bg-slate-50 p-3 text-xs font-medium text-slate-950 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-zinc-300 mb-1">
                Your Name (optional)
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jane Doe"
                className="w-full h-9 rounded-lg border border-slate-300 bg-slate-50 px-3 text-xs font-medium text-slate-950 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-zinc-300 mb-1">
                Email for follow-up (optional)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="w-full h-9 rounded-lg border border-slate-300 bg-slate-50 px-3 text-xs font-medium text-slate-950 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
              {error}
            </div>
          )}

          {successMsg && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
              {successMsg}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-lg border border-slate-200 px-3.5 text-xs font-bold text-slate-600 hover:bg-slate-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={`h-9 rounded-lg px-4 text-xs font-bold text-white shadow-xs transition-opacity disabled:opacity-50 ${
                type === 'bug'
                  ? 'bg-rose-600 hover:bg-rose-700'
                  : 'bg-blue-600 hover:bg-blue-700'
              }`}
            >
              {submitting ? 'Sending...' : type === 'bug' ? 'Submit Bug Report' : 'Send Feedback'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
