import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Animated, Platform, Text, useColorScheme, Vibration, View } from 'react-native';
import { FONT } from './fonts';

export type ThemeMode = 'light' | 'dark';

export interface AppPalette {
  bg: string;
  surface: string;
  surfaceAlt: string;
  surfaceElevated: string;
  border: string;
  borderStrong: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  primaryBg: string;
  primaryText: string;
  accent: string;
  accentSoft: string;
  success: string;
  successSoft: string;
  danger: string;
  dangerSoft: string;
  warning: string;
  warningSoft: string;
  codeBg: string;
  codeText: string;
  overlay: string;
  ripple: string;
  tabBarBg: string;
  tabIndicator: string;
}

export const LIGHT_PALETTE: AppPalette = {
  bg: '#F4F6FB',
  surface: '#FFFFFF',
  surfaceAlt: '#EEF2F8',
  surfaceElevated: '#FFFFFF',
  border: '#E5EAF2',
  borderStrong: '#CBD5E1',
  text: '#0B1220',
  textSecondary: '#475569',
  textMuted: '#64748B',
  primaryBg: '#2563EB',
  primaryText: '#FFFFFF',
  accent: '#2563EB',
  accentSoft: '#E8F0FE',
  success: '#059669',
  successSoft: '#E6F9F1',
  danger: '#DC2626',
  dangerSoft: '#FEF2F2',
  warning: '#D97706',
  warningSoft: '#FFFBEB',
  codeBg: '#0B1120',
  codeText: '#34D399',
  overlay: 'rgba(15, 23, 42, 0.48)',
  ripple: 'rgba(37, 99, 235, 0.12)',
  tabBarBg: '#FFFFFF',
  tabIndicator: '#E8F0FE',
};

export const DARK_PALETTE: AppPalette = {
  bg: '#07090F',
  surface: '#111520',
  surfaceAlt: '#181E2E',
  surfaceElevated: '#1C2335',
  border: '#20283B',
  borderStrong: '#313C55',
  text: '#F8FAFC',
  textSecondary: '#A8B3C7',
  textMuted: '#76839B',
  primaryBg: '#3B82F6',
  primaryText: '#FFFFFF',
  accent: '#60A5FA',
  accentSoft: '#162544',
  success: '#34D399',
  successSoft: '#072C20',
  danger: '#F87171',
  dangerSoft: '#3B1115',
  warning: '#FBBF24',
  warningSoft: '#2E1E06',
  codeBg: '#05070C',
  codeText: '#34D399',
  overlay: 'rgba(0, 0, 0, 0.68)',
  ripple: 'rgba(96, 165, 250, 0.16)',
  tabBarBg: '#121726',
  tabIndicator: '#1A2B4C',
};

export const CATEGORY_DOT_COLORS: Record<string, string> = {
  blue: '#3B82F6',
  green: '#10B981',
  cyan: '#06B6D4',
  purple: '#8B5CF6',
  amber: '#F59E0B',
  slate: '#F43F5E',
  indigo: '#6366F1',
};

export const CATEGORY_TINTS: Record<
  string,
  {
    light: string;
    dark: string;
    borderLight: string;
    borderDark: string;
    cardLight: string;
    cardDark: string;
    glowLight: string;
    glowDark: string;
  }
> = {
  blue: {
    light: '#E8F1FF',
    dark: '#1D2F52',
    borderLight: '#DAE9FE',
    borderDark: '#2A4270',
    cardLight: '#F6FAFF',
    cardDark: '#162238',
    glowLight: 'rgba(59, 130, 246, 0.08)',
    glowDark: 'rgba(96, 165, 250, 0.14)',
  },
  green: {
    light: '#E2F8EE',
    dark: '#163B30',
    borderLight: '#CEF2E2',
    borderDark: '#225747',
    cardLight: '#F4FCF8',
    cardDark: '#132924',
    glowLight: 'rgba(16, 185, 129, 0.08)',
    glowDark: 'rgba(52, 211, 153, 0.14)',
  },
  cyan: {
    light: '#E0F7FC',
    dark: '#153947',
    borderLight: '#CBEFF7',
    borderDark: '#205568',
    cardLight: '#F3FCFE',
    cardDark: '#122730',
    glowLight: 'rgba(6, 182, 212, 0.08)',
    glowDark: 'rgba(34, 211, 238, 0.14)',
  },
  purple: {
    light: '#EFEAFF',
    dark: '#2A214A',
    borderLight: '#E4DBFE',
    borderDark: '#413370',
    cardLight: '#F9F7FF',
    cardDark: '#1E1A33',
    glowLight: 'rgba(139, 92, 246, 0.08)',
    glowDark: 'rgba(167, 139, 250, 0.14)',
  },
  amber: {
    light: '#FEF5D6',
    dark: '#3D2E16',
    borderLight: '#FCECC2',
    borderDark: '#5C4520',
    cardLight: '#FFFDF5',
    cardDark: '#261F13',
    glowLight: 'rgba(245, 158, 11, 0.08)',
    glowDark: 'rgba(251, 191, 36, 0.14)',
  },
  slate: {
    light: '#FFE9ED',
    dark: '#3D1D2C',
    borderLight: '#FDD9E0',
    borderDark: '#5E2B42',
    cardLight: '#FFF7F8',
    cardDark: '#271721',
    glowLight: 'rgba(244, 63, 94, 0.08)',
    glowDark: 'rgba(251, 113, 133, 0.14)',
  },
  indigo: {
    light: '#EAEFFF',
    dark: '#222754',
    borderLight: '#DCE3FE',
    borderDark: '#363D7D',
    cardLight: '#F6F8FF',
    cardDark: '#191D38',
    glowLight: 'rgba(99, 102, 241, 0.08)',
    glowDark: 'rgba(129, 140, 248, 0.14)',
  },
};

export const getCategoryTint = (colorKey: string, isDark: boolean) => {
  const entry = CATEGORY_TINTS[colorKey] || CATEGORY_TINTS.slate;
  return {
    dot: CATEGORY_DOT_COLORS[colorKey] || '#64748B',
    bg: isDark ? entry.dark : entry.light,
    border: isDark ? entry.borderDark : entry.borderLight,
    cardBg: isDark ? entry.cardDark : entry.cardLight,
    glow: isDark ? entry.glowDark : entry.glowLight,
  };
};

export const triggerHaptic = (ms = 8) => {
  if (Platform.OS === 'android') {
    try {
      Vibration.vibrate(ms);
    } catch {
      // Ignore if vibration permission is unavailable
    }
  }
};

const THEME_STORAGE_KEY = 'paymentstools:theme';

interface ThemeContextValue {
  mode: ThemeMode;
  isDark: boolean;
  colors: AppPalette;
  toggleTheme: () => void;
  setThemeMode: (next: ThemeMode) => void;
  showToast: (message: string, tone?: 'default' | 'success') => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  mode: 'dark',
  isDark: true,
  colors: DARK_PALETTE,
  toggleTheme: () => {},
  setThemeMode: () => {},
  showToast: () => {},
});

export const AppThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const systemScheme = useColorScheme();
  const [mode, setMode] = useState<ThemeMode>(systemScheme === 'light' ? 'light' : 'dark');
  const [toast, setToast] = useState<{ message: string; tone: 'default' | 'success' } | null>(null);
  const toastAnim = useRef(new Animated.Value(0)).current;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(THEME_STORAGE_KEY)
      .then((saved) => {
        if (saved === 'light' || saved === 'dark') {
          setMode(saved);
        }
      })
      .catch(() => {});
  }, []);

  const setThemeMode = useCallback((next: ThemeMode) => {
    triggerHaptic(6);
    setMode(next);
    AsyncStorage.setItem(THEME_STORAGE_KEY, next).catch(() => {});
  }, []);

  const toggleTheme = useCallback(() => {
    triggerHaptic(6);
    setMode((prev) => {
      const next: ThemeMode = prev === 'dark' ? 'light' : 'dark';
      AsyncStorage.setItem(THEME_STORAGE_KEY, next).catch(() => {});
      return next;
    });
  }, []);

  const showToast = useCallback(
    (message: string, tone: 'default' | 'success' = 'default') => {
      if (timerRef.current) clearTimeout(timerRef.current);
      setToast({ message, tone });
      Animated.spring(toastAnim, {
        toValue: 1,
        useNativeDriver: Platform.OS !== 'web',
        tension: 110,
        friction: 12,
      }).start();

      timerRef.current = setTimeout(() => {
        Animated.timing(toastAnim, {
          toValue: 0,
          duration: 180,
          useNativeDriver: Platform.OS !== 'web',
        }).start(({ finished }) => {
          if (finished) setToast(null);
        });
      }, 1700);
    },
    [toastAnim]
  );

  const isDark = mode === 'dark';
  const colors = isDark ? DARK_PALETTE : LIGHT_PALETTE;

  return (
    <ThemeContext.Provider value={{ mode, isDark, colors, toggleTheme, setThemeMode, showToast }}>
      <View style={{ flex: 1 }}>
        {children}
        {toast ? (
          <Animated.View
            pointerEvents="none"
            style={{
              position: 'absolute',
              bottom: 80,
              left: 24,
              right: 24,
              alignItems: 'center',
              opacity: toastAnim,
              transform: [
                {
                  translateY: toastAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [16, 0],
                  }),
                },
              ],
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                paddingHorizontal: 16,
                paddingVertical: 10,
                borderRadius: 999,
                backgroundColor: isDark ? '#F8FAFC' : '#0F172A',
                elevation: 6,
                shadowColor: '#000',
                shadowOpacity: 0.25,
                shadowRadius: 8,
                shadowOffset: { width: 0, height: 3 },
              }}
            >
              {toast.tone === 'success' ? (
                <View
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: '#10B981',
                  }}
                />
              ) : null}
              <Text
                style={{
                  fontFamily: FONT.semibold,
                  fontSize: 13,
                  color: isDark ? '#0F172A' : '#F8FAFC',
                }}
              >
                {toast.message}
              </Text>
            </View>
          </Animated.View>
        ) : null}
      </View>
    </ThemeContext.Provider>
  );
};

export const useAppTheme = () => useContext(ThemeContext);
