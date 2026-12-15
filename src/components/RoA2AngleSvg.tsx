import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import {
  computeRoA2AngleDiagram,
  normalizeAngleDeg,
  parseAngleMetric,
  type RoA2AngleTone,
} from '../lib/shieldSafetyUtils';
import { MoveChip } from './MoveChip';

export interface AnglePreviewTarget {
  moveCode: string;
  moveLabel?: string;
  hit: string;
  angle: string;
  angleNote?: string;
}

/**
 * Computes the 8 vertex points of a real GameCube-style octagonal control gate
 * with pointed notches at the 4 cardinals and 4 diagonals (0°, 45°, 90°, ..., 315°).
 */
export function getOctagonalGatePoints(cx: number, cy: number, radius: number): string {
  const pts: string[] = [];
  for (let deg = 0; deg < 360; deg += 45) {
    const rad = (deg * Math.PI) / 180;
    const x = cx + radius * Math.cos(rad);
    const y = cy - radius * Math.sin(rad);
    pts.push(`${x.toFixed(2)},${y.toFixed(2)}`);
  }
  return pts.join(' ');
}

export const ANGLE_TONE_CLASSES: Record<RoA2AngleTone, string> = {
  horizontal: 'text-sky-300',
  vertical: 'text-emerald-300',
  reverse: 'text-fuchsia-300',
  spike: 'text-rose-300',
};

const CX = 32;
const CY = 32;
const GATE_R = 23.5;
const WEDGE_R = 25;
const OCTAGON_POINTS = getOctagonalGatePoints(CX, CY, GATE_R);

// ±22.5° perpendicular DI Assist zones centered at +90° (Max DI In) and -90° (Max DI Out)
const WEDGE_DX = +(WEDGE_R * Math.cos((67.5 * Math.PI) / 180)).toFixed(2);
const WEDGE_DY = +(WEDGE_R * Math.sin((67.5 * Math.PI) / 180)).toFixed(2);
const DI_IN_WEDGE_PATH = `M ${CX} ${CY} L ${(CX + WEDGE_DX).toFixed(2)} ${(CY - WEDGE_DY).toFixed(2)} A ${WEDGE_R} ${WEDGE_R} 0 0 0 ${(CX - WEDGE_DX).toFixed(2)} ${(CY - WEDGE_DY).toFixed(2)} Z`;
const DI_OUT_WEDGE_PATH = `M ${CX} ${CY} L ${(CX - WEDGE_DX).toFixed(2)} ${(CY + WEDGE_DY).toFixed(2)} A ${WEDGE_R} ${WEDGE_R} 0 0 0 ${(CX + WEDGE_DX).toFixed(2)} ${(CY + WEDGE_DY).toFixed(2)} Z`;

function makeLaunchDeflectionTriangle(degOffset: number): string {
  const rad = (degOffset * Math.PI) / 180;
  const tipR = 24.5;
  const baseR = 18.8;
  const spread = 0.14;
  const tx = CX + tipR * Math.cos(rad);
  const ty = CY - tipR * Math.sin(rad);
  const bx1 = CX + baseR * Math.cos(rad - spread);
  const by1 = CY - baseR * Math.sin(rad - spread);
  const bx2 = CX + baseR * Math.cos(rad + spread);
  const by2 = CY - baseR * Math.sin(rad + spread);
  return `${tx.toFixed(1)},${ty.toFixed(1)} ${bx1.toFixed(1)},${by1.toFixed(1)} ${bx2.toFixed(1)},${by2.toFixed(1)}`;
}

// RoA2 max DI deflects launch angle ±18° from base trajectory
const DI_IN_TRIANGLE = makeLaunchDeflectionTriangle(18);
const DI_OUT_TRIANGLE = makeLaunchDeflectionTriangle(-18);

export function RoA2AngleSvg({
  angle,
  note,
  sizeClass = 'w-11 h-11 sm:w-12 sm:h-12',
}: {
  angle: string | undefined;
  note?: string;
  sizeClass?: string;
}) {
  const clipId = useId();
  const parsed = parseAngleMetric(angle);

  if (parsed.kind !== 0 || parsed.value === null) {
    if ((angle || '').trim() === '*') {
      return (
        <span
          title={note || 'Unique angle mode (depends on hitbox movement or position)'}
          aria-label={note || 'Unique angle mode'}
          className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-slate-950 border border-slate-700/80 font-mono text-xs font-bold text-amber-300"
        >
          *
        </span>
      );
    }
    return <span className="font-mono text-[11px] sm:text-xs text-slate-500">—</span>;
  }

  const data = computeRoA2AngleDiagram(parsed.value);
  const summary = [
    `Base ${data.baseDeg}°`,
    `Max DI In (pink): ${data.diInNotchLabel} notch (${data.diInLaunchDeg}°)`,
    `Max DI Out (blue): ${data.diOutNotchLabel} notch (${data.diOutLaunchDeg}°)`,
    note,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <svg
      role="img"
      aria-label={summary}
      viewBox="0 0 64 64"
      fill="none"
      className={`${sizeClass} shrink-0 block`}
    >
      <title>{summary}</title>

      <defs>
        <clipPath id={clipId}>
          <polygon points={OCTAGON_POINTS} />
        </clipPath>
      </defs>

      {/* Outer circular controller gate housing */}
      <circle cx={CX} cy={CY} r="29.5" fill="#0b1220" stroke="#475569" strokeWidth="1.5" />

      {/* Inner octagonal cavity */}
      <polygon points={OCTAGON_POINTS} fill="#0f172a" />

      {/* Layer 1: Max DI In (pink, +90° ±22.5°) & Max DI Out (blue, -90° ±22.5°) zones */}
      <g clipPath={`url(#${clipId})`} transform={`rotate(${-data.baseDeg} ${CX} ${CY})`}>
        <path
          d={DI_IN_WEDGE_PATH}
          fill="rgb(236 72 153 / 0.44)"
          stroke="#f472b6"
          strokeWidth="0.9"
        />
        <path
          d={DI_OUT_WEDGE_PATH}
          fill="rgb(59 130 246 / 0.44)"
          stroke="#60a5fa"
          strokeWidth="0.9"
        />
      </g>

      {/* Layer 2: Unrotated 8-notch octagonal control gate & subtle crosshairs */}
      <line
        x1={CX}
        y1={CY - GATE_R}
        x2={CX}
        y2={CY + GATE_R}
        stroke="#334155"
        strokeWidth="0.75"
        strokeDasharray="2 2"
      />
      <line
        x1={CX - GATE_R}
        y1={CY}
        x2={CX + GATE_R}
        y2={CY}
        stroke="#334155"
        strokeWidth="0.75"
        strokeDasharray="2 2"
      />
      <polygon
        points={OCTAGON_POINTS}
        fill="none"
        stroke="#94a3b8"
        strokeWidth="1.8"
        strokeLinejoin="miter"
      />

      {/* Layer 3: Base Launch Angle arrow, Opposite No-DI dashed tail, ±18° Max DI deflection triangles */}
      <g transform={`rotate(${-data.baseDeg} ${CX} ${CY})`}>
        <line
          x1={CX}
          y1={CY}
          x2="13.5"
          y2={CY}
          stroke="#cbd5e1"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeDasharray="3.2 3.2"
        />
        <line
          x1={CX}
          y1={CY}
          x2="49.5"
          y2={CY}
          stroke="#f8fafc"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <polygon points="56.5,32 48.2,27.8 48.2,36.2" fill="#f8fafc" />
        <polygon
          points={DI_IN_TRIANGLE}
          fill="#ec4899"
          stroke="#070b14"
          strokeWidth="0.85"
          strokeLinejoin="round"
        />
        <polygon
          points={DI_OUT_TRIANGLE}
          fill="#3b82f6"
          stroke="#070b14"
          strokeWidth="0.85"
          strokeLinejoin="round"
        />
        <circle cx={CX} cy={CY} r="2.3" fill="#070b14" stroke="#f8fafc" strokeWidth="1.2" />
      </g>

      {/* Layer 4: Nearest 45° octagonal gate notches for Max DI In (pink) & Max DI Out (blue) */}
      <g transform={`rotate(${-data.snappedDeg} ${CX} ${CY})`}>
        <circle
          cx={CX}
          cy={CY - GATE_R}
          r="3.3"
          fill="#ec4899"
          stroke="#070b14"
          strokeWidth="1.15"
        />
        <circle
          cx={CX}
          cy={CY + GATE_R}
          r="3.3"
          fill="#3b82f6"
          stroke="#070b14"
          strokeWidth="1.15"
        />
      </g>
    </svg>
  );
}

export function AngleSvgTrigger({
  moveCode,
  hit,
  angle,
  angleNote,
  sizeClass,
  onOpen,
}: {
  moveCode: string;
  hit: string;
  angle: string;
  angleNote?: string;
  sizeClass?: string;
  onOpen: () => void;
}) {
  const timerRef = useRef<number | null>(null);
  const startPosRef = useRef<{ x: number; y: number } | null>(null);
  const longPressedRef = useRef(false);

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    startPosRef.current = null;
  };

  useEffect(() => clearTimer, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    longPressedRef.current = false;
    startPosRef.current = { x: e.clientX, y: e.clientY };
    clearTimer();
    timerRef.current = window.setTimeout(() => {
      longPressedRef.current = true;
      timerRef.current = null;
      onOpen();
    }, 350);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!startPosRef.current || timerRef.current === null) return;
    const dx = e.clientX - startPosRef.current.x;
    const dy = e.clientY - startPosRef.current.y;
    if (Math.hypot(dx, dy) > 10) {
      clearTimer();
    }
  };

  const handleClick = () => {
    if (longPressedRef.current) {
      longPressedRef.current = false;
      return;
    }
    clearTimer();
    onOpen();
  };

  const displayAngle = angle === '*' ? 'unique angle' : `${angle}°`;

  return (
    <button
      type="button"
      onClick={handleClick}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={clearTimer}
      onPointerCancel={clearTimer}
      onPointerLeave={clearTimer}
      onContextMenu={(e) => e.preventDefault()}
      aria-label={`Enlarge angle diagram for ${moveCode} ${hit} (${displayAngle})`}
      title="Tap or hold to enlarge angle diagram"
      className="inline-flex items-center justify-center rounded-xl p-0.5 hover:bg-amber-500/15 hover:ring-1 hover:ring-amber-400/55 active:scale-95 focus-visible:outline-2 focus-visible:outline-amber-400 transition cursor-pointer select-none"
    >
      <RoA2AngleSvg angle={angle} note={angleNote} sizeClass={sizeClass} />
    </button>
  );
}

export function RoA2AngleSheet({
  target,
  targets,
  rivalName,
  onSelectTarget,
  onClose,
  onOpenMoveHitbox,
}: {
  target: AnglePreviewTarget | null;
  targets?: AnglePreviewTarget[];
  rivalName: string;
  onSelectTarget?: (next: AnglePreviewTarget) => void;
  onClose: () => void;
  onOpenMoveHitbox?: (code: string) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const touchStartRef = useRef<{ x: number; y: number; onButton: boolean } | null>(null);
  const gestureLockRef = useRef<'horizontal' | 'vertical' | null>(null);
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const [swipeOffsetX, setSwipeOffsetX] = useState(0);

  const isOpen = Boolean(target);
  const lastTargetRef = useRef<AnglePreviewTarget | null>(null);
  if (target) {
    lastTargetRef.current = target;
  }
  const active = target ?? lastTargetRef.current;

  const activeIdx = useMemo(() => {
    if (!active || !targets?.length) return -1;
    const exact = targets.findIndex(
      (item) =>
        item.moveCode === active.moveCode &&
        item.hit === active.hit &&
        item.angle === active.angle &&
        (item.angleNote ?? '') === (active.angleNote ?? '')
    );
    if (exact >= 0) return exact;
    return targets.findIndex(
      (item) =>
        item.moveCode === active.moveCode &&
        item.hit === active.hit &&
        item.angle === active.angle
    );
  }, [active, targets]);

  const canStep = Boolean(onSelectTarget && targets && targets.length > 1 && activeIdx >= 0);

  const prevTarget = canStep
    ? targets![(activeIdx - 1 + targets!.length) % targets!.length]
    : null;
  const nextTarget = canStep ? targets![(activeIdx + 1) % targets!.length] : null;

  const stepTarget = useCallback(
    (delta: number) => {
      if (!canStep || !targets || !onSelectTarget) return;
      const nextIdx = (activeIdx + delta + targets.length) % targets.length;
      onSelectTarget(targets[nextIdx]);
    },
    [canStep, targets, activeIdx, onSelectTarget]
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) {
      setDragOffsetY(0);
      setSwipeOffsetX(0);
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  // ArrowLeft / ArrowRight keyboard stepping while angle modal is open
  useEffect(() => {
    if (!isOpen || !canStep) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        e.stopPropagation();
        stepTarget(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        e.stopPropagation();
        stepTarget(-1);
      }
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [isOpen, canStep, stepTarget]);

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

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (e.touches.length !== 1) return;
    const el = e.target as HTMLElement | null;
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
      onButton: Boolean(el?.closest('button')),
    };
    gestureLockRef.current = null;
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const start = touchStartRef.current;
    if (!start || e.touches.length !== 1) return;

    const dx = e.touches[0].clientX - start.x;
    const dy = e.touches[0].clientY - start.y;

    if (gestureLockRef.current === null && Math.hypot(dx, dy) > 10) {
      if (canStep && Math.abs(dx) > Math.abs(dy) * 1.15) {
        gestureLockRef.current = 'horizontal';
      } else if (!start.onButton && dy > 0 && Math.abs(dy) > Math.abs(dx)) {
        gestureLockRef.current = 'vertical';
      }
    }

    if (gestureLockRef.current === 'horizontal') {
      setSwipeOffsetX(Math.max(-44, Math.min(44, dx * 0.35)));
    } else if (gestureLockRef.current === 'vertical') {
      if (dy > 0) setDragOffsetY(Math.min(dy, 220));
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const start = touchStartRef.current;
    const lock = gestureLockRef.current;
    touchStartRef.current = null;
    gestureLockRef.current = null;
    setSwipeOffsetX(0);

    if (start && e.changedTouches.length) {
      const dx = e.changedTouches[0].clientX - start.x;
      const dy = e.changedTouches[0].clientY - start.y;
      if (
        canStep &&
        (lock === 'horizontal' || (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.2))
      ) {
        setDragOffsetY(0);
        if (Math.abs(dx) > 42) {
          if (dx < 0) stepTarget(1);
          else stepTarget(-1);
        }
        return;
      }
    }

    if (lock === 'vertical' && dragOffsetY > 72) {
      setDragOffsetY(0);
      onClose();
    } else {
      setDragOffsetY(0);
    }
  };

  const handleTouchCancel = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    touchStartRef.current = null;
    gestureLockRef.current = null;
    setDragOffsetY(0);
    setSwipeOffsetX(0);
  };

  const parsed = active ? parseAngleMetric(active.angle) : { kind: 2 as const, value: null };
  const data =
    parsed.kind === 0 && parsed.value !== null ? computeRoA2AngleDiagram(parsed.value) : null;
  const oppositeDeg = data ? normalizeAngleDeg(data.baseDeg + 180) : null;
  const toneCls = data ? ANGLE_TONE_CLASSES[data.tone] : 'text-amber-300';

  const formatStepButtonLabel = (item: AnglePreviewTarget): string => {
    if (active && item.moveCode === active.moveCode) {
      return item.hit;
    }
    const deg = item.angle === '*' ? '*' : `${item.angle}°`;
    return `${item.moveCode} · ${deg}`;
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="anglePreviewSheetTitle"
      data-no-swipe=""
      onClose={() => {
        setDragOffsetY(0);
        setSwipeOffsetX(0);
        onClose();
      }}
      style={
        dragOffsetY > 0
          ? { transform: `translateY(${dragOffsetY}px)`, transition: 'none' }
          : undefined
      }
      className="lab-sheet w-full sm:max-w-md"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      {active && (
        <div
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchCancel}
          className="flex flex-col max-h-[85dvh]"
        >
          <div
            className="sm:hidden flex justify-center pt-2.5 pb-1 cursor-grab"
            aria-hidden="true"
          >
            <span className="w-10 h-1.5 rounded-full bg-slate-700" />
          </div>

          <div className="px-4 py-3 border-b border-amber-500/30 bg-amber-950/20 grid grid-cols-[minmax(0,1fr)_auto_minmax(40px,0.8fr)] items-center gap-2 shrink-0">
            <span
              className="text-xs sm:text-sm font-semibold text-slate-300 truncate justify-self-start max-w-full"
              title={active.hit}
            >
              {active.hit}
            </span>

            <h1
              id="anglePreviewSheetTitle"
              className="flex flex-col items-center justify-center min-w-0"
            >
              <MoveChip code={active.moveCode} size="lg" />
              {active.moveLabel && (
                <span className="mt-0.5 text-[10.5px] font-medium text-slate-400 truncate max-w-[11rem]">
                  {active.moveLabel}
                </span>
              )}
            </h1>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close angle diagram"
              className="justify-self-end min-w-[40px] min-h-[40px] rounded-xl bg-slate-800/80 hover:bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center shrink-0 transition cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          <div
            className={`px-3 py-2 border-b border-slate-800/80 bg-slate-900/95 flex items-center gap-2 shrink-0 ${
              canStep && prevTarget && nextTarget ? 'justify-between' : 'justify-center'
            }`}
          >
            {canStep && prevTarget && nextTarget && (
              <button
                type="button"
                onClick={() => stepTarget(-1)}
                aria-label={`Previous angle: ${prevTarget.moveCode} ${prevTarget.hit}`}
                title={`Previous: ${prevTarget.moveCode} ${prevTarget.hit}`}
                className="min-h-[34px] px-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-amber-400/55 text-slate-200 hover:text-white text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer shrink-0"
              >
                <ChevronLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="max-w-[6.5rem] truncate">{formatStepButtonLabel(prevTarget)}</span>
              </button>
            )}

            <div className="flex flex-col items-center min-w-0 text-center">
              <span
                className={`font-mono text-[11px] sm:text-xs font-extrabold tabular-nums whitespace-nowrap ${toneCls}`}
              >
                {data ? `${data.baseDeg}° Launch` : 'Unique (*)'}
              </span>
              <span className="text-[10px] text-slate-400 max-w-full inline-flex items-center justify-center gap-1 min-w-0">
                <span className="truncate">{rivalName}</span>
                {canStep && targets && (
                  <>
                    <span aria-hidden="true" className="text-slate-600 shrink-0">
                      ·
                    </span>
                    <span className="font-mono font-semibold text-amber-200/80 tabular-nums shrink-0">
                      {activeIdx + 1} / {targets.length}
                    </span>
                  </>
                )}
              </span>
            </div>

            {canStep && prevTarget && nextTarget && (
              <button
                type="button"
                onClick={() => stepTarget(1)}
                aria-label={`Next angle: ${nextTarget.moveCode} ${nextTarget.hit}`}
                title={`Next: ${nextTarget.moveCode} ${nextTarget.hit}`}
                className="min-h-[34px] px-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-amber-400/55 text-slate-200 hover:text-white text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer shrink-0"
              >
                <span className="max-w-[6.5rem] truncate">{formatStepButtonLabel(nextTarget)}</span>
                <ChevronRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </button>
            )}
          </div>

          <div
            style={
              swipeOffsetX !== 0
                ? { transform: `translateX(${swipeOffsetX}px)`, transition: 'none' }
                : undefined
            }
            className="p-4 space-y-3.5 overflow-y-auto thin-scroll transition-transform duration-150 ease-out"
          >
            {data ? (
              <>
                {/* Enlarged Octagonal Control Gate Angle Visualizer */}
                <div className="relative bg-slate-950 border border-slate-800 rounded-2xl p-5 flex items-center justify-center">
                  <span
                    className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400"
                    aria-hidden="true"
                  >
                    ↑ Up (90°)
                  </span>
                  <span
                    className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400"
                    aria-hidden="true"
                  >
                    ↓ Down (270°)
                  </span>
                  <span
                    className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400"
                    aria-hidden="true"
                  >
                    ← In
                  </span>
                  <span
                    className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400"
                    aria-hidden="true"
                  >
                    Out →
                  </span>

                  <div className="py-3">
                    <RoA2AngleSvg
                      angle={active.angle}
                      note={active.angleNote}
                      sizeClass="w-52 h-52 sm:w-56 sm:h-56"
                    />
                  </div>
                </div>

                {/* Octagonal Gate DI Breakdown */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div className="bg-slate-950/90 border border-slate-700/80 rounded-xl p-2.5 space-y-0.5">
                    <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-300">
                      → Base (No DI)
                    </div>
                    <div className={`font-mono text-base font-extrabold tabular-nums ${toneCls}`}>
                      {data.baseDeg}°
                    </div>
                    <div className="font-mono text-[10px] text-slate-400 tabular-nums">
                      Opp: {oppositeDeg}°
                    </div>
                  </div>

                  <div className="bg-pink-950/25 border border-pink-500/40 rounded-xl p-2.5 space-y-0.5">
                    <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-pink-300 flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-pink-500 shrink-0" aria-hidden="true" />
                      <span>Max DI In</span>
                    </div>
                    <div className="font-mono text-sm font-extrabold text-pink-100">
                      {data.diInNotchLabel}
                    </div>
                    <div className="font-mono text-[10px] text-pink-200/80 tabular-nums">
                      {data.diInNotchDeg}° notch → {data.diInLaunchDeg}°
                    </div>
                  </div>

                  <div className="bg-blue-950/25 border border-blue-500/40 rounded-xl p-2.5 space-y-0.5">
                    <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-blue-300 flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0" aria-hidden="true" />
                      <span>Max DI Out</span>
                    </div>
                    <div className="font-mono text-sm font-extrabold text-blue-100">
                      {data.diOutNotchLabel}
                    </div>
                    <div className="font-mono text-[10px] text-blue-200/80 tabular-nums">
                      {data.diOutNotchDeg}° notch → {data.diOutLaunchDeg}°
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="bg-slate-950 border border-amber-500/35 rounded-2xl p-5 text-center space-y-2">
                <div className="w-12 h-12 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-300 font-mono text-xl font-extrabold flex items-center justify-center mx-auto">
                  *
                </div>
                <div className="text-sm font-bold text-slate-100">Unique Launch Angle Mode</div>
              </div>
            )}

            {active.angleNote && (
              <div className="bg-slate-950/90 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-300 leading-relaxed">
                {active.angleNote}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              {onOpenMoveHitbox && (
                <button
                  type="button"
                  onClick={() => {
                    const code = active.moveCode;
                    onClose();
                    onOpenMoveHitbox(code);
                  }}
                  className="min-h-[40px] px-3.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/55 text-amber-100 text-xs font-bold transition cursor-pointer"
                >
                  Open {active.moveCode} Hitboxes
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
