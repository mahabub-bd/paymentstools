import AsyncStorage from '@react-native-async-storage/async-storage';

export const MOBILE_API_URL_KEY = 'paymentstools:mobile_api_base';

export const DEFAULT_MOBILE_API_BASE = (
  process.env.EXPO_PUBLIC_API_URL || 'https://api.paybench.dev'
)
  .trim()
  .replace(/\/+$/, '');

export function normalizeApiBase(raw: string): string {
  const cleaned = raw.trim().replace(/\/+$/, '');
  return cleaned || DEFAULT_MOBILE_API_BASE;
}

export async function getMobileApiBase(): Promise<string> {
  try {
    const saved = await AsyncStorage.getItem(MOBILE_API_URL_KEY);
    if (saved && saved.trim()) {
      return normalizeApiBase(saved);
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_MOBILE_API_BASE;
}

export async function setMobileApiBase(url: string): Promise<string> {
  const normalized = normalizeApiBase(url);
  try {
    if (!url.trim() || normalized === DEFAULT_MOBILE_API_BASE) {
      await AsyncStorage.removeItem(MOBILE_API_URL_KEY);
    } else {
      await AsyncStorage.setItem(MOBILE_API_URL_KEY, normalized);
    }
  } catch {
    // ignore storage errors
  }
  return normalized;
}
