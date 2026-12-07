import React, { useEffect, useMemo, useRef } from 'react';
import {
  ELEM_STYLES,
  SORT_PILLS,
  getRosterSubtitle,
  getSortedRivals,
} from '../lib/rosterUtils';
import { useLabStore } from '../store/useLabStore';

function SortPillsRow() {
  const sortBy = useLabStore((s) => s.sortBy);
  const sortDir = useLabStore((s) => s.sortDir);
  const toggleSort = useLabStore((s) => s.toggleSort);
  const arrow = sortDir === 'asc' ? '↑' : '↓';

  return (
    <div className="flex flex-wrap gap-1.5">
      {SORT_PILLS.map((p) => {
        const active = sortBy === p.id;
        return (
          <button
            key={p.id}
            type="button"
            onClick={() => toggleSort(p.id)}
            className={`min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-semibold border transition flex items-center gap-1 ${active
                ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/55'
                : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200 hover:border-slate-700'
              }`}
          >
            <span>{p.label}</span>
            {active && <span className="font-mono text-[11px] text-cyan-300">{arrow}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function DesktopRosterSidebar({
  searchInputRef,
}: {
  searchInputRef: React.RefObject<HTMLInputElement | null>;
}) {
  const rosterMap = useLabStore((s) => s.rosterMap);
  const activeRivalId = useLabStore((s) => s.activeRivalId);
  const search = useLabStore((s) => s.search);
  const setSearch = useLabStore((s) => s.setSearch);
  const sortBy = useLabStore((s) => s.sortBy);
  const sortDir = useLabStore((s) => s.sortDir);
  const notes = useLabStore((s) => s.notes);
  const personalDiChecks = useLabStore((s) => s.personalDiChecks);
  const personalCombos = useLabStore((s) => s.personalCombos);
  const selectRival = useLabStore((s) => s.selectRival);

  const personalComboCountsByRival = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const combo of personalCombos) {
      for (const id of combo.targetRivals) {
        counts[id] = (counts[id] || 0) + 1;
      }
    }
    return counts;
  }, [personalCombos]);

  const rosterList = useMemo(() => Object.values(rosterMap), [rosterMap]);
  const rivals = useMemo(
    () => getSortedRivals(rosterList, sortBy, sortDir, search),
    [rosterList, sortBy, sortDir, search]
  );

  const handleSelect = (id: string) => {
    selectRival(id, false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <aside
      id="desktopSidebar"
      className="hidden lg:flex flex-col w-[260px] shrink-0 sticky top-[54px] h-[calc(100vh-54px)] bg-slate-925 border-r border-slate-800/90"
    >
      <div className="p-3 border-b border-slate-800/80 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
            Opponents ({rosterList.length})
          </span>
          <span className="text-[11px] font-mono text-slate-500">Press / to search</span>
        </div>

        <div className="relative">
          <svg
            className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <line x1="20" y1="20" x2="16.65" y2="16.65" />
          </svg>
          <input
            ref={searchInputRef}
            id="desktopSearch"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter rival..."
            autoComplete="off"
            className="w-full min-h-[44px] pl-9 pr-8 rounded-xl bg-slate-900 border border-slate-800 focus:border-cyan-500/70 focus:outline-none text-sm text-slate-100 placeholder:text-slate-500 transition"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg text-slate-400 hover:text-slate-200 flex items-center justify-center"
            >
              ×
            </button>
          )}
        </div>

        <SortPillsRow />
      </div>

      <div className="flex-1 overflow-y-auto thin-scroll p-2.5 space-y-1.5">
        {!rivals.length ? (
          <div className="p-4 text-center text-sm text-slate-500">
            No rivals match "{search}".
          </div>
        ) : (
          rivals.map((r) => {
            const active = r.id === activeRivalId;
            const es = ELEM_STYLES[r.elem];
            const personalDiCount = personalDiChecks[r.id]?.length ?? 0;
            const personalComboCount = personalComboCountsByRival[r.id] ?? 0;
            const sub = getRosterSubtitle(r, sortBy, personalDiCount, personalComboCount);
            const hasNote = Boolean(notes[r.id] && notes[r.id].trim());

            return (
              <button
                key={r.id}
                type="button"
                onClick={() => handleSelect(r.id)}
                className={`w-full min-h-[52px] px-2.5 py-2 rounded-xl border text-left flex items-center gap-2.5 transition relative cursor-pointer ${active
                    ? 'bg-slate-800/90 border-cyan-500/60 shadow-md shadow-cyan-950/30'
                    : 'bg-slate-900/55 border-slate-800/70 hover:bg-slate-900 hover:border-slate-700'
                  }`}
              >
                <span
                  className={`w-9 h-9 rounded-lg font-mono font-bold text-xs flex items-center justify-center shrink-0 border ${es.mono}`}
                >
                  {r.code}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-sm text-slate-100 truncate">{r.name}</span>
                    {hasNote && (
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0"
                        title="Has saved lab notes"
                      />
                    )}
                  </div>
                  {sub && (
                    <div className="text-[11px] font-mono text-slate-400 truncate">{sub}</div>
                  )}
                </div>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
}

const LONG_PRESS_MS = 420;
const LONG_PRESS_MOVE_PX = 10;

export function MobileRosterGrid({
  searchInputRef,
}: {
  searchInputRef: React.RefObject<HTMLInputElement | null>;
}) {
  const rosterMap = useLabStore((s) => s.rosterMap);
  const activeRivalId = useLabStore((s) => s.activeRivalId);
  const mobileView = useLabStore((s) => s.mobileView);
  const search = useLabStore((s) => s.search);
  const setSearch = useLabStore((s) => s.setSearch);
  const sortBy = useLabStore((s) => s.sortBy);
  const sortDir = useLabStore((s) => s.sortDir);
  const notes = useLabStore((s) => s.notes);
  const personalDiChecks = useLabStore((s) => s.personalDiChecks);
  const personalCombos = useLabStore((s) => s.personalCombos);
  const selectRival = useLabStore((s) => s.selectRival);
  const selectRivalOnly = useLabStore((s) => s.selectRivalOnly);
  const showToast = useLabStore((s) => s.showToast);

  const personalComboCountsByRival = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const combo of personalCombos) {
      for (const id of combo.targetRivals) {
        counts[id] = (counts[id] || 0) + 1;
      }
    }
    return counts;
  }, [personalCombos]);

  const longPressTimerRef = useRef<number | null>(null);
  const pressOriginRef = useRef<{ x: number; y: number } | null>(null);
  const suppressClickRivalRef = useRef<string | null>(null);

  const clearLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    pressOriginRef.current = null;
  };

  useEffect(() => () => clearLongPress(), []);

  const rosterList = useMemo(() => Object.values(rosterMap), [rosterMap]);
  const rivals = useMemo(
    () => getSortedRivals(rosterList, sortBy, sortDir, search),
    [rosterList, sortBy, sortDir, search]
  );

  const handleSelect = (id: string) => {
    selectRival(id, true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    rivalId: string,
    rivalName: string
  ) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    clearLongPress();
    suppressClickRivalRef.current = null;
    pressOriginRef.current = { x: e.clientX, y: e.clientY };

    longPressTimerRef.current = window.setTimeout(() => {
      longPressTimerRef.current = null;
      pressOriginRef.current = null;
      suppressClickRivalRef.current = rivalId;
      selectRivalOnly(rivalId);
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
          navigator.vibrate(15);
        } catch {
          // Ignore vibration errors in restricted contexts
        }
      }
      showToast(`Selected ${rivalName} — tap notes to edit.`);
    }, LONG_PRESS_MS);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (longPressTimerRef.current === null || !pressOriginRef.current) return;
    const dx = e.clientX - pressOriginRef.current.x;
    const dy = e.clientY - pressOriginRef.current.y;
    if (Math.hypot(dx, dy) > LONG_PRESS_MOVE_PX) {
      clearLongPress();
    }
  };

  const handleCardClick = (e: React.MouseEvent<HTMLButtonElement>, rivalId: string) => {
    if (suppressClickRivalRef.current === rivalId) {
      e.preventDefault();
      suppressClickRivalRef.current = null;
      return;
    }
    handleSelect(rivalId);
  };

  return (
    <section
      id="mobileRosterView"
      className={`lg:hidden px-3 py-4 space-y-4 ${mobileView === 'roster' ? 'block' : 'hidden'}`}
    >
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-slate-100">
              Clairen Lab
            </h1>
            <p className="text-xs text-slate-400">
              Tap to open · Long-press to select for notes
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 font-mono text-xs font-bold">
            {rosterList.length} Rivals
          </span>
        </div>

        <div className="relative">
          <svg
            className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <line x1="20" y1="20" x2="16.65" y2="16.65" />
          </svg>
          <input
            ref={searchInputRef}
            id="mobileSearch"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search opponent..."
            autoComplete="off"
            className="w-full min-h-[44px] pl-10 pr-10 rounded-xl bg-slate-900 border border-slate-800 focus:border-cyan-500/70 focus:outline-none text-base text-slate-100 placeholder:text-slate-500"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg text-slate-400 hover:text-slate-200 flex items-center justify-center text-lg"
            >
              ×
            </button>
          )}
        </div>

        <SortPillsRow />
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
        {!rivals.length ? (
          <div className="col-span-full p-6 text-center text-sm text-slate-500 bg-slate-900/60 rounded-2xl border border-slate-800">
            No rivals match "{search}".
          </div>
        ) : (
          rivals.map((r) => {
            const active = r.id === activeRivalId;
            const es = ELEM_STYLES[r.elem];
            const personalDiCount = personalDiChecks[r.id]?.length ?? 0;
            const personalComboCount = personalComboCountsByRival[r.id] ?? 0;
            const sub = getRosterSubtitle(r, sortBy, personalDiCount, personalComboCount);
            const hasNote = Boolean(notes[r.id] && notes[r.id].trim());

            return (
              <button
                key={r.id}
                type="button"
                aria-pressed={active}
                onPointerDown={(e) => handlePointerDown(e, r.id, r.name)}
                onPointerMove={handlePointerMove}
                onPointerUp={clearLongPress}
                onPointerCancel={clearLongPress}
                onPointerLeave={clearLongPress}
                onContextMenu={(e) => e.preventDefault()}
                onClick={(e) => handleCardClick(e, r.id)}
                className={`relative min-h-[96px] p-2.5 rounded-2xl border text-left flex flex-col justify-between transition active:scale-[0.98] cursor-pointer select-none [-webkit-touch-callout:none] ${active
                    ? 'bg-slate-800/95 border-cyan-500/70 ring-1 ring-cyan-500/30'
                    : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
                  }`}
              >
                <div className="flex items-start justify-between gap-1 w-full">
                  <span
                    className={`w-10 h-10 rounded-xl font-mono font-extrabold text-sm flex items-center justify-center border ${es.mono}`}
                  >
                    {r.code}
                  </span>
                  {hasNote && (
                    <span
                      className="w-2 h-2 rounded-full bg-cyan-400 shrink-0 mt-1"
                      title="Has saved lab notes"
                    />
                  )}
                </div>
                <div className="mt-2 min-w-0">
                  <div className="font-bold text-sm text-slate-100 truncate leading-tight">
                    {r.name}
                  </div>
                  {sub && (
                    <div className="text-[11px] font-mono text-slate-400 truncate mt-0.5">
                      {sub}
                    </div>
                  )}
                </div>
              </button>
            );
          })
        )}
      </div>
    </section>
  );
}
