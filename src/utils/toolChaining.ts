/**
 * Cross-tool handoff ("Send To...") & Saved Test Profiles
 * Shared types + serialization helpers for both Web (localStorage) and Mobile (AsyncStorage)
 */

export interface ToolHandoffPayload {
  sourceTool: string;
  timestamp: number;
  pan?: string;
  expiry?: string; // MM/YY
  cvv?: string;
  serviceCode?: string;
  pin?: string;
  keyHex?: string;
  tlvHex?: string;
  isoHex?: string;
  qrPayload?: string;
}

export interface SavedTestProfile {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  pan?: string;
  expiry?: string;
  serviceCode?: string;
  pin?: string;
  zmkHex?: string;
  zpkHex?: string;
  bdkHex?: string;
  ksnHex?: string;
  de55Hex?: string;
  isoSampleHex?: string;
  qrPayload?: string;
}

export const DEFAULT_PROFILES: SavedTestProfile[] = [
  {
    id: 'preset-visa-sandbox',
    name: 'Visa Sandbox Auth',
    description: 'Standard Visa test card, ZPK, and EMV DE 55 ARQC payload',
    createdAt: '2026-01-01T00:00:00.000Z',
    pan: '4532015112830366',
    expiry: '12/29',
    serviceCode: '201',
    pin: '1234',
    zpkHex: '0123456789ABCDEFFEDCBA9876543210',
    bdkHex: '0123456789ABCDEFFEDCBA9876543210',
    ksnHex: 'FFFF9876543210E00008',
    de55Hex:
      '9F26084D8E7A21C091F4B29F2701809F100706010A03A020009F37041A2B3C4D9F36020042950500800480009A032612319C01009F02060000000125005F2A02005082025C009F1A0200509F34030203029F3303E0F8C89B02E8008407A00000000310105F340101',
  },
  {
    id: 'preset-banglaqr',
    name: 'BanglaQR Merchant',
    description: 'BDT (050) merchant QR & TakaPay domestic test profile',
    createdAt: '2026-01-01T00:00:00.000Z',
    pan: '5021990012345678',
    expiry: '08/30',
    serviceCode: '201',
    pin: '4321',
    zpkHex: '112233445566778899AABBCCDDEEFF00',
  },
];

export const HANDOFF_STORAGE_KEY = 'paymentstools:handoff';
export const PROFILES_STORAGE_KEY = 'paymentstools:profiles';

export function serializeProfiles(profiles: SavedTestProfile[]): string {
  return JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), profiles }, null, 2);
}

export function parseImportedProfiles(rawJson: string): SavedTestProfile[] {
  const parsed = JSON.parse(rawJson);
  const arr = Array.isArray(parsed) ? parsed : parsed?.profiles;
  if (!Array.isArray(arr)) {
    throw new Error('Invalid JSON: expected an array of profiles or { profiles: [...] }');
  }
  return arr
    .filter((p) => p && typeof p.name === 'string')
    .map((p, idx) => ({
      id: typeof p.id === 'string' && p.id ? p.id : `imported-${Date.now()}-${idx}`,
      name: String(p.name).trim(),
      description: String(p.description || ''),
      createdAt: typeof p.createdAt === 'string' ? p.createdAt : new Date().toISOString(),
      pan: p.pan ? String(p.pan) : undefined,
      expiry: p.expiry ? String(p.expiry) : undefined,
      serviceCode: p.serviceCode ? String(p.serviceCode) : undefined,
      pin: p.pin ? String(p.pin) : undefined,
      zmkHex: p.zmkHex ? String(p.zmkHex) : undefined,
      zpkHex: p.zpkHex ? String(p.zpkHex) : undefined,
      bdkHex: p.bdkHex ? String(p.bdkHex) : undefined,
      ksnHex: p.ksnHex ? String(p.ksnHex) : undefined,
      de55Hex: p.de55Hex ? String(p.de55Hex) : undefined,
      isoSampleHex: p.isoSampleHex ? String(p.isoSampleHex) : undefined,
      qrPayload: p.qrPayload ? String(p.qrPayload) : undefined,
    }));
}

// Web localStorage helpers (safe no-op if window is unavailable)
export function saveWebHandoff(payload: ToolHandoffPayload) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(HANDOFF_STORAGE_KEY, JSON.stringify(payload));
    }
  } catch {
    // ignore
  }
}

export function consumeWebHandoff(): ToolHandoffPayload | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(HANDOFF_STORAGE_KEY);
    if (!raw) return null;
    window.localStorage.removeItem(HANDOFF_STORAGE_KEY);
    return JSON.parse(raw) as ToolHandoffPayload;
  } catch {
    return null;
  }
}
