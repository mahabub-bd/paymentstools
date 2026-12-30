import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { TOOL_CATEGORIES } from '../../../src/data/categories';
import type { MenuItem } from '../../../src/data/menuItems';
import {
  ChevronRightIcon,
  CloseIcon,
  GridIcon,
  ListIcon,
  MenuIcon,
  SearchIcon,
  ThemeIcon,
} from '../components/AppIcons';
import { MONO_FONT } from '../components/UiPrimitives';
import { getCategoryTint, triggerHaptic, useAppTheme } from '../theme';

export type MainTabId = 'home' | 'tools' | 'pinned' | 'search';
export type ToolsCategoryFilter = 'all' | keyof typeof TOOL_CATEGORIES;

const FEATURED_TOOL_IDS = ['parser', 'visapvv', 'keyceremony', 'tlv', 'cardgen', 'emvqr'];

const QUICK_SEARCH_TAGS = [
  'ISO 8583',
  'PVV',
  'DUKPT',
  'TLV',
  'TR-31',
  'CVV',
  'HSM',
  'QR',
  'PIN',
  'Track',
];

const CATEGORY_ICONS: Record<string, string> = {
  iso8583: '📡',
  emv: '💳',
  pin: '🔐',
  crypto: '🔑',
  utilities: '⚙️',
  reference: '📚',
};

interface HomeScreenProps {
  activeTab: MainTabId;
  toolsCategory: ToolsCategoryFilter;
  onChangeTab: (tab: MainTabId) => void;
  onChangeToolsCategory: (cat: ToolsCategoryFilter) => void;
  menuItems: MenuItem[];
  favorites: string[];
  recentTools: string[];
  onSelectTool: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onClearRecent: () => void;
  onOpenDrawer: () => void;
}

/** Pairs items into 2-column rows so flex columns always align evenly on every screen width */
function toPairs<T>(arr: T[]): [T, T | null][] {
  const out: [T, T | null][] = [];
  for (let i = 0; i < arr.length; i += 2) {
    out.push([arr[i], arr[i + 1] ?? null]);
  }
  return out;
}

export const HomeScreen = ({
  activeTab,
  toolsCategory,
  onChangeTab,
  onChangeToolsCategory,
  menuItems,
  favorites,
  recentTools,
  onSelectTool,
  onToggleFavorite,
  onClearRecent,
  onOpenDrawer,
}: HomeScreenProps) => {
  const { colors, isDark, toggleTheme, showToast } = useAppTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [toolsLayout, setToolsLayout] = useState<'list' | 'grid'>('list');

  const itemMap = useMemo(() => new Map(menuItems.map((i) => [i.id, i])), [menuItems]);

  const featuredItems = useMemo(
    () => FEATURED_TOOL_IDS.map((id) => itemMap.get(id)).filter((i): i is MenuItem => Boolean(i)),
    [itemMap]
  );

  const pinnedItems = useMemo(
    () => favorites.map((id) => itemMap.get(id)).filter((i): i is MenuItem => Boolean(i)),
    [favorites, itemMap]
  );

  const recentItems = useMemo(
    () => recentTools.map((id) => itemMap.get(id)).filter((i): i is MenuItem => Boolean(i)),
    [recentTools, itemMap]
  );

  const toolsTabItems = useMemo(() => {
    if (toolsCategory === 'all') return menuItems;
    return menuItems.filter((item) => item.category === toolsCategory);
  }, [menuItems, toolsCategory]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      const rest = menuItems.filter((i) => !favorites.includes(i.id));
      return [...pinnedItems, ...rest];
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
  }, [searchQuery, menuItems, favorites, pinnedItems]);

  const handleTogglePin = (item: MenuItem) => {
    const alreadyPinned = favorites.includes(item.id);
    triggerHaptic(8);
    onToggleFavorite(item.id);
    showToast(alreadyPinned ? `Unpinned ${item.label}` : `Pinned ${item.label}`, alreadyPinned ? 'default' : 'success');
  };

  const renderToolCard = (item: MenuItem) => {
    const cat = TOOL_CATEGORIES[item.category];
    const tint = getCategoryTint(cat.color, isDark);
    const isPinned = favorites.includes(item.id);
    return (
      <View
        key={item.id}
        style={{
          flex: 1,
          borderRadius: 16,
          overflow: 'hidden',
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
          elevation: isDark ? 0 : 1,
        }}
      >
        <Pressable
          onPress={() => {
            triggerHaptic(6);
            onSelectTool(item.id);
          }}
          android_ripple={{ color: colors.ripple }}
          style={{ flex: 1, padding: 13, justifyContent: 'space-between' }}
        >
          <View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 11,
                  backgroundColor: tint.bg,
                  borderWidth: 1,
                  borderColor: tint.border,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={{ fontSize: 17 }}>{item.icon}</Text>
              </View>
              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  handleTogglePin(item);
                }}
                hitSlop={10}
                style={{ padding: 4 }}
              >
                <Text style={{ fontSize: 16, color: isPinned ? '#F59E0B' : colors.borderStrong }}>
                  {isPinned ? '★' : '☆'}
                </Text>
              </Pressable>
            </View>

            <Text numberOfLines={1} style={{ fontSize: 13.5, fontWeight: '700', color: colors.text, marginTop: 10 }}>
              {item.label}
            </Text>
            <Text
              numberOfLines={2}
              style={{ fontSize: 11.5, color: colors.textMuted, marginTop: 3, lineHeight: 16 }}
            >
              {item.description}
            </Text>
          </View>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              marginTop: 10,
              paddingTop: 8,
              borderTopWidth: StyleSheet.hairlineWidth,
              borderTopColor: colors.border,
            }}
          >
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: tint.dot }} />
            <Text numberOfLines={1} style={{ fontSize: 10.5, fontWeight: '600', color: colors.textMuted, flex: 1 }}>
              {item.group || cat.label}
            </Text>
          </View>
        </Pressable>
      </View>
    );
  };

  const renderPairedGrid = (items: MenuItem[]) => (
    <View style={{ gap: 10 }}>
      {toPairs(items).map(([left, right]) => (
        <View key={left.id} style={{ flexDirection: 'row', gap: 10 }}>
          {renderToolCard(left)}
          {right ? renderToolCard(right) : <View style={{ flex: 1 }} />}
        </View>
      ))}
    </View>
  );

  const renderToolListRow = (item: MenuItem) => {
    const cat = TOOL_CATEGORIES[item.category];
    const tint = getCategoryTint(cat.color, isDark);
    const isPinned = favorites.includes(item.id);
    return (
      <View
        key={item.id}
        style={{
          borderRadius: 14,
          overflow: 'hidden',
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
          marginBottom: 8,
        }}
      >
        <Pressable
          onPress={() => {
            triggerHaptic(6);
            onSelectTool(item.id);
          }}
          android_ripple={{ color: colors.ripple }}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 13,
            paddingVertical: 12,
            gap: 12,
          }}
        >
          <View
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              backgroundColor: tint.bg,
              borderWidth: 1,
              borderColor: tint.border,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ fontSize: 18 }}>{item.icon}</Text>
          </View>

          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text numberOfLines={1} style={{ fontSize: 14, fontWeight: '700', color: colors.text, flexShrink: 1 }}>
                {item.label}
              </Text>
              <View
                style={{
                  paddingHorizontal: 6,
                  paddingVertical: 1.5,
                  borderRadius: 5,
                  backgroundColor: tint.bg,
                }}
              >
                <Text style={{ fontSize: 9.5, fontWeight: '700', color: tint.dot }}>
                  {cat.label.split(' ')[0]}
                </Text>
              </View>
            </View>
            <Text numberOfLines={1} style={{ fontSize: 12, color: colors.textMuted, marginTop: 2 }}>
              {item.description}
            </Text>
          </View>

          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              handleTogglePin(item);
            }}
            hitSlop={10}
            style={{ padding: 6 }}
          >
            <Text style={{ fontSize: 17, color: isPinned ? '#F59E0B' : colors.borderStrong }}>
              {isPinned ? '★' : '☆'}
            </Text>
          </Pressable>

          <ChevronRightIcon size={15} color={colors.textMuted} />
        </Pressable>
      </View>
    );
  };

  /* ===================== TOP APP BAR ===================== */
  const headerTitle =
    activeTab === 'home'
      ? 'Payment Tools'
      : activeTab === 'tools'
        ? 'All Tools'
        : activeTab === 'pinned'
          ? 'Pinned & Recent'
          : 'Search Tools';

  const headerSub =
    activeTab === 'home'
      ? `${menuItems.length} utilities · Offline Ready`
      : activeTab === 'tools'
        ? `${toolsTabItems.length} of ${menuItems.length} payment utilities`
        : activeTab === 'pinned'
          ? `${favorites.length} pinned · ${recentTools.length} recent`
          : 'Instant filter across tags, protocols & specs';

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {/* Clean Native Top App Bar */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 14,
          paddingVertical: 11,
          backgroundColor: colors.surface,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: colors.border,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11, flex: 1 }}>
          <View style={{ borderRadius: 11, overflow: 'hidden' }}>
            <Pressable
              onPress={() => {
                triggerHaptic(6);
                onOpenDrawer();
              }}
              android_ripple={{ color: colors.ripple }}
              style={{
                width: 40,
                height: 40,
                borderRadius: 11,
                backgroundColor: colors.surfaceAlt,
                alignItems: 'center',
                justifyContent: 'center',
              }}
              accessibilityLabel="Open navigation menu"
            >
              <MenuIcon size={19} color={colors.text} />
            </Pressable>
          </View>
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={{ fontSize: 17.5, fontWeight: '800', color: colors.text, letterSpacing: -0.2 }}>
              {headerTitle}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 1 }}>
              {activeTab === 'home' ? (
                <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colors.success }} />
              ) : null}
              <Text numberOfLines={1} style={{ fontSize: 11, color: colors.textMuted, fontWeight: '500' }}>
                {headerSub}
              </Text>
            </View>
          </View>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {activeTab !== 'search' ? (
            <View style={{ borderRadius: 11, overflow: 'hidden' }}>
              <Pressable
                onPress={() => {
                  triggerHaptic(5);
                  onChangeTab('search');
                }}
                android_ripple={{ color: colors.ripple }}
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 11,
                  backgroundColor: colors.surfaceAlt,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                accessibilityLabel="Search tools"
              >
                <SearchIcon size={18} color={colors.text} />
              </Pressable>
            </View>
          ) : null}
          <View style={{ borderRadius: 11, overflow: 'hidden' }}>
            <Pressable
              onPress={toggleTheme}
              android_ripple={{ color: colors.ripple }}
              style={{
                width: 40,
                height: 40,
                borderRadius: 11,
                backgroundColor: colors.surfaceAlt,
                alignItems: 'center',
                justifyContent: 'center',
              }}
              accessibilityLabel="Toggle theme"
            >
              <ThemeIcon size={18} color={colors.text} isDark={isDark} />
            </Pressable>
          </View>
        </View>
      </View>

      {/* ===================== TAB 1: HOME DASHBOARD ===================== */}
      {activeTab === 'home' && (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16, paddingBottom: 28, gap: 18 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Interactive Search Bar Trigger */}
          <View style={{ borderRadius: 14, overflow: 'hidden' }}>
            <Pressable
              onPress={() => {
                triggerHaptic(5);
                onChangeTab('search');
              }}
              android_ripple={{ color: colors.ripple }}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 11,
                height: 48,
                paddingHorizontal: 14,
                borderRadius: 14,
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
                elevation: isDark ? 0 : 1,
              }}
            >
              <SearchIcon size={17} color={colors.textMuted} />
              <Text style={{ flex: 1, fontSize: 13.5, color: colors.textMuted }}>
                Search ISO 8583, PVV, TLV, DUKPT, HSM...
              </Text>
              <View
                style={{
                  paddingHorizontal: 8,
                  paddingVertical: 3,
                  borderRadius: 6,
                  backgroundColor: colors.accentSoft,
                }}
              >
                <Text style={{ fontFamily: MONO_FONT, fontSize: 10.5, fontWeight: '700', color: colors.accent }}>
                  {menuItems.length}
                </Text>
              </View>
            </Pressable>
          </View>

          {/* Featured Quick-Launch Carousel */}
          <View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <Text style={{ fontSize: 13, fontWeight: '800', color: colors.text, letterSpacing: 0.2 }}>
                Quick Launch
              </Text>
              <Pressable onPress={() => onChangeTab('tools')}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: colors.accent }}>See all →</Text>
              </Pressable>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
              {featuredItems.map((item) => {
                const cat = TOOL_CATEGORIES[item.category];
                const tint = getCategoryTint(cat.color, isDark);
                return (
                  <View
                    key={item.id}
                    style={{
                      width: 158,
                      borderRadius: 16,
                      overflow: 'hidden',
                      backgroundColor: colors.surface,
                      borderWidth: 1,
                      borderColor: colors.border,
                      elevation: isDark ? 0 : 2,
                    }}
                  >
                    <Pressable
                      onPress={() => {
                        triggerHaptic(6);
                        onSelectTool(item.id);
                      }}
                      android_ripple={{ color: colors.ripple }}
                      style={{ padding: 14, justifyContent: 'space-between', minHeight: 122 }}
                    >
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <View
                          style={{
                            width: 38,
                            height: 38,
                            borderRadius: 11,
                            backgroundColor: tint.bg,
                            borderWidth: 1,
                            borderColor: tint.border,
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Text style={{ fontSize: 18 }}>{item.icon}</Text>
                        </View>
                        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: tint.dot }} />
                      </View>
                      <View style={{ marginTop: 12 }}>
                        <Text numberOfLines={1} style={{ fontSize: 13.5, fontWeight: '700', color: colors.text }}>
                          {item.label}
                        </Text>
                        <Text numberOfLines={1} style={{ fontSize: 11, color: colors.textMuted, marginTop: 2 }}>
                          {cat.label}
                        </Text>
                      </View>
                    </Pressable>
                  </View>
                );
              })}
            </ScrollView>
          </View>

          {/* Recently Used Strip */}
          {recentItems.length > 0 && (
            <View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 9 }}>
                <Text style={{ fontSize: 13, fontWeight: '800', color: colors.text }}>Recently Opened</Text>
                <Pressable onPress={onClearRecent} hitSlop={8}>
                  <Text style={{ fontSize: 11.5, fontWeight: '600', color: colors.textMuted }}>Clear</Text>
                </Pressable>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {recentItems.slice(0, 8).map((item) => {
                  const cat = TOOL_CATEGORIES[item.category];
                  const tint = getCategoryTint(cat.color, isDark);
                  return (
                    <View
                      key={item.id}
                      style={{
                        borderRadius: 999,
                        overflow: 'hidden',
                        backgroundColor: colors.surface,
                        borderWidth: 1,
                        borderColor: colors.border,
                      }}
                    >
                      <Pressable
                        onPress={() => {
                          triggerHaptic(6);
                          onSelectTool(item.id);
                        }}
                        android_ripple={{ color: colors.ripple }}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 7,
                          paddingHorizontal: 12,
                          paddingVertical: 8,
                        }}
                      >
                        <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: tint.dot }} />
                        <Text style={{ fontSize: 12.5, fontWeight: '600', color: colors.text }}>{item.label}</Text>
                      </Pressable>
                    </View>
                  );
                })}
              </ScrollView>
            </View>
          )}

          {/* Pinned Favorites Preview */}
          {pinnedItems.length > 0 && (
            <View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <Text style={{ fontSize: 13, fontWeight: '800', color: colors.text }}>
                  ★ Pinned ({pinnedItems.length})
                </Text>
                <Pressable onPress={() => onChangeTab('pinned')}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: colors.accent }}>Manage →</Text>
                </Pressable>
              </View>
              {renderPairedGrid(pinnedItems.slice(0, 4))}
            </View>
          )}

          {/* Category Bento Grid */}
          <View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <Text style={{ fontSize: 13, fontWeight: '800', color: colors.text }}>Browse by Category</Text>
              <Text style={{ fontFamily: MONO_FONT, fontSize: 11, color: colors.textMuted }}>
                {Object.keys(TOOL_CATEGORIES).length} suites
              </Text>
            </View>
            <View style={{ gap: 10 }}>
              {toPairs(Object.entries(TOOL_CATEGORIES)).map(([leftEntry, rightEntry]) => (
                <View key={leftEntry[0]} style={{ flexDirection: 'row', gap: 10 }}>
                  {[leftEntry, rightEntry].map((entry, idx) => {
                    if (!entry) return <View key={`empty-${idx}`} style={{ flex: 1 }} />;
                    const [catId, cat] = entry;
                    const tint = getCategoryTint(cat.color, isDark);
                    const count = menuItems.filter((i) => i.category === catId).length;
                    return (
                      <View
                        key={catId}
                        style={{
                          flex: 1,
                          borderRadius: 16,
                          overflow: 'hidden',
                          backgroundColor: colors.surface,
                          borderWidth: 1,
                          borderColor: colors.border,
                          elevation: isDark ? 0 : 1,
                        }}
                      >
                        <Pressable
                          onPress={() => {
                            triggerHaptic(6);
                            onChangeToolsCategory(catId as keyof typeof TOOL_CATEGORIES);
                            onChangeTab('tools');
                          }}
                          android_ripple={{ color: colors.ripple }}
                          style={{ padding: 14, justifyContent: 'space-between', minHeight: 112 }}
                        >
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                            <View
                              style={{
                                width: 38,
                                height: 38,
                                borderRadius: 11,
                                backgroundColor: tint.bg,
                                borderWidth: 1,
                                borderColor: tint.border,
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}
                            >
                              <Text style={{ fontSize: 18 }}>{CATEGORY_ICONS[catId] || '🧩'}</Text>
                            </View>
                            <View
                              style={{
                                paddingHorizontal: 8,
                                paddingVertical: 3,
                                borderRadius: 999,
                                backgroundColor: tint.bg,
                              }}
                            >
                              <Text style={{ fontFamily: MONO_FONT, fontSize: 11, fontWeight: '700', color: tint.dot }}>
                                {count}
                              </Text>
                            </View>
                          </View>
                          <View style={{ marginTop: 12 }}>
                            <Text numberOfLines={1} style={{ fontSize: 13.5, fontWeight: '700', color: colors.text }}>
                              {cat.label}
                            </Text>
                            <Text numberOfLines={1} style={{ fontSize: 11, color: colors.textMuted, marginTop: 2 }}>
                              Tap to open suite →
                            </Text>
                          </View>
                        </Pressable>
                      </View>
                    );
                  })}
                </View>
              ))}
            </View>
          </View>
        </ScrollView>
      )}

      {/* ===================== TAB 2: ALL TOOLS DIRECTORY ===================== */}
      {activeTab === 'tools' && (
        <View style={{ flex: 1 }}>
          {/* Sticky Category Filter Bar + Layout Toggle */}
          <View
            style={{
              backgroundColor: colors.surface,
              borderBottomWidth: StyleSheet.hairlineWidth,
              borderBottomColor: colors.border,
              paddingVertical: 10,
              paddingLeft: 14,
              paddingRight: 10,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7, paddingRight: 6 }}>
              <View style={{ borderRadius: 999, overflow: 'hidden' }}>
                <Pressable
                  onPress={() => {
                    triggerHaptic(5);
                    onChangeToolsCategory('all');
                  }}
                  android_ripple={{ color: colors.ripple }}
                  style={{
                    paddingHorizontal: 13,
                    paddingVertical: 7,
                    borderRadius: 999,
                    borderWidth: 1,
                    borderColor: toolsCategory === 'all' ? colors.primaryBg : colors.border,
                    backgroundColor: toolsCategory === 'all' ? colors.primaryBg : colors.surfaceAlt,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '700',
                      color: toolsCategory === 'all' ? colors.primaryText : colors.textSecondary,
                    }}
                  >
                    All ({menuItems.length})
                  </Text>
                </Pressable>
              </View>

              {Object.entries(TOOL_CATEGORIES).map(([catId, cat]) => {
                const active = toolsCategory === catId;
                const tint = getCategoryTint(cat.color, isDark);
                const cnt = menuItems.filter((i) => i.category === catId).length;
                return (
                  <View key={catId} style={{ borderRadius: 999, overflow: 'hidden' }}>
                    <Pressable
                      onPress={() => {
                        triggerHaptic(5);
                        onChangeToolsCategory(catId as keyof typeof TOOL_CATEGORIES);
                      }}
                      android_ripple={{ color: colors.ripple }}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 6,
                        paddingHorizontal: 13,
                        paddingVertical: 7,
                        borderRadius: 999,
                        borderWidth: 1,
                        borderColor: active ? colors.primaryBg : colors.border,
                        backgroundColor: active ? colors.primaryBg : colors.surfaceAlt,
                      }}
                    >
                      <View
                        style={{
                          width: 6,
                          height: 6,
                          borderRadius: 3,
                          backgroundColor: active ? '#FFFFFF' : tint.dot,
                        }}
                      />
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '700',
                          color: active ? colors.primaryText : colors.textSecondary,
                        }}
                      >
                        {cat.label} ({cnt})
                      </Text>
                    </Pressable>
                  </View>
                );
              })}
            </ScrollView>

            <View style={{ borderRadius: 10, overflow: 'hidden' }}>
              <Pressable
                onPress={() => {
                  triggerHaptic(5);
                  setToolsLayout((prev) => (prev === 'list' ? 'grid' : 'list'));
                }}
                android_ripple={{ color: colors.ripple }}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  backgroundColor: colors.surfaceAlt,
                  borderWidth: 1,
                  borderColor: colors.border,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                accessibilityLabel="Toggle list or grid layout"
              >
                {toolsLayout === 'list' ? (
                  <GridIcon size={16} color={colors.text} />
                ) : (
                  <ListIcon size={16} color={colors.text} />
                )}
              </Pressable>
            </View>
          </View>

          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ padding: 14, paddingBottom: 28 }}
            showsVerticalScrollIndicator={false}
          >
            {toolsLayout === 'list' ? (
              toolsTabItems.map((item) => renderToolListRow(item))
            ) : (
              renderPairedGrid(toolsTabItems)
            )}
          </ScrollView>
        </View>
      )}

      {/* ===================== TAB 3: PINNED & RECENTS ===================== */}
      {activeTab === 'pinned' && (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16, paddingBottom: 28, gap: 18 }}
          showsVerticalScrollIndicator={false}
        >
          {pinnedItems.length > 0 ? (
            <View>
              <Text style={{ fontSize: 13, fontWeight: '800', color: colors.text, marginBottom: 10 }}>
                ★ Pinned Favorites ({pinnedItems.length})
              </Text>
              {renderPairedGrid(pinnedItems)}
            </View>
          ) : (
            <View
              style={{
                backgroundColor: colors.surface,
                borderRadius: 18,
                borderWidth: 1,
                borderColor: colors.border,
                padding: 24,
                alignItems: 'center',
              }}
            >
              <Text style={{ fontSize: 30, marginBottom: 8 }}>★</Text>
              <Text style={{ fontSize: 15.5, fontWeight: '800', color: colors.text }}>No Pinned Tools Yet</Text>
              <Text
                style={{
                  fontSize: 12.5,
                  color: colors.textMuted,
                  textAlign: 'center',
                  marginTop: 5,
                  lineHeight: 18,
                }}
              >
                Star your daily calculators for instant 1-tap access, or pin our starter kit below.
              </Text>
              <View style={{ borderRadius: 12, overflow: 'hidden', marginTop: 16 }}>
                <Pressable
                  onPress={() => {
                    triggerHaptic(8);
                    FEATURED_TOOL_IDS.forEach((id) => {
                      if (!favorites.includes(id)) onToggleFavorite(id);
                    });
                    showToast('Pinned 6 starter tools', 'success');
                  }}
                  android_ripple={{ color: 'rgba(255,255,255,0.22)' }}
                  style={{
                    backgroundColor: colors.primaryBg,
                    paddingHorizontal: 18,
                    paddingVertical: 11,
                    borderRadius: 12,
                  }}
                >
                  <Text style={{ color: colors.primaryText, fontSize: 13, fontWeight: '700' }}>
                    Pin Starter Kit (6 Tools)
                  </Text>
                </Pressable>
              </View>
            </View>
          )}

          {recentItems.length > 0 && (
            <View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <Text style={{ fontSize: 13, fontWeight: '800', color: colors.text }}>
                  Recent History ({recentItems.length})
                </Text>
                <Pressable onPress={onClearRecent} hitSlop={8}>
                  <Text style={{ fontSize: 12, fontWeight: '600', color: colors.danger }}>Clear all</Text>
                </Pressable>
              </View>
              {recentItems.map((item) => renderToolListRow(item))}
            </View>
          )}
        </ScrollView>
      )}

      {/* ===================== TAB 4: INSTANT SEARCH ===================== */}
      {activeTab === 'search' && (
        <View style={{ flex: 1 }}>
          <View
            style={{
              backgroundColor: colors.surface,
              borderBottomWidth: StyleSheet.hairlineWidth,
              borderBottomColor: colors.border,
              padding: 14,
              gap: 10,
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
                height: 46,
                paddingHorizontal: 13,
                borderRadius: 12,
                backgroundColor: colors.surfaceAlt,
                borderWidth: 1,
                borderColor: colors.accent,
              }}
            >
              <SearchIcon size={17} color={colors.accent} />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Type tool name, tag, EMV code, ISO..."
                placeholderTextColor={colors.textMuted}
                autoCapitalize="none"
                autoCorrect={false}
                style={{ flex: 1, fontSize: 14, color: colors.text, paddingVertical: 4 }}
              />
              {searchQuery ? (
                <Pressable onPress={() => setSearchQuery('')} hitSlop={10} style={{ padding: 4 }}>
                  <CloseIcon size={14} color={colors.textMuted} />
                </Pressable>
              ) : null}
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
              {QUICK_SEARCH_TAGS.map((tag) => {
                const active = searchQuery.trim().toLowerCase() === tag.toLowerCase();
                return (
                  <Pressable
                    key={tag}
                    onPress={() => {
                      triggerHaptic(5);
                      setSearchQuery(active ? '' : tag);
                    }}
                    style={{
                      paddingHorizontal: 11,
                      paddingVertical: 5,
                      borderRadius: 999,
                      backgroundColor: active ? colors.primaryBg : colors.surfaceAlt,
                      borderWidth: 1,
                      borderColor: active ? colors.primaryBg : colors.border,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 11.5,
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
            data={searchResults}
            keyExtractor={(item) => item.id}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: 14, paddingBottom: 28 }}
            ListHeaderComponent={
              <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.textMuted, marginBottom: 8 }}>
                {searchQuery.trim()
                  ? `${searchResults.length} match${searchResults.length === 1 ? '' : 'es'} for "${searchQuery.trim()}"`
                  : `ALL ${menuItems.length} TOOLS`}
              </Text>
            }
            ListEmptyComponent={
              <View style={{ paddingVertical: 48, alignItems: 'center' }}>
                <Text style={{ fontSize: 15, fontWeight: '700', color: colors.text }}>No matching tools</Text>
                <Text style={{ fontSize: 12.5, color: colors.textMuted, marginTop: 4 }}>
                  Try searching for PVV, ISO 8583, TLV, or DUKPT
                </Text>
              </View>
            }
            renderItem={({ item }) => renderToolListRow(item)}
          />
        </View>
      )}
    </View>
  );
};
