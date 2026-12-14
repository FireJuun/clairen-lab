import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';
import { CombosDrillsTab } from './components/CombosDrillsTab';
import { ControllerModal } from './components/ControllerModal';
import { DiChecksTab } from './components/DiChecksTab';
import { ExitConfirmDialog } from './components/ExitConfirmDialog';
import { Header } from './components/Header';
import { HeroCard } from './components/HeroCard';
import { InfoModal } from './components/InfoModal';
import { LabNotesAccordion } from './components/LabNotesAccordion';
import { LinkPreviewSheet } from './components/LinkPreviewSheet';
import { MoveHitboxSheet } from './components/MoveHitboxSheet';
import { MovesCard } from './components/MovesCard';
import { NotesModal } from './components/NotesModal';
import { OosTab } from './components/OosTab';
import { DesktopRosterSidebar, MobileRosterGrid } from './components/RosterSidebar';
import { StageBar } from './components/StageBar';
import { ToastContainer } from './components/ToastContainer';
import { getMatchupTabCounts } from './lib/rosterUtils';
import {
  armMobileHistoryGuard,
  getLabHistoryState,
  goBackToMobileRoster,
  initMobileHistory,
  isMobileViewport,
  replaceWithExitSentinel,
} from './lib/mobileHistory';
import { useLabStore } from './store/useLabStore';
import type { ActiveTab } from './types/matchup';

const TAB_ORDER: ActiveTab[] = ['oos', 'combos', 'di'];

const SUBTABS: Array<{
  id: ActiveTab;
  num: string;
  label: string;
  shortLabel: string;
  accentHex: string;
  dotCls: string;
  activeCls: string;
  idleCls: string;
  activeCountCls: string;
  idleCountCls: string;
}> = [
  {
    id: 'oos',
    num: '1 ·',
    label: 'OOS',
    shortLabel: 'OOS',
    accentHex: '#fbbf24',
    dotCls: 'bg-amber-400',
    activeCls: 'bg-amber-500/25 text-amber-100 border-amber-400 shadow-sm shadow-amber-950/60',
    idleCls:
      'bg-amber-500/10 text-amber-200 border-amber-500/40 hover:bg-amber-500/18 hover:border-amber-400/70 hover:text-amber-100',
    activeCountCls: 'bg-amber-400/25 text-amber-100 border border-amber-400/45',
    idleCountCls: 'bg-amber-950/80 text-amber-200 border border-amber-500/35',
  },
  {
    id: 'combos',
    num: '2 ·',
    label: 'Combos & Drills',
    shortLabel: 'Combos',
    accentHex: '#22d3ee',
    dotCls: 'bg-cyan-400',
    activeCls: 'bg-cyan-500/25 text-cyan-100 border-cyan-400 shadow-sm shadow-cyan-950/60',
    idleCls:
      'bg-cyan-500/10 text-cyan-200 border-cyan-500/40 hover:bg-cyan-500/18 hover:border-cyan-400/70 hover:text-cyan-100',
    activeCountCls: 'bg-cyan-400/25 text-cyan-100 border border-cyan-400/45',
    idleCountCls: 'bg-cyan-950/80 text-cyan-200 border border-cyan-500/35',
  },
  {
    id: 'di',
    num: '3 ·',
    label: 'DI Checks',
    shortLabel: 'DI Checks',
    accentHex: '#fb7185',
    dotCls: 'bg-rose-400',
    activeCls: 'bg-rose-500/25 text-rose-100 border-rose-400 shadow-sm shadow-rose-950/60',
    idleCls:
      'bg-rose-500/10 text-rose-200 border-rose-500/40 hover:bg-rose-500/18 hover:border-rose-400/70 hover:text-rose-100',
    activeCountCls: 'bg-rose-400/25 text-rose-100 border border-rose-400/45',
    idleCountCls: 'bg-rose-950/80 text-rose-200 border border-rose-500/35',
  },
];

const HEADER_HEIGHT = 54;
const QUICK_BAR_HEIGHT = 46;

type TopCardKey = 'notes' | 'moves' | 'stages';

const TOP_CARD_THEMES: Record<
  TopCardKey,
  {
    dotCls: string;
    arrowCls: string;
    activeCls: string;
    idleCls: string;
  }
> = {
  notes: {
    dotCls: 'bg-sky-400',
    arrowCls: 'text-sky-300',
    activeCls:
      'bg-sky-500/22 text-sky-100 border-sky-400/75 hover:bg-sky-500/30 hover:border-sky-300 shadow-sm shadow-sky-950/50',
    idleCls:
      'bg-sky-500/12 text-sky-200 border-sky-500/45 hover:bg-sky-500/22 hover:border-sky-400/75 hover:text-sky-100',
  },
  moves: {
    dotCls: 'bg-emerald-400',
    arrowCls: 'text-emerald-300',
    activeCls:
      'bg-emerald-500/22 text-emerald-100 border-emerald-400/75 hover:bg-emerald-500/30 hover:border-emerald-300 shadow-sm shadow-emerald-950/50',
    idleCls:
      'bg-emerald-500/12 text-emerald-200 border-emerald-500/45 hover:bg-emerald-500/22 hover:border-emerald-400/75 hover:text-emerald-100',
  },
  stages: {
    dotCls: 'bg-violet-400',
    arrowCls: 'text-violet-300',
    activeCls:
      'bg-violet-500/22 text-violet-100 border-violet-400/75 hover:bg-violet-500/30 hover:border-violet-300 shadow-sm shadow-violet-950/50',
    idleCls:
      'bg-violet-500/12 text-violet-200 border-violet-500/45 hover:bg-violet-500/22 hover:border-violet-400/75 hover:text-violet-100',
  },
};

export function App() {
  const rosterMap = useLabStore((s) => s.rosterMap);
  const activeRivalId = useLabStore((s) => s.activeRivalId);
  const activeTab = useLabStore((s) => s.activeTab);
  const mobileView = useLabStore((s) => s.mobileView);
  const notesOpen = useLabStore((s) => s.notesOpen);
  const movesOpen = useLabStore((s) => s.movesOpen);
  const stagesOpen = useLabStore((s) => s.stagesOpen);
  const setNotesOpen = useLabStore((s) => s.setNotesOpen);
  const setMovesOpen = useLabStore((s) => s.setMovesOpen);
  const setStagesOpen = useLabStore((s) => s.setStagesOpen);
  const setActiveTab = useLabStore((s) => s.setActiveTab);
  const setMobileView = useLabStore((s) => s.setMobileView);
  const setNotesModalOpen = useLabStore((s) => s.setNotesModalOpen);
  const setControllerModalOpen = useLabStore((s) => s.setControllerModalOpen);
  const personalDiCount = useLabStore((s) => s.personalDiChecks[activeRivalId]?.length ?? 0);
  const personalCombos = useLabStore((s) => s.personalCombos);

  const desktopSearchRef = useRef<HTMLInputElement>(null);
  const mobileSearchRef = useRef<HTMLInputElement>(null);
  const notesRef = useRef<HTMLDivElement>(null);
  const movesRef = useRef<HTMLDivElement>(null);
  const stagesRef = useRef<HTMLDivElement>(null);
  const tabsAnchorRef = useRef<HTMLDivElement>(null);
  const tabButtonRefs = useRef<Record<ActiveTab, HTMLButtonElement | null>>({
    di: null,
    oos: null,
    combos: null,
  });
  const touchStartRef = useRef<{ x: number; y: number; ignored: boolean }>({
    x: 0,
    y: 0,
    ignored: true,
  });

  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);
  const exitConfirmOpenRef = useRef(false);
  const allowExitRef = useRef(false);
  const exitFallbackTimerRef = useRef<number | null>(null);

  const [passedCards, setPassedCards] = useState<{
    notes: boolean;
    moves: boolean;
    stages: boolean;
  }>({
    notes: false,
    moves: false,
    stages: false,
  });

  const rival = rosterMap[activeRivalId] || Object.values(rosterMap)[0];

  const personalComboCount = useMemo(
    () => personalCombos.filter((c) => c.targetRivals.includes(activeRivalId)).length,
    [personalCombos, activeRivalId]
  );

  const counts = useMemo(
    () => (rival ? getMatchupTabCounts(rival, personalDiCount, personalComboCount) : null),
    [rival, personalDiCount, personalComboCount]
  );

  // Register offline-first PWA Service Worker
  useEffect(() => {
    const updateSW = registerSW({ immediate: true });
    void updateSW;
  }, []);

  // Mobile Back Button Navigation:
  // - Character page -> Back returns to Character Select (Main page)
  // - Main page -> Back opens Exit Confirmation Dialog
  useEffect(() => {
    const { mobileView: initialView, activeRivalId: initialRival } = useLabStore.getState();
    initMobileHistory(initialView, initialRival);

    const onUserInteraction = () => {
      if (exitConfirmOpenRef.current || allowExitRef.current) return;
      const { mobileView: curView, activeRivalId: curRival } = useLabStore.getState();
      armMobileHistoryGuard(curView, curRival);
    };

    const onPopState = (event: PopStateEvent) => {
      if (allowExitRef.current) return;
      if (!isMobileViewport()) return;

      // Fallback for mobile browsers without native <dialog> CloseWatcher: close topmost open modal/sheet first
      const openDialogs = Array.from(
        document.querySelectorAll<HTMLDialogElement>('dialog[open]:not([data-exit-confirm])')
      );
      if (openDialogs.length > 0) {
        openDialogs[openDialogs.length - 1].close();
        try {
          window.history.forward();
        } catch {
          // ignore
        }
        return;
      }

      const state = getLabHistoryState(event.state);
      const prevView = useLabStore.getState().mobileView;

      if (state?.view === 'detail') {
        exitConfirmOpenRef.current = false;
        setExitConfirmOpen(false);
        useLabStore.getState().restoreFromHistory('detail', state.rivalId);
        return;
      }

      if (state?.view === 'roster') {
        exitConfirmOpenRef.current = false;
        setExitConfirmOpen(false);
        useLabStore.getState().restoreFromHistory('roster');
        if (prevView === 'detail') {
          window.scrollTo({ top: 0, behavior: 'auto' });
        }
        return;
      }

      if (state?.view === 'detail-deep-base') {
        exitConfirmOpenRef.current = false;
        setExitConfirmOpen(false);
        useLabStore.getState().restoreFromHistory('roster');
        replaceWithExitSentinel();
        window.scrollTo({ top: 0, behavior: 'auto' });
        return;
      }

      if (prevView === 'detail') {
        exitConfirmOpenRef.current = false;
        setExitConfirmOpen(false);
        useLabStore.getState().restoreFromHistory('roster');
        replaceWithExitSentinel();
        window.scrollTo({ top: 0, behavior: 'auto' });
        return;
      }

      // Main page Back -> confirm app exit
      exitConfirmOpenRef.current = true;
      setExitConfirmOpen(true);
    };

    const capturePassive: AddEventListenerOptions = { capture: true, passive: true };
    window.addEventListener('touchend', onUserInteraction, capturePassive);
    window.addEventListener('pointerup', onUserInteraction, capturePassive);
    window.addEventListener('keydown', onUserInteraction, capturePassive);
    window.addEventListener('click', onUserInteraction, capturePassive);
    window.addEventListener('popstate', onPopState);

    return () => {
      if (exitFallbackTimerRef.current !== null) {
        window.clearTimeout(exitFallbackTimerRef.current);
      }
      window.removeEventListener('touchend', onUserInteraction, capturePassive);
      window.removeEventListener('pointerup', onUserInteraction, capturePassive);
      window.removeEventListener('keydown', onUserInteraction, capturePassive);
      window.removeEventListener('click', onUserInteraction, capturePassive);
      window.removeEventListener('popstate', onPopState);
    };
  }, []);

  const handleStayInApp = useCallback(() => {
    exitConfirmOpenRef.current = false;
    setExitConfirmOpen(false);
    if (getLabHistoryState()?.view === 'exit-sentinel') {
      try {
        window.history.forward();
      } catch {
        // ignore
      }
    }
  }, []);

  const handleConfirmExit = useCallback(() => {
    allowExitRef.current = true;
    exitConfirmOpenRef.current = false;
    setExitConfirmOpen(false);

    try {
      window.history.back();
    } catch {
      // ignore
    }

    if (exitFallbackTimerRef.current !== null) {
      window.clearTimeout(exitFallbackTimerRef.current);
    }
    exitFallbackTimerRef.current = window.setTimeout(() => {
      try {
        window.close();
      } catch {
        // ignore
      }
      exitFallbackTimerRef.current = window.setTimeout(() => {
        allowExitRef.current = false;
        useLabStore.getState().showToast('Press Back again to exit.');
      }, 120);
    }, 150);
  }, []);

  // Track which top overview cards have scrolled above the permanent [ Notes | Moves | Stages ] bar
  useEffect(() => {
    let rafId = 0;

    const updatePassed = () => {
      rafId = 0;
      const threshold = HEADER_HEIGHT + QUICK_BAR_HEIGHT + 8;
      const nRect = notesRef.current?.getBoundingClientRect();
      const mRect = movesRef.current?.getBoundingClientRect();
      const sRect = stagesRef.current?.getBoundingClientRect();

      const nextNotes = Boolean(nRect && nRect.height > 0 && nRect.bottom <= threshold);
      const nextMoves = Boolean(mRect && mRect.height > 0 && mRect.bottom <= threshold);
      const nextStages = Boolean(sRect && sRect.height > 0 && sRect.bottom <= threshold);

      setPassedCards((prev) =>
        prev.notes === nextNotes && prev.moves === nextMoves && prev.stages === nextStages
          ? prev
          : { notes: nextNotes, moves: nextMoves, stages: nextStages }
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
  }, [activeRivalId, notesOpen, movesOpen, stagesOpen, mobileView]);

  const jumpToTopCard = useCallback(
    (card: TopCardKey) => {
      if (card === 'notes') setNotesOpen(true);
      if (card === 'moves') setMovesOpen(true);
      if (card === 'stages') setStagesOpen(true);

      // Wait a frame so newly expanded card layout settles before computing scroll target
      window.requestAnimationFrame(() => {
        const ref = card === 'notes' ? notesRef : card === 'moves' ? movesRef : stagesRef;
        const el = ref.current;
        if (!el) return;
        const offset = HEADER_HEIGHT + QUICK_BAR_HEIGHT + 10;
        const y = el.getBoundingClientRect().top + window.scrollY - offset;
        window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
      });
    },
    [setNotesOpen, setMovesOpen, setStagesOpen]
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

  // Accessible arrow-key navigation inside tablist (selection by activation since tab changes URL)
  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    const currentId = target?.getAttribute('data-tab-id') as ActiveTab | null;
    if (!currentId) return;
    const idx = TAB_ORDER.indexOf(currentId);
    if (idx === -1) return;

    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % TAB_ORDER.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + TAB_ORDER.length) % TAB_ORDER.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = TAB_ORDER.length - 1;

    if (nextIdx !== null) {
      e.preventDefault();
      tabButtonRefs.current[TAB_ORDER[nextIdx]]?.focus();
    }
  };

  // Global Keyboard Hotkeys: / (search), 1/2/3 (tabs), n (notes), Escape (blur input)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement as HTMLElement | null;
      const tag = (activeEl?.tagName || '').toLowerCase();
      const isTyping = tag === 'input' || tag === 'textarea';
      const {
        notesModalOpen,
        infoModalOpen,
        controllerModalOpen,
        activeLinkPreview,
        selectedStageId,
        activeMoveCode,
      } = useLabStore.getState();
      const hasOpenDialog = Boolean(document.querySelector('dialog[open]'));

      if (e.key === 'Escape') {
        if (
          !hasOpenDialog &&
          !notesModalOpen &&
          !infoModalOpen &&
          !controllerModalOpen &&
          !activeLinkPreview &&
          !selectedStageId &&
          !activeMoveCode &&
          isTyping
        ) {
          activeEl?.blur();
        }
        return;
      }

      if (
        isTyping ||
        hasOpenDialog ||
        notesModalOpen ||
        infoModalOpen ||
        controllerModalOpen ||
        activeLinkPreview ||
        selectedStageId ||
        activeMoveCode
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === '/') {
        e.preventDefault();
        if (window.innerWidth < 1024) {
          goBackToMobileRoster(() => setMobileView('roster'));
          window.setTimeout(() => mobileSearchRef.current?.focus(), 20);
        } else {
          desktopSearchRef.current?.focus();
        }
      } else if (e.key === '1') {
        switchTab('oos', true);
      } else if (e.key === '2') {
        switchTab('combos', true);
      } else if (e.key === '3') {
        switchTab('di', true);
      } else if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        setNotesModalOpen(true);
      } else if (e.key === 'c' || e.key === 'C') {
        e.preventDefault();
        setControllerModalOpen(true);
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [setControllerModalOpen, setMobileView, setNotesModalOpen, switchTab]);

  // Horizontal Touch-Swipe inside Matchup Content
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) {
      touchStartRef.current = { x: 0, y: 0, ignored: true };
      return;
    }
    const target = e.target as HTMLElement | null;
    if (
      !target ||
      target.closest('[data-no-swipe]') ||
      target.closest('textarea') ||
      target.closest('input') ||
      target.closest('select')
    ) {
      touchStartRef.current = { x: 0, y: 0, ignored: true };
      return;
    }

    // Only block swipe if an ancestor inside the swipe zone actually scrolls horizontally
    let node: HTMLElement | null = target;
    while (node && node.id !== 'tabSwipeZone') {
      if (node.scrollWidth > node.clientWidth + 4) {
        const overflowX = window.getComputedStyle(node).overflowX;
        if (overflowX === 'auto' || overflowX === 'scroll') {
          touchStartRef.current = { x: 0, y: 0, ignored: true };
          return;
        }
      }
      node = node.parentElement;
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
    if (Math.abs(dx) > 38 && Math.abs(dx) > Math.abs(dy) * 1.15) {
      const curIdx = TAB_ORDER.indexOf(activeTab);
      if (dx < 0 && curIdx < TAB_ORDER.length - 1) {
        switchTab(TAB_ORDER[curIdx + 1], false);
      } else if (dx > 0 && curIdx > 0) {
        switchTab(TAB_ORDER[curIdx - 1], false);
      }
    }
  };

  if (!rival || !counts) return null;

  const quickJumpItems: Array<{
    key: TopCardKey;
    label: string;
    isOpen: boolean;
    passed: boolean;
  }> = [
    { key: 'notes', label: 'Notes', isOpen: notesOpen, passed: passedCards.notes },
    { key: 'moves', label: 'Moves', isOpen: movesOpen, passed: passedCards.moves },
    { key: 'stages', label: 'Stages', isOpen: stagesOpen, passed: passedCards.stages },
  ];

  const tabCounts: Record<ActiveTab, number> = {
    di: counts.di,
    oos: counts.oos,
    combos: counts.cd,
  };

  return (
    <>
      {/* Floating Toast Notification */}
      <ToastContainer />

      {/* Top Fixed Main Header (54px, Single Line) */}
      <Header rival={rival} />

      {/* Main Shell (Desktop 260px Sidebar + Content Area) */}
      <div className="w-full max-w-[1440px] mx-auto flex items-start min-h-[calc(100vh-54px)]">
        {/* Desktop Persistent 260px Roster Sidebar */}
        <DesktopRosterSidebar searchInputRef={desktopSearchRef} />

        {/* Right Workspace (Mobile Roster Grid OR Matchup Guide) */}
        <main className="flex-1 min-w-0 w-full">
          <MobileRosterGrid searchInputRef={mobileSearchRef} />

          <section
            id="matchupView"
            className={`${mobileView === 'roster' ? 'hidden lg:block' : 'block'} pb-24 lg:pb-16`}
          >
            {/* Permanent Sticky Top Overview Tab Bar [ Notes | Moves | Stages ] */}
            <div className="sticky sticky-subtabs top-quick-sticky z-40 w-full">
              <nav
                id="topQuickNav"
                aria-label="Jump to Overview Sections"
                className="top-quick-nav w-full h-[46px] bg-slate-950/95 backdrop-blur-md border-b border-slate-800/90 transition-shadow duration-150"
              >
                <div className="max-w-5xl mx-auto px-2 sm:px-5 h-full grid grid-cols-3 gap-1.5 py-1">
                  {quickJumpItems.map((item) => {
                    const theme = TOP_CARD_THEMES[item.key];
                    const highlighted = item.passed || item.isOpen;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => jumpToTopCard(item.key)}
                        className={`h-full rounded-xl text-xs sm:text-sm font-extrabold transition flex items-center justify-center gap-1.5 px-2 border cursor-pointer ${
                          highlighted ? theme.activeCls : theme.idleCls
                        }`}
                      >
                        {item.passed ? (
                          <span className={`font-mono text-[11px] ${theme.arrowCls}`} aria-hidden="true">
                            ↑
                          </span>
                        ) : (
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${theme.dotCls}`}
                            aria-hidden="true"
                          />
                        )}
                        <span>{item.label}</span>
                        {!item.isOpen && (
                          <span className="font-mono text-[10px] opacity-80" aria-label="Collapsed">
                            +
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </nav>
            </div>

            {/* Top Overview: Character Identity/Physics -> Notes -> Moves -> Stages */}
            <div className="px-3 sm:px-5 pt-3.5 pb-3 space-y-3.5 max-w-5xl mx-auto">
              <HeroCard rival={rival} />
              <div ref={notesRef}>
                <LabNotesAccordion rival={rival} />
              </div>
              <div ref={movesRef}>
                <MovesCard rival={rival} />
              </div>
              <div ref={stagesRef}>
                <StageBar rival={rival} />
              </div>
            </div>

            {/* Sticky Footer until scrolled down (tap to jump down), then docks directly under [ Notes | Moves | Stages ] */}
            <div ref={tabsAnchorRef} id="tabsAnchor" className="h-0" />
            <div
              id="subTabBar"
              style={{
                top: `${HEADER_HEIGHT + QUICK_BAR_HEIGHT}px`,
              }}
              className="sticky bottom-0 z-30 w-full bg-slate-950/95 backdrop-blur-md border-y border-slate-800/90 shadow-[0_-6px_20px_rgba(7,11,20,0.65)]"
            >
              <div
                role="tablist"
                aria-label="Matchup Sections"
                onKeyDown={handleTabKeyDown}
                className="max-w-5xl mx-auto px-2 sm:px-5 grid grid-cols-3 gap-1.5 py-1"
              >
                {SUBTABS.map((t) => {
                  const active = activeTab === t.id;
                  const count = tabCounts[t.id];
                  return (
                    <button
                      key={t.id}
                      ref={(el) => {
                        tabButtonRefs.current[t.id] = el;
                      }}
                      id={`tab-${t.id}`}
                      type="button"
                      role="tab"
                      data-tab-id={t.id}
                      aria-selected={active}
                      tabIndex={active ? 0 : -1}
                      onClick={() => switchTab(t.id, true)}
                      style={{ '--tab-accent': t.accentHex } as React.CSSProperties}
                      className={`lab-tab min-h-[44px] rounded-xl text-xs sm:text-sm font-extrabold border transition flex items-center justify-center gap-1.5 px-1.5 sm:px-2.5 whitespace-nowrap cursor-pointer ${
                        active ? t.activeCls : t.idleCls
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${t.dotCls}`}
                        aria-hidden="true"
                      />
                      <span className="hidden sm:inline font-mono text-[11px] opacity-80">
                        {t.num}
                      </span>
                      <span className="sm:hidden">{t.shortLabel}</span>
                      <span className="hidden sm:inline">{t.label}</span>
                      {count > 0 && (
                        <span
                          className={`font-mono text-[10px] px-1.5 py-0.5 rounded-md tabular-nums ${
                            active ? t.activeCountCls : t.idleCountCls
                          }`}
                        >
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Swipeable Tab Panel Content */}
            <div
              id="tabSwipeZone"
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              className="max-w-5xl mx-auto px-3 sm:px-5 pt-4 min-h-[45vh] touch-pan-y space-y-5"
            >
              <div
                key={`${rival.id}-${activeTab}`}
                role="tabpanel"
                aria-labelledby={`tab-${activeTab}`}
                className="tab-animate space-y-5"
              >
                {activeTab === 'di' && <DiChecksTab rival={rival} />}
                {activeTab === 'oos' && <OosTab rival={rival} />}
                {activeTab === 'combos' && <CombosDrillsTab rival={rival} />}
              </div>
            </div>
          </section>
        </main>
      </div>

      {/* Mobile Bottom-Right Floating "All Characters" Button (mirrors top-left #mobileGridBtn) */}
      {mobileView === 'detail' && (
        <button
          id="mobileGridFab"
          type="button"
          onClick={() => {
            goBackToMobileRoster(() => setMobileView('roster'));
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          aria-label="All Characters"
          title="All Characters"
          className="lg:hidden fixed bottom-5 right-4 z-40 w-[52px] h-[52px] rounded-2xl bg-slate-900/95 backdrop-blur-md border border-cyan-500/55 hover:border-cyan-400 active:scale-95 text-cyan-300 shadow-xl shadow-slate-950/90 flex items-center justify-center transition cursor-pointer"
        >
          <svg
            className="w-5 h-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="3" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="3" width="7" height="7" rx="1.5" />
            <rect x="3" y="14" width="7" height="7" rx="1.5" />
            <rect x="14" y="14" width="7" height="7" rx="1.5" />
          </svg>
        </button>
      )}

      {/* Live Dragdown Hitboxes Bottom Sheet */}
      <MoveHitboxSheet rival={rival} />

      {/* Quick Lab Notes Overlay Modal */}
      <NotesModal rival={rival} />

      {/* Local RoA2 Controller Settings Modal */}
      <ControllerModal />

      {/* ? Tabbed Info Modal (Key / Warmup Lab / Trust & Sources / Backup) */}
      <InfoModal />

      {/* Mobile Bottom Sheet & Desktop Anchored Sources Popover */}
      <LinkPreviewSheet />

      {/* Mobile Main-Page Back Exit Confirmation Dialog */}
      <ExitConfirmDialog
        open={exitConfirmOpen}
        onStay={handleStayInApp}
        onConfirmExit={handleConfirmExit}
      />
    </>
  );
}

export default App;
