import React, { useCallback, useEffect, useRef } from 'react';
import { registerSW } from 'virtual:pwa-register';
import { AdvantageTab } from './components/AdvantageTab';
import { CastMatrixAccordion } from './components/CastMatrixAccordion';
import { DisadvantageTab } from './components/DisadvantageTab';
import { Header } from './components/Header';
import { HeroCard } from './components/HeroCard';
import { InfoModal } from './components/InfoModal';
import { LabNotesAccordion } from './components/LabNotesAccordion';
import { NeutralTab } from './components/NeutralTab';
import { NotesModal } from './components/NotesModal';
import { PhoneCard } from './components/PhoneCard';
import { DesktopRosterSidebar, MobileRosterGrid } from './components/RosterSidebar';
import { StageBar } from './components/StageBar';
import { ToastContainer } from './components/ToastContainer';
import { useLabStore } from './store/useLabStore';
import type { ActiveTab } from './types/matchup';

const TAB_ORDER: ActiveTab[] = ['neutral', 'advantage', 'disadvantage'];

const SUBTABS: Array<{ id: ActiveTab; num: string; label: string }> = [
  { id: 'neutral', num: '1 ·', label: 'Neutral' },
  { id: 'advantage', num: '2 ·', label: 'Advantage' },
  { id: 'disadvantage', num: '3 ·', label: 'Disadvantage' },
];

export function App() {
  const rosterMap = useLabStore((s) => s.rosterMap);
  const activeRivalId = useLabStore((s) => s.activeRivalId);
  const activeTab = useLabStore((s) => s.activeTab);
  const mobileView = useLabStore((s) => s.mobileView);
  const setActiveTab = useLabStore((s) => s.setActiveTab);
  const setMobileView = useLabStore((s) => s.setMobileView);
  const setNotesModalOpen = useLabStore((s) => s.setNotesModalOpen);

  const desktopSearchRef = useRef<HTMLInputElement>(null);
  const mobileSearchRef = useRef<HTMLInputElement>(null);
  const tabsAnchorRef = useRef<HTMLDivElement>(null);
  const touchStartRef = useRef<{ x: number; y: number; ignored: boolean }>({
    x: 0,
    y: 0,
    ignored: true,
  });

  const rival = rosterMap[activeRivalId] || Object.values(rosterMap)[0];

  // Register offline-first PWA Service Worker
  useEffect(() => {
    const updateSW = registerSW({ immediate: true });
    void updateSW;
  }, []);

  const switchTab = useCallback(
    (tabName: ActiveTab, scrollToTabs = true) => {
      setActiveTab(tabName);
      if (scrollToTabs && tabsAnchorRef.current) {
        const y = tabsAnchorRef.current.getBoundingClientRect().top + window.scrollY - 54;
        window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
      }
    },
    [setActiveTab]
  );

  // Global Keyboard Hotkeys: / (search), 1/2/3 (tabs), n (notes), Escape (blur input)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement as HTMLElement | null;
      const tag = (activeEl?.tagName || '').toLowerCase();
      const isTyping = tag === 'input' || tag === 'textarea';
      const { notesModalOpen, infoModalOpen } = useLabStore.getState();

      if (e.key === 'Escape') {
        if (!notesModalOpen && !infoModalOpen && isTyping) {
          activeEl?.blur();
        }
        return;
      }

      if (isTyping || notesModalOpen || infoModalOpen) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === '/') {
        e.preventDefault();
        if (window.innerWidth < 1024) {
          setMobileView('roster');
          window.setTimeout(() => mobileSearchRef.current?.focus(), 20);
        } else {
          desktopSearchRef.current?.focus();
        }
      } else if (e.key === '1') {
        switchTab('neutral', true);
      } else if (e.key === '2') {
        switchTab('advantage', true);
      } else if (e.key === '3') {
        switchTab('disadvantage', true);
      } else if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        setNotesModalOpen(true);
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [setMobileView, setNotesModalOpen, switchTab]);

  // Horizontal Touch-Swipe inside Matchup Content
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) {
      touchStartRef.current = { x: 0, y: 0, ignored: true };
      return;
    }
    const target = e.target as HTMLElement;
    if (target.closest('[data-no-swipe]') || target.closest('textarea') || target.closest('input')) {
      touchStartRef.current = { x: 0, y: 0, ignored: true };
      return;
    }
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
      ignored: false,
    };
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartRef.current.ignored || !e.changedTouches.length) return;
    const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
    if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.55) {
      const curIdx = TAB_ORDER.indexOf(activeTab);
      if (dx < 0 && curIdx < TAB_ORDER.length - 1) {
        switchTab(TAB_ORDER[curIdx + 1], false);
      } else if (dx > 0 && curIdx > 0) {
        switchTab(TAB_ORDER[curIdx - 1], false);
      }
    }
  };

  if (!rival) return null;

  return (
    <>
      {/* Floating Toast Notification */}
      <ToastContainer />

      {/* Top Fixed Main Header (54px, Single Line, Never Scrolls Away) */}
      <Header rival={rival} />

      {/* Main Shell (Desktop 260px Sidebar + Content Area) */}
      <div className="w-full max-w-[1440px] mx-auto flex items-start min-h-[calc(100vh-54px)]">
        {/* Desktop Persistent 260px Roster Sidebar */}
        <DesktopRosterSidebar searchInputRef={desktopSearchRef} />

        {/* Right Workspace (Mobile Roster Grid OR Matchup Guide + Bottom Cast Matrix) */}
        <main className="flex-1 min-w-0 w-full">
          {/* Mobile Roster Grid View */}
          <MobileRosterGrid searchInputRef={mobileSearchRef} />

          {/* Matchup Guide View (Always shown on lg+, toggled on mobile) */}
          <section
            id="matchupView"
            className={`${mobileView === 'roster' ? 'hidden lg:block' : 'block'} pb-12`}
          >
            {/* Top Section: Compact Hero + Phone Card + Stage Bar */}
            <div className="px-3 sm:px-5 pt-4 pb-3 space-y-4 max-w-5xl mx-auto">
              <HeroCard rival={rival} />
              <PhoneCard rival={rival} />
              <StageBar rival={rival} />
            </div>

            {/* Sticky 3-Tab Sub-Header */}
            <div ref={tabsAnchorRef} id="tabsAnchor" className="h-0" />
            <nav
              id="subTabBar"
              aria-label="Matchup Sections"
              className="sticky sticky-subtabs z-40 w-full bg-slate-950/95 backdrop-blur-md border-y border-slate-800/90"
            >
              <div className="max-w-5xl mx-auto px-2 sm:px-5 grid grid-cols-3 gap-1 py-1">
                {SUBTABS.map((t) => {
                  const active = activeTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => switchTab(t.id, true)}
                      aria-current={active ? 'page' : undefined}
                      className={`min-h-[44px] rounded-xl text-xs sm:text-sm font-bold transition flex items-center justify-center gap-1.5 px-2 ${
                        active
                          ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/55 shadow-sm'
                          : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900 border border-transparent'
                      }`}
                    >
                      <span className="font-mono text-[11px] opacity-75">{t.num}</span>
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </nav>

            {/* Swipeable Tab Content Zone */}
            <div
              id="tabSwipeZone"
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              className="max-w-5xl mx-auto px-3 sm:px-5 pt-4 space-y-5"
            >
              <div key={`${rival.id}-${activeTab}`} className="tab-animate space-y-5">
                {activeTab === 'neutral' && <NeutralTab rival={rival} />}
                {activeTab === 'advantage' && <AdvantageTab rival={rival} />}
                {activeTab === 'disadvantage' && <DisadvantageTab rival={rival} />}
              </div>

              {/* Per-Character Lab Notes Accordion */}
              <LabNotesAccordion rival={rival} />

              {/* Bottom Collapsible Cast Matrix */}
              <CastMatrixAccordion />
            </div>
          </section>
        </main>
      </div>

      {/* Quick Lab Notes Overlay Modal */}
      <NotesModal rival={rival} />

      {/* ? Tabbed Info Modal (Key / Patch 1.8.0 / Backup) */}
      <InfoModal />
    </>
  );
}

export default App;
