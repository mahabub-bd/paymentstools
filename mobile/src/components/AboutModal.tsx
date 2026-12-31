import * as Clipboard from 'expo-clipboard';
import React, { useState } from 'react';
import { Image, Linking, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import appConfig from '../../app.json';
import appLogo from '../../assets/logo-mark.png';
import { FONT } from '../fonts';
import { triggerHaptic, useAppTheme } from '../theme';
import { CloseIcon, CopyIcon } from './AppIcons';
import { GITHUB_SPONSORS_URL, SupportModal } from './SupportModal';
import { MONO_FONT } from './UiPrimitives';

interface AboutModalProps {
  visible: boolean;
  onClose: () => void;
  toolCount: number;
}

export const APP_VERSION = appConfig.expo.version || '1.0.0';
export const APP_AUTHOR = 'Mahabub Hossain';
export const APP_EMAIL = 'contact@mahabub.bd';
export const APP_URL = 'https://paybench.dev';
export { GITHUB_SPONSORS_URL };

export const AboutModal = ({ visible, onClose, toolCount }: AboutModalProps) => {
  const { colors, isDark, showToast } = useAppTheme();
  const [supportOpen, setSupportOpen] = useState(false);

  const handleCopyEmail = async () => {
    await Clipboard.setStringAsync(APP_EMAIL);
    triggerHaptic(8);
    showToast(`Copied ${APP_EMAIL}`, 'success');
  };

  const handleEmailPress = () => {
    triggerHaptic(6);
    Linking.openURL(`mailto:${APP_EMAIL}`).catch(() => {
      handleCopyEmail();
    });
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View
        style={{
          flex: 1,
          backgroundColor: colors.overlay,
          alignItems: 'center',
          justifyContent: 'center',
          padding: 18,
        }}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />

        <View
          style={{
            width: '100%',
            maxWidth: 360,
            borderRadius: 18,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            overflow: 'hidden',
            elevation: 12,
            shadowColor: '#0B1220',
            shadowOpacity: isDark ? 0.45 : 0.16,
            shadowRadius: 20,
            shadowOffset: { width: 0, height: 8 },
          }}
        >
          {/* Soft Pastel Header */}
          <View
            style={{
              backgroundColor: isDark ? '#162238' : '#F4F8FF',
              borderBottomWidth: StyleSheet.hairlineWidth,
              borderBottomColor: colors.border,
              padding: 14,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
              <View
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 11,
                  overflow: 'hidden',
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <Image source={appLogo} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
              </View>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={{ fontFamily: FONT.bold, fontSize: 16, color: colors.text }}>
                    Payment Workbench
                  </Text>
                  <View
                    style={{
                      paddingHorizontal: 7,
                      paddingVertical: 2,
                      borderRadius: 999,
                      backgroundColor: colors.accentSoft,
                    }}
                  >
                    <Text style={{ fontFamily: MONO_FONT, fontSize: 10, fontWeight: '700', color: colors.accent }}>
                      v{APP_VERSION}
                    </Text>
                  </View>
                </View>
                <Text style={{ fontFamily: FONT.medium, fontSize: 11, color: colors.textMuted, marginTop: 1 }}>
                  ISO 8583 · EMV · HSM · PIN Suite
                </Text>
              </View>
            </View>

            <Pressable
              onPress={onClose}
              hitSlop={10}
              style={{
                width: 30,
                height: 30,
                borderRadius: 15,
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
                alignItems: 'center',
                justifyContent: 'center',
              }}
              accessibilityLabel="Close About dialog"
            >
              <CloseIcon size={13} color={colors.textMuted} />
            </Pressable>
          </View>

          {/* Body Details */}
          <View style={{ padding: 14, gap: 10 }}>
            <Text style={{ fontFamily: FONT.medium, fontSize: 12, color: colors.textSecondary, lineHeight: 18 }}>
              Offline payment engineering workbench with {toolCount} client-side calculators, decoders, and reference
              utilities for card industry developers and testers.
            </Text>

            <View
              style={{
                borderRadius: 12,
                backgroundColor: isDark ? '#141B2B' : '#F8FAFD',
                borderWidth: 1,
                borderColor: colors.border,
                paddingHorizontal: 12,
                paddingVertical: 4,
              }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingVertical: 8,
                  borderBottomWidth: StyleSheet.hairlineWidth,
                  borderBottomColor: colors.border,
                }}
              >
                <Text style={{ fontFamily: FONT.medium, fontSize: 12, color: colors.textMuted }}>Version</Text>
                <Text style={{ fontFamily: MONO_FONT, fontSize: 12, fontWeight: '700', color: colors.text }}>
                  {APP_VERSION}
                </Text>
              </View>

              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingVertical: 8,
                  borderBottomWidth: StyleSheet.hairlineWidth,
                  borderBottomColor: colors.border,
                }}
              >
                <Text style={{ fontFamily: FONT.medium, fontSize: 12, color: colors.textMuted }}>Website</Text>
                <Pressable
                  onPress={() => {
                    triggerHaptic(6);
                    Linking.openURL(APP_URL).catch(() => {});
                  }}
                  hitSlop={6}
                >
                  <Text style={{ fontFamily: MONO_FONT, fontSize: 12, fontWeight: '700', color: colors.accent }}>
                    paybench.dev
                  </Text>
                </Pressable>
              </View>

              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingVertical: 8,
                  borderBottomWidth: StyleSheet.hairlineWidth,
                  borderBottomColor: colors.border,
                }}
              >
                <Text style={{ fontFamily: FONT.medium, fontSize: 12, color: colors.textMuted }}>Author</Text>
                <Text style={{ fontFamily: FONT.bold, fontSize: 12.5, color: colors.text }}>{APP_AUTHOR}</Text>
              </View>

              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingVertical: 8,
                  gap: 8,
                }}
              >
                <Text style={{ fontFamily: FONT.medium, fontSize: 12, color: colors.textMuted }}>Email</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Pressable onPress={handleEmailPress} hitSlop={6}>
                    <Text style={{ fontFamily: FONT.semibold, fontSize: 12, color: colors.accent }}>
                      {APP_EMAIL}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={handleCopyEmail}
                    hitSlop={6}
                    style={{
                      paddingHorizontal: 6,
                      paddingVertical: 3,
                      borderRadius: 6,
                      backgroundColor: colors.accentSoft,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 3,
                    }}
                    accessibilityLabel="Copy email"
                  >
                    <CopyIcon size={11} color={colors.accent} />
                  </Pressable>
                </View>
              </View>
            </View>

            {/* Open-Source Support */}
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable
                onPress={() => {
                  triggerHaptic(8);
                  Linking.openURL(GITHUB_SPONSORS_URL).catch(() => {});
                }}
                style={{
                  flex: 1,
                  borderRadius: 10,
                  backgroundColor: isDark ? '#F8FAFC' : '#0F172A',
                  paddingVertical: 9,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={{ fontFamily: FONT.bold, fontSize: 12, color: isDark ? '#0F172A' : '#FFFFFF' }}>
                  ♥ GitHub Sponsors
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  triggerHaptic(8);
                  setSupportOpen(true);
                }}
                style={{
                  flex: 1,
                  borderRadius: 10,
                  backgroundColor: colors.successSoft,
                  borderWidth: 1,
                  borderColor: colors.success,
                  paddingVertical: 9,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={{ fontFamily: FONT.bold, fontSize: 12, color: colors.success }}>
                  BanglaQR (BD)
                </Text>
              </Pressable>
            </View>

            <Pressable
              onPress={onClose}
              style={{
                borderRadius: 10,
                backgroundColor: colors.primaryBg,
                paddingVertical: 9,
                alignItems: 'center',
                justifyContent: 'center',
                marginTop: 2,
              }}
            >
              <Text style={{ fontFamily: FONT.bold, fontSize: 12.5, color: '#FFFFFF' }}>Close</Text>
            </Pressable>
          </View>
        </View>
      </View>

      <SupportModal visible={supportOpen} onClose={() => setSupportOpen(false)} initialTab="bangladesh" />
    </Modal>
  );
};
