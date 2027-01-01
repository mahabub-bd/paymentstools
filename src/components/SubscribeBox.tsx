import { useState, type FormEvent } from 'react';
import { useToast } from '../contexts/ToastContext';
import { API_BASE_URL as API_BASE } from '../utils/apiBase';

export const SubscribeBox = () => {
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

  const handleSubscribe = async (e: FormEvent) => {
    e.preventDefault();
    setMessage('');
    setIsError(false);
    if (!email.trim()) return;

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/subscribers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          name: name.trim() || undefined,
          source: 'web',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = Array.isArray(data.message) ? data.message.join(', ') : data.message || data.error;
        throw new Error(msg || `Subscription failed (HTTP ${res.status})`);
      }
      const successMessage = data.message || 'Subscribed successfully!';
      setMessage(successMessage);
      toast.success('Subscribed!', successMessage);
      setEmail('');
      setName('');
    } catch (err) {
      const errorMessage = (err as Error).message || 'Could not subscribe right now.';
      setIsError(true);
      setMessage(errorMessage);
      toast.error('Subscription failed', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="border-b border-slate-200/80 bg-linear-to-r from-blue-50/70 via-cyan-50/50 to-emerald-50/60 dark:border-zinc-800/80 dark:from-blue-950/25 dark:via-zinc-900/50 dark:to-emerald-950/20">
      <div className="mx-auto flex w-full max-w-400 flex-col items-start justify-between gap-2.5 sm:gap-3 px-3 py-3 sm:py-4 lg:flex-row lg:items-center sm:px-6 lg:px-8 xl:px-10">
        <div>
          <h3 className="text-xs sm:text-sm font-bold text-slate-950 dark:text-white">
            Get New Payment Tools &amp; Spec Updates
          </h3>
          <p className="text-[11px] sm:text-xs font-medium text-slate-600 dark:text-zinc-400">
            Occasional release notes for new ISO 8583, EMV, 3DS, and HSM utilities. Zero spam.
          </p>
        </div>

        <form onSubmit={handleSubscribe} className="flex w-full flex-row items-center gap-1.5 sm:gap-2 lg:w-auto">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Name (optional)"
            className="hidden sm:block h-9 rounded-full border border-slate-200 bg-white/90 px-3.5 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none sm:w-36 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
          />
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="engineer@bank.com"
            className="h-8.5 sm:h-9 min-w-0 flex-1 rounded-full border border-slate-200 bg-white/90 px-3 sm:px-3.5 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none sm:w-56 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
          />
          <button
            type="submit"
            disabled={loading}
            className="h-8.5 sm:h-9 shrink-0 rounded-full bg-linear-to-r from-blue-600 to-cyan-600 px-3.5 sm:px-4 text-xs font-bold text-white shadow-xs transition-all hover:from-blue-700 hover:to-cyan-700 disabled:opacity-50"
          >
            {loading ? '...' : 'Subscribe'}
          </button>
        </form>
      </div>
      {message && (
        <div className="mx-auto w-full max-w-400 px-3 pb-2.5 sm:px-6 sm:pb-3 lg:px-8 xl:px-10">
          <p
            className={`text-xs font-semibold ${
              isError ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-400'
            }`}
          >
            {message}
          </p>
        </div>
      )}
    </div>
  );
};
