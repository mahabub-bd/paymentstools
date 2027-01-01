import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { MenuItem } from '../../../src/data/menuItems';
import { TOOL_CATEGORIES } from '../../../src/data/categories';
import { FONT } from '../fonts';
import { getCategoryTint, triggerHaptic, useAppTheme } from '../theme';
import { APP_VERSION } from './AboutModal';
import { CloseIcon, InfoIcon, SearchIcon } from './AppIcons';
import { SupportModal } from './SupportModal';
import { MONO_FONT } from './UiPrimitives';

interface DrawerMenuProps {
  visible: boolean;
  onClose: () => void;
  activeToolId: string | null;
  menuItems: MenuItem[];
  favorites: string[];
  recentTools: string[];
  onGoHome: () => void;
  onSelectTool: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onClearRecent: () => void;
  onOpenAbout: () => void;
  onOpenFeedback: () => void;
}

const DRAWER_WIDTH = Math.min(324, Math.round(Dimensions.get('window').width * 0.84));

export const DrawerMenu = ({
  visible,
  onClose,
  activeToolId,
  menuItems,
  favorites,
  recentTools,
  onGoHome,
  onSelectTool,
  onToggleFavorite,
  onClearRecent,
  onOpenAbout,
  onOpenFeedback,
}: DrawerMenuProps) => {
  const { colors, isDark, setThemeMode } = useAppTheme();
  const [filter, setFilter] = useState('');
  const [supportOpen, setSupportOpen] = useState(false);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const slideAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      slideAnim.setValue(0);
      Animated.timing(slideAnim, {
        toValue: 1,
        duration: 210,
        useNativeDriver: Platform.OS !== 'web',
      }).start();
    }
  }, [visible, slideAnim]);

  const itemMap = useMemo(() => new Map(menuItems.map((i) => [i.id, i])), [menuItems]);

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return menuItems;
    return menuItems.filter(
      (i) =>
        i.label.toLowerCase().includes(q) ||
        i.description.toLowerCase().includes(q) ||
        (i.group && i.group.toLowerCase().includes(q))
    );
  }, [filter, menuItems]);

  const pinnedItems = useMemo(
    () => favorites.map((id) => itemMap.get(id)).filter((i): i is MenuItem => Boolean(i)),
    [favorites, itemMap]
  );

  const recentItems = useMemo(
    () =>
      recentTools
        .filter((id) => !favorites.includes(id))
        .slice(0, 4)
        .map((id) => itemMap.get(id))
        .filter((i): i is MenuItem => Boolean(i)),
    [recentTools, favorites, itemMap]
  );

  const toggleCat = (catId: string) => {
    triggerHaptic(5);
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(catId)) next.delete(catId);
      else next.add(catId);
      return next;
    });
  };

  const renderRow = (item: MenuItem, prefix: string) => {
    const active = activeToolId === item.id;
    const isPinned = favorites.includes(item.id);
    const tint = getCategoryTint(TOOL_CATEGORIES[item.category].color, isDark);
    return (
      <View key={`${prefix}-${item.id}`} style={{ borderRadius: 10, overflow: 'hidden', marginBottom: 2 }}>
        <Pressable
          onPress={() => {
            triggerHaptic(6);
            onSelectTool(item.id);
            onClose();
          }}
          android_ripple={{ color: colors.ripple }}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 10,
            paddingVertical: 9,
            borderRadius: 10,
            backgroundColor: active ? tint.bg : 'transparent',
            borderLeftWidth: active ? 3 : 0,
            borderLeftColor: tint.dot,
            gap: 9,
          }}
        >
          <Text style={{ fontSize: 14 }}>{item.icon}</Text>
          <Text
            numberOfLines={1}
            style={{
              flex: 1,
              fontSize: 13.5,
              fontWeight: active ? '700' : '500',
              color: active ? colors.text : colors.textSecondary,
            }}
          >
            {item.label}
          </Text>
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              triggerHaptic(6);
              onToggleFavorite(item.id);
            }}
            hitSlop={10}
          >
            <Text style={{ fontSize: 15, color: isPinned ? '#F59E0B' : colors.borderStrong }}>
              {isPinned ? '★' : '☆'}
            </Text>
          </Pressable>
        </Pressable>
      </View>
    );
  };

  return (
    <Modal visible={visible} animationType="none" transparent onRequestClose={onClose}>
      <View style={{ flex: 1, flexDirection: 'row' }}>
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: colors.overlay,
              opacity: slideAnim,
            },
          ]}
        >
          <Pressable style={{ flex: 1 }} onPress={onClose} />
        </Animated.View>

        <Animated.View
          style={{
            width: DRAWER_WIDTH,
            height: '100%',
            transform: [
              {
                translateX: slideAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-DRAWER_WIDTH, 0],
                }),
              },
            ],
          }}
        >
          <SafeAreaView
            style={{
              flex: 1,
              backgroundColor: colors.surface,
              borderRightWidth: 1,
              borderRightColor: colors.border,
              elevation: 16,
            }}
          >
            {/* Drawer Header */}
            <View
              style={{
                paddingHorizontal: 14,
                paddingVertical: 14,
                borderBottomWidth: StyleSheet.hairlineWidth,
                borderBottomColor: colors.border,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Pressable
                  onPress={() => {
                    triggerHaptic(6);
                    onGoHome();
                    onClose();
                  }}
                >
                  <Text style={{ fontSize: 17, fontWeight: '800', color: colors.text }}>Payment Workbench</Text>
                  <Text style={{ fontFamily: MONO_FONT, fontSize: 10.5, color: colors.textMuted, marginTop: 1 }}>
                    paybench.dev · {menuItems.length} utilities
                  </Text>
                </Pressable>
                <Pressable
                  onPress={onClose}
                  android_ripple={{ color: colors.ripple, borderless: true }}
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 10,
                    backgroundColor: colors.surfaceAlt,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <CloseIcon size={14} color={colors.textSecondary} />
                </Pressable>
              </View>

              <View
                style={{
                  marginTop: 12,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                  height: 40,
                  borderRadius: 10,
                  borderWidth: 1,
                  borderColor: colors.border,
                  backgroundColor: colors.surfaceAlt,
                  paddingHorizontal: 10,
                }}
              >
                <SearchIcon size={14} color={colors.textMuted} />
                <TextInput
                  value={filter}
                  onChangeText={setFilter}
                  placeholder="Filter tools..."
                  placeholderTextColor={colors.textMuted}
                  style={{ flex: 1, fontSize: 13, color: colors.text, paddingVertical: 2 }}
                />
                {filter ? (
                  <Pressable onPress={() => setFilter('')} hitSlop={8}>
                    <CloseIcon size={12} color={colors.textMuted} />
                  </Pressable>
                ) : null}
              </View>
            </View>

            {/* Menu Body */}
            <ScrollView
              style={{ flex: 1 }}
              contentContainerStyle={{ padding: 10, paddingBottom: 24 }}
              showsVerticalScrollIndicator={false}
            >
              {!filter.trim() && pinnedItems.length > 0 && (
                <View style={{ marginBottom: 12 }}>
                  <Text style={{ fontSize: 10.5, fontWeight: '700', color: colors.textMuted, paddingHorizontal: 8, marginBottom: 5 }}>
                    ★ PINNED ({pinnedItems.length})
                  </Text>
                  {pinnedItems.map((i) => renderRow(i, 'pin'))}
                </View>
              )}

              {!filter.trim() && recentItems.length > 0 && (
                <View style={{ marginBottom: 12 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 8, marginBottom: 5 }}>
                    <Text style={{ fontSize: 10.5, fontWeight: '700', color: colors.textMuted }}>RECENT</Text>
                    <Pressable onPress={onClearRecent}>
                      <Text style={{ fontSize: 10.5, fontWeight: '600', color: colors.accent }}>Clear</Text>
                    </Pressable>
                  </View>
                  {recentItems.map((i) => renderRow(i, 'rec'))}
                </View>
              )}

              {Object.entries(TOOL_CATEGORIES).map(([catId, cat]) => {
                const items = filtered.filter((i) => i.category === catId);
                if (items.length === 0) return null;
                const isCollapsed = !filter.trim() && collapsed.has(catId);
                const tint = getCategoryTint(cat.color, isDark);
                return (
                  <View key={catId} style={{ marginBottom: 10 }}>
                    <Pressable
                      onPress={() => toggleCat(catId)}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        paddingHorizontal: 8,
                        paddingVertical: 7,
                        gap: 8,
                      }}
                    >
                      <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: tint.dot }} />
                      <Text
                        style={{
                          flex: 1,
                          fontSize: 11,
                          fontWeight: '800',
                          textTransform: 'uppercase',
                          letterSpacing: 0.7,
                          color: colors.textMuted,
                        }}
                      >
                        {cat.label}
                      </Text>
                      <Text style={{ fontFamily: MONO_FONT, fontSize: 10.5, color: colors.textMuted }}>
                        {items.length} {isCollapsed ? '▸' : '▾'}
                      </Text>
                    </Pressable>
                    {!isCollapsed && items.map((i) => renderRow(i, 'cat'))}
                  </View>
                );
              })}
            </ScrollView>

            {/* Footer: About App + Segmented Theme Switcher */}
            <View
              style={{
                padding: 12,
                borderTopWidth: StyleSheet.hairlineWidth,
                borderTopColor: colors.border,
                gap: 8,
              }}
            >
              <Pressable
                onPress={() => {
                  triggerHaptic(8);
                  setSupportOpen(true);
                }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 7,
                  paddingHorizontal: 10,
                  paddingVertical: 8,
                  borderRadius: 10,
                  backgroundColor: colors.successSoft,
                  borderWidth: 1,
                  borderColor: colors.success,
                }}
              >
                <Text style={{ fontSize: 12, color: colors.success }}>♥</Text>
                <Text style={{ fontFamily: FONT.bold, fontSize: 12, color: colors.success }}>
                  Sponsor · BanglaQR (BD)
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  triggerHaptic(6);
                  onClose();
                  onOpenFeedback();
                }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  paddingHorizontal: 10,
                  paddingVertical: 8,
                  borderRadius: 10,
                  backgroundColor: colors.accentSoft,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <Text style={{ fontFamily: FONT.bold, fontSize: 12, color: colors.accent }}>
                  Bug Report · Feedback · Subscribe
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  triggerHaptic(6);
                  onClose();
                  onOpenAbout();
                }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingHorizontal: 10,
                  paddingVertical: 8,
                  borderRadius: 10,
                  backgroundColor: colors.surfaceAlt,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <InfoIcon size={15} color={colors.accent} />
                  <Text style={{ fontFamily: FONT.bold, fontSize: 12, color: colors.text }}>
                    About Payment Workbench
                  </Text>
                </View>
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
              </Pressable>

              <View
                style={{
                  flexDirection: 'row',
                  backgroundColor: colors.surfaceAlt,
                  borderRadius: 8,
                  padding: 2,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <Pressable
                  onPress={() => setThemeMode('light')}
                  style={{
                    flex: 1,
                    paddingVertical: 5,
                    borderRadius: 6,
                    alignItems: 'center',
                    backgroundColor: !isDark ? colors.surface : 'transparent',
                    elevation: !isDark ? 1 : 0,
                  }}
                >
                  <Text style={{ fontFamily: FONT.bold, fontSize: 11, color: !isDark ? colors.text : colors.textMuted }}>
                    Light
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setThemeMode('dark')}
                  style={{
                    flex: 1,
                    paddingVertical: 5,
                    borderRadius: 6,
                    alignItems: 'center',
                    backgroundColor: isDark ? colors.surface : 'transparent',
                  }}
                >
                  <Text style={{ fontFamily: FONT.bold, fontSize: 11, color: isDark ? colors.text : colors.textMuted }}>
                    Dark
                  </Text>
                </Pressable>
              </View>
            </View>
          </SafeAreaView>
        </Animated.View>
      </View>
      <SupportModal visible={supportOpen} onClose={() => setSupportOpen(false)} initialTab="bangladesh" />
    </Modal>
  );
};
