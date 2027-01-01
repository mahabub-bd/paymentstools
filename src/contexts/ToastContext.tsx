'use client';

import { AnimatePresence, motion } from 'framer-motion';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

export interface ToastOptions {
  id?: string;
  title: string;
  description?: string;
  variant?: ToastVariant;
  /** Auto-dismiss delay in ms. Set to 0 to keep open until manually dismissed. */
  duration?: number;
}

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
  duration: number;
  createdAt: number;
}

export interface ToastContextValue {
  toasts: ToastItem[];
  show: (options: ToastOptions | string) => string;
  success: (title: string, description?: string, duration?: number) => string;
  error: (title: string, description?: string, duration?: number) => string;
  warning: (title: string, description?: string, duration?: number) => string;
  info: (title: string, description?: string, duration?: number) => string;
  dismiss: (id: string) => void;
  dismissAll: () => void;
}

const MAX_VISIBLE_TOASTS = 4;
const DEFAULT_DURATION_MS = 3500;
const ERROR_DURATION_MS = 4800;

let idCounter = 0;
function nextToastId(): string {
  idCounter += 1;
  return `toast-${Date.now()}-${idCounter}`;
}

// Imperative event bridge so utility functions or any client module can call `toast.success(...)`
type ToastBridge = {
  show: (options: ToastOptions | string) => string;
  dismiss: (id: string) => void;
  dismissAll: () => void;
};

let activeBridge: ToastBridge | null = null;

export const toast = {
  show: (options: ToastOptions | string): string => activeBridge?.show(options) ?? '',
  success: (title: string, description?: string, duration?: number): string =>
    activeBridge?.show({ title, description, variant: 'success', duration }) ?? '',
  error: (title: string, description?: string, duration?: number): string =>
    activeBridge?.show({ title, description, variant: 'error', duration }) ?? '',
  warning: (title: string, description?: string, duration?: number): string =>
    activeBridge?.show({ title, description, variant: 'warning', duration }) ?? '',
  info: (title: string, description?: string, duration?: number): string =>
    activeBridge?.show({ title, description, variant: 'info', duration }) ?? '',
  dismiss: (id: string): void => {
    activeBridge?.dismiss(id);
  },
  dismissAll: (): void => {
    activeBridge?.dismissAll();
  },
};

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}

const VARIANT_STYLES: Record<
  ToastVariant,
  {
    iconBg: string;
    iconColor: string;
    barColor: string;
    ringColor: string;
  }
> = {
  success: {
    iconBg: 'bg-emerald-500/12 dark:bg-emerald-500/15',
    iconColor: 'text-emerald-600 dark:text-emerald-400',
    barColor: 'bg-emerald-500',
    ringColor: 'border-emerald-200/80 dark:border-emerald-500/25',
  },
  error: {
    iconBg: 'bg-rose-500/12 dark:bg-rose-500/15',
    iconColor: 'text-rose-600 dark:text-rose-400',
    barColor: 'bg-rose-500',
    ringColor: 'border-rose-200/80 dark:border-rose-500/25',
  },
  warning: {
    iconBg: 'bg-amber-500/15 dark:bg-amber-500/15',
    iconColor: 'text-amber-600 dark:text-amber-400',
    barColor: 'bg-amber-500',
    ringColor: 'border-amber-200/80 dark:border-amber-500/25',
  },
  info: {
    iconBg: 'bg-blue-500/12 dark:bg-blue-500/15',
    iconColor: 'text-blue-600 dark:text-blue-400',
    barColor: 'bg-blue-500',
    ringColor: 'border-blue-200/80 dark:border-blue-500/25',
  },
};

function ToastIcon({ variant }: { variant: ToastVariant }) {
  switch (variant) {
    case 'success':
      return (
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
      );
    case 'error':
      return (
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
          />
        </svg>
      );
    case 'warning':
      return (
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
          />
        </svg>
      );
    case 'info':
      return (
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z"
          />
        </svg>
      );
  }
}

function ToastCard({ item, onDismiss }: { item: ToastItem; onDismiss: (id: string) => void }) {
  const [paused, setPaused] = useState(false);
  const remainingRef = useRef<number>(item.duration);
  const startedAtRef = useRef<number>(Date.now());
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    remainingRef.current = item.duration;
  }, [item.createdAt, item.duration]);

  useEffect(() => {
    if (item.duration <= 0) return;

    if (paused) {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      const elapsed = Date.now() - startedAtRef.current;
      remainingRef.current = Math.max(250, remainingRef.current - elapsed);
      return;
    }

    startedAtRef.current = Date.now();
    timerRef.current = setTimeout(() => {
      onDismiss(item.id);
    }, remainingRef.current);

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [item.id, item.duration, item.createdAt, paused, onDismiss]);

  const styles = VARIANT_STYLES[item.variant];

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 16, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 10, scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 460, damping: 32, mass: 0.8 }}
      role={item.variant === 'error' ? 'alert' : 'status'}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className={`pointer-events-auto relative overflow-hidden rounded-xl border ${styles.ringColor} bg-white/95 px-3.5 py-3 text-slate-900 shadow-lg shadow-slate-900/10 backdrop-blur-md dark:bg-zinc-900/95 dark:text-zinc-50 dark:shadow-black/50`}
    >
      <div className="flex items-start gap-2.5">
        <div
          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${styles.iconBg} ${styles.iconColor}`}
          aria-hidden="true"
        >
          <ToastIcon variant={item.variant} />
        </div>

        <div className="min-w-0 flex-1 pt-0.5">
          <p className="text-xs font-bold leading-snug text-slate-900 dark:text-zinc-50">{item.title}</p>
          {item.description && (
            <p className="mt-0.5 text-[11px] font-medium leading-relaxed text-slate-600 dark:text-zinc-400">
              {item.description}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => onDismiss(item.id)}
          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:text-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          aria-label="Dismiss notification"
        >
          <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {item.duration > 0 && (
        <div className="absolute inset-x-0 bottom-0 h-0.5 bg-slate-100 dark:bg-zinc-800/80">
          <div
            key={item.createdAt}
            className={`h-full origin-left ${styles.barColor}`}
            style={{
              animationName: 'paybench-toast-shrink',
              animationDuration: `${item.duration}ms`,
              animationTimingFunction: 'linear',
              animationFillMode: 'forwards',
              animationPlayState: paused ? 'paused' : 'running',
            }}
          />
        </div>
      )}
    </motion.div>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const dismissAll = useCallback(() => {
    setToasts([]);
  }, []);

  const show = useCallback((input: ToastOptions | string): string => {
    const opts: ToastOptions = typeof input === 'string' ? { title: input } : input;
    const variant: ToastVariant = opts.variant ?? 'info';
    const duration =
      opts.duration !== undefined
        ? opts.duration
        : variant === 'error'
          ? ERROR_DURATION_MS
          : DEFAULT_DURATION_MS;
    const id = opts.id || nextToastId();
    const now = Date.now();

    setToasts((prev) => {
      // Deduplicate matching explicit ID or identical active message
      const existingIdx = prev.findIndex(
        (t) => t.id === id || (t.title === opts.title && t.description === opts.description && t.variant === variant)
      );
      if (existingIdx !== -1) {
        const updated = [...prev];
        updated[existingIdx] = {
          ...updated[existingIdx],
          title: opts.title,
          description: opts.description,
          variant,
          duration,
          createdAt: now,
        };
        return updated;
      }

      const next: ToastItem = {
        id,
        title: opts.title,
        description: opts.description,
        variant,
        duration,
        createdAt: now,
      };
      return [...prev, next].slice(-MAX_VISIBLE_TOASTS);
    });

    return id;
  }, []);

  const success = useCallback(
    (title: string, description?: string, duration?: number) =>
      show({ title, description, variant: 'success', duration }),
    [show]
  );

  const error = useCallback(
    (title: string, description?: string, duration?: number) =>
      show({ title, description, variant: 'error', duration }),
    [show]
  );

  const warning = useCallback(
    (title: string, description?: string, duration?: number) =>
      show({ title, description, variant: 'warning', duration }),
    [show]
  );

  const info = useCallback(
    (title: string, description?: string, duration?: number) =>
      show({ title, description, variant: 'info', duration }),
    [show]
  );

  useEffect(() => {
    activeBridge = { show, dismiss, dismissAll };
    return () => {
      if (activeBridge?.show === show) {
        activeBridge = null;
      }
    };
  }, [show, dismiss, dismissAll]);

  const value = useMemo<ToastContextValue>(
    () => ({ toasts, show, success, error, warning, info, dismiss, dismissAll }),
    [toasts, show, success, error, warning, info, dismiss, dismissAll]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}

      {/* Global Floating Toast Viewport */}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed inset-x-3 bottom-3 z-[200] flex flex-col gap-2 sm:inset-x-auto sm:bottom-5 sm:right-5 sm:w-[360px]"
      >
        <AnimatePresence mode="popLayout" initial={false}>
          {toasts.map((item) => (
            <ToastCard key={item.id} item={item} onDismiss={dismiss} />
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}
