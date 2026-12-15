import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  RefreshCw,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import {
  fetchCharacterDragdownHitboxes,
  parseDragdownHitboxUrl,
  type DragdownHitRow,
  type DragdownMoveHitboxData,
} from '../lib/dragdownHitboxes';
import {
  computeRoA2AngleDiagram,
  parseAngleMetric,
  parseShieldSafetyMetric,
} from '../lib/shieldSafetyUtils';
import { useLabStore } from '../store/useLabStore';
import type { MoveHitboxRef, MoveSectionKey, RivalMatchupDossier } from '../types/matchup';
import { MOVE_META, MoveChip } from './MoveChip';
import { MOVE_SECTION_STYLES } from './MovesCard';
import {
  ANGLE_TONE_CLASSES,
  AngleSvgTrigger,
  RoA2AngleSheet,
  RoA2AngleSvg,
  type AnglePreviewTarget,
} from './RoA2AngleSvg';
import { SHIELD_TONE_CLASSES } from './ShieldSafetyCard';

type MediaTab = 'hitboxes' | 'visuals';

export function MoveHitboxDataTable({
  moveCode,
  moveLabel,
  hits,
  onSelectAngle,
}: {
  moveCode: string;
  moveLabel?: string;
  hits: DragdownHitRow[];
  onSelectAngle: (target: AnglePreviewTarget) => void;
}) {
  if (!hits.length) return null;

  return (
    <section
      aria-label={`${moveCode} Hitbox Data`}
      className="bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden"
    >
      <div className="px-3 py-2 border-b border-slate-800/90 flex flex-wrap items-center justify-between gap-2 bg-slate-900">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono font-extrabold uppercase tracking-wider text-amber-300">
            Hitbox Data
          </span>
          <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-300 tabular-nums">
            {hits.length}
          </span>
        </div>
        <span className="font-mono text-[10px] text-slate-400">
          Tap Angle SVG to enlarge
        </span>
      </div>

      <div
        tabIndex={0}
        role="region"
        aria-label={`${moveCode} shield safety, angle, damage, and knockdown percents`}
        data-no-swipe=""
        className="overflow-x-auto thin-scroll"
      >
        <table className="w-full min-w-[27rem] text-left border-collapse">
          <thead>
            <tr className="bg-slate-950/85 border-b border-slate-800 text-[10px] font-mono uppercase tracking-wider">
              <th scope="col" className="py-1.5 px-2.5 font-bold text-slate-300 whitespace-nowrap">
                Hit
              </th>
              <th scope="col" className="py-1.5 px-2 font-bold text-amber-300 whitespace-nowrap">
                Shield Safety
              </th>
              <th scope="col" className="py-1.5 px-2 font-bold text-fuchsia-300 whitespace-nowrap">
                Angle °
              </th>
              <th scope="col" className="py-1.5 px-2 font-bold text-pink-300 whitespace-nowrap">
                Angle SVG
              </th>
              <th scope="col" className="py-1.5 px-2 font-bold text-emerald-300 whitespace-nowrap">
                Damage
              </th>
              <th scope="col" className="py-1.5 px-2.5 font-bold text-sky-300 whitespace-nowrap">
                Knockdown %
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/75 text-[11px]">
            {hits.map((row, idx) => {
              const safetyMetric = parseShieldSafetyMetric(row.shieldSafety);
              const toneCls = SHIELD_TONE_CLASSES[safetyMetric.tone];
              const rawAngle = row.angle || '—';
              const angleMetric = parseAngleMetric(rawAngle);
              const angleInfo =
                angleMetric.kind === 0 && angleMetric.value !== null
                  ? computeRoA2AngleDiagram(angleMetric.value)
                  : null;
              const angleCls = angleInfo
                ? ANGLE_TONE_CLASSES[angleInfo.tone]
                : rawAngle === '*'
                  ? 'text-amber-300'
                  : 'text-slate-500';
              const angleDisplay = angleInfo ? `${angleMetric.value}°` : rawAngle;
              const hasInteractiveAngle = Boolean(angleInfo || rawAngle === '*');

              return (
                <tr
                  key={`${row.hit}-${idx}`}
                  className="bg-slate-950/45 hover:bg-slate-900/70 transition-colors"
                >
                  <th scope="row" className="py-1.5 px-2.5 font-medium text-slate-100 align-middle">
                    <div className="leading-tight max-w-[9rem] break-words">{row.hit}</div>
                    {row.active && row.active !== '—' && (
                      <div className="font-mono text-[9.5px] text-slate-400 tabular-nums mt-0.5 max-w-[9rem] break-words leading-tight">
                        f{row.active.replace(/,\s*/g, ', ')}
                      </div>
                    )}
                  </th>

                  <td className="py-1.5 px-2 align-middle whitespace-nowrap">
                    {safetyMetric.tone === 'neutral' ? (
                      <span className="font-mono text-slate-500">{row.shieldSafety}</span>
                    ) : (
                      <span
                        className={`inline-flex items-center font-mono text-[11px] font-bold px-1.5 py-0.5 rounded-md border tabular-nums ${toneCls}`}
                      >
                        {row.shieldSafety}
                      </span>
                    )}
                  </td>

                  <td
                    title={row.angleNote}
                    className={`py-1.5 px-2 align-middle font-mono font-bold whitespace-nowrap tabular-nums ${angleCls}`}
                  >
                    {angleDisplay}
                  </td>

                  <td className="py-1 px-2 align-middle">
                    {hasInteractiveAngle ? (
                      <AngleSvgTrigger
                        moveCode={moveCode}
                        hit={row.hit}
                        angle={rawAngle}
                        angleNote={row.angleNote}
                        sizeClass="w-9 h-9"
                        onOpen={() =>
                          onSelectAngle({
                            moveCode,
                            moveLabel,
                            hit: row.hit,
                            angle: rawAngle,
                            angleNote: row.angleNote,
                          })
                        }
                      />
                    ) : (
                      <RoA2AngleSvg angle={rawAngle} note={row.angleNote} sizeClass="w-9 h-9" />
                    )}
                  </td>

                  <td className="py-1.5 px-2 align-middle font-mono font-semibold text-emerald-200 whitespace-nowrap tabular-nums">
                    {row.damage}
                  </td>

                  <td className="py-1.5 px-2.5 align-middle font-mono text-slate-200 whitespace-nowrap tabular-nums">
                    {row.knockdown}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function MoveHitboxSheet({ rival }: { rival: RivalMatchupDossier }) {
  const activeMoveCode = useLabStore((s) => s.activeMoveCode);
  const openMoveHitbox = useLabStore((s) => s.openMoveHitbox);
  const closeMoveHitbox = useLabStore((s) => s.closeMoveHitbox);
  const gouieBig = useLabStore((s) => s.gouieBig);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const chipRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const dragStartYRef = useRef<number | null>(null);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);

  const [dragOffsetY, setDragOffsetY] = useState(0);
  const [mediaTab, setMediaTab] = useState<MediaTab>('hitboxes');
  const [anglePreview, setAnglePreview] = useState<AnglePreviewTarget | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pageState, setPageState] = useState<{
    page: string;
    data: Record<string, DragdownMoveHitboxData>;
  } | null>(null);

  const orderedMoves = useMemo<MoveHitboxRef[]>(() => {
    const order: MoveSectionKey[] = ['attacks', 'specials', 'grabs', 'strongs'];
    return order.flatMap((sec) => rival.moves.filter((m) => m.section === sec));
  }, [rival.moves]);

  const activeIdx = useMemo(() => {
    if (!activeMoveCode) return -1;
    return orderedMoves.findIndex((m) => m.code === activeMoveCode);
  }, [orderedMoves, activeMoveCode]);

  const activeMove = activeIdx >= 0 ? orderedMoves[activeIdx] : null;
  const lastMoveRef = useRef<MoveHitboxRef | null>(null);
  if (activeMove) {
    lastMoveRef.current = activeMove;
  }
  const displayMove = activeMove ?? lastMoveRef.current;

  const isBigGouie = rival.id === 'gouie' && gouieBig;
  const targetUrl = displayMove
    ? isBigGouie && displayMove.bigHitboxUrl
      ? displayMove.bigHitboxUrl
      : displayMove.hitboxUrl
    : null;
  const parsedUrl = useMemo(
    () => (targetUrl ? parseDragdownHitboxUrl(targetUrl) : null),
    [targetUrl]
  );

  const isOpen = Boolean(activeMove);

  // Sync native <dialog> modal open/close
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      setDragOffsetY(0);
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  // Light-dismiss fallback for browsers without native closedby="any" (e.g., Safari)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype) {
      return;
    }

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    let pressedOutside = false;
    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, []);

  const loadPage = useCallback((page: string, forceRefresh = false) => {
    setLoading(true);
    setErrorMsg(null);
    return fetchCharacterDragdownHitboxes(page, forceRefresh)
      .then((data) => {
        setPageState({ page, data });
        setLoading(false);
      })
      .catch((err) => {
        const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
        setErrorMsg(
          offline
            ? 'You are offline. Live Dragdown hitboxes require an internet connection.'
            : err instanceof Error
              ? err.message
              : 'Could not load live hitboxes from Dragdown Wiki.'
        );
        setLoading(false);
      });
  }, []);

  // Live fetch Dragdown Wiki character page whenever sheet opens for a rival
  useEffect(() => {
    if (!isOpen || !parsedUrl) return;
    let active = true;
    const targetPage = parsedUrl.page;

    setLoading(true);
    setErrorMsg(null);

    fetchCharacterDragdownHitboxes(targetPage, false)
      .then((data) => {
        if (!active) return;
        setPageState({ page: targetPage, data });
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
        setErrorMsg(
          offline
            ? 'You are offline. Live Dragdown hitboxes require an internet connection.'
            : err instanceof Error
              ? err.message
              : 'Could not load live hitboxes from Dragdown Wiki.'
        );
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, parsedUrl?.page]);

  // Reset media tab & angle preview whenever active move changes or sheet closes
  useEffect(() => {
    setMediaTab('hitboxes');
    setAnglePreview(null);
  }, [activeMoveCode, rival.id, isOpen]);

  // Auto-scroll active move chip into view inside the sheet strip
  useEffect(() => {
    if (!isOpen || !activeMoveCode) return;
    const el = chipRefs.current[activeMoveCode];
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' });
    }
  }, [isOpen, activeMoveCode]);

  const stepMove = useCallback(
    (delta: number) => {
      if (!orderedMoves.length || activeIdx < 0) return;
      const nextIdx = (activeIdx + delta + orderedMoves.length) % orderedMoves.length;
      openMoveHitbox(orderedMoves[nextIdx].code);
    },
    [orderedMoves, activeIdx, openMoveHitbox]
  );

  // ArrowLeft / ArrowRight keyboard stepping while sheet is open
  useEffect(() => {
    if (!isOpen || anglePreview) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepMove(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepMove(-1);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, anglePreview, stepMove]);

  const handleSectionJump = (sec: MoveSectionKey) => {
    const firstInSection = orderedMoves.find((m) => m.section === sec);
    if (firstInSection) {
      openMoveHitbox(firstInSection.code);
    }
  };

  // Header swipe-down to dismiss on mobile
  const handleHeaderTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    dragStartYRef.current = e.touches[0].clientY;
  };
  const handleHeaderTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (dragStartYRef.current === null || e.touches.length !== 1) return;
    const delta = e.touches[0].clientY - dragStartYRef.current;
    if (delta > 0) setDragOffsetY(Math.min(delta, 220));
  };
  const handleHeaderTouchEnd = () => {
    if (dragStartYRef.current === null) return;
    dragStartYRef.current = null;
    if (dragOffsetY > 72) {
      setDragOffsetY(0);
      closeMoveHitbox();
    } else {
      setDragOffsetY(0);
    }
  };

  // Horizontal touch swipe across hitbox viewport to jump prev/next move
  const handleViewportTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    if (e.touches.length !== 1 || target?.closest('[data-no-swipe]')) {
      swipeStartRef.current = null;
      return;
    }
    swipeStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };

  const handleViewportTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!swipeStartRef.current || !e.changedTouches.length) return;
    const dx = e.changedTouches[0].clientX - swipeStartRef.current.x;
    const dy = e.changedTouches[0].clientY - swipeStartRef.current.y;
    swipeStartRef.current = null;

    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0) stepMove(1);
      else stepMove(-1);
    }
  };

  const activeSectionKey: MoveSectionKey = displayMove?.section ?? 'attacks';
  const sectionMoves = useMemo(
    () => orderedMoves.filter((m) => m.section === activeSectionKey),
    [orderedMoves, activeSectionKey]
  );

  const prevMove =
    activeIdx >= 0 && orderedMoves.length > 1
      ? orderedMoves[(activeIdx - 1 + orderedMoves.length) % orderedMoves.length]
      : null;
  const nextMove =
    activeIdx >= 0 && orderedMoves.length > 1
      ? orderedMoves[(activeIdx + 1) % orderedMoves.length]
      : null;

  const activePageData =
    pageState && parsedUrl && pageState.page === parsedUrl.page ? pageState.data : null;

  const moveData: DragdownMoveHitboxData | null =
    activePageData && parsedUrl ? activePageData[parsedUrl.anchor] ?? null : null;

  const activeImages =
    mediaTab === 'hitboxes' ? moveData?.hitboxes ?? [] : moveData?.visuals ?? [];
  const activeHits = moveData?.hits ?? [];
  const moveAngleTargets = useMemo<AnglePreviewTarget[]>(() => {
    if (!displayMove || !activeHits.length) return [];
    const list: AnglePreviewTarget[] = [];
    for (const row of activeHits) {
      const rawAngle = row.angle || '—';
      const angleMetric = parseAngleMetric(rawAngle);
      if ((angleMetric.kind === 0 && angleMetric.value !== null) || rawAngle === '*') {
        list.push({
          moveCode: displayMove.code,
          moveLabel: displayMove.label,
          hit: row.hit,
          angle: rawAngle,
          angleNote: row.angleNote,
        });
      }
    }
    return list;
  }, [displayMove, activeHits]);
  const hasHitboxes = (moveData?.hitboxes.length ?? 0) > 0;
  const hasVisuals = (moveData?.visuals.length ?? 0) > 0;

  const fullMoveName = displayMove
    ? MOVE_META[displayMove.code]?.full || displayMove.code
    : 'Move Hitboxes';

  return (
    <>
    <dialog
      ref={dialogRef}
      aria-labelledby="moveHitboxSheetTitle"
      onClose={() => {
        setDragOffsetY(0);
        closeMoveHitbox();
      }}
      style={
        dragOffsetY > 0
          ? { transform: `translateY(${dragOffsetY}px)`, transition: 'none' }
          : undefined
      }
      className="lab-sheet lab-sheet-wide w-full"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      {displayMove && (
        <div className="flex flex-col max-h-[88dvh]">
          {/* Drag Handle + Header (Swipe down on header to close on mobile) */}
          <div
            onTouchStart={handleHeaderTouchStart}
            onTouchMove={handleHeaderTouchMove}
            onTouchEnd={handleHeaderTouchEnd}
            className="shrink-0 border-b border-slate-800 bg-slate-900"
          >
            <div
              className="sm:hidden flex justify-center pt-2.5 pb-1 cursor-grab"
              aria-hidden="true"
            >
              <span className="w-10 h-1.5 rounded-full bg-slate-700" />
            </div>

            <div className="px-4 py-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <MoveChip code={displayMove.code} />
                <div className="min-w-0">
                  <h1
                    id="moveHitboxSheetTitle"
                    className="font-bold text-sm sm:text-base text-white truncate"
                  >
                    {rival.name} · {fullMoveName}
                    {displayMove.label ? ` — ${displayMove.label}` : ''}
                    {isBigGouie ? ' (Big)' : ''}
                  </h1>
                  <div className="flex items-center gap-2 text-[10.5px] font-mono text-sky-400">
                    <span className="inline-flex items-center gap-1">
                      <Wifi className="w-3 h-3" aria-hidden="true" />
                      <span>Live · Dragdown.wiki</span>
                    </span>
                    {parsedUrl && (
                      <span className="hidden sm:inline text-slate-500 truncate">
                        #{parsedUrl.anchor}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {targetUrl && (
                  <a
                    href={targetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[38px] px-2.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-200 text-xs font-bold inline-flex items-center gap-1 transition"
                    title="Open exact Dragdown hitbox section in new tab"
                  >
                    <span className="hidden sm:inline">Dragdown</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={closeMoveHitbox}
                  aria-label="Close hitboxes viewer"
                  className="min-w-[40px] min-h-[40px] rounded-xl bg-slate-800/80 hover:bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center transition cursor-pointer"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Big Color Section Swapper (Green / Red / Purple / Orange) */}
            <div
              role="group"
              aria-label="Switch move color section"
              className="px-3 pb-2 grid grid-cols-4 gap-1.5"
            >
              {MOVE_SECTION_STYLES.map((sec) => {
                const hasSectionMoves = orderedMoves.some((m) => m.section === sec.key);
                if (!hasSectionMoves) return null;
                const active = activeSectionKey === sec.key;
                return (
                  <button
                    key={sec.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleSectionJump(sec.key)}
                    className={`min-h-[36px] px-2 rounded-xl text-[11px] sm:text-xs font-extrabold border transition flex items-center justify-center gap-1.5 cursor-pointer ${
                      active ? sec.pillActiveCls : sec.pillIdleCls
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${sec.dotCls}`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{sec.shortLabel}</span>
                  </button>
                );
              })}
            </div>

            {/* Interactive Move Chip Strip Inside Sheet */}
            <div className="px-3 pb-2.5 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => stepMove(-1)}
                aria-label={prevMove ? `Previous move: ${prevMove.code}` : 'Previous move'}
                title={prevMove ? `Previous: ${prevMove.code}` : 'Previous'}
                className="min-w-[36px] min-h-[36px] rounded-xl bg-slate-950 border border-slate-800 hover:border-cyan-500/50 text-slate-300 hover:text-white flex items-center justify-center shrink-0 transition cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>

              <div className="flex-1 min-w-0 overflow-x-auto no-scrollbar flex items-center gap-1.5 py-0.5">
                {sectionMoves.map((mv) => (
                  <div
                    key={mv.code}
                    ref={(el) => {
                      chipRefs.current[mv.code] = el;
                    }}
                    className="shrink-0"
                  >
                    <MoveChip
                      code={mv.code}
                      selected={mv.code === displayMove.code}
                      onSelect={() => openMoveHitbox(mv.code)}
                    />
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => stepMove(1)}
                aria-label={nextMove ? `Next move: ${nextMove.code}` : 'Next move'}
                title={nextMove ? `Next: ${nextMove.code}` : 'Next'}
                className="min-w-[36px] min-h-[36px] rounded-xl bg-slate-950 border border-slate-800 hover:border-cyan-500/50 text-slate-300 hover:text-white flex items-center justify-center shrink-0 transition cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Swipeable Live Hitbox & Frame Data Viewport */}
          <div
            onTouchStart={handleViewportTouchStart}
            onTouchEnd={handleViewportTouchEnd}
            className="flex-1 overflow-y-auto thin-scroll p-4 space-y-3.5 bg-slate-950/60"
          >
            {loading && !activePageData ? (
              <div className="space-y-3 py-6">
                <div className="flex items-center justify-center gap-2 text-xs font-mono text-sky-300">
                  <RefreshCw className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Loading live hitboxes from Dragdown.wiki…</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="h-44 rounded-xl bg-slate-900 border border-slate-800 animate-pulse" />
                  <div className="h-44 rounded-xl bg-slate-900 border border-slate-800 animate-pulse hidden sm:block" />
                </div>
              </div>
            ) : errorMsg ? (
              <div className="bg-slate-900/90 border border-rose-500/35 rounded-2xl p-5 space-y-3 text-center">
                <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 flex items-center justify-center mx-auto">
                  <WifiOff className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                  <div className="text-sm font-bold text-slate-100">
                    Live Hitboxes Unavailable
                  </div>
                  <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                    {errorMsg}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => parsedUrl && void loadPage(parsedUrl.page, true)}
                    className="min-h-[40px] px-3.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/45 text-cyan-100 text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Retry Live Fetch</span>
                  </button>
                  {targetUrl && (
                    <a
                      href={targetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[40px] px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs font-bold inline-flex items-center gap-1.5 transition"
                    >
                      <span>Open on Dragdown</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            ) : (
              <>
                {/* Live Dragdown Frame Window Stats (Startup / Active / Endlag / IASA) */}
                {moveData && moveData.frameStats.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {moveData.frameStats.map((stat, idx) => (
                      <div
                        key={`${stat.label}-${idx}`}
                        className="bg-slate-900/90 border border-slate-800 rounded-xl px-3 py-2"
                      >
                        <div className="text-[10px] font-mono uppercase text-slate-400 truncate">
                          {stat.label}
                        </div>
                        <div className="text-sm font-mono font-extrabold text-cyan-200 tabular-nums mt-0.5">
                          {stat.value}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Hitboxes / Visuals Toggle Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center bg-slate-900 border border-slate-800 rounded-xl p-0.5">
                    <button
                      type="button"
                      aria-pressed={mediaTab === 'hitboxes'}
                      onClick={() => setMediaTab('hitboxes')}
                      className={`min-h-[34px] px-3 rounded-lg text-xs font-bold transition cursor-pointer ${
                        mediaTab === 'hitboxes'
                          ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/45'
                          : 'text-slate-400 hover:text-slate-100 border border-transparent'
                      }`}
                    >
                      Hitboxes ({moveData?.hitboxes.length ?? 0})
                    </button>
                    <button
                      type="button"
                      aria-pressed={mediaTab === 'visuals'}
                      onClick={() => setMediaTab('visuals')}
                      className={`min-h-[34px] px-3 rounded-lg text-xs font-bold transition cursor-pointer ${
                        mediaTab === 'visuals'
                          ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/45'
                          : 'text-slate-400 hover:text-slate-100 border border-transparent'
                      }`}
                    >
                      Visuals ({moveData?.visuals.length ?? 0})
                    </button>
                  </div>

                  <span className="text-[11px] font-mono text-slate-500">
                    Swipe ← / → or use arrow keys
                  </span>
                </div>

                {/* Live Hitbox Image Cards */}
                {activeImages.length > 0 ? (
                  <div
                    className={`grid gap-3 ${
                      activeImages.length === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'
                    }`}
                  >
                    {activeImages.map((img, idx) => (
                      <figure
                        key={`${img.src}-${idx}`}
                        className="bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden flex flex-col"
                      >
                        <a
                          href={img.fullUrl || img.src2x || img.src}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block bg-slate-950 p-2 flex items-center justify-center min-h-[160px] hover:bg-slate-900/80 transition"
                          title="Open full-resolution hitbox image"
                        >
                          <img
                            src={img.src}
                            srcSet={img.src2x ? `${img.src} 1x, ${img.src2x} 2x` : undefined}
                            alt={img.caption || `${rival.name} ${displayMove.code} hitbox ${idx + 1}`}
                            loading="lazy"
                            decoding="async"
                            className="max-h-[260px] w-auto object-contain rounded"
                          />
                        </a>
                        <figcaption className="px-3 py-2 border-t border-slate-800/80 flex items-center justify-between gap-2 text-xs">
                          <span className="font-mono font-semibold text-slate-200 truncate">
                            {img.caption || `Frame ${idx + 1}`}
                          </span>
                          <a
                            href={img.fullUrl || img.src2x || img.src}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[10.5px] font-mono text-sky-400 hover:text-sky-300 shrink-0"
                          >
                            Full ↗
                          </a>
                        </figcaption>
                      </figure>
                    ))}
                  </div>
                ) : activeHits.length > 0 ? (
                  <div className="bg-slate-900/80 border border-slate-800 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-slate-300">
                      {mediaTab === 'hitboxes'
                        ? `No hitbox images uploaded yet on Dragdown for ${rival.name} ${displayMove.code}.`
                        : `No move visuals uploaded yet on Dragdown for ${rival.name} ${displayMove.code}.`}
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {mediaTab === 'hitboxes' && hasVisuals && (
                        <button
                          type="button"
                          onClick={() => setMediaTab('visuals')}
                          className="min-h-[32px] px-2.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/45 text-cyan-100 text-[11px] font-bold transition cursor-pointer"
                        >
                          Visuals ({moveData?.visuals.length})
                        </button>
                      )}
                      {targetUrl && (
                        <a
                          href={targetUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[32px] px-2.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-200 text-[11px] font-bold inline-flex items-center gap-1 transition"
                        >
                          <span>Dragdown</span>
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="bg-slate-900/85 border border-slate-800 rounded-2xl p-5 text-center space-y-2.5">
                    <div className="text-sm font-bold text-slate-200">
                      {mediaTab === 'hitboxes'
                        ? `No hitbox images uploaded yet on Dragdown for ${rival.name} ${displayMove.code}`
                        : `No move visuals uploaded yet on Dragdown for ${rival.name} ${displayMove.code}`}
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed max-w-md mx-auto">
                      {mediaTab === 'hitboxes' && hasVisuals
                        ? 'Dragdown Wiki has move visuals available—switch to Visuals or open the live wiki page.'
                        : mediaTab === 'visuals' && hasHitboxes
                          ? 'Switch back to the Hitboxes tab to view the uploaded hitbox frames.'
                          : 'Frame data above is pulled live from Dragdown.wiki; open the wiki page directly to check for new uploads.'}
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                      {mediaTab === 'hitboxes' && hasVisuals && (
                        <button
                          type="button"
                          onClick={() => setMediaTab('visuals')}
                          className="min-h-[38px] px-3 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/45 text-cyan-100 text-xs font-bold transition cursor-pointer"
                        >
                          View Move Visuals ({moveData?.visuals.length})
                        </button>
                      )}
                      {targetUrl && (
                        <a
                          href={targetUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[38px] px-3 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-200 text-xs font-bold inline-flex items-center gap-1.5 transition"
                        >
                          <span>Open Dragdown Section</span>
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </div>
                )}

                {/* Compact Live Hitbox Data (Shield Safety, Angle, Clickable Angle SVG, Damage, Knockdown %) */}
                {activeHits.length > 0 && (
                  <MoveHitboxDataTable
                    moveCode={displayMove.code}
                    moveLabel={displayMove.label}
                    hits={activeHits}
                    onSelectAngle={setAnglePreview}
                  />
                )}
              </>
            )}
          </div>
        </div>
      )}
    </dialog>

    <RoA2AngleSheet
      target={anglePreview}
      targets={moveAngleTargets}
      rivalName={rival.name}
      onSelectTarget={setAnglePreview}
      onClose={() => setAnglePreview(null)}
    />
    </>
  );
}
