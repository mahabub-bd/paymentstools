'use client';

import dynamic from 'next/dynamic';
import { usePathname, useRouter } from 'next/navigation';
import { type ComponentType, useCallback, useEffect, useMemo, useState } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';
import type { MenuItem } from '../data';
import { menuItems, TOOL_CATEGORIES } from '../data';
import { useToolPreferences } from '../hooks/useToolPreferences';
import { AboutModal } from './AboutModal';
import { animationStyles } from './AppAnimations';
import { AppFooter } from './AppFooter';
import { AppHeader } from './AppHeader';
import { AppSidebar } from './AppSidebar';
import { CommandPalette } from './CommandPalette';
import { FeedbackBugModal } from './FeedbackBugModal';
import { KeyboardShortcutsModal } from './KeyboardShortcutsModal';
import { ToolTheoryCard } from './ToolTheoryCard';

const ToolFallback = () => (
  <div className="w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl p-5">
    <div className="h-4 w-36 bg-slate-200 dark:bg-zinc-800 rounded animate-pulse mb-4" />
    <div className="space-y-3">
      <div className="h-3 w-full bg-slate-100 dark:bg-zinc-900 rounded animate-pulse" />
      <div className="h-3 w-5/6 bg-slate-100 dark:bg-zinc-900 rounded animate-pulse" />
      <div className="h-3 w-2/3 bg-slate-100 dark:bg-zinc-900 rounded animate-pulse" />
    </div>
  </div>
);

const TOOL_COMPONENTS: Record<string, ComponentType> = {
  bitmap: dynamic(() => import('./IsoBitmapEditor'), { loading: ToolFallback }),
  parser: dynamic(() => import('./Iso8583VersionParser'), { loading: ToolFallback }),
  mtireference: dynamic(() => import('./MtiReference'), { loading: ToolFallback }),
  maccalculator: dynamic(() => import('./Iso8583MacCalculator'), { loading: ToolFallback }),
  thaleshsm: dynamic(() => import('./ThalesHsmCommands'), { loading: ToolFallback }),
  tlv: dynamic(() => import('./EmvTlvParser'), { loading: ToolFallback }),
  apduparser: dynamic(() => import('./ApduTransactionParser'), { loading: ToolFallback }),
  tlvbuilder: dynamic(() => import('./EmvTlvBuilder'), { loading: ToolFallback }),
  tlvcomparator: dynamic(() => import('./EmvTlvComparator'), { loading: ToolFallback }),
  cavv: dynamic(() => import('./CavvDecoder'), { loading: ToolFallback }),
  cavvcalc: dynamic(() => import('./CavvV7Calculator'), { loading: ToolFallback }),
  spaaav: dynamic(() => import('./SpaAavCalculator'), { loading: ToolFallback }),
  emvtags: dynamic(() => import('./EmvNfcTags'), { loading: ToolFallback }),
  emvrid: dynamic(() => import('./EmvRIDReference'), { loading: ToolFallback }),
  emvcryptogram: dynamic(() => import('./EmvCryptogramCalculator'), { loading: ToolFallback }),
  tvr: dynamic(() => import('./TvrDecoder'), { loading: ToolFallback }),
  cvmresults: dynamic(() => import('./CvmResultsDecoder'), { loading: ToolFallback }),
  aip: dynamic(() => import('./AipDecoder'), { loading: ToolFallback }),
  iad: dynamic(() => import('./IadDecoder'), { loading: ToolFallback }),
  cvr: dynamic(() => import('./CvrDecoder'), { loading: ToolFallback }),
  terminalcaps: dynamic(() => import('./TerminalCapabilitiesDecoder'), { loading: ToolFallback }),
  tsi: dynamic(() => import('./TsiDecoder'), { loading: ToolFallback }),
  pinblock: dynamic(() => import('./PinBlockCalculator'), { loading: ToolFallback }),
  pinfromblock: dynamic(() => import('./PinFromPinBlock'), { loading: ToolFallback }),
  visapvv: dynamic(() => import('./VisaPVV'), { loading: ToolFallback }),
  cvvcalc: dynamic(() => import('./CvvCalculator'), { loading: ToolFallback }),
  dcvvcalc: dynamic(() => import('./DcvvCalculator'), { loading: ToolFallback }),
  cardgen: dynamic(() => import('./CardGenerator'), { loading: ToolFallback }),
  trackgen: dynamic(() => import('./TrackGenerator'), { loading: ToolFallback }),
  servicecode: dynamic(() => import('./ServiceCodeList'), { loading: ToolFallback }),
  converter: dynamic(() => import('./ConverterTools'), { loading: ToolFallback }),
  bitwise: dynamic(() => import('./BitwiseCalculator'), { loading: ToolFallback }),
  mcclist: dynamic(() => import('./MccList'), { loading: ToolFallback }),
  aidlist: dynamic(() => import('./AidList'), { loading: ToolFallback }),
  posentry: dynamic(() => import('./PosEntryModeDecoder'), { loading: ToolFallback }),
  poscondition: dynamic(() => import('./PosConditionCodeDecoder'), { loading: ToolFallback }),
  paymentkeys: dynamic(() => import('./PaymentKeysReference'), { loading: ToolFallback }),
  emvtestkeys: dynamic(() => import('./IssuerEmvTestKeys'), { loading: ToolFallback }),
  knowledgebase: dynamic(() => import('./KnowledgeBase'), { loading: ToolFallback }),
  ndcparser: dynamic(() => import('./NdcParser'), { loading: ToolFallback }),
  keyceremony: dynamic(() => import('./KeyCeremonyKcv'), { loading: ToolFallback }),
  desaes: dynamic(() => import('./DesAesCalculator'), { loading: ToolFallback }),
  dukpt: dynamic(() => import('./DukptCalculator'), { loading: ToolFallback }),
  tr31: dynamic(() => import('./Tr31Decoder'), { loading: ToolFallback }),
  ibm3624: dynamic(() => import('./Ibm3624PinOffset'), { loading: ToolFallback }),
  isobuilder: dynamic(() => import('./Iso8583Builder'), { loading: ToolFallback }),
  isoresponse: dynamic(() => import('./IsoResponseProcessingRef'), { loading: ToolFallback }),
  emvdecoders: dynamic(() => import('./EmvExtendedDecoders'), { loading: ToolFallback }),
  emvqr: dynamic(() => import('./EmvQrDecoder'), { loading: ToolFallback }),
  iso4217: dynamic(() => import('./CurrencyCountryRef'), { loading: ToolFallback }),
  de55inspector: dynamic(() => import('./EmvDe55Inspector'), { loading: ToolFallback }),
  isocomparator: dynamic(() => import('./Iso8583Comparator'), { loading: ToolFallback }),
  panbin: dynamic(() => import('./PanBinInspector'), { loading: ToolFallback }),
  batchgen: dynamic(() => import('./BatchTestGenerator'), { loading: ToolFallback }),
  profiles: dynamic(() => import('./SavedProfilesManager'), { loading: ToolFallback }),
  threeds2: dynamic(() => import('./ThreeDsInspector'), { loading: ToolFallback }),
  emvkeyscript: dynamic(() => import('./EmvKeyScriptBuilder'), { loading: ToolFallback }),
};

interface DashboardProps {
  initialToolId?: string;
}

const Dashboard = ({ initialToolId = 'bitmap' }: DashboardProps) => {
  const router = useRouter();
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const toast = useToast();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showKeyboardShortcuts, setShowKeyboardShortcuts] = useState(false);
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedbackTab, setFeedbackTab] = useState<'bug' | 'feedback'>('bug');
  const [collapsedCategories, setCollapsedCategories] = useState<Set<string>>(new Set());
  const [isAnimating, setIsAnimating] = useState(false);

  const { favorites, recentTools, toggleFavorite, recordRecent, clearRecent } = useToolPreferences();

  const handleToggleFavorite = useCallback(
    (toolId: string) => {
      const item = menuItems.find((m) => m.id === toolId);
      const isCurrentlyFav = favorites.includes(toolId);
      toggleFavorite(toolId);
      const label = item?.label || toolId;
      if (isCurrentlyFav) {
        toast.info('Removed from favorites', label);
      } else {
        toast.success('Added to favorites', label);
      }
    },
    [favorites, toggleFavorite, toast]
  );

  const handleClearRecent = useCallback(() => {
    clearRecent();
    toast.info('Cleared recent tools');
  }, [clearRecent, toast]);

  // Derive active tool ID from URL path (falling back to initialToolId for SSR)
  const activeMenu = useMemo(() => {
    const match = (pathname || '').match(/^\/app\/([^/]+)/);
    if (match && TOOL_COMPONENTS[match[1]]) {
      return match[1];
    }
    return TOOL_COMPONENTS[initialToolId] ? initialToolId : 'bitmap';
  }, [pathname, initialToolId]);

  // Load sidebar state (desktop only)
  useEffect(() => {
    try {
      const saved = localStorage.getItem('sidebarOpen');
      if (saved !== null) {
        setSidebarOpen(saved === 'true');
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Save sidebar state (desktop only)
  useEffect(() => {
    try {
      localStorage.setItem('sidebarOpen', sidebarOpen.toString());
    } catch {
      // ignore storage errors
    }
  }, [sidebarOpen]);

  // Close mobile sidebar and record recent tool on route change
  useEffect(() => {
    setMobileSidebarOpen(false);
    recordRecent(activeMenu);
  }, [pathname, activeMenu, recordRecent]);

  // Toggle category collapse
  const toggleCategory = (categoryId: string) => {
    setCollapsedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(categoryId)) {
        next.delete(categoryId);
      } else {
        next.add(categoryId);
      }
      return next;
    });
  };

  // Expand or collapse all categories
  const toggleAllCategories = () => {
    const allIds = Object.keys(TOOL_CATEGORIES);
    setCollapsedCategories((prev) => {
      const allCollapsed = allIds.every((id) => prev.has(id));
      return allCollapsed ? new Set() : new Set(allIds);
    });
  };

  // Handle menu change - navigate to route
  const handleMenuChange = useCallback(
    (menuId: string) => {
      if (menuId === activeMenu) return;
      setIsAnimating(true);
      router.push(`/app/${menuId}`);
      setTimeout(() => setIsAnimating(false), 180);
    },
    [activeMenu, router]
  );

  // Filter menu items
  const filteredMenuItems = useMemo(() => {
    if (!searchQuery.trim()) return menuItems;
    const query = searchQuery.toLowerCase();
    return menuItems.filter(
      (item) =>
        item.label.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        item.id.toLowerCase().includes(query) ||
        (item.group && item.group.toLowerCase().includes(query))
    );
  }, [searchQuery]);

  // Group items by category
  const groupedMenuItems = useMemo(() => {
    const groups: Record<string, MenuItem[]> = {};
    filteredMenuItems.forEach((item) => {
      if (!groups[item.category]) {
        groups[item.category] = [];
      }
      groups[item.category].push(item);
    });
    return groups;
  }, [filteredMenuItems]);

  // Get active item
  const activeItem = menuItems.find((item) => item.id === activeMenu);
  const ActiveToolComponent = TOOL_COMPONENTS[activeMenu] || TOOL_COMPONENTS.bitmap;

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowKeyboardShortcuts(false);
        setShowCommandPalette((prev) => !prev);
        return;
      }

      if (showCommandPalette) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.ctrlKey || e.metaKey) return;
      if (e.key === '?') {
        e.preventDefault();
        setShowKeyboardShortcuts((prev) => !prev);
        return;
      }
      if (e.key === '[') {
        e.preventDefault();
        setSidebarOpen((prev) => !prev);
        return;
      }
      if (e.key === 'Escape' && showKeyboardShortcuts) {
        setShowKeyboardShortcuts(false);
        return;
      }
      const shortcutItem = menuItems.find((item) => item.shortcut && item.shortcut === e.key.toLowerCase());
      if (shortcutItem) {
        e.preventDefault();
        handleMenuChange(shortcutItem.id);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showKeyboardShortcuts, showCommandPalette, handleMenuChange]);

  const getCategoryColor = (color: string) => {
    const colors: Record<string, string> = {
      blue: 'bg-blue-500',
      green: 'bg-emerald-500',
      cyan: 'bg-cyan-500',
      purple: 'bg-violet-500',
      amber: 'bg-amber-500',
      slate: 'bg-slate-500',
    };
    return colors[color] || 'bg-slate-500';
  };

  return (
    <div className="flex h-screen bg-slate-100/70 dark:bg-black overflow-hidden">
      {/* Desktop Sidebar */}
      <div className="hidden lg:block h-full">
        <AppSidebar
          isOpen={sidebarOpen}
          searchQuery={searchQuery}
          collapsedCategories={collapsedCategories}
          activeMenu={activeMenu}
          allMenuItems={menuItems}
          groupedMenuItems={groupedMenuItems}
          toolCategories={TOOL_CATEGORIES}
          favorites={favorites}
          recentTools={recentTools}
          onToggle={() => setSidebarOpen(!sidebarOpen)}
          onSearchChange={setSearchQuery}
          onToggleCategory={toggleCategory}
          onToggleAllCategories={toggleAllCategories}
          onMenuChange={handleMenuChange}
          onToggleFavorite={handleToggleFavorite}
          onClearRecent={handleClearRecent}
          onOpenPalette={() => setShowCommandPalette(true)}
          onToggleDarkMode={toggleTheme}
          onShowShortcuts={() => setShowKeyboardShortcuts(true)}
          darkMode={theme === 'dark'}
          isMobile={false}
        />
      </div>

      {/* Mobile Sidebar */}
      <AppSidebar
        isOpen={mobileSidebarOpen}
        searchQuery={searchQuery}
        collapsedCategories={collapsedCategories}
        activeMenu={activeMenu}
        allMenuItems={menuItems}
        groupedMenuItems={groupedMenuItems}
        toolCategories={TOOL_CATEGORIES}
        favorites={favorites}
        recentTools={recentTools}
        onToggle={() => setMobileSidebarOpen(!mobileSidebarOpen)}
        onSearchChange={setSearchQuery}
        onToggleCategory={toggleCategory}
        onToggleAllCategories={toggleAllCategories}
        onMenuChange={handleMenuChange}
        onToggleFavorite={toggleFavorite}
        onClearRecent={clearRecent}
        onOpenPalette={() => setShowCommandPalette(true)}
        onToggleDarkMode={toggleTheme}
        onShowShortcuts={() => setShowKeyboardShortcuts(true)}
        darkMode={theme === 'dark'}
        isMobile={true}
      />

      {/* Main Content */}
      <main className="flex-1 overflow-auto flex flex-col">
        {/* Header */}
        <AppHeader
          activeItem={activeItem}
          getCategoryColor={getCategoryColor}
          toolCategories={TOOL_CATEGORIES}
          isFavorite={activeItem ? favorites.includes(activeItem.id) : false}
          onToggleFavorite={activeItem ? () => handleToggleFavorite(activeItem.id) : undefined}
          darkMode={theme === 'dark'}
          onToggleDarkMode={toggleTheme}
          onOpenPalette={() => setShowCommandPalette(true)}
          onShortcutsClick={() => setShowKeyboardShortcuts(true)}
          onAboutClick={() => setShowAbout(true)}
          onMobileMenuClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
          showMobileMenu={mobileSidebarOpen}
        />

        {/* Content Area */}
        <div className="px-3 py-3 sm:px-4 sm:py-4 flex-1">
          <div className={`pt-workbench w-full transition-opacity duration-150 ${isAnimating ? 'opacity-0' : 'opacity-100'}`}>
            <ActiveToolComponent />
            <ToolTheoryCard
              toolId={activeMenu}
              toolLabel={activeItem?.label}
              category={activeItem?.category}
            />
          </div>
        </div>

        {/* Footer */}
        <AppFooter
          onOpenAbout={() => setShowAbout(true)}
          onOpenFeedback={(tab = 'bug') => {
            setFeedbackTab(tab);
            setShowFeedback(true);
          }}
        />
      </main>

      {/* Bug Report & Feedback Modal */}
      <FeedbackBugModal
        isOpen={showFeedback}
        onClose={() => setShowFeedback(false)}
        defaultTab={feedbackTab}
        defaultToolId={activeMenu}
      />

      {/* About Modal */}
      <AboutModal
        isOpen={showAbout}
        onClose={() => setShowAbout(false)}
        totalTools={menuItems.length}
      />

      {/* Command Palette */}
      <CommandPalette
        isOpen={showCommandPalette}
        onClose={() => setShowCommandPalette(false)}
        menuItems={menuItems}
        favorites={favorites}
        recentTools={recentTools}
        onSelectTool={handleMenuChange}
        onToggleFavorite={handleToggleFavorite}
      />

      {/* Keyboard Shortcuts Modal */}
      <KeyboardShortcutsModal
        isOpen={showKeyboardShortcuts}
        onClose={() => setShowKeyboardShortcuts(false)}
        menuItems={menuItems}
      />

      {/* Animation Styles */}
      <style>{animationStyles}</style>
    </div>
  );
};

export default Dashboard;
