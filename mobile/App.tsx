import {
  Quicksand_400Regular,
  Quicksand_500Medium,
  Quicksand_600SemiBold,
  Quicksand_700Bold,
  useFonts,
} from '@expo-google-fonts/quicksand';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { TOOL_CATEGORIES } from '../src/data/categories';
import { menuItems } from '../src/data/menuItems';
import { AboutModal } from './src/components/AboutModal';
import {
  BackIcon,
  GridIcon,
  HomeIcon,
  MenuIcon,
  SearchIcon,
} from './src/components/AppIcons';
import { DrawerMenu } from './src/components/DrawerMenu';
import { FeedbackSubscribeModal } from './src/components/FeedbackSubscribeModal';
import { SearchModal } from './src/components/SearchModal';
import { FONT } from './src/fonts';
import { ToolHandoffProvider } from './src/handoff';
import { useHardwareBack } from './src/hooks/useHardwareBack';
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
  const [aboutOpen, setAboutOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);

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
  const handleHardwareBack = useCallback(() => {
    if (aboutOpen) {
      setAboutOpen(false);
      return true;
    }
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
  }, [aboutOpen, searchOpen, drawerOpen, activeToolId, activeTab]);

  useHardwareBack(handleHardwareBack);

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
    <ToolHandoffProvider onNavigateTool={handleSelectTool}>
      <SafeAreaView
        style={{ flex: 1, backgroundColor: !activeToolId ? colors.bg : colors.surface }}
        edges={['top', 'left', 'right', 'bottom']}
      >
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {!activeToolId ? (
        <View style={{ flex: 1, backgroundColor: colors.bg }}>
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
            onOpenAbout={() => setAboutOpen(true)}
          />

          {/* Floating Capsule Bottom Navigation Dock */}
          <View style={{ paddingHorizontal: 14, paddingTop: 4, paddingBottom: 8, backgroundColor: colors.bg }}>
            <View
              style={{
                flexDirection: 'row',
                height: 58,
                borderRadius: 22,
                backgroundColor: colors.tabBarBg,
                borderWidth: 1,
                borderColor: colors.border,
                paddingHorizontal: 6,
                alignItems: 'center',
                elevation: isDark ? 4 : 8,
                shadowColor: '#0B1220',
                shadowOpacity: isDark ? 0.4 : 0.1,
                shadowRadius: 14,
                shadowOffset: { width: 0, height: 4 },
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
                    style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 4 }}
                  >
                    <View
                      style={{
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 2,
                        paddingHorizontal: 14,
                        paddingVertical: 5,
                        borderRadius: 16,
                        backgroundColor: focused ? colors.tabIndicator : 'transparent',
                      }}
                    >
                      <View style={{ alignItems: 'center', justifyContent: 'center' }}>
                        {tab.id === 'home' && <HomeIcon size={17} color={iconColor} filled={focused} />}
                        {tab.id === 'tools' && <GridIcon size={16} color={iconColor} filled={focused} />}
                        {tab.id === 'pinned' && (
                          <Text style={{ fontSize: 16, color: focused ? '#F59E0B' : iconColor, lineHeight: 18 }}>
                            {focused ? '★' : '☆'}
                          </Text>
                        )}
                        {tab.id === 'search' && <SearchIcon size={16} color={iconColor} />}

                        {tab.badge ? (
                          <View
                            style={{
                              position: 'absolute',
                              top: -4,
                              right: -10,
                              minWidth: 15,
                              height: 15,
                              borderRadius: 7.5,
                              paddingHorizontal: 3.5,
                              backgroundColor: colors.accent,
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            <Text style={{ fontSize: 9, fontWeight: '800', color: '#FFFFFF' }}>{tab.badge}</Text>
                          </View>
                        ) : null}
                      </View>

                      <Text
                        style={{
                          fontFamily: focused ? FONT.bold : FONT.medium,
                          fontSize: 10,
                          color: focused ? colors.accent : colors.textMuted,
                        }}
                      >
                        {tab.label}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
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
                paddingVertical: 7,
                gap: 6,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                <View style={{ borderRadius: 14, overflow: 'hidden' }}>
                  <Pressable
                    onPress={() => {
                      triggerHaptic(5);
                      setActiveToolId(null);
                    }}
                    hitSlop={8}
                    android_ripple={{ color: colors.ripple }}
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 14,
                      backgroundColor: colors.surfaceAlt,
                      borderWidth: 1,
                      borderColor: colors.border,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                    accessibilityLabel="Back to Home"
                  >
                    <BackIcon size={13} color={colors.text} />
                  </Pressable>
                </View>

                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text numberOfLines={1} style={{ fontFamily: FONT.bold, fontSize: 15, color: colors.text, flexShrink: 1 }}>
                      {activeItem?.label || 'Tool'}
                    </Text>
                  </View>
                  {activeCat ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 0.5 }}>
                      <View style={{ width: 5, height: 5, borderRadius: 2.5, backgroundColor: activeTint.dot }} />
                      <Text numberOfLines={1} style={{ fontFamily: FONT.semibold, fontSize: 10.5, color: colors.textMuted }}>
                        {activeCat.label}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <View style={{ borderRadius: 14, overflow: 'hidden' }}>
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
                    hitSlop={6}
                    android_ripple={{ color: colors.ripple }}
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 14,
                      backgroundColor: isPinned ? colors.warningSoft : colors.surfaceAlt,
                      borderWidth: 1,
                      borderColor: colors.border,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                    accessibilityLabel="Pin tool"
                  >
                    <Text style={{ fontSize: 13, color: isPinned ? '#F59E0B' : colors.textMuted }}>
                      {isPinned ? '★' : '☆'}
                    </Text>
                  </Pressable>
                </View>

                <View style={{ borderRadius: 14, overflow: 'hidden' }}>
                  <Pressable
                    onPress={() => {
                      triggerHaptic(5);
                      setSearchOpen(true);
                    }}
                    hitSlop={6}
                    android_ripple={{ color: colors.ripple }}
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 14,
                      backgroundColor: colors.surfaceAlt,
                      borderWidth: 1,
                      borderColor: colors.border,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                    accessibilityLabel="Search tools"
                  >
                    <SearchIcon size={13} color={colors.text} />
                  </Pressable>
                </View>

                <View style={{ borderRadius: 14, overflow: 'hidden' }}>
                  <Pressable
                    onPress={() => {
                      triggerHaptic(5);
                      setDrawerOpen(true);
                    }}
                    hitSlop={6}
                    android_ripple={{ color: colors.ripple }}
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 14,
                      backgroundColor: colors.surfaceAlt,
                      borderWidth: 1,
                      borderColor: colors.border,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                    accessibilityLabel="Open Sidebar Menu"
                  >
                    <MenuIcon size={13} color={colors.text} />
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
                            fontFamily: selected ? FONT.bold : FONT.medium,
                            fontSize: 11.5,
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
        onOpenAbout={() => setAboutOpen(true)}
        onOpenFeedback={() => setFeedbackOpen(true)}
      />

      <FeedbackSubscribeModal
        visible={feedbackOpen}
        onClose={() => setFeedbackOpen(false)}
        activeToolId={activeToolId}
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

      <AboutModal
        visible={aboutOpen}
        onClose={() => setAboutOpen(false)}
        toolCount={menuItems.length}
      />
      </SafeAreaView>
    </ToolHandoffProvider>
  );
};

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    Quicksand_400Regular,
    Quicksand_500Medium,
    Quicksand_600SemiBold,
    Quicksand_700Bold,
  });

  useEffect(() => {
    if (Platform.OS !== 'web' || !fontsLoaded) return;
    const styleId = 'quicksand-global-font';
    if (typeof document !== 'undefined' && !document.getElementById(styleId)) {
      const style = document.createElement('style');
      style.id = styleId;
      style.textContent = `
        body, input, textarea, button, [dir="auto"] {
          font-family: 'Quicksand_500Medium', 'Quicksand_400Regular', -apple-system, BlinkMacSystemFont, sans-serif;
        }
      `;
      document.head.appendChild(style);
    }
  }, [fontsLoaded]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <AppThemeProvider>
        <MainAppShell />
      </AppThemeProvider>
    </SafeAreaProvider>
  );
}
