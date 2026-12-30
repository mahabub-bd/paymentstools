import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { TOOL_CATEGORIES } from '../src/data/categories';
import { menuItems } from '../src/data/menuItems';
import {
  BackIcon,
  GridIcon,
  HomeIcon,
  MenuIcon,
  SearchIcon,
} from './src/components/AppIcons';
import { DrawerMenu } from './src/components/DrawerMenu';
import { SearchModal } from './src/components/SearchModal';
import { useMobileToolPreferences } from './src/hooks/useMobileToolPreferences';
import { HomeScreen, type MainTabId, type ToolsCategoryFilter } from './src/screens/HomeScreen';
import { TOOL_SCREEN_MAP } from './src/screens/ToolScreenRegistry';
import { AppThemeProvider, getCategoryTint, triggerHaptic, useAppTheme } from './src/theme';

const MainAppShell = () => {
  const { colors, isDark, showToast } = useAppTheme();
  const [activeTab, setActiveTab] = useState<MainTabId>('home');
  const [toolsCategory, setToolsCategory] = useState<ToolsCategoryFilter>('all');
  const [activeToolId, setActiveToolId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const { favorites, recentTools, toggleFavorite, recordRecent, clearRecent } =
    useMobileToolPreferences();

  const activeItem = useMemo(
    () => (activeToolId ? menuItems.find((i) => i.id === activeToolId) || null : null),
    [activeToolId]
  );

  const siblingTools = useMemo(() => {
    if (!activeItem) return [];
    return menuItems.filter((i) => i.category === activeItem.category);
  }, [activeItem]);

  const handleSelectTool = useCallback(
    (id: string) => {
      setActiveToolId(id);
      recordRecent(id);
    },
    [recordRecent]
  );

  // Android hardware back button handling
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (searchOpen) {
        setSearchOpen(false);
        return true;
      }
      if (drawerOpen) {
        setDrawerOpen(false);
        return true;
      }
      if (activeToolId !== null) {
        setActiveToolId(null);
        return true;
      }
      if (activeTab !== 'home') {
        setActiveTab('home');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [searchOpen, drawerOpen, activeToolId, activeTab]);

  const ActiveToolComponent = activeToolId ? TOOL_SCREEN_MAP[activeToolId] : null;
  const activeCat = activeItem ? TOOL_CATEGORIES[activeItem.category] : null;
  const activeTint = activeCat ? getCategoryTint(activeCat.color, isDark) : getCategoryTint('slate', isDark);
  const isPinned = activeToolId ? favorites.includes(activeToolId) : false;

  const bottomTabs: { id: MainTabId; label: string; badge?: number }[] = [
    { id: 'home', label: 'Home' },
    { id: 'tools', label: 'Tools' },
    { id: 'pinned', label: 'Pinned', badge: favorites.length > 0 ? favorites.length : undefined },
    { id: 'search', label: 'Search' },
  ];

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: colors.surface }}
      edges={['top', 'left', 'right', 'bottom']}
    >
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {!activeToolId ? (
        <View style={{ flex: 1 }}>
          <HomeScreen
            activeTab={activeTab}
            toolsCategory={toolsCategory}
            onChangeTab={setActiveTab}
            onChangeToolsCategory={setToolsCategory}
            menuItems={menuItems}
            favorites={favorites}
            recentTools={recentTools}
            onSelectTool={handleSelectTool}
            onToggleFavorite={toggleFavorite}
            onClearRecent={clearRecent}
            onOpenDrawer={() => setDrawerOpen(true)}
          />

          {/* Native Material 3 Bottom Navigation Bar */}
          <View
            style={{
              flexDirection: 'row',
              height: 64,
              backgroundColor: colors.tabBarBg,
              borderTopWidth: StyleSheet.hairlineWidth,
              borderTopColor: colors.border,
              paddingHorizontal: 8,
              paddingTop: 6,
              paddingBottom: 6,
              elevation: 8,
            }}
          >
            {bottomTabs.map((tab) => {
              const focused = activeTab === tab.id;
              const iconColor = focused ? colors.accent : colors.textMuted;
              return (
                <Pressable
                  key={tab.id}
                  onPress={() => {
                    triggerHaptic(5);
                    setActiveTab(tab.id);
                  }}
                  style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 }}
                >
                  <View
                    style={{
                      width: 56,
                      height: 30,
                      borderRadius: 15,
                      backgroundColor: focused ? colors.tabIndicator : 'transparent',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {tab.id === 'home' && <HomeIcon size={19} color={iconColor} filled={focused} />}
                    {tab.id === 'tools' && <GridIcon size={18} color={iconColor} filled={focused} />}
                    {tab.id === 'pinned' && (
                      <Text style={{ fontSize: 18, color: focused ? '#F59E0B' : iconColor, lineHeight: 20 }}>
                        {focused ? '★' : '☆'}
                      </Text>
                    )}
                    {tab.id === 'search' && <SearchIcon size={18} color={iconColor} />}

                    {tab.badge ? (
                      <View
                        style={{
                          position: 'absolute',
                          top: 1,
                          right: 8,
                          minWidth: 16,
                          height: 16,
                          borderRadius: 8,
                          paddingHorizontal: 4,
                          backgroundColor: colors.accent,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Text style={{ fontSize: 9.5, fontWeight: '800', color: '#FFFFFF' }}>{tab.badge}</Text>
                      </View>
                    ) : null}
                  </View>

                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: focused ? '700' : '500',
                      color: focused ? colors.text : colors.textMuted,
                    }}
                  >
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : (
        <View style={{ flex: 1, backgroundColor: colors.bg }}>
          {/* Native Tool Workspace Top App Bar */}
          <View
            style={{
              backgroundColor: colors.surface,
              borderBottomWidth: StyleSheet.hairlineWidth,
              borderBottomColor: colors.border,
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 10,
                paddingVertical: 9,
                gap: 6,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                <View style={{ borderRadius: 11, overflow: 'hidden' }}>
                  <Pressable
                    onPress={() => {
                      triggerHaptic(5);
                      setActiveToolId(null);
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
                    accessibilityLabel="Back to Home"
                  >
                    <BackIcon size={20} color={colors.text} />
                  </Pressable>
                </View>

                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text numberOfLines={1} style={{ fontSize: 16, fontWeight: '800', color: colors.text, flexShrink: 1 }}>
                      {activeItem?.label || 'Tool'}
                    </Text>
                  </View>
                  {activeCat ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 1 }}>
                      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: activeTint.dot }} />
                      <Text numberOfLines={1} style={{ fontSize: 11, fontWeight: '600', color: colors.textMuted }}>
                        {activeCat.label}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <View style={{ borderRadius: 10, overflow: 'hidden' }}>
                  <Pressable
                    onPress={() => {
                      if (!activeToolId || !activeItem) return;
                      triggerHaptic(8);
                      toggleFavorite(activeToolId);
                      showToast(
                        isPinned ? `Unpinned ${activeItem.label}` : `Pinned ${activeItem.label}`,
                        isPinned ? 'default' : 'success'
                      );
                    }}
                    android_ripple={{ color: colors.ripple }}
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 10,
                      backgroundColor: isPinned ? colors.warningSoft : colors.surfaceAlt,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                    accessibilityLabel="Pin tool"
                  >
                    <Text style={{ fontSize: 18, color: isPinned ? '#F59E0B' : colors.textMuted }}>
                      {isPinned ? '★' : '☆'}
                    </Text>
                  </Pressable>
                </View>

                <View style={{ borderRadius: 10, overflow: 'hidden' }}>
                  <Pressable
                    onPress={() => {
                      triggerHaptic(5);
                      setSearchOpen(true);
                    }}
                    android_ripple={{ color: colors.ripple }}
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 10,
                      backgroundColor: colors.surfaceAlt,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                    accessibilityLabel="Search tools"
                  >
                    <SearchIcon size={17} color={colors.text} />
                  </Pressable>
                </View>

                <View style={{ borderRadius: 10, overflow: 'hidden' }}>
                  <Pressable
                    onPress={() => {
                      triggerHaptic(5);
                      setDrawerOpen(true);
                    }}
                    android_ripple={{ color: colors.ripple }}
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 10,
                      backgroundColor: colors.surfaceAlt,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                    accessibilityLabel="Open Sidebar Menu"
                  >
                    <MenuIcon size={18} color={colors.text} />
                  </Pressable>
                </View>
              </View>
            </View>

            {/* Quick Sibling Tool Switcher Strip */}
            {siblingTools.length > 1 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 9, gap: 6 }}
              >
                {siblingTools.map((tool) => {
                  const selected = tool.id === activeToolId;
                  return (
                    <View key={tool.id} style={{ borderRadius: 999, overflow: 'hidden' }}>
                      <Pressable
                        onPress={() => {
                          if (!selected) {
                            triggerHaptic(5);
                            handleSelectTool(tool.id);
                          }
                        }}
                        android_ripple={{ color: colors.ripple }}
                        style={{
                          paddingHorizontal: 11,
                          paddingVertical: 5,
                          borderRadius: 999,
                          backgroundColor: selected ? activeTint.bg : colors.surfaceAlt,
                          borderWidth: 1,
                          borderColor: selected ? activeTint.dot : colors.border,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 11.5,
                            fontWeight: selected ? '700' : '500',
                            color: selected ? colors.text : colors.textSecondary,
                          }}
                        >
                          {tool.label}
                        </Text>
                      </Pressable>
                    </View>
                  );
                })}
              </ScrollView>
            )}
          </View>

          {/* Active Tool Screen */}
          <View style={{ flex: 1 }}>
            {ActiveToolComponent ? <ActiveToolComponent /> : null}
          </View>
        </View>
      )}

      <DrawerMenu
        visible={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        activeToolId={activeToolId}
        menuItems={menuItems}
        favorites={favorites}
        recentTools={recentTools}
        onGoHome={() => {
          setActiveToolId(null);
          setActiveTab('home');
        }}
        onSelectTool={handleSelectTool}
        onToggleFavorite={toggleFavorite}
        onClearRecent={clearRecent}
      />

      <SearchModal
        visible={searchOpen}
        onClose={() => setSearchOpen(false)}
        menuItems={menuItems}
        favorites={favorites}
        recentTools={recentTools}
        onSelectTool={handleSelectTool}
        onToggleFavorite={toggleFavorite}
      />
    </SafeAreaView>
  );
};

export default function App() {
  return (
    <SafeAreaProvider>
      <AppThemeProvider>
        <MainAppShell />
      </AppThemeProvider>
    </SafeAreaProvider>
  );
}
