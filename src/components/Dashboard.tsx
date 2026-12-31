import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { useTheme } from '../contexts/ThemeContext';
import type { MenuItem } from '../data';
import { menuItems, TOOL_CATEGORIES } from '../data';
import { useToolPreferences } from '../hooks/useToolPreferences';
import { AboutModal } from './AboutModal';
import { animationStyles } from './AppAnimations';
import { AppFooter } from './AppFooter';
import { AppHeader } from './AppHeader';
import { AppSidebar } from './AppSidebar';
import { CommandPalette } from './CommandPalette';
import { KeyboardShortcutsModal } from './KeyboardShortcutsModal';
import { ToolTheoryCard } from './ToolTheoryCard';

const CardGenerator = lazy(() => import('./CardGenerator'));
const ConverterTools = lazy(() => import('./ConverterTools'));
const ApduTransactionParser = lazy(() => import('./ApduTransactionParser'));
const EmvTlvParser = lazy(() => import('./EmvTlvParser'));
const EmvTlvBuilder = lazy(() => import('./EmvTlvBuilder'));
const EmvTlvComparator = lazy(() => import('./EmvTlvComparator'));
const CavvDecoder = lazy(() => import('./CavvDecoder'));
const TrackGenerator = lazy(() => import('./TrackGenerator'));
const Iso8583VersionParser = lazy(() => import('./Iso8583VersionParser'));
const IsoBitmapEditor = lazy(() => import('./IsoBitmapEditor'));
const MtiReference = lazy(() => import('./MtiReference'));
const ThalesHsmCommands = lazy(() => import('./ThalesHsmCommands'));
const EmvNfcTags = lazy(() => import('./EmvNfcTags'));
const MccList = lazy(() => import('./MccList'));
const PaymentKeysReference = lazy(() => import('./PaymentKeysReference'));
const Iso8583MacCalculator = lazy(() => import('./Iso8583MacCalculator'));
const PinBlockCalculator = lazy(() => import('./PinBlockCalculator'));
const PinFromPinBlock = lazy(() => import('./PinFromPinBlock'));
const PosEntryModeDecoder = lazy(() => import('./PosEntryModeDecoder'));
const PosConditionCodeDecoder = lazy(() => import('./PosConditionCodeDecoder'));
const ServiceCodeList = lazy(() => import('./ServiceCodeList'));
const VisaPVV = lazy(() => import('./VisaPVV'));
const CvvCalculator = lazy(() => import('./CvvCalculator'));
const EmvCryptogramCalculator = lazy(() => import('./EmvCryptogramCalculator'));
const EmvRIDReference = lazy(() => import('./EmvRIDReference'));
const TvrDecoder = lazy(() => import('./TvrDecoder'));
const CvmResultsDecoder = lazy(() => import('./CvmResultsDecoder'));
const AipDecoder = lazy(() => import('./AipDecoder'));
const IadDecoder = lazy(() => import('./IadDecoder'));
const CvrDecoder = lazy(() => import('./CvrDecoder'));
const TerminalCapabilitiesDecoder = lazy(() => import('./TerminalCapabilitiesDecoder'));
const TsiDecoder = lazy(() => import('./TsiDecoder'));
const KnowledgeBase = lazy(() => import('./KnowledgeBase'));
const IssuerEmvTestKeys = lazy(() => import('./IssuerEmvTestKeys'));
const AidList = lazy(() => import('./AidList'));
const NdcParser = lazy(() => import('./NdcParser'));
const KeyCeremonyKcv = lazy(() => import('./KeyCeremonyKcv'));
const DesAesCalculator = lazy(() => import('./DesAesCalculator'));
const DukptCalculator = lazy(() => import('./DukptCalculator'));
const Tr31Decoder = lazy(() => import('./Tr31Decoder'));
const Ibm3624PinOffset = lazy(() => import('./Ibm3624PinOffset'));
const Iso8583Builder = lazy(() => import('./Iso8583Builder'));
const IsoResponseProcessingRef = lazy(() => import('./IsoResponseProcessingRef'));
const EmvExtendedDecoders = lazy(() => import('./EmvExtendedDecoders'));
const EmvQrDecoder = lazy(() => import('./EmvQrDecoder'));
const CurrencyCountryRef = lazy(() => import('./CurrencyCountryRef'));
const EmvDe55Inspector = lazy(() => import('./EmvDe55Inspector'));
const Iso8583Comparator = lazy(() => import('./Iso8583Comparator'));
const PanBinInspector = lazy(() => import('./PanBinInspector'));
const BatchTestGenerator = lazy(() => import('./BatchTestGenerator'));
const SavedProfilesManager = lazy(() => import('./SavedProfilesManager'));
const ThreeDsInspector = lazy(() => import('./ThreeDsInspector'));
const EmvKeyScriptBuilder = lazy(() => import('./EmvKeyScriptBuilder'));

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

const Dashboard = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { theme, toggleTheme } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showKeyboardShortcuts, setShowKeyboardShortcuts] = useState(false);
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [collapsedCategories, setCollapsedCategories] = useState<Set<string>>(new Set());
  const [isAnimating, setIsAnimating] = useState(false);

  const { favorites, recentTools, toggleFavorite, recordRecent, clearRecent } = useToolPreferences();

  // Get active menu from URL path
  const activeMenu = useMemo(() => {
    const path = location.pathname;
    // Remove /app/ prefix to get tool ID
    const match = path.match(/^\/app\/(.+)$/);
    if (match) {
      return match[1];
    }
    return 'bitmap';
  }, [location.pathname]);

  // Load sidebar state (desktop only)
  useEffect(() => {
    const saved = localStorage.getItem('sidebarOpen');
    if (saved !== null) {
      setSidebarOpen(saved === 'true');
    }
  }, []);

  // Save sidebar state (desktop only)
  useEffect(() => {
    localStorage.setItem('sidebarOpen', sidebarOpen.toString());
  }, [sidebarOpen]);

  // Close mobile sidebar and record recent tool on route change
  useEffect(() => {
    setMobileSidebarOpen(false);
    recordRecent(activeMenu);
  }, [location.pathname, activeMenu, recordRecent]);

  // Toggle category collapse
  const toggleCategory = (categoryId: string) => {
    setCollapsedCategories(prev => {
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
    setCollapsedCategories(prev => {
      const allCollapsed = allIds.every(id => prev.has(id));
      return allCollapsed ? new Set() : new Set(allIds);
    });
  };

  // Handle menu change - navigate to route
  const handleMenuChange = useCallback((menuId: string) => {
    if (menuId === activeMenu) return;
    setIsAnimating(true);
    navigate(`/app/${menuId}`);
    setTimeout(() => setIsAnimating(false), 180);
  }, [activeMenu, navigate]);

  // Filter menu items
  const filteredMenuItems = useMemo(() => {
    if (!searchQuery.trim()) return menuItems;
    const query = searchQuery.toLowerCase();
    return menuItems.filter(item =>
      item.label.toLowerCase().includes(query) ||
      item.description.toLowerCase().includes(query) ||
      item.id.toLowerCase().includes(query) ||
      (item.group && item.group.toLowerCase().includes(query))
    );
  }, [searchQuery]);

  // Group items by category
  const groupedMenuItems = useMemo(() => {
    const groups: Record<string, MenuItem[]> = {};
    filteredMenuItems.forEach(item => {
      if (!groups[item.category]) {
        groups[item.category] = [];
      }
      groups[item.category].push(item);
    });
    return groups;
  }, [filteredMenuItems]);

  // Get active item
  const activeItem = menuItems.find(item => item.id === activeMenu);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Command Palette: Ctrl+K / Cmd+K works anywhere
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowKeyboardShortcuts(false);
        setShowCommandPalette(prev => !prev);
        return;
      }

      if (showCommandPalette) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      // Skip if Ctrl or Cmd key is pressed (allows copy, paste, select all, etc.)
      if (e.ctrlKey || e.metaKey) return;
      if (e.key === '?') {
        e.preventDefault();
        setShowKeyboardShortcuts(prev => !prev);
        return;
      }
      if (e.key === '[') {
        e.preventDefault();
        setSidebarOpen(prev => !prev);
        return;
      }
      if (e.key === 'Escape' && showKeyboardShortcuts) {
        setShowKeyboardShortcuts(false);
        return;
      }
      const shortcutItem = menuItems.find(item => item.shortcut && item.shortcut === e.key.toLowerCase());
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
          onToggleFavorite={toggleFavorite}
          onClearRecent={clearRecent}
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
          onToggleFavorite={activeItem ? () => toggleFavorite(activeItem.id) : undefined}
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
            <Suspense fallback={<ToolFallback />}>
              <Routes>
                <Route path="/" element={<IsoBitmapEditor />} />
                <Route path="/bitmap" element={<IsoBitmapEditor />} />
                <Route path="/parser" element={<Iso8583VersionParser />} />
                <Route path="/mtireference" element={<MtiReference />} />
                <Route path="/maccalculator" element={<Iso8583MacCalculator />} />
                <Route path="/thaleshsm" element={<ThalesHsmCommands />} />
                <Route path="/tlv" element={<EmvTlvParser />} />
                <Route path="/apduparser" element={<ApduTransactionParser />} />
                <Route path="/tlvbuilder" element={<EmvTlvBuilder />} />
                <Route path="/tlvcomparator" element={<EmvTlvComparator />} />
                                <Route path="/cavv" element={<CavvDecoder />} />
                <Route path="/emvtags" element={<EmvNfcTags />} />
                <Route path="/emvrid" element={<EmvRIDReference />} />
                <Route path="/emvcryptogram" element={<EmvCryptogramCalculator />} />
                <Route path="/tvr" element={<TvrDecoder />} />
                <Route path="/cvmresults" element={<CvmResultsDecoder />} />
                <Route path="/aip" element={<AipDecoder />} />
                <Route path="/iad" element={<IadDecoder />} />
                <Route path="/cvr" element={<CvrDecoder />} />
                <Route path="/terminalcaps" element={<TerminalCapabilitiesDecoder />} />
                <Route path="/tsi" element={<TsiDecoder />} />
                <Route path="/pinblock" element={<PinBlockCalculator />} />
                <Route path="/pinfromblock" element={<PinFromPinBlock />} />
                <Route path="/visapvv" element={<VisaPVV />} />
                <Route path="/cvvcalc" element={<CvvCalculator />} />
                <Route path="/cardgen" element={<CardGenerator />} />
                <Route path="/trackgen" element={<TrackGenerator />} />
                <Route path="/servicecode" element={<ServiceCodeList />} />
                <Route path="/converter" element={<ConverterTools />} />
                <Route path="/mcclist" element={<MccList />} />
                <Route path="/aidlist" element={<AidList />} />
                <Route path="/posentry" element={<PosEntryModeDecoder />} />
                <Route path="/poscondition" element={<PosConditionCodeDecoder />} />
                <Route path="/paymentkeys" element={<PaymentKeysReference />} />
                <Route path="/emvtestkeys" element={<IssuerEmvTestKeys />} />
                <Route path="/knowledgebase" element={<KnowledgeBase />} />
                <Route path="/ndcparser" element={<NdcParser />} />
                <Route path="/keyceremony" element={<KeyCeremonyKcv />} />
                <Route path="/desaes" element={<DesAesCalculator />} />
                <Route path="/dukpt" element={<DukptCalculator />} />
                <Route path="/tr31" element={<Tr31Decoder />} />
                <Route path="/ibm3624" element={<Ibm3624PinOffset />} />
                <Route path="/isobuilder" element={<Iso8583Builder />} />
                <Route path="/isoresponse" element={<IsoResponseProcessingRef />} />
                <Route path="/emvdecoders" element={<EmvExtendedDecoders />} />
                <Route path="/emvqr" element={<EmvQrDecoder />} />
                <Route path="/iso4217" element={<CurrencyCountryRef />} />
                <Route path="/de55inspector" element={<EmvDe55Inspector />} />
                <Route path="/isocomparator" element={<Iso8583Comparator />} />
                <Route path="/panbin" element={<PanBinInspector />} />
                <Route path="/batchgen" element={<BatchTestGenerator />} />
                <Route path="/profiles" element={<SavedProfilesManager />} />
                <Route path="/threeds2" element={<ThreeDsInspector />} />
                <Route path="/emvkeyscript" element={<EmvKeyScriptBuilder />} />
              </Routes>
              <ToolTheoryCard
                toolId={activeMenu}
                toolLabel={activeItem?.label}
                category={activeItem?.category}
              />
            </Suspense>
          </div>
        </div>

        {/* Footer */}
        <AppFooter onOpenAbout={() => setShowAbout(true)} />
      </main>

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
        onToggleFavorite={toggleFavorite}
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
