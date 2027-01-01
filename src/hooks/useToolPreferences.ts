'use client';

import { useCallback, useEffect, useState } from 'react';

const FAVORITES_KEY = 'paymentstools:favorites';
const RECENT_KEY = 'paymentstools:recent';
const MAX_RECENT = 5;
const PREFS_EVENT = 'paymentstools:prefs-updated';

function readStorageArray(key: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

function writeStorageArray(key: string, value: string[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new CustomEvent(PREFS_EVENT));
  } catch {
    // Ignore storage errors (e.g. private mode / quota)
  }
}

export function useToolPreferences() {
  const [favorites, setFavorites] = useState<string[]>([]);
  const [recentTools, setRecentTools] = useState<string[]>([]);

  useEffect(() => {
    const sync = () => {
      setFavorites(readStorageArray(FAVORITES_KEY));
      setRecentTools(readStorageArray(RECENT_KEY));
    };

    sync();
    window.addEventListener(PREFS_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(PREFS_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const toggleFavorite = useCallback((toolId: string) => {
    setFavorites((prev) => {
      const next = prev.includes(toolId)
        ? prev.filter((id) => id !== toolId)
        : [toolId, ...prev];
      writeStorageArray(FAVORITES_KEY, next);
      return next;
    });
  }, []);

  const recordRecent = useCallback((toolId: string) => {
    if (!toolId) return;
    setRecentTools((prev) => {
      const next = [toolId, ...prev.filter((id) => id !== toolId)].slice(0, MAX_RECENT);
      writeStorageArray(RECENT_KEY, next);
      return next;
    });
  }, []);

  const clearRecent = useCallback(() => {
    setRecentTools([]);
    writeStorageArray(RECENT_KEY, []);
  }, []);

  return {
    favorites,
    recentTools,
    toggleFavorite,
    recordRecent,
    clearRecent,
  };
}
