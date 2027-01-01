'use client';

import { useEffect, useState } from 'react';
import { apiUrl } from '../utils/apiBase';

const VISITS_API_URL = process.env.NEXT_PUBLIC_VISITS_API_URL || apiUrl('/api/visits');
const SESSION_FLAG_KEY = 'pw_visitor_counted_v2';
const CACHE_STATS_KEY = 'pw_visitor_stats_cache_v2';

interface VisitStats {
  total: number;
  today: number;
}

// Module-level cache prevents duplicate requests across route changes and React StrictMode remounts
let cachedStats: VisitStats | null = null;
let inFlightRequest: Promise<VisitStats | null> | null = null;

function readCachedStats(): VisitStats | null {
  try {
    const raw = localStorage.getItem(CACHE_STATS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<VisitStats>;
    if (typeof parsed.total === 'number' && Number.isFinite(parsed.total) && parsed.total >= 0) {
      return {
        total: parsed.total,
        today: typeof parsed.today === 'number' && Number.isFinite(parsed.today) ? parsed.today : 0,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function writeCachedStats(stats: VisitStats): void {
  try {
    localStorage.setItem(CACHE_STATS_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage errors in restricted/private browsing contexts
  }
}

function isCountedThisSession(): boolean {
  try {
    return sessionStorage.getItem(SESSION_FLAG_KEY) === '1';
  } catch {
    return false;
  }
}

function markCountedThisSession(): void {
  try {
    sessionStorage.setItem(SESSION_FLAG_KEY, '1');
  } catch {
    // Ignore storage errors
  }
}

async function requestVisits(method: 'GET' | 'POST'): Promise<VisitStats | null> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(VISITS_API_URL, {
      method,
      headers: {
        Accept: 'application/json',
        ...(method === 'POST' ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(method === 'POST'
        ? {
            body: JSON.stringify({
              path: typeof window !== 'undefined' ? window.location.pathname : '/',
              referrer: typeof document !== 'undefined' && document.referrer ? document.referrer : undefined,
            }),
          }
        : {}),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { total?: unknown; today?: unknown };
    const total = typeof data.total === 'number' ? data.total : Number(data.total);
    const today = typeof data.today === 'number' ? data.today : Number(data.today ?? 0);
    if (!Number.isFinite(total) || total < 0) return null;
    return {
      total,
      today: Number.isFinite(today) && today >= 0 ? today : 0,
    };
  } catch {
    return null;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

function loadVisitStats(): Promise<VisitStats | null> {
  if (cachedStats !== null) {
    return Promise.resolve(cachedStats);
  }
  if (inFlightRequest) {
    return inFlightRequest;
  }

  inFlightRequest = (async () => {
    const alreadyCounted = isCountedThisSession();
    const stats = await requestVisits(alreadyCounted ? 'GET' : 'POST');

    if (stats !== null) {
      markCountedThisSession();
      cachedStats = stats;
      writeCachedStats(stats);
      return stats;
    }

    const fallback = readCachedStats();
    if (fallback !== null) {
      cachedStats = fallback;
      return fallback;
    }

    return null;
  })().finally(() => {
    inFlightRequest = null;
  });

  return inFlightRequest;
}

interface VisitorCounterProps {
  compact?: boolean;
  className?: string;
}

export const VisitorCounter = ({ compact = false, className = '' }: VisitorCounterProps) => {
  const [stats, setStats] = useState<VisitStats | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const initial = cachedStats ?? readCachedStats();
    if (initial !== null) {
      setStats(initial);
      if (cachedStats !== null) setLoading(false);
    }
    let active = true;
    loadVisitStats().then((next) => {
      if (!active) return;
      if (next !== null) {
        setStats(next);
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  if (!loading && stats === null) {
    return null;
  }

  const formattedTotal = stats !== null ? new Intl.NumberFormat().format(stats.total) : '—';
  const formattedToday = stats !== null ? new Intl.NumberFormat().format(stats.today) : '0';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 ${className}`}
      title={
        stats !== null
          ? `${formattedTotal} total visits (${formattedToday} today)`
          : 'Loading visitor count…'
      }
      aria-label={stats !== null ? `${formattedTotal} visitors` : 'Loading visitor count'}
    >
      <span className="relative flex h-1.5 w-1.5 shrink-0" aria-hidden="true">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
      </span>
      <svg
        className="h-3 w-3 shrink-0 text-slate-400 dark:text-zinc-500"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
        />
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
        />
      </svg>
      {loading && stats === null ? (
        <span className="inline-block h-2.5 w-8 animate-pulse rounded bg-slate-200 dark:bg-zinc-700" />
      ) : (
        <span className="font-mono font-semibold tabular-nums text-slate-800 dark:text-zinc-100">
          {formattedTotal}
        </span>
      )}
      {!compact && (
        <span className="text-[10px] text-slate-500 dark:text-zinc-400">
          {stats?.total === 1 ? 'visit' : 'visits'}
        </span>
      )}
    </span>
  );
};
