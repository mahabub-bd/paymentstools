'use client';

import { Analytics } from '@vercel/analytics/react';
import { useEffect, type ReactNode } from 'react';
import { ThemeProvider } from '../contexts/ThemeContext';
import { ToastProvider } from '../contexts/ToastContext';

export function Providers({ children }: { children: ReactNode }) {
  useEffect(() => {
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Ignore SW registration failures in restricted environments
      });
    }
  }, []);

  return (
    <ThemeProvider>
      <ToastProvider>
        <Analytics />
        {children}
      </ToastProvider>
    </ThemeProvider>
  );
}
