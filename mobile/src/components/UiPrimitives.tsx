import * as Clipboard from 'expo-clipboard';
import React, { useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
  type ImageSourcePropType,
  type TextInputProps,
} from 'react-native';
import { FONT } from '../fonts';
import { triggerHaptic, useAppTheme } from '../theme';
import { CheckIcon, ContactlessIcon, CopyIcon } from './AppIcons';

export const MONO_FONT = Platform.select({
  ios: 'Menlo',
  android: 'monospace',
  default: 'monospace',
});

export const ScreenScroll = ({ children }: { children: React.ReactNode }) => {
  const { colors } = useAppTheme();
  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.bg }}
        contentContainerStyle={{ padding: 12, paddingBottom: 36, gap: 10 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export const ScreenCard = ({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: object;
}) => {
  const { colors, isDark } = useAppTheme();
  return (
    <View
      style={[
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderWidth: 1,
          borderRadius: 12,
          padding: 12,
          elevation: isDark ? 0 : 1,
          shadowColor: '#0F172A',
          shadowOpacity: isDark ? 0 : 0.04,
          shadowRadius: 6,
          shadowOffset: { width: 0, height: 1 },
        },
        style,
      ]}
    >
      {children}
    </View>
  );
};

export const SectionTitle = ({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}) => {
  const { colors } = useAppTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: FONT.bold, fontSize: 13.5, color: colors.text, letterSpacing: 0.1 }}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={{ fontFamily: FONT.medium, fontSize: 11.5, color: colors.textMuted, marginTop: 1.5, lineHeight: 15 }}>{subtitle}</Text>
        ) : null}
      </View>
      {right}
    </View>
  );
};

export const MonoInput = ({
  label,
  badge,
  value,
  onChangeText,
  placeholder,
  multiline = false,
  ...rest
}: {
  label: string;
  badge?: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  multiline?: boolean;
} & Omit<TextInputProps, 'value' | 'onChangeText' | 'placeholder' | 'multiline'>) => {
  const { colors, showToast } = useAppTheme();
  const [focused, setFocused] = useState(false);

  const handlePaste = async () => {
    const text = await Clipboard.getStringAsync();
    if (text) {
      triggerHaptic(6);
      onChangeText(text.trim());
      showToast('Pasted from clipboard');
    }
  };

  return (
    <View style={{ marginBottom: 9 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4, gap: 8 }}>
        <Text style={{ fontFamily: FONT.semibold, fontSize: 12, color: colors.textSecondary, flex: 1 }} numberOfLines={1}>
          {label}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          {badge ? (
            <View
              style={{
                paddingHorizontal: 7,
                paddingVertical: 2,
                borderRadius: 6,
                backgroundColor: colors.successSoft,
              }}
            >
              <Text style={{ fontSize: 10, fontFamily: MONO_FONT, fontWeight: '700', color: colors.success }}>
                {badge}
              </Text>
            </View>
          ) : null}
          {value ? (
            <Pressable
              onPress={() => {
                triggerHaptic(5);
                onChangeText('');
              }}
              hitSlop={6}
              style={{
                paddingHorizontal: 7,
                paddingVertical: 2,
                borderRadius: 6,
                backgroundColor: colors.surfaceAlt,
              }}
            >
              <Text style={{ fontSize: 10, fontWeight: '600', color: colors.textMuted }}>Clear</Text>
            </Pressable>
          ) : (
            <Pressable
              onPress={handlePaste}
              hitSlop={6}
              style={{
                paddingHorizontal: 7,
                paddingVertical: 2,
                borderRadius: 6,
                backgroundColor: colors.accentSoft,
              }}
            >
              <Text style={{ fontSize: 10, fontWeight: '600', color: colors.accent }}>Paste</Text>
            </Pressable>
          )}
        </View>
      </View>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        multiline={multiline}
        autoCapitalize="characters"
        autoCorrect={false}
        onFocus={(e) => {
          setFocused(true);
          rest.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          rest.onBlur?.(e);
        }}
        style={[
          {
            fontFamily: MONO_FONT,
            fontSize: 13,
            color: colors.text,
            backgroundColor: colors.surfaceAlt,
            borderColor: focused ? colors.accent : colors.border,
            borderWidth: focused ? 1.5 : 1,
            borderRadius: 10,
            paddingHorizontal: 11,
            paddingVertical: multiline ? 9 : 8,
            minHeight: multiline ? 72 : 40,
            textAlignVertical: multiline ? 'top' : 'center',
          },
        ]}
        {...rest}
      />
    </View>
  );
};

export const ActionButton = ({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  style?: object;
}) => {
  const { colors } = useAppTheme();
  const bg =
    variant === 'primary'
      ? colors.primaryBg
      : variant === 'danger'
        ? colors.danger
        : colors.surfaceAlt;
  const fg =
    variant === 'primary'
      ? colors.primaryText
      : variant === 'danger'
        ? '#FFFFFF'
        : colors.text;

  return (
    <View style={[{ borderRadius: 10, overflow: 'hidden' }, style]}>
      <Pressable
        onPress={() => {
          triggerHaptic(8);
          onPress();
        }}
        disabled={disabled}
        android_ripple={{ color: variant === 'secondary' ? colors.ripple : 'rgba(255,255,255,0.22)' }}
        style={({ pressed }) => ({
          backgroundColor: bg,
          borderColor: variant === 'secondary' ? colors.borderStrong : bg,
          borderWidth: 1,
          borderRadius: 10,
          minHeight: 40,
          paddingVertical: 9,
          paddingHorizontal: 14,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: disabled ? 0.45 : pressed ? 0.88 : 1,
          elevation: variant === 'primary' && !disabled ? 2 : 0,
        })}
      >
        <Text style={{ fontFamily: FONT.bold, color: fg, fontSize: 13, letterSpacing: 0.2 }}>{label}</Text>
      </Pressable>
    </View>
  );
};

export const PillTabs = <T extends string>({
  items,
  active,
  onChange,
}: {
  items: { id: T; label: string; logo?: ImageSourcePropType }[];
  active: T;
  onChange: (id: T) => void;
}) => {
  const { colors } = useAppTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
    >
      {items.map((item) => {
        const isActive = item.id === active;
        return (
          <View key={item.id} style={{ borderRadius: 999, overflow: 'hidden' }}>
            <Pressable
              onPress={() => {
                triggerHaptic(5);
                onChange(item.id);
              }}
              android_ripple={{ color: colors.ripple }}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 5,
                paddingHorizontal: item.logo ? 8 : 10,
                paddingVertical: 5,
                borderRadius: 999,
                borderWidth: 1,
                borderColor: isActive ? colors.primaryBg : colors.border,
                backgroundColor: isActive ? colors.primaryBg : colors.surface,
              }}
            >
              {item.logo ? (
                <View
                  style={{
                    width: 22,
                    height: 15,
                    borderRadius: 4,
                    backgroundColor: '#FFFFFF',
                    alignItems: 'center',
                    justifyContent: 'center',
                    paddingHorizontal: 2,
                  }}
                >
                  <Image source={item.logo} resizeMode="contain" style={{ width: 18, height: 11 }} />
                </View>
              ) : null}
              <Text
                style={{
                  fontFamily: FONT.semibold,
                  fontSize: 11.5,
                  color: isActive ? colors.primaryText : colors.textSecondary,
                }}
              >
                {item.label}
              </Text>
            </Pressable>
          </View>
        );
      })}
    </ScrollView>
  );
};

export const CopyResultBox = ({
  label,
  value,
  subtext,
  accent,
}: {
  label: string;
  value: string;
  subtext?: string;
  accent?: boolean;
}) => {
  const { colors, showToast } = useAppTheme();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await Clipboard.setStringAsync(value);
    triggerHaptic(10);
    setCopied(true);
    showToast(`Copied ${label}`, 'success');
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <View style={{ borderRadius: 11, overflow: 'hidden', marginTop: 4 }}>
      <Pressable
        onPress={handleCopy}
        android_ripple={{ color: accent ? 'rgba(52,211,153,0.16)' : colors.ripple }}
        style={{
          backgroundColor: accent ? colors.codeBg : colors.surface,
          borderColor: accent ? '#1E293B' : colors.border,
          borderWidth: 1,
          borderLeftWidth: 3.5,
          borderLeftColor: accent ? colors.codeText : colors.accent,
          borderRadius: 11,
          padding: 11,
        }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
          <Text
            style={{
              fontSize: 10.5,
              fontWeight: '700',
              textTransform: 'uppercase',
              letterSpacing: 0.9,
              color: accent ? '#94A3B8' : colors.textMuted,
              flex: 1,
            }}
          >
            {label}
          </Text>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 5,
              paddingHorizontal: 9,
              paddingVertical: 4,
              borderRadius: 999,
              backgroundColor: copied
                ? accent
                  ? '#064E3B'
                  : colors.successSoft
                : accent
                  ? '#1E293B'
                  : colors.surfaceAlt,
            }}
          >
            {copied ? (
              <CheckIcon size={12} color={accent ? '#34D399' : colors.success} />
            ) : (
              <CopyIcon size={12} color={accent ? '#CBD5E1' : colors.textSecondary} />
            )}
            <Text
              style={{
                fontSize: 11,
                fontWeight: '700',
                color: copied
                  ? accent
                    ? '#34D399'
                    : colors.success
                  : accent
                    ? '#E2E8F0'
                    : colors.textSecondary,
              }}
            >
              {copied ? 'Copied' : 'Copy'}
            </Text>
          </View>
        </View>
        <Text
          selectable
          style={{
            fontFamily: MONO_FONT,
            fontSize: 14.5,
            fontWeight: '700',
            color: accent ? colors.codeText : colors.text,
            lineHeight: 22,
            letterSpacing: 0.4,
          }}
        >
          {value}
        </Text>
        {subtext ? (
          <Text style={{ fontSize: 11.5, fontFamily: MONO_FONT, color: accent ? '#94A3B8' : colors.textMuted, marginTop: 6 }}>
            {subtext}
          </Text>
        ) : null}
      </Pressable>
    </View>
  );
};

export const ErrorBanner = ({ message }: { message: string }) => {
  const { colors } = useAppTheme();
  if (!message) return null;
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        backgroundColor: colors.dangerSoft,
        borderColor: colors.danger,
        borderWidth: 1,
        borderLeftWidth: 4,
        borderRadius: 12,
        padding: 12,
      }}
    >
      <View
        style={{
          width: 22,
          height: 22,
          borderRadius: 11,
          backgroundColor: colors.danger,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '800' }}>!</Text>
      </View>
      <Text style={{ color: colors.danger, fontSize: 12.5, fontWeight: '600', flex: 1, lineHeight: 18 }}>
        {message}
      </Text>
    </View>
  );
};

export const KeyValueRow = ({
  k,
  v,
  mono = true,
  highlight = false,
}: {
  k: string;
  v: string;
  mono?: boolean;
  highlight?: boolean;
}) => {
  const { colors, showToast } = useAppTheme();
  return (
    <Pressable
      onLongPress={async () => {
        await Clipboard.setStringAsync(v);
        triggerHaptic(8);
        showToast(`Copied ${k}`, 'success');
      }}
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 10,
        paddingVertical: 7,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: colors.border,
      }}
    >
      <Text style={{ fontFamily: FONT.medium, fontSize: 12, color: colors.textMuted, flexShrink: 0 }}>{k}</Text>
      <Text
        selectable
        style={{
          fontSize: 12,
          fontFamily: mono ? MONO_FONT : highlight ? FONT.bold : FONT.semibold,
          color: highlight ? colors.accent : colors.text,
          flex: 1,
          textAlign: 'right',
        }}
      >
        {v}
      </Text>
    </Pressable>
  );
};

export const SwitchRow = ({
  label,
  hint,
  value,
  onToggle,
}: {
  label: string;
  hint?: string;
  value: boolean;
  onToggle: () => void;
}) => {
  const { colors } = useAppTheme();
  return (
    <View style={{ borderRadius: 10, overflow: 'hidden' }}>
      <Pressable
        onPress={() => {
          triggerHaptic(6);
          onToggle();
        }}
        android_ripple={{ color: colors.ripple }}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          minHeight: 36,
          paddingVertical: 6,
          paddingHorizontal: 10,
          borderRadius: 10,
          borderWidth: 1,
          borderColor: value ? colors.accent : colors.border,
          backgroundColor: value ? colors.accentSoft : colors.surfaceAlt,
        }}
      >
        <View style={{ flex: 1, paddingRight: 10 }}>
          <Text style={{ fontFamily: FONT.semibold, fontSize: 12, color: colors.text }}>{label}</Text>
          {hint ? <Text style={{ fontFamily: FONT.medium, fontSize: 10, color: colors.textMuted, marginTop: 1 }}>{hint}</Text> : null}
        </View>
        <View
          style={{
            width: 34,
            height: 20,
            borderRadius: 10,
            backgroundColor: value ? colors.accent : colors.borderStrong,
            padding: 2,
            justifyContent: 'center',
            alignItems: value ? 'flex-end' : 'flex-start',
          }}
        >
          <View
            style={{
              width: 16,
              height: 16,
              borderRadius: 8,
              backgroundColor: '#FFFFFF',
              elevation: 1,
            }}
          />
        </View>
      </Pressable>
    </View>
  );
};

export type NativeNetworkId = 'visa' | 'mastercard' | 'amex' | 'discover' | 'jcb' | 'unionpay' | 'takapay';

export const NETWORK_LOGOS: Record<NativeNetworkId, ImageSourcePropType> = {
  visa: require('../../assets/brands/visa.png'),
  mastercard: require('../../assets/brands/mastercard.png'),
  amex: require('../../assets/brands/amex.png'),
  discover: require('../../assets/brands/discover.png'),
  jcb: require('../../assets/brands/jcb.png'),
  unionpay: require('../../assets/brands/unionpay.png'),
  takapay: require('../../assets/brands/takapay.png'),
};

const LIGHT_BACKING_NETWORKS = new Set<NativeNetworkId>(['visa', 'discover', 'takapay']);

const NETWORK_BG: Record<NativeNetworkId, { bg: string; sheen: string; badge: string; label: string }> = {
  visa: { bg: '#102152', sheen: 'rgba(56, 189, 248, 0.14)', badge: '#38BDF8', label: 'VISA' },
  mastercard: { bg: '#161922', sheen: 'rgba(239, 68, 68, 0.13)', badge: '#F87171', label: 'MASTERCARD' },
  amex: { bg: '#0E355C', sheen: 'rgba(125, 211, 252, 0.16)', badge: '#7DD3FC', label: 'AMEX' },
  discover: { bg: '#2F190D', sheen: 'rgba(251, 146, 60, 0.15)', badge: '#FB923C', label: 'DISCOVER' },
  jcb: { bg: '#1E1642', sheen: 'rgba(167, 139, 250, 0.16)', badge: '#C4B5FD', label: 'JCB' },
  unionpay: { bg: '#09343D', sheen: 'rgba(45, 212, 191, 0.15)', badge: '#2DD4BF', label: 'UNIONPAY' },
  takapay: { bg: '#073524', sheen: 'rgba(52, 211, 153, 0.16)', badge: '#FCA5A5', label: 'TAKAPAY' },
};

const ISO_CARD_RATIO = 85.6 / 53.98; // Exact ISO/IEC 7810 ID-1 ratio (1.5858:1)

export const NativePaymentCard = ({
  network,
  pan,
  holder,
  expiry,
  cvv,
  serviceCode,
  pvv,
  flipped,
  onFlip,
}: {
  network: NativeNetworkId;
  pan: string;
  holder: string;
  expiry: string;
  cvv: string;
  serviceCode?: string;
  pvv?: string;
  flipped: boolean;
  onFlip: () => void;
}) => {
  const { width: windowWidth } = useWindowDimensions();
  const [measuredWidth, setMeasuredWidth] = useState<number | null>(null);
  const theme = NETWORK_BG[network] || NETWORK_BG.visa;
  const digits = pan.replace(/\D/g, '');
  const formattedPan =
    network === 'amex' && digits.length === 15
      ? `${digits.slice(0, 4)} ${digits.slice(4, 10)} ${digits.slice(10, 15)}`
      : (digits || '••••••••••••••••').replace(/(.{4})/g, '$1 ').trim();

  // Full width on phones; cap cleanly on tablets/desktop so card never grows overly tall
  const isWideViewport = windowWidth > 520;
  const computedHeight = measuredWidth ? Math.round(measuredWidth / ISO_CARD_RATIO) : undefined;

  return (
    <View
      style={{
        width: '100%',
        maxWidth: isWideViewport ? 380 : undefined,
        alignSelf: 'center',
      }}
      onLayout={(e) => {
        const w = e.nativeEvent.layout.width;
        if (w > 0 && Math.abs(w - (measuredWidth ?? 0)) > 1) {
          setMeasuredWidth(w);
        }
      }}
    >
      <Pressable
        onPress={() => {
          triggerHaptic(8);
          onFlip();
        }}
        style={{
          width: '100%',
          height: computedHeight,
          aspectRatio: computedHeight ? undefined : ISO_CARD_RATIO,
          borderRadius: 14,
          backgroundColor: theme.bg,
          borderWidth: 1,
          borderColor: 'rgba(255,255,255,0.18)',
          overflow: 'hidden',
          justifyContent: 'space-between',
          padding: flipped ? 0 : 14,
          elevation: 5,
          shadowColor: '#000',
          shadowOpacity: 0.25,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: 4 },
        }}
      >
        {/* Decorative Ambient Glow */}
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: -42,
            right: -32,
            width: 145,
            height: 145,
            borderRadius: 72.5,
            backgroundColor: theme.sheen,
          }}
        />

        {!flipped ? (
          <>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View style={{ flexDirection: 'row', gap: 5, alignItems: 'center' }}>
                <View style={{ paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.14)' }}>
                  <Text style={{ fontFamily: MONO_FONT, fontSize: 8.5, fontWeight: '700', color: '#F1F5F9', letterSpacing: 0.6 }}>
                    TEST CARD
                  </Text>
                </View>
                {serviceCode ? (
                  <Text style={{ fontFamily: MONO_FONT, fontSize: 9, color: 'rgba(255,255,255,0.72)' }}>
                    SC {serviceCode}
                  </Text>
                ) : null}
              </View>
              {LIGHT_BACKING_NETWORKS.has(network) ? (
                <View
                  style={{
                    height: 24,
                    paddingHorizontal: 7,
                    borderRadius: 6,
                    backgroundColor: 'rgba(255,255,255,0.95)',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Image
                    source={NETWORK_LOGOS[network]}
                    resizeMode="contain"
                    style={{ width: 46, height: 15 }}
                  />
                </View>
              ) : (
                <Image
                  source={NETWORK_LOGOS[network]}
                  resizeMode="contain"
                  style={{ width: 42, height: 24 }}
                />
              )}
            </View>

            {/* Realistic EMV Chip + Contactless */}
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View
                  style={{
                    width: 36,
                    height: 26,
                    borderRadius: 5,
                    backgroundColor: '#E5B94C',
                    borderWidth: 1,
                    borderColor: 'rgba(255,255,255,0.5)',
                    overflow: 'hidden',
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <View style={{ position: 'absolute', left: 0, right: 0, height: 1, top: 8, backgroundColor: 'rgba(0,0,0,0.28)' }} />
                  <View style={{ position: 'absolute', left: 0, right: 0, height: 1, bottom: 8, backgroundColor: 'rgba(0,0,0,0.28)' }} />
                  <View style={{ position: 'absolute', top: 0, bottom: 0, width: 1, left: 11, backgroundColor: 'rgba(0,0,0,0.28)' }} />
                  <View style={{ position: 'absolute', top: 0, bottom: 0, width: 1, right: 11, backgroundColor: 'rgba(0,0,0,0.28)' }} />
                  <View style={{ width: 14, height: 9, borderWidth: 1, borderColor: 'rgba(0,0,0,0.35)', borderRadius: 2, backgroundColor: '#F3D27A' }} />
                </View>
                <ContactlessIcon size={18} color="rgba(255,255,255,0.72)" />
              </View>
              <View style={{ paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999, backgroundColor: 'rgba(16,185,129,0.16)' }}>
                <Text style={{ fontFamily: MONO_FONT, fontSize: 8.5, fontWeight: '700', color: '#6EE7B7' }}>
                  LUHN OK · Flip ↻
                </Text>
              </View>
            </View>

            {/* PAN & Footer */}
            <View>
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                style={{ fontFamily: MONO_FONT, fontSize: 16, fontWeight: '700', color: '#FFFFFF', letterSpacing: 1.8 }}
              >
                {formattedPan}
              </Text>
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  marginTop: 8,
                  paddingTop: 6,
                  borderTopWidth: StyleSheet.hairlineWidth,
                  borderTopColor: 'rgba(255,255,255,0.18)',
                }}
              >
                <View style={{ flex: 1, paddingRight: 8 }}>
                  <Text style={{ fontFamily: MONO_FONT, fontSize: 7, color: 'rgba(255,255,255,0.58)', letterSpacing: 0.7 }}>
                    CARD HOLDER
                  </Text>
                  <Text numberOfLines={1} style={{ fontSize: 11, fontWeight: '700', color: '#FFFFFF', marginTop: 1 }}>
                    {holder || 'TEST CARDHOLDER'}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end', marginRight: 12 }}>
                  <Text style={{ fontFamily: MONO_FONT, fontSize: 7, color: 'rgba(255,255,255,0.58)', letterSpacing: 0.7 }}>
                    VALID THRU
                  </Text>
                  <Text style={{ fontFamily: MONO_FONT, fontSize: 11, fontWeight: '700', color: '#FFFFFF', marginTop: 1 }}>
                    {expiry}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={{ fontFamily: MONO_FONT, fontSize: 7, color: 'rgba(255,255,255,0.58)', letterSpacing: 0.7 }}>
                    CVV
                  </Text>
                  <Text style={{ fontFamily: MONO_FONT, fontSize: 11, fontWeight: '700', color: '#FFFFFF', marginTop: 1 }}>
                    {cvv}
                  </Text>
                </View>
              </View>
            </View>
          </>
        ) : (
          <View style={{ flex: 1, paddingTop: 16, paddingBottom: 11 }}>
            {/* Magnetic Stripe — ISO/IEC 7811-2 Top Position (~5.54 mm from top edge) */}
            <View
              style={{
                height: 38,
                backgroundColor: '#050608',
                borderTopWidth: StyleSheet.hairlineWidth,
                borderBottomWidth: StyleSheet.hairlineWidth,
                borderColor: 'rgba(255,255,255,0.12)',
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingHorizontal: 14,
              }}
            >
              <Text style={{ fontFamily: MONO_FONT, fontSize: 7.5, color: '#64748B', letterSpacing: 0.9 }}>
                ISO 7813
              </Text>
              <Text style={{ fontFamily: MONO_FONT, fontSize: 7.5, color: '#94A3B8', letterSpacing: 1 }}>
                TRACK 1 · TRACK 2
              </Text>
            </View>

            {/* Signature Panel + CVV Box */}
            <View style={{ paddingHorizontal: 14, marginTop: 12 }}>
              <View style={{ flexDirection: 'row', backgroundColor: '#FFFFFF', borderRadius: 5, overflow: 'hidden' }}>
                <View style={{ flex: 1, paddingHorizontal: 9, paddingVertical: 6, backgroundColor: '#F1F5F9', justifyContent: 'center' }}>
                  <Text numberOfLines={1} style={{ fontSize: 10.5, fontStyle: 'italic', color: '#475569' }}>
                    {holder || 'Authorized Signature'}
                  </Text>
                </View>
                <View style={{ paddingHorizontal: 10, paddingVertical: 4, backgroundColor: '#E2E8F0', alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontFamily: MONO_FONT, fontSize: 7, color: '#64748B' }}>CVV</Text>
                  <Text style={{ fontFamily: MONO_FONT, fontSize: 11.5, fontWeight: '800', color: '#0F172A' }}>{cvv}</Text>
                </View>
              </View>
            </View>

            {/* Bottom Metadata & Flip Back */}
            <View
              style={{
                marginTop: 'auto',
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingHorizontal: 14,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={{ fontFamily: MONO_FONT, fontSize: 9, color: 'rgba(255,255,255,0.78)' }}>
                  {serviceCode ? `SC: ${serviceCode}` : ''} {pvv ? ` · PVV: ${pvv}` : ''}
                </Text>
                <Text style={{ fontFamily: MONO_FONT, fontSize: 8, color: 'rgba(255,255,255,0.48)' }}>
                  85.6 × 53.98 MM
                </Text>
              </View>
              <View style={{ paddingHorizontal: 7, paddingVertical: 2, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.12)' }}>
                <Text style={{ fontFamily: MONO_FONT, fontSize: 8.5, fontWeight: '700', color: '#E2E8F0' }}>
                  Front ↻
                </Text>
              </View>
            </View>
          </View>
        )}
      </Pressable>
    </View>
  );
};
