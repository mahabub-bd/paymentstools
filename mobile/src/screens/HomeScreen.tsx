import React, { useMemo, useState } from 'react';
import { FlatList, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import appLogo from '../../assets/logo-mark.png';
import { TOOL_CATEGORIES } from '../../../src/data/categories';
import type { MenuItem } from '../../../src/data/menuItems';
import {
  CategoryIcon,
  ChevronRightIcon,
  CloseIcon,
  GridIcon,
  InfoIcon,
  ListIcon,
  MenuIcon,
  SearchIcon,
  ThemeIcon,
  ToolIcon,
} from '../components/AppIcons';
import { MobileAnnouncementBanner } from '../components/MobileAnnouncementBanner';
import { MONO_FONT } from '../components/UiPrimitives';
import { FONT } from '../fonts';
import { getCategoryTint, triggerHaptic, useAppTheme } from '../theme';

export type MainTabId = 'home' | 'tools' | 'pinned' | 'search';
export type ToolsCategoryFilter = 'all' | keyof typeof TOOL_CATEGORIES;

const FEATURED_TOOL_IDS = ['parser', 'visapvv', 'keyceremony', 'tlv', 'cardgen', 'emvqr'];

const FEATURED_CARD_COLORS: Record<string, string> = {
  parser: 'blue',
  visapvv: 'purple',
  keyceremony: 'cyan',
  tlv: 'green',
  cardgen: 'slate',
  emvqr: 'amber',
};

const QUICK_SEARCH_TAGS = [
  'ISO 8583',
  'CAVV',
  'SPA AAV',
  'dCVV',
  'Bitwise',
  'PVV',
  'DUKPT',
  'TLV',
  'TR-31',
  'QR',
];

const CATEGORY_SUBTITLES: Record<string, string> = {
  iso8583: 'Bitmap · Parser · Builder · HSM',
  emv: 'TLV · CAVV v7 · SPA AAV · QR',
  crypto: 'KCV · 3DES/AES · DUKPT · TR-31',
  pin: 'PIN Block · PVV · CVV · dCVV',
  reference: 'MCC · AID · ISO 4217 · Keys',
  utilities: 'Card Gen · Track · Bitwise',
};

const HERO_SHORTCUTS = [
  { id: 'parser', label: 'ISO Parser', category: 'iso8583' },
  { id: 'tlv', label: 'TLV Decode', category: 'emv' },
  { id: 'cardgen', label: 'Card Gen', category: 'utilities' },
];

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
  onOpenAbout: () => void;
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
  onOpenAbout,
}: HomeScreenProps) => {
  const { colors, isDark, toggleTheme, showToast } = useAppTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [toolsLayout, setToolsLayout] = useState<'list' | 'grid'>('list');
  const [homeFilter, setHomeFilter] = useState<ToolsCategoryFilter>('all');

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

  const homeQuickItems = useMemo(() => {
    if (homeFilter === 'all') return featuredItems;
    return menuItems.filter((i) => i.category === homeFilter).slice(0, 6);
  }, [homeFilter, featuredItems, menuItems]);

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

  const renderToolCard = (item: MenuItem, colorOverride?: string) => {
    const cat = TOOL_CATEGORIES[item.category];
    const tint = getCategoryTint(colorOverride || cat.color, isDark);
    const isPinned = favorites.includes(item.id);
    return (
      <View
        key={item.id}
        style={{
          flex: 1,
          borderRadius: 12,
          overflow: 'hidden',
          backgroundColor: tint.cardBg,
          borderWidth: 1,
          borderColor: tint.border,
          elevation: isDark ? 0 : 1,
        }}
      >
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: -18,
            right: -18,
            width: 52,
            height: 52,
            borderRadius: 26,
            backgroundColor: tint.glow,
          }}
        />
        <Pressable
          onPress={() => {
            triggerHaptic(6);
            onSelectTool(item.id);
          }}
          android_ripple={{ color: colors.ripple }}
          style={{
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            paddingHorizontal: 9,
            paddingVertical: 8,
          }}
        >
          <View
            style={{
              width: 28,
              height: 28,
              borderRadius: 8,
              backgroundColor: tint.bg,
              borderWidth: 1,
              borderColor: tint.border,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ToolIcon toolId={item.id} category={item.category} size={14} color={tint.dot} />
          </View>

          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={{ fontFamily: FONT.bold, fontSize: 12, color: colors.text, letterSpacing: -0.1 }}>
              {item.label}
            </Text>
            <Text numberOfLines={1} style={{ fontFamily: FONT.medium, fontSize: 10, color: colors.textSecondary, marginTop: 1 }}>
              {item.group || cat.label}
            </Text>
          </View>

          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              handleTogglePin(item);
            }}
            hitSlop={8}
            style={{ padding: 2 }}
          >
            <Text style={{ fontSize: 13, color: isPinned ? '#F59E0B' : colors.textMuted }}>
              {isPinned ? '★' : '☆'}
            </Text>
          </Pressable>
        </Pressable>
      </View>
    );
  };

  const renderPairedGrid = (items: MenuItem[], useFeaturedColors = false) => (
    <View style={{ gap: 6 }}>
      {toPairs(items).map(([left, right]) => (
        <View key={left.id} style={{ flexDirection: 'row', gap: 6 }}>
          {renderToolCard(left, useFeaturedColors ? FEATURED_CARD_COLORS[left.id] : undefined)}
          {right ? (
            renderToolCard(right, useFeaturedColors ? FEATURED_CARD_COLORS[right.id] : undefined)
          ) : (
            <View style={{ flex: 1 }} />
          )}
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
          borderRadius: 10,
          overflow: 'hidden',
          backgroundColor: tint.cardBg,
          borderWidth: 1,
          borderColor: tint.border,
          marginBottom: 5,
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
            paddingHorizontal: 9,
            paddingVertical: 6.5,
            gap: 9,
          }}
        >
          <View
            style={{
              width: 28,
              height: 28,
              borderRadius: 8,
              backgroundColor: tint.bg,
              borderWidth: 1,
              borderColor: tint.border,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ToolIcon toolId={item.id} category={item.category} size={14} color={tint.dot} />
          </View>

          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <Text numberOfLines={1} style={{ fontFamily: FONT.bold, fontSize: 12.5, color: colors.text, flexShrink: 1 }}>
                {item.label}
              </Text>
              <View
                style={{
                  paddingHorizontal: 5,
                  paddingVertical: 1,
                  borderRadius: 4,
                  backgroundColor: tint.bg,
                }}
              >
                <Text style={{ fontFamily: FONT.bold, fontSize: 8.5, color: tint.dot }}>
                  {cat.label.split(' ')[0]}
                </Text>
              </View>
            </View>
            <Text numberOfLines={1} style={{ fontFamily: FONT.medium, fontSize: 10.5, color: colors.textMuted, marginTop: 1 }}>
              {item.description}
            </Text>
          </View>

          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              handleTogglePin(item);
            }}
            hitSlop={10}
            style={{ padding: 3 }}
          >
            <Text style={{ fontSize: 14, color: isPinned ? '#F59E0B' : colors.borderStrong }}>
              {isPinned ? '★' : '☆'}
            </Text>
          </Pressable>

          <ChevronRightIcon size={13} color={colors.textMuted} />
        </Pressable>
      </View>
    );
  };

  /* ===================== TOP APP BAR ===================== */
  const headerTitle =
    activeTab === 'home'
      ? 'Payment Workbench'
      : activeTab === 'tools'
        ? 'All Tools'
        : activeTab === 'pinned'
          ? 'Pinned & Recent'
          : 'Search Tools';

  const headerSub =
    activeTab === 'home'
      ? `${menuItems.length} utilities · paybench.dev`
      : activeTab === 'tools'
        ? `${toolsTabItems.length} of ${menuItems.length} utilities`
        : activeTab === 'pinned'
          ? `${favorites.length} pinned · ${recentTools.length} recent`
          : 'Filter across tags, protocols & specs';

  const heroBg = isDark ? '#17223B' : '#F0F6FF';
  const heroBorder = isDark ? '#283B63' : '#DCE9FE';
  const heroTitleColor = isDark ? '#F8FAFC' : '#0F172A';
  const heroSubColor = isDark ? '#A5B4CF' : '#475569';
  const heroChipBg = isDark ? 'rgba(255, 255, 255, 0.09)' : 'rgba(255, 255, 255, 0.85)';
  const heroChipBorder = isDark ? 'rgba(255, 255, 255, 0.14)' : '#D6E4FD';
  const heroChipText = isDark ? '#F1F5F9' : '#1E293B';
  const heroChipIcon = isDark ? '#93C5FD' : '#2563EB';

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {/* Seamless Modern Top Header */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 14,
          paddingTop: 10,
          paddingBottom: activeTab === 'home' ? 6 : 10,
          backgroundColor: activeTab === 'home' ? colors.bg : colors.surface,
          borderBottomWidth: activeTab === 'home' ? 0 : StyleSheet.hairlineWidth,
          borderBottomColor: colors.border,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
          {activeTab === 'home' ? (
            <View
              style={{
                width: 36,
                height: 36,
                borderRadius: 11,
                overflow: 'hidden',
                borderWidth: 1,
                borderColor: colors.border,
                shadowColor: '#1D4ED8',
                shadowOpacity: isDark ? 0.3 : 0.18,
                shadowRadius: 8,
                shadowOffset: { width: 0, height: 2 },
                elevation: 3,
              }}
            >
              <Image source={appLogo} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
            </View>
          ) : (
            <View style={{ borderRadius: 15, overflow: 'hidden' }}>
              <Pressable
                onPress={() => {
                  triggerHaptic(6);
                  onOpenDrawer();
                }}
                hitSlop={6}
                android_ripple={{ color: colors.ripple }}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 15,
                  backgroundColor: colors.surfaceAlt,
                  borderWidth: 1,
                  borderColor: colors.border,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                accessibilityLabel="Open navigation menu"
              >
                <MenuIcon size={14} color={colors.text} />
              </Pressable>
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={{ fontFamily: FONT.bold, fontSize: 17.5, color: colors.text, letterSpacing: -0.3 }}>
              {headerTitle}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 1 }}>
              {activeTab === 'home' ? (
                <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colors.success }} />
              ) : null}
              <Text numberOfLines={1} style={{ fontFamily: FONT.medium, fontSize: 11, color: colors.textMuted }}>
                {headerSub}
              </Text>
            </View>
          </View>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          {activeTab === 'home' ? (
            <View style={{ borderRadius: 15, overflow: 'hidden' }}>
              <Pressable
                onPress={() => {
                  triggerHaptic(5);
                  onOpenAbout();
                }}
                hitSlop={6}
                android_ripple={{ color: colors.ripple }}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 15,
                  backgroundColor: colors.surface,
                  borderWidth: 1,
                  borderColor: colors.border,
                  alignItems: 'center',
                  justifyContent: 'center',
                  elevation: isDark ? 0 : 1,
                }}
                accessibilityLabel="About app"
              >
                <InfoIcon size={14} color={colors.text} />
              </Pressable>
            </View>
          ) : null}
          <View style={{ borderRadius: 15, overflow: 'hidden' }}>
            <Pressable
              onPress={toggleTheme}
              hitSlop={6}
              android_ripple={{ color: colors.ripple }}
              style={{
                width: 30,
                height: 30,
                borderRadius: 15,
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
                alignItems: 'center',
                justifyContent: 'center',
                elevation: isDark ? 0 : 1,
              }}
              accessibilityLabel="Toggle theme"
            >
              <ThemeIcon size={14} color={colors.text} isDark={isDark} />
            </Pressable>
          </View>
          {activeTab === 'home' ? (
            <View style={{ borderRadius: 15, overflow: 'hidden' }}>
              <Pressable
                onPress={() => {
                  triggerHaptic(6);
                  onOpenDrawer();
                }}
                hitSlop={6}
                android_ripple={{ color: colors.ripple }}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 15,
                  backgroundColor: colors.surface,
                  borderWidth: 1,
                  borderColor: colors.border,
                  alignItems: 'center',
                  justifyContent: 'center',
                  elevation: isDark ? 0 : 1,
                }}
                accessibilityLabel="Open navigation menu"
              >
                <MenuIcon size={14} color={colors.text} />
              </Pressable>
            </View>
          ) : null}
        </View>
      </View>

      {/* ===================== TAB 1: HOME DASHBOARD ===================== */}
      {activeTab === 'home' && (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 4, paddingBottom: 14, gap: 10 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Live Announcements from api.paybench.dev (silent when offline) */}
          <MobileAnnouncementBanner />

          {/* Floating Spotlight Pill Search */}
          <View
            style={{
              borderRadius: 999,
              overflow: 'hidden',
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              elevation: isDark ? 0 : 1,
              shadowColor: '#0B1220',
              shadowOpacity: isDark ? 0 : 0.05,
              shadowRadius: 8,
              shadowOffset: { width: 0, height: 2 },
            }}
          >
            <Pressable
              onPress={() => {
                triggerHaptic(5);
                onChangeTab('search');
              }}
              android_ripple={{ color: colors.ripple }}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 9,
                height: 38,
                paddingLeft: 13,
                paddingRight: 7,
              }}
            >
              <SearchIcon size={15} color={colors.accent} />
              <Text numberOfLines={1} style={{ flex: 1, fontFamily: FONT.medium, fontSize: 12.5, color: colors.textMuted }}>
                Search ISO 8583, TLV, PVV, DUKPT...
              </Text>
              <View
                style={{
                  paddingHorizontal: 8,
                  paddingVertical: 3.5,
                  borderRadius: 999,
                  backgroundColor: colors.accentSoft,
                }}
              >
                <Text style={{ fontFamily: MONO_FONT, fontSize: 10, fontWeight: '800', color: colors.accent }}>
                  {menuItems.length}
                </Text>
              </View>
            </Pressable>
          </View>

          {/* Compact Light-Tinted Hero Card */}
          <View
            style={{
              borderRadius: 16,
              backgroundColor: heroBg,
              borderWidth: 1,
              borderColor: heroBorder,
              padding: 11,
              overflow: 'hidden',
              elevation: isDark ? 2 : 1,
              shadowColor: '#3B82F6',
              shadowOpacity: isDark ? 0.2 : 0.07,
              shadowRadius: 10,
              shadowOffset: { width: 0, height: 3 },
            }}
          >
            {/* Soft Ambient Mesh Orbs */}
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                top: -45,
                right: -25,
                width: 130,
                height: 130,
                borderRadius: 65,
                backgroundColor: isDark ? 'rgba(59, 130, 246, 0.2)' : 'rgba(59, 130, 246, 0.1)',
              }}
            />
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                bottom: -50,
                left: -20,
                width: 110,
                height: 110,
                borderRadius: 55,
                backgroundColor: isDark ? 'rgba(16, 185, 129, 0.14)' : 'rgba(16, 185, 129, 0.09)',
              }}
            />

            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: FONT.bold, fontSize: 15.5, color: heroTitleColor, letterSpacing: -0.2 }}>
                  Build, Decode & Verify
                </Text>
                <Text numberOfLines={1} style={{ fontFamily: FONT.medium, fontSize: 10.5, color: heroSubColor, marginTop: 1 }}>
                  ISO 8583 · EMV · HSM Keys · PINs
                </Text>
              </View>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                  paddingHorizontal: 7,
                  paddingVertical: 2.5,
                  borderRadius: 999,
                  backgroundColor: colors.successSoft,
                  borderWidth: 1,
                  borderColor: isDark ? 'rgba(52, 211, 153, 0.28)' : '#BFEFD9',
                }}
              >
                <View style={{ width: 5, height: 5, borderRadius: 2.5, backgroundColor: colors.success }} />
                <Text style={{ fontFamily: MONO_FONT, fontSize: 9, fontWeight: '700', color: colors.success }}>
                  OFFLINE
                </Text>
              </View>
            </View>

            {/* 3 Inline Frosted Quick-Action Launchers */}
            <View style={{ flexDirection: 'row', gap: 6, marginTop: 9 }}>
              {HERO_SHORTCUTS.map((sc) => (
                <View key={sc.id} style={{ flex: 1, borderRadius: 9, overflow: 'hidden' }}>
                  <Pressable
                    onPress={() => {
                      triggerHaptic(6);
                      onSelectTool(sc.id);
                    }}
                    android_ripple={{ color: colors.ripple }}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 5,
                      paddingVertical: 6.5,
                      paddingHorizontal: 6,
                      borderRadius: 9,
                      backgroundColor: heroChipBg,
                      borderWidth: 1,
                      borderColor: heroChipBorder,
                    }}
                  >
                    <ToolIcon toolId={sc.id} category={sc.category} size={12} color={heroChipIcon} />
                    <Text numberOfLines={1} style={{ fontFamily: FONT.bold, fontSize: 10.5, color: heroChipText }}>
                      {sc.label}
                    </Text>
                  </Pressable>
                </View>
              ))}
            </View>
          </View>

          {/* Recently Used Strip */}
          {recentItems.length > 0 && (
            <View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 7 }}>
                <Text style={{ fontSize: 12.5, fontWeight: '800', color: colors.text }}>Continue Working</Text>
                <Pressable onPress={onClearRecent} hitSlop={8}>
                  <Text style={{ fontSize: 11, fontWeight: '600', color: colors.textMuted }}>Clear</Text>
                </Pressable>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7 }}>
                {recentItems.slice(0, 8).map((item) => {
                  const cat = TOOL_CATEGORIES[item.category];
                  const tint = getCategoryTint(cat.color, isDark);
                  return (
                    <View
                      key={item.id}
                      style={{
                        borderRadius: 999,
                        overflow: 'hidden',
                        backgroundColor: tint.cardBg,
                        borderWidth: 1,
                        borderColor: tint.border,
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
                          gap: 6,
                          paddingHorizontal: 10,
                          paddingVertical: 6,
                        }}
                      >
                        <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: tint.dot }} />
                        <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.text }}>{item.label}</Text>
                      </Pressable>
                    </View>
                  );
                })}
              </ScrollView>
            </View>
          )}

          {/* Interactive Live Filter Bar + Color Bento Tools Grid */}
          <View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <Text style={{ fontFamily: FONT.bold, fontSize: 13.5, color: colors.text, letterSpacing: -0.2 }}>
                {homeFilter === 'all' ? 'Quick Launch' : TOOL_CATEGORIES[homeFilter].label}
              </Text>
              <Pressable
                onPress={() => {
                  if (homeFilter !== 'all') onChangeToolsCategory(homeFilter);
                  onChangeTab('tools');
                }}
                hitSlop={8}
              >
                <Text style={{ fontFamily: FONT.bold, fontSize: 11.5, color: colors.accent }}>Explore all →</Text>
              </Pressable>
            </View>

            {/* Interactive Category Filter Pills */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 5, marginBottom: 8 }}
            >
              <Pressable
                onPress={() => {
                  triggerHaptic(5);
                  setHomeFilter('all');
                }}
                style={{
                  paddingHorizontal: 9,
                  paddingVertical: 4,
                  borderRadius: 999,
                  backgroundColor: homeFilter === 'all' ? colors.primaryBg : colors.surface,
                  borderWidth: 1,
                  borderColor: homeFilter === 'all' ? colors.primaryBg : colors.border,
                }}
              >
                <Text
                  style={{
                    fontFamily: FONT.bold,
                    fontSize: 10.5,
                    color: homeFilter === 'all' ? '#FFFFFF' : colors.textSecondary,
                  }}
                >
                  Popular
                </Text>
              </Pressable>

              {Object.entries(TOOL_CATEGORIES).map(([catId, cat]) => {
                const active = homeFilter === catId;
                const tint = getCategoryTint(cat.color, isDark);
                return (
                  <Pressable
                    key={catId}
                    onPress={() => {
                      triggerHaptic(5);
                      setHomeFilter(catId as keyof typeof TOOL_CATEGORIES);
                    }}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 4,
                      paddingHorizontal: 9,
                      paddingVertical: 4,
                      borderRadius: 999,
                      backgroundColor: active ? tint.dot : colors.surface,
                      borderWidth: 1,
                      borderColor: active ? tint.dot : colors.border,
                    }}
                  >
                    {!active ? <View style={{ width: 5, height: 5, borderRadius: 2.5, backgroundColor: tint.dot }} /> : null}
                    <Text
                      style={{
                        fontFamily: FONT.bold,
                        fontSize: 10.5,
                        color: active ? '#FFFFFF' : colors.textSecondary,
                      }}
                    >
                      {cat.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {renderPairedGrid(homeQuickItems, homeFilter === 'all')}
          </View>

          {/* Pinned Favorites Preview (or Compact Starter CTA) */}
          {pinnedItems.length > 0 ? (
            <View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <Text style={{ fontSize: 13.5, fontWeight: '800', color: colors.text, letterSpacing: -0.2 }}>
                  ★ Pinned ({pinnedItems.length})
                </Text>
                <Pressable onPress={() => onChangeTab('pinned')} hitSlop={8}>
                  <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.accent }}>Manage →</Text>
                </Pressable>
              </View>
              {renderPairedGrid(pinnedItems.slice(0, 4))}
            </View>
          ) : (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                paddingHorizontal: 10,
                paddingVertical: 7,
                borderRadius: 12,
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                <View
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 8,
                    backgroundColor: '#F59E0B',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ fontSize: 13, color: '#FFFFFF' }}>★</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={{ fontFamily: FONT.bold, fontSize: 12, color: colors.text }}>
                    Pin favorite tools
                  </Text>
                  <Text numberOfLines={1} style={{ fontFamily: FONT.medium, fontSize: 10, color: colors.textMuted }}>
                    1-tap access right from Home
                  </Text>
                </View>
              </View>
              <Pressable
                onPress={() => {
                  triggerHaptic(8);
                  FEATURED_TOOL_IDS.forEach((id) => {
                    if (!favorites.includes(id)) onToggleFavorite(id);
                  });
                  showToast('Pinned 6 starter tools', 'success');
                }}
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: 999,
                  backgroundColor: colors.primaryBg,
                }}
              >
                <Text style={{ fontFamily: FONT.bold, fontSize: 10.5, color: '#FFFFFF' }}>Pin 6</Text>
              </Pressable>
            </View>
          )}

          {/* Ultra-Compact Color-Coded Tool Suites Bento Grid */}
          <View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <Text style={{ fontFamily: FONT.bold, fontSize: 13.5, color: colors.text, letterSpacing: -0.2 }}>
                Tool Suites
              </Text>
              <Text style={{ fontFamily: MONO_FONT, fontSize: 9.5, fontWeight: '700', color: colors.textMuted }}>
                {Object.keys(TOOL_CATEGORIES).length} SUITES
              </Text>
            </View>
            <View style={{ gap: 6 }}>
              {toPairs(Object.entries(TOOL_CATEGORIES)).map(([leftEntry, rightEntry]) => (
                <View key={leftEntry[0]} style={{ flexDirection: 'row', gap: 6 }}>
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
                          borderRadius: 12,
                          overflow: 'hidden',
                          backgroundColor: tint.cardBg,
                          borderWidth: 1,
                          borderColor: tint.border,
                          elevation: isDark ? 0 : 1,
                        }}
                      >
                        {/* Ambient Color Glow Orb */}
                        <View
                          pointerEvents="none"
                          style={{
                            position: 'absolute',
                            top: -18,
                            right: -18,
                            width: 54,
                            height: 54,
                            borderRadius: 27,
                            backgroundColor: tint.glow,
                          }}
                        />
                        <Pressable
                          onPress={() => {
                            triggerHaptic(6);
                            onChangeToolsCategory(catId as keyof typeof TOOL_CATEGORIES);
                            onChangeTab('tools');
                          }}
                          android_ripple={{ color: colors.ripple }}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 8,
                            paddingHorizontal: 9,
                            paddingVertical: 8,
                          }}
                        >
                          <View
                            style={{
                              width: 28,
                              height: 28,
                              borderRadius: 8,
                              backgroundColor: tint.bg,
                              borderWidth: 1,
                              borderColor: tint.border,
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            <CategoryIcon category={catId} size={14} color={tint.dot} />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text numberOfLines={1} style={{ fontFamily: FONT.bold, fontSize: 12, color: colors.text, letterSpacing: -0.1 }}>
                              {cat.label}
                            </Text>
                            <Text numberOfLines={1} style={{ fontFamily: FONT.medium, fontSize: 9.5, color: colors.textSecondary, marginTop: 1 }}>
                              {CATEGORY_SUBTITLES[catId] || 'Open suite'}
                            </Text>
                          </View>
                          <View
                            style={{
                              paddingHorizontal: 6,
                              paddingVertical: 2,
                              borderRadius: 999,
                              backgroundColor: tint.bg,
                            }}
                          >
                            <Text style={{ fontFamily: MONO_FONT, fontSize: 9.5, fontWeight: '800', color: tint.dot }}>
                              {count}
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
                    paddingHorizontal: 10,
                    paddingVertical: 4.5,
                    borderRadius: 999,
                    borderWidth: 1,
                    borderColor: toolsCategory === 'all' ? colors.primaryBg : colors.border,
                    backgroundColor: toolsCategory === 'all' ? colors.primaryBg : colors.surfaceAlt,
                  }}
                >
                  <Text
                    style={{
                      fontFamily: FONT.bold,
                      fontSize: 11,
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
                        gap: 5,
                        paddingHorizontal: 10,
                        paddingVertical: 4.5,
                        borderRadius: 999,
                        borderWidth: 1,
                        borderColor: active ? colors.primaryBg : colors.border,
                        backgroundColor: active ? colors.primaryBg : colors.surfaceAlt,
                      }}
                    >
                      <View
                        style={{
                          width: 5,
                          height: 5,
                          borderRadius: 2.5,
                          backgroundColor: active ? '#FFFFFF' : tint.dot,
                        }}
                      />
                      <Text
                        style={{
                          fontFamily: FONT.bold,
                          fontSize: 11,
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

            <View style={{ borderRadius: 8, overflow: 'hidden' }}>
              <Pressable
                onPress={() => {
                  triggerHaptic(5);
                  setToolsLayout((prev) => (prev === 'list' ? 'grid' : 'list'));
                }}
                hitSlop={6}
                android_ripple={{ color: colors.ripple }}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 8,
                  backgroundColor: colors.surfaceAlt,
                  borderWidth: 1,
                  borderColor: colors.border,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                accessibilityLabel="Toggle list or grid layout"
              >
                {toolsLayout === 'list' ? (
                  <GridIcon size={13} color={colors.text} />
                ) : (
                  <ListIcon size={13} color={colors.text} />
                )}
              </Pressable>
            </View>
          </View>

          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ padding: 11, paddingBottom: 24 }}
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
          contentContainerStyle={{ padding: 12, paddingBottom: 24, gap: 14 }}
          showsVerticalScrollIndicator={false}
        >
          {pinnedItems.length > 0 ? (
            <View>
              <Text style={{ fontSize: 12.5, fontWeight: '800', color: colors.text, marginBottom: 8 }}>
                ★ Pinned Favorites ({pinnedItems.length})
              </Text>
              {renderPairedGrid(pinnedItems)}
            </View>
          ) : (
            <View
              style={{
                backgroundColor: colors.surface,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: colors.border,
                padding: 18,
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
