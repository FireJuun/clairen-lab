import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  armMobileHistoryGuard,
  getLabHistoryState,
  goBackToMobileRoster,
  initMobileHistory,
  isMobileViewport,
  pushMobileDetailHistory,
  replaceWithExitSentinel,
} from './mobileHistory';

interface MockEntry {
  state: unknown;
  url: string;
}

function createMockWindow(initialUrl: string, innerWidth: number) {
  const entries: MockEntry[] = [{ state: null, url: initialUrl }];
  let index = 0;

  const history = {
    get state() {
      return entries[index]?.state ?? null;
    },
    get length() {
      return entries.length;
    },
    replaceState(state: unknown, _title: string, url?: string | URL | null) {
      entries[index] = {
        state,
        url: url ? new URL(String(url), entries[index].url).href : entries[index].url,
      };
    },
    pushState(state: unknown, _title: string, url?: string | URL | null) {
      entries.splice(index + 1);
      entries.push({
        state,
        url: url ? new URL(String(url), entries[index].url).href : entries[index].url,
      });
      index = entries.length - 1;
    },
    back: vi.fn(() => {
      if (index > 0) index -= 1;
    }),
    forward: vi.fn(() => {
      if (index < entries.length - 1) index += 1;
    }),
  };

  const location = {
    get href() {
      return entries[index].url;
    },
  };

  return {
    innerWidth,
    history,
    location,
    entries,
    getIndex: () => index,
  };
}

describe('mobileHistory state machine', () => {
  const origWindow = globalThis.window;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    Object.defineProperty(globalThis, 'window', {
      value: origWindow,
      configurable: true,
      writable: true,
    });
  });

  it('seeds exit-sentinel on mobile roster load, arms roster on first interaction, and pushes detail cleanly', () => {
    const mockWin = createMockWindow('https://clairen-lab.web.app/', 390);
    Object.defineProperty(globalThis, 'window', {
      value: mockWin,
      configurable: true,
      writable: true,
    });

    expect(isMobileViewport()).toBe(true);
    initMobileHistory('roster', 'loxodont');
    expect(mockWin.entries).toHaveLength(1);
    expect(getLabHistoryState()).toEqual({ __clairenLab: true, view: 'exit-sentinel' });

    // First user interaction pushes roster above exit-sentinel (non-skippable)
    armMobileHistoryGuard('roster', 'loxodont');
    expect(mockWin.entries).toHaveLength(2);
    expect(getLabHistoryState()).toEqual({ __clairenLab: true, view: 'roster' });

    // Subsequent interactions do not duplicate roster entries
    armMobileHistoryGuard('roster', 'loxodont');
    expect(mockWin.entries).toHaveLength(2);

    // Selecting a character pushes detail
    pushMobileDetailHistory('zetterburn', 'oos');
    expect(mockWin.entries).toHaveLength(3);
    expect(getLabHistoryState()).toEqual({
      __clairenLab: true,
      view: 'detail',
      rivalId: 'zetterburn',
    });
    expect(mockWin.location.href).toContain('rival=zetterburn');

    // Switching rival inside detail replaces detail so Back still returns straight to roster
    pushMobileDetailHistory('maypul', 'oos');
    expect(mockWin.entries).toHaveLength(3);
    expect(getLabHistoryState()).toEqual({
      __clairenLab: true,
      view: 'detail',
      rivalId: 'maypul',
    });

    // Returning via UI button uses history.back() to stay aligned with hardware Back
    const fallback = vi.fn();
    goBackToMobileRoster(fallback);
    expect(mockWin.history.back).toHaveBeenCalledTimes(1);
    expect(fallback).not.toHaveBeenCalled();
    expect(getLabHistoryState()).toEqual({ __clairenLab: true, view: 'roster' });

    // Next back lands on exit-sentinel (which triggers Exit Confirm in App)
    mockWin.history.back();
    expect(getLabHistoryState()).toEqual({ __clairenLab: true, view: 'exit-sentinel' });
  });

  it('handles deep-linked mobile character page by returning to exit-sentinel roster cleanly', () => {
    const mockWin = createMockWindow('https://clairen-lab.web.app/?rival=kragg&tab=di', 390);
    Object.defineProperty(globalThis, 'window', {
      value: mockWin,
      configurable: true,
      writable: true,
    });

    initMobileHistory('detail', 'kragg');
    expect(getLabHistoryState()).toEqual({
      __clairenLab: true,
      view: 'detail-deep-base',
      rivalId: 'kragg',
    });

    armMobileHistoryGuard('detail', 'kragg');
    expect(mockWin.entries).toHaveLength(2);
    expect(getLabHistoryState()).toEqual({
      __clairenLab: true,
      view: 'detail',
      rivalId: 'kragg',
    });

    mockWin.history.back();
    expect(getLabHistoryState()?.view).toBe('detail-deep-base');
    replaceWithExitSentinel();
    expect(getLabHistoryState()).toEqual({ __clairenLab: true, view: 'exit-sentinel' });
    expect(mockWin.location.href).toBe('https://clairen-lab.web.app/');
  });

  it('does not touch history on desktop viewports (>= 1024px)', () => {
    const mockWin = createMockWindow('https://clairen-lab.web.app/', 1280);
    Object.defineProperty(globalThis, 'window', {
      value: mockWin,
      configurable: true,
      writable: true,
    });

    expect(isMobileViewport()).toBe(false);
    initMobileHistory('detail', 'loxodont');
    armMobileHistoryGuard('detail', 'loxodont');
    expect(getLabHistoryState()).toBeNull();
    expect(mockWin.entries).toHaveLength(1);
  });
});
