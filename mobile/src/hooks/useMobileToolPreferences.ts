import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

const FAVORITES_KEY = 'paymentstools:favorites';
const RECENT_KEY = 'paymentstools:recent';
const MAX_RECENT = 6;

export function useMobileToolPreferences() {
  const [favorites, setFavorites] = useState<string[]>([]);
  const [recentTools, setRecentTools] = useState<string[]>([]);

  useEffect(() => {
    Promise.all([
      AsyncStorage.getItem(FAVORITES_KEY),
      AsyncStorage.getItem(RECENT_KEY),
    ])
      .then(([favRaw, recRaw]) => {
        if (favRaw) {
          const parsed = JSON.parse(favRaw);
          if (Array.isArray(parsed)) setFavorites(parsed.filter((x): x is string => typeof x === 'string'));
        }
        if (recRaw) {
          const parsed = JSON.parse(recRaw);
          if (Array.isArray(parsed)) setRecentTools(parsed.filter((x): x is string => typeof x === 'string'));
        }
      })
      .catch(() => {});
  }, []);

  const toggleFavorite = useCallback((toolId: string) => {
    setFavorites((prev) => {
      const next = prev.includes(toolId)
        ? prev.filter((id) => id !== toolId)
        : [toolId, ...prev];
      AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const recordRecent = useCallback((toolId: string) => {
    if (!toolId) return;
    setRecentTools((prev) => {
      const next = [toolId, ...prev.filter((id) => id !== toolId)].slice(0, MAX_RECENT);
      AsyncStorage.setItem(RECENT_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const clearRecent = useCallback(() => {
    setRecentTools([]);
    AsyncStorage.setItem(RECENT_KEY, '[]').catch(() => {});
  }, []);

  return { favorites, recentTools, toggleFavorite, recordRecent, clearRecent };
}
