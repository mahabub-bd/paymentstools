import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Animated, Platform, Text, useColorScheme, Vibration, View } from 'react-native';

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
  bg: '#F3F5F9',
  surface: '#FFFFFF',
  surfaceAlt: '#F1F5F9',
  surfaceElevated: '#FFFFFF',
  border: '#E2E8F0',
  borderStrong: '#CBD5E1',
  text: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#64748B',
  primaryBg: '#2563EB',
  primaryText: '#FFFFFF',
  accent: '#2563EB',
  accentSoft: '#EFF6FF',
  success: '#059669',
  successSoft: '#ECFDF5',
  danger: '#DC2626',
  dangerSoft: '#FEF2F2',
  warning: '#D97706',
  warningSoft: '#FFFBEB',
  codeBg: '#0B1120',
  codeText: '#34D399',
  overlay: 'rgba(15, 23, 42, 0.48)',
  ripple: 'rgba(37, 99, 235, 0.12)',
  tabBarBg: '#FFFFFF',
  tabIndicator: '#DBEAFE',
};

export const DARK_PALETTE: AppPalette = {
  bg: '#090A0F',
  surface: '#12141C',
  surfaceAlt: '#191C27',
  surfaceElevated: '#1C202D',
  border: '#232838',
  borderStrong: '#333A4F',
  text: '#F8FAFC',
  textSecondary: '#A8B3C7',
  textMuted: '#737F96',
  primaryBg: '#3B82F6',
  primaryText: '#FFFFFF',
  accent: '#60A5FA',
  accentSoft: '#162447',
  success: '#34D399',
  successSoft: '#062C1E',
  danger: '#F87171',
  dangerSoft: '#3B1115',
  warning: '#FBBF24',
  warningSoft: '#3B2506',
  codeBg: '#05070C',
  codeText: '#34D399',
  overlay: 'rgba(0, 0, 0, 0.68)',
  ripple: 'rgba(96, 165, 250, 0.16)',
  tabBarBg: '#10121A',
  tabIndicator: '#1B2A4A',
};

export const CATEGORY_DOT_COLORS: Record<string, string> = {
  blue: '#3B82F6',
  green: '#10B981',
  cyan: '#06B6D4',
  purple: '#8B5CF6',
  amber: '#F59E0B',
  slate: '#64748B',
};

export const CATEGORY_TINTS: Record<string, { light: string; dark: string; borderLight: string; borderDark: string }> = {
  blue: { light: '#EFF6FF', dark: '#13203D', borderLight: '#BFDBFE', borderDark: '#1E3A6D' },
  green: { light: '#ECFDF5', dark: '#0B2920', borderLight: '#A7F3D0', borderDark: '#144D3A' },
  cyan: { light: '#ECFEFF', dark: '#0B2730', borderLight: '#A5F3FC', borderDark: '#164E63' },
  purple: { light: '#F5F3FF', dark: '#1F1638', borderLight: '#DDD6FE', borderDark: '#3B276B' },
  amber: { light: '#FFFBEB', dark: '#2E1E0A', borderLight: '#FDE68A', borderDark: '#5C3C10' },
  slate: { light: '#F1F5F9', dark: '#191E2A', borderLight: '#CBD5E1', borderDark: '#2E3647' },
};

export const getCategoryTint = (colorKey: string, isDark: boolean) => {
  const entry = CATEGORY_TINTS[colorKey] || CATEGORY_TINTS.slate;
  return {
    dot: CATEGORY_DOT_COLORS[colorKey] || '#64748B',
    bg: isDark ? entry.dark : entry.light,
    border: isDark ? entry.borderDark : entry.borderLight,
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
        useNativeDriver: true,
        tension: 110,
        friction: 12,
      }).start();

      timerRef.current = setTimeout(() => {
        Animated.timing(toastAnim, {
          toValue: 0,
          duration: 180,
          useNativeDriver: true,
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
                  fontSize: 13,
                  fontWeight: '600',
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
