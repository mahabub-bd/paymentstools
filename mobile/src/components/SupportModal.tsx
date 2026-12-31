import React, { useState } from 'react';
import { Image, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import banglaQrImage from '../../assets/bangla-qr-support.jpg';
import { FONT } from '../fonts';
import { triggerHaptic, useAppTheme } from '../theme';
import { CloseIcon } from './AppIcons';
import { MONO_FONT } from './UiPrimitives';

export const GITHUB_SPONSORS_URL = 'https://github.com/sponsors/mahabub-bd';

interface SupportModalProps {
  visible: boolean;
  onClose: () => void;
  initialTab?: 'global' | 'bangladesh';
}

export const SupportModal = ({ visible, onClose, initialTab = 'bangladesh' }: SupportModalProps) => {
  const { colors, isDark } = useAppTheme();
  const [tab, setTab] = useState<'global' | 'bangladesh'>(initialTab);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View
        style={{
          flex: 1,
          backgroundColor: colors.overlay,
          alignItems: 'center',
          justifyContent: 'center',
          padding: 16,
        }}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />

        <View
          style={{
            width: '100%',
            maxWidth: 360,
            maxHeight: '85%',
            borderRadius: 18,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            overflow: 'hidden',
            elevation: 14,
          }}
        >
          {/* Header */}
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
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: FONT.bold, fontSize: 15.5, color: colors.text }}>
                Support Payment Workbench
              </Text>
              <Text style={{ fontFamily: FONT.medium, fontSize: 11, color: colors.textMuted, marginTop: 1 }}>
                Open-source · Supports paybench.dev maintenance
              </Text>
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
              accessibilityLabel="Close Support dialog"
            >
              <CloseIcon size={13} color={colors.textMuted} />
            </Pressable>
          </View>

          {/* Segmented Tabs */}
          <View style={{ paddingHorizontal: 14, paddingTop: 12 }}>
            <View
              style={{
                flexDirection: 'row',
                backgroundColor: colors.surfaceAlt,
                borderRadius: 10,
                padding: 3,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <Pressable
                onPress={() => {
                  triggerHaptic(5);
                  setTab('bangladesh');
                }}
                style={{
                  flex: 1,
                  paddingVertical: 7,
                  borderRadius: 8,
                  alignItems: 'center',
                  backgroundColor: tab === 'bangladesh' ? colors.surface : 'transparent',
                }}
              >
                <Text
                  style={{
                    fontFamily: FONT.bold,
                    fontSize: 12,
                    color: tab === 'bangladesh' ? colors.text : colors.textMuted,
                  }}
                >
                  BanglaQR (BD)
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  triggerHaptic(5);
                  setTab('global');
                }}
                style={{
                  flex: 1,
                  paddingVertical: 7,
                  borderRadius: 8,
                  alignItems: 'center',
                  backgroundColor: tab === 'global' ? colors.surface : 'transparent',
                }}
              >
                <Text
                  style={{
                    fontFamily: FONT.bold,
                    fontSize: 12,
                    color: tab === 'global' ? colors.text : colors.textMuted,
                  }}
                >
                  GitHub Sponsors
                </Text>
              </Pressable>
            </View>
          </View>

          <ScrollView contentContainerStyle={{ padding: 16, gap: 12, alignItems: 'center' }} showsVerticalScrollIndicator={false}>
            {tab === 'bangladesh' ? (
              <>
                <View
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 3,
                    borderRadius: 999,
                    backgroundColor: colors.successSoft,
                  }}
                >
                  <Text style={{ fontFamily: MONO_FONT, fontSize: 10.5, fontWeight: '700', color: colors.success }}>
                    BANGLA QR
                  </Text>
                </View>

                <View
                  style={{
                    borderRadius: 16,
                    borderWidth: 1,
                    borderColor: colors.border,
                    backgroundColor: '#FFFFFF',
                    padding: 10,
                  }}
                >
                  <Image
                    source={banglaQrImage}
                    style={{ width: 224, height: 224, borderRadius: 8 }}
                    resizeMode="contain"
                  />
                </View>

                <Text
                  style={{
                    fontFamily: FONT.medium,
                    fontSize: 12,
                    color: colors.textMuted,
                    textAlign: 'center',
                    lineHeight: 18,
                  }}
                >
                  Scan using any BanglaQR-supported bank or MFS app in Bangladesh.
                </Text>
              </>
            ) : (
              <View style={{ width: '100%', gap: 12 }}>
                <View
                  style={{
                    borderRadius: 14,
                    borderWidth: 1,
                    borderColor: colors.border,
                    backgroundColor: colors.surfaceAlt,
                    padding: 14,
                    gap: 8,
                  }}
                >
                  <Text style={{ fontFamily: FONT.bold, fontSize: 14, color: colors.text }}>
                    ♥ Sponsor on GitHub
                  </Text>
                  <Text style={{ fontFamily: FONT.medium, fontSize: 12, color: colors.textSecondary, lineHeight: 18 }}>
                    Support one-time or monthly with any international card via GitHub Sponsors (0% fee for open-source
                    developers).
                  </Text>
                  <Pressable
                    onPress={() => {
                      triggerHaptic(8);
                      Linking.openURL(GITHUB_SPONSORS_URL).catch(() => {});
                    }}
                    style={{
                      marginTop: 4,
                      borderRadius: 10,
                      backgroundColor: colors.primaryBg,
                      paddingVertical: 11,
                      alignItems: 'center',
                    }}
                  >
                    <Text style={{ fontFamily: FONT.bold, fontSize: 12.5, color: '#FFFFFF' }}>
                      Open github.com/sponsors/mahabub-bd
                    </Text>
                  </Pressable>
                </View>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};
