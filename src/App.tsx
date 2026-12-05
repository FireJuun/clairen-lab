import React, { useCallback, useEffect, useRef, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';
import { AdvantageTab } from './components/AdvantageTab';
import { CastMatrixAccordion } from './components/CastMatrixAccordion';
import { DisadvantageTab } from './components/DisadvantageTab';
import { Header } from './components/Header';
import { HeroCard, SpecialMovesCard } from './components/HeroCard';
import { InfoModal } from './components/InfoModal';
import { LabNotesAccordion } from './components/LabNotesAccordion';
import { LinkPreviewSheet } from './components/LinkPreviewSheet';
import { MatchupDrillsAccordion } from './components/MatchupDrillsAccordion';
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

const HEADER_HEIGHT = 54;
const QUICK_BAR_HEIGHT = 46;

type TopCardKey = 'moves' | 'stages' | 'phone';

export function App() {
  const rosterMap = useLabStore((s) => s.rosterMap);
  const activeRivalId = useLabStore((s) => s.activeRivalId);
  const activeTab = useLabStore((s) => s.activeTab);
  const mobileView = useLabStore((s) => s.mobileView);
  const movesOpen = useLabStore((s) => s.movesOpen);
  const stagesOpen = useLabStore((s) => s.stagesOpen);
  const phoneCardOpen = useLabStore((s) => s.phoneCardOpen);
  const setMovesOpen = useLabStore((s) => s.setMovesOpen);
  const setStagesOpen = useLabStore((s) => s.setStagesOpen);
  const setPhoneCardOpen = useLabStore((s) => s.setPhoneCardOpen);
  const setActiveTab = useLabStore((s) => s.setActiveTab);
  const setMobileView = useLabStore((s) => s.setMobileView);
  const setNotesModalOpen = useLabStore((s) => s.setNotesModalOpen);

  const desktopSearchRef = useRef<HTMLInputElement>(null);
  const mobileSearchRef = useRef<HTMLInputElement>(null);
  const movesRef = useRef<HTMLDivElement>(null);
  const stagesRef = useRef<HTMLDivElement>(null);
  const phoneCardRef = useRef<HTMLDivElement>(null);
  const tabsAnchorRef = useRef<HTMLDivElement>(null);
  const touchStartRef = useRef<{ x: number; y: number; ignored: boolean }>({
    x: 0,
    y: 0,
    ignored: true,
  });

  const [passedCards, setPassedCards] = useState<{
    moves: boolean;
    stages: boolean;
    phone: boolean;
  }>({
    moves: false,
    stages: false,
    phone: false,
  });

  const showTopQuickBar = passedCards.moves || passedCards.stages || passedCards.phone;

  const rival = rosterMap[activeRivalId] || Object.values(rosterMap)[0];

  // Register offline-first PWA Service Worker
  useEffect(() => {
    const updateSW = registerSW({ immediate: true });
    void updateSW;
  }, []);

  // Track when user scrolls past top 3 cards to reveal the sticky [ Moves | Stages | 10-Sec ] row
  useEffect(() => {
    let rafId = 0;

    const updatePassed = () => {
      rafId = 0;
      const threshold = HEADER_HEIGHT + 12;
      const mRect = movesRef.current?.getBoundingClientRect();
      const sRect = stagesRef.current?.getBoundingClientRect();
      const pRect = phoneCardRef.current?.getBoundingClientRect();

      const nextMoves = Boolean(mRect && mRect.height > 0 && mRect.bottom <= threshold);
      const nextStages = Boolean(sRect && sRect.height > 0 && sRect.bottom <= threshold);
      const nextPhone = Boolean(pRect && pRect.height > 0 && pRect.bottom <= threshold);

      setPassedCards((prev) =>
        prev.moves === nextMoves && prev.stages === nextStages && prev.phone === nextPhone
          ? prev
          : { moves: nextMoves, stages: nextStages, phone: nextPhone }
      );
    };

    const scheduleCheck = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updatePassed);
      }
    };

    updatePassed();
    window.addEventListener('scroll', scheduleCheck, { passive: true });
    window.addEventListener('resize', scheduleCheck, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleCheck);
      window.removeEventListener('resize', scheduleCheck);
    };
  }, [activeRivalId, movesOpen, stagesOpen, phoneCardOpen, mobileView]);

  const jumpToTopCard = useCallback(
    (card: TopCardKey) => {
      if (card === 'moves') setMovesOpen(true);
      if (card === 'stages') setStagesOpen(true);
      if (card === 'phone') setPhoneCardOpen(true);

      // Wait a frame so newly expanded card layout settles before computing scroll target
      window.requestAnimationFrame(() => {
        const ref = card === 'phone' ? phoneCardRef : card === 'stages' ? stagesRef : movesRef;
        const el = ref.current;
        if (!el) return;
        const offset =
          card === 'phone' ? HEADER_HEIGHT + 12 : HEADER_HEIGHT + QUICK_BAR_HEIGHT + 10;
        const y = el.getBoundingClientRect().top + window.scrollY - offset;
        window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
      });
    },
    [setMovesOpen, setStagesOpen, setPhoneCardOpen]
  );

  const switchTab = useCallback(
    (tabName: ActiveTab, scrollToTabs = true) => {
      setActiveTab(tabName);
      if (scrollToTabs && tabsAnchorRef.current) {
        const offset = HEADER_HEIGHT + QUICK_BAR_HEIGHT;
        const y = tabsAnchorRef.current.getBoundingClientRect().top + window.scrollY - offset;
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
      const { notesModalOpen, infoModalOpen, activeLinkPreview, selectedStageId } =
        useLabStore.getState();

      if (e.key === 'Escape') {
        if (!notesModalOpen && !infoModalOpen && !activeLinkPreview && !selectedStageId && isTyping) {
          activeEl?.blur();
        }
        return;
      }

      if (isTyping || notesModalOpen || infoModalOpen || activeLinkPreview || selectedStageId) return;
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

  const quickJumpItems: Array<{
    key: TopCardKey;
    label: string;
    shortLabel?: string;
    isOpen: boolean;
    passed: boolean;
  }> = [
    { key: 'phone', label: '10-Sec', isOpen: phoneCardOpen, passed: passedCards.phone },
    { key: 'stages', label: 'Stages', isOpen: stagesOpen, passed: passedCards.stages },
    {
      key: 'moves',
      label: 'Special Moves',
      shortLabel: 'Moves',
      isOpen: movesOpen,
      passed: passedCards.moves,
    },
  ];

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
            className={`${mobileView === 'roster' ? 'hidden lg:block' : 'block'} pb-16`}
          >
            {/* Zero-Height Sticky Wrapper for Top 3-Card Quick-Jump Header (Zero Layout Shift) */}
            <div className="sticky sticky-subtabs z-40 h-0 overflow-visible pointer-events-none">
              <nav
                aria-label="Jump to Overview Sections"
                aria-hidden={!showTopQuickBar}
                className={`w-full h-[46px] bg-slate-950/95 backdrop-blur-md border-b border-slate-800/90 transition-all duration-150 ${
                  showTopQuickBar
                    ? 'opacity-100 translate-y-0 pointer-events-auto shadow-md shadow-slate-950/60'
                    : 'opacity-0 -translate-y-2 pointer-events-none'
                }`}
              >
                <div className="max-w-5xl mx-auto px-2 sm:px-5 h-full grid grid-cols-3 gap-1 py-1">
                  {quickJumpItems.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      tabIndex={showTopQuickBar ? 0 : -1}
                      onClick={() => jumpToTopCard(item.key)}
                      className={`h-full rounded-xl text-xs sm:text-sm font-bold transition flex items-center justify-center gap-1.5 px-2 border ${
                        item.passed
                          ? 'bg-slate-900/90 text-slate-100 border-slate-700/80 hover:border-cyan-500/55 hover:text-cyan-200'
                          : 'bg-transparent text-slate-400 border-transparent hover:text-slate-100 hover:bg-slate-900'
                      }`}
                    >
                      {item.passed && (
                        <span className="font-mono text-[11px] text-cyan-400" aria-hidden="true">
                          ↑
                        </span>
                      )}
                      {item.shortLabel ? (
                        <>
                          <span className="sm:hidden">{item.shortLabel}</span>
                          <span className="hidden sm:inline">{item.label}</span>
                        </>
                      ) : (
                        <span>{item.label}</span>
                      )}
                      {!item.isOpen && (
                        <span className="font-mono text-[10px] text-slate-400" aria-label="Collapsed">
                          +
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </nav>
            </div>

            {/* Top Section: Identity/Physics -> 10-Sec -> Stages -> Special Moves */}
            <div className="px-3 sm:px-5 pt-4 pb-3 space-y-4 max-w-5xl mx-auto">
              <HeroCard rival={rival} />
              <div ref={phoneCardRef}>
                <PhoneCard rival={rival} />
              </div>
              <div ref={stagesRef}>
                <StageBar rival={rival} />
              </div>
              <div ref={movesRef}>
                <SpecialMovesCard rival={rival} />
              </div>
            </div>

            {/* Sticky Footer until scrolled down, then docks directly under the Top Quick-Jump Bar */}
            <div ref={tabsAnchorRef} id="tabsAnchor" className="h-0" />
            <nav
              id="subTabBar"
              aria-label="Matchup Sections"
              style={{ top: showTopQuickBar ? `${HEADER_HEIGHT + QUICK_BAR_HEIGHT}px` : `${HEADER_HEIGHT}px` }}
              className="sticky bottom-0 z-30 w-full bg-slate-950/95 backdrop-blur-md border-y border-slate-800/90 shadow-[0_-6px_20px_rgba(7,11,20,0.65)]"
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
                      className={`min-h-[44px] rounded-xl text-xs sm:text-sm font-bold transition flex items-center justify-center gap-1.5 px-1.5 sm:px-2 whitespace-nowrap ${
                        active
                          ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/55 shadow-sm'
                          : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900 border border-transparent'
                      }`}
                    >
                      <span className="hidden sm:inline font-mono text-[11px] opacity-75">
                        {t.num}
                      </span>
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

              {/* Character-Specific Matchup Practice & Drills */}
              <MatchupDrillsAccordion rival={rival} />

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

      {/* ? Tabbed Info Modal (Key / Warmup Lab / Patch 1.8.0 / Backup) */}
      <InfoModal />

      {/* Mobile Bottom Sheet & Desktop Anchored Sources Popover */}
      <LinkPreviewSheet />
    </>
  );
}

export default App;
