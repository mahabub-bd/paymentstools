import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { MenuItem } from '../../../src/data/menuItems';
import { TOOL_CATEGORIES } from '../../../src/data/categories';
import { getCategoryTint, triggerHaptic, useAppTheme } from '../theme';
import { ChevronRightIcon, CloseIcon, SearchIcon } from './AppIcons';

const QUICK_TAGS = ['ISO 8583', 'PVV', 'DUKPT', 'TLV', 'TR-31', 'CVV', 'HSM', 'QR'];

interface SearchModalProps {
  visible: boolean;
  onClose: () => void;
  menuItems: MenuItem[];
  favorites: string[];
  recentTools: string[];
  onSelectTool: (id: string) => void;
  onToggleFavorite: (id: string) => void;
}

export const SearchModal = ({
  visible,
  onClose,
  menuItems,
  favorites,
  recentTools,
  onSelectTool,
  onToggleFavorite,
}: SearchModalProps) => {
  const { colors, isDark } = useAppTheme();
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      const pinned = menuItems.filter((i) => favorites.includes(i.id));
      const recent = recentTools
        .filter((id) => !favorites.includes(id))
        .map((id) => menuItems.find((i) => i.id === id))
        .filter((i): i is MenuItem => Boolean(i));
      const rest = menuItems.filter(
        (i) => !favorites.includes(i.id) && !recentTools.includes(i.id)
      );
      return [...pinned, ...recent, ...rest];
    }
    return menuItems.filter((item) => {
      const catLabel = TOOL_CATEGORIES[item.category].label.toLowerCase();
      return (
        item.label.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q) ||
        catLabel.includes(q) ||
        (item.group && item.group.toLowerCase().includes(q))
      );
    });
  }, [query, menuItems, favorites, recentTools]);

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <Pressable
        onPress={onClose}
        style={{
          flex: 1,
          backgroundColor: colors.overlay,
          paddingTop: 48,
          paddingHorizontal: 14,
          paddingBottom: 24,
        }}
      >
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={{
            flex: 1,
            maxHeight: '85%',
            backgroundColor: colors.surface,
            borderRadius: 18,
            borderWidth: 1,
            borderColor: colors.border,
            overflow: 'hidden',
            elevation: 14,
          }}
        >
          {/* Search Input Header */}
          <View
            style={{
              padding: 12,
              gap: 10,
              borderBottomWidth: StyleSheet.hairlineWidth,
              borderBottomColor: colors.border,
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
                backgroundColor: colors.surfaceAlt,
                borderRadius: 12,
                paddingHorizontal: 12,
                height: 44,
                borderWidth: 1,
                borderColor: colors.accent,
              }}
            >
              <SearchIcon size={16} color={colors.accent} />
              <TextInput
                autoFocus
                value={query}
                onChangeText={setQuery}
                placeholder="Jump to any of 46 tools..."
                placeholderTextColor={colors.textMuted}
                autoCapitalize="none"
                autoCorrect={false}
                style={{ flex: 1, fontSize: 14, color: colors.text, paddingVertical: 2 }}
              />
              {query ? (
                <Pressable onPress={() => setQuery('')} hitSlop={8}>
                  <CloseIcon size={13} color={colors.textMuted} />
                </Pressable>
              ) : null}
              <Pressable
                onPress={onClose}
                style={{
                  paddingHorizontal: 9,
                  paddingVertical: 4,
                  borderRadius: 8,
                  backgroundColor: colors.surface,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <Text style={{ fontSize: 11, fontWeight: '700', color: colors.textSecondary }}>Esc</Text>
              </Pressable>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
              {QUICK_TAGS.map((tag) => {
                const active = query.trim().toLowerCase() === tag.toLowerCase();
                return (
                  <Pressable
                    key={tag}
                    onPress={() => {
                      triggerHaptic(5);
                      setQuery(active ? '' : tag);
                    }}
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 4,
                      borderRadius: 999,
                      backgroundColor: active ? colors.primaryBg : colors.surfaceAlt,
                      borderWidth: 1,
                      borderColor: active ? colors.primaryBg : colors.border,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: '600',
                        color: active ? colors.primaryText : colors.textSecondary,
                      }}
                    >
                      {tag}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          <FlatList
            data={results}
            keyExtractor={(item) => item.id}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: 10 }}
            ListEmptyComponent={
              <View style={{ paddingVertical: 36, alignItems: 'center' }}>
                <Text style={{ fontSize: 13.5, fontWeight: '600', color: colors.textMuted }}>
                  No matching tools found
                </Text>
              </View>
            }
            renderItem={({ item }) => {
              const cat = TOOL_CATEGORIES[item.category];
              const tint = getCategoryTint(cat.color, isDark);
              const isPinned = favorites.includes(item.id);
              return (
                <View style={{ borderRadius: 12, overflow: 'hidden', marginBottom: 2 }}>
                  <Pressable
                    onPress={() => {
                      triggerHaptic(6);
                      onSelectTool(item.id);
                      setQuery('');
                      onClose();
                    }}
                    android_ripple={{ color: colors.ripple }}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 11,
                      paddingHorizontal: 10,
                      paddingVertical: 10,
                    }}
                  >
                    <View
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 9,
                        backgroundColor: tint.bg,
                        borderWidth: 1,
                        borderColor: tint.border,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Text style={{ fontSize: 16 }}>{item.icon}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text numberOfLines={1} style={{ fontSize: 14, fontWeight: '700', color: colors.text, flexShrink: 1 }}>
                          {item.label}
                        </Text>
                        <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: tint.dot }} />
                        <Text style={{ fontSize: 10.5, color: colors.textMuted }}>{cat.label.split(' ')[0]}</Text>
                      </View>
                      <Text numberOfLines={1} style={{ fontSize: 11.5, color: colors.textMuted, marginTop: 1 }}>
                        {item.description}
                      </Text>
                    </View>
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        triggerHaptic(6);
                        onToggleFavorite(item.id);
                      }}
                      hitSlop={10}
                      style={{ padding: 4 }}
                    >
                      <Text style={{ fontSize: 16, color: isPinned ? '#F59E0B' : colors.borderStrong }}>
                        {isPinned ? '★' : '☆'}
                      </Text>
                    </Pressable>
                    <ChevronRightIcon size={14} color={colors.textMuted} />
                  </Pressable>
                </View>
              );
            }}
          />
        </Pressable>
      </Pressable>
    </Modal>
  );
};
