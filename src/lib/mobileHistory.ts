import type { ActiveTab } from '../types/matchup';

export type LabHistoryView = 'exit-sentinel' | 'roster' | 'detail' | 'detail-deep-base';

export interface LabHistoryState {
  __clairenLab: true;
  view: LabHistoryView;
  rivalId?: string;
}

export function isMobileViewport(): boolean {
  return typeof window !== 'undefined' && window.innerWidth < 1024;
}

export function getLabHistoryState(rawState?: unknown): LabHistoryState | null {
  const candidate =
    rawState !== undefined
      ? rawState
      : typeof window !== 'undefined'
        ? window.history.state
        : null;
  if (
    candidate &&
    typeof candidate === 'object' &&
    (candidate as Partial<LabHistoryState>).__clairenLab === true &&
    typeof (candidate as Partial<LabHistoryState>).view === 'string'
  ) {
    return candidate as LabHistoryState;
  }
  return null;
}

export function buildRivalUrl(rivalId: string, tab: ActiveTab): string {
  if (typeof window === 'undefined') return '';
  try {
    const url = new URL(window.location.href);
    url.searchParams.set('rival', rivalId);
    url.searchParams.set('tab', tab);
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return window.location.href;
  }
}

export function buildRosterUrl(): string {
  if (typeof window === 'undefined') return '';
  try {
    const url = new URL(window.location.href);
    url.searchParams.delete('rival');
    url.searchParams.delete('tab');
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return window.location.href;
  }
}

/**
 * Seeds the base history entry on mobile without calling pushState before user activation
 * (avoiding Chromium's History Manipulation Intervention marking the entry as skippable).
 */
export function initMobileHistory(initialView: 'roster' | 'detail', activeRivalId: string): void {
  if (!isMobileViewport()) return;
  if (getLabHistoryState()) return;
  try {
    const state: LabHistoryState =
      initialView === 'detail'
        ? { __clairenLab: true, view: 'detail-deep-base', rivalId: activeRivalId }
        : { __clairenLab: true, view: 'exit-sentinel' };
    window.history.replaceState(state, '', window.location.href);
  } catch {
    // Ignore history errors in restricted contexts
  }
}

/**
 * Arms a real, non-skippable history entry on the user's first activation gesture so
 * pressing phone Back from the Main page lands on `exit-sentinel` (triggering Exit Confirm)
 * and pressing phone Back from a deep-linked Character page returns to the Character Select page.
 */
export function armMobileHistoryGuard(
  currentView: 'roster' | 'detail',
  activeRivalId: string
): void {
  if (!isMobileViewport()) return;
  try {
    let cur = getLabHistoryState();
    if (!cur) {
      initMobileHistory(currentView, activeRivalId);
      cur = getLabHistoryState();
    }
    if (currentView === 'roster' && cur?.view === 'exit-sentinel') {
      const next: LabHistoryState = { __clairenLab: true, view: 'roster' };
      window.history.pushState(next, '', buildRosterUrl());
    } else if (currentView === 'detail' && cur?.view === 'detail-deep-base') {
      const next: LabHistoryState = {
        __clairenLab: true,
        view: 'detail',
        rivalId: activeRivalId,
      };
      window.history.pushState(next, '', window.location.href);
    }
  } catch {
    // Ignore history errors in restricted contexts
  }
}

/**
 * Pushes (or updates) the mobile Character Page history entry so phone Back returns to roster.
 */
export function pushMobileDetailHistory(rivalId: string, tab: ActiveTab): void {
  if (typeof window === 'undefined') return;
  const targetUrl = buildRivalUrl(rivalId, tab);
  try {
    const cur = getLabHistoryState();
    const nextState: LabHistoryState = {
      __clairenLab: true,
      view: 'detail',
      rivalId,
    };
    if (cur?.view === 'detail') {
      window.history.replaceState(nextState, '', targetUrl);
    } else {
      window.history.pushState(nextState, '', targetUrl);
    }
  } catch {
    // Ignore history errors in restricted contexts
  }
}

/**
 * Navigates back to the mobile Character Select page while keeping browser history aligned.
 */
export function goBackToMobileRoster(fallbackSetRoster: () => void): void {
  if (isMobileViewport() && getLabHistoryState()?.view === 'detail') {
    try {
      window.history.back();
      return;
    } catch {
      // Fall back to direct state update
    }
  }
  fallbackSetRoster();
}

export function replaceWithExitSentinel(): void {
  if (typeof window === 'undefined') return;
  try {
    const next: LabHistoryState = { __clairenLab: true, view: 'exit-sentinel' };
    window.history.replaceState(next, '', buildRosterUrl());
  } catch {
    // Ignore history errors in restricted contexts
  }
}
