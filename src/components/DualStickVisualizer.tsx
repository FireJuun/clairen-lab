import { useId } from 'react';
import type { StickDirection } from '../types/matchup';
import { getOctagonalGatePoints } from './RoA2AngleSvg';

const STICK_VECTORS: Record<
  StickDirection,
  { deg: number | null; label: string; short: string }
> = {
  neutral: { deg: null, label: 'Neutral', short: 'No DI' },
  out: { deg: 0, label: 'Out (Away)', short: 'Out' },
  in: { deg: 180, label: 'In (Toward)', short: 'In' },
  up: { deg: 90, label: 'Up', short: 'Up' },
  down: { deg: 270, label: 'Down', short: 'Down' },
  'up-out': { deg: 45, label: 'Up-Out', short: 'Up-Out' },
  'down-out': { deg: 315, label: 'Down-Out', short: 'Dn-Out' },
  'up-in': { deg: 135, label: 'Up-In', short: 'Up-In' },
  'down-in': { deg: 225, label: 'Down-In', short: 'Dn-In' },
};

const CX = 32;
const CY = 32;
const GATE_R = 23.5;
const WEDGE_R = 25;
const OCTAGON_POINTS = getOctagonalGatePoints(CX, CY, GATE_R);

const WEDGE_HALF_RAD = (22.5 * Math.PI) / 180;
const WEDGE_X = +(WEDGE_R * Math.cos(WEDGE_HALF_RAD)).toFixed(2);
const WEDGE_Y = +(WEDGE_R * Math.sin(WEDGE_HALF_RAD)).toFixed(2);
const STICK_WEDGE_PATH = `M ${CX} ${CY} L ${(CX + WEDGE_X).toFixed(2)} ${(CY + WEDGE_Y).toFixed(2)} A ${WEDGE_R} ${WEDGE_R} 0 0 0 ${(CX + WEDGE_X).toFixed(2)} ${(CY - WEDGE_Y).toFixed(2)} Z`;

export function formatCompactDiBadge(
  lDir: StickDirection | null | undefined,
  rDir: StickDirection | null | undefined
): string | null {
  const parts: string[] = [];
  if (lDir) {
    parts.push(lDir === 'neutral' ? 'No DI' : `DI ${STICK_VECTORS[lDir].short}`);
  }
  if (rDir) {
    if (rDir === 'down') {
      parts.push('FH');
    } else if (rDir === 'neutral') {
      parts.push('Neutral C');
    } else {
      parts.push(`SSDI ${STICK_VECTORS[rDir].short}`);
    }
  }
  return parts.length > 0 ? parts.join(' + ') : null;
}

export function MiniOctagonalStickSvg({
  dirKey,
  accent = 'cyan',
  sizeClass = 'w-5 h-5',
}: {
  dirKey: StickDirection;
  accent?: 'cyan' | 'amber';
  sizeClass?: string;
}) {
  const vec = STICK_VECTORS[dirKey] || STICK_VECTORS.neutral;
  const strokeAccent = accent === 'cyan' ? '#22d3ee' : '#fbbf24';

  return (
    <svg className={`${sizeClass} shrink-0`} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <circle cx={CX} cy={CY} r="29.5" fill="#0b1220" stroke="#475569" strokeWidth="2.5" />
      <polygon
        points={OCTAGON_POINTS}
        fill="#0f172a"
        stroke="#94a3b8"
        strokeWidth="2.4"
        strokeLinejoin="miter"
      />
      {vec.deg === null ? (
        <circle cx={CX} cy={CY} r="6.5" fill={strokeAccent} />
      ) : (
        <g transform={`rotate(${-vec.deg} ${CX} ${CY})`}>
          <line
            x1={CX}
            y1={CY}
            x2="51"
            y2={CY}
            stroke={strokeAccent}
            strokeWidth="5"
            strokeLinecap="round"
          />
          <circle cx={CX + GATE_R} cy={CY} r="5.5" fill={strokeAccent} stroke="#070b14" strokeWidth="1.5" />
        </g>
      )}
    </svg>
  );
}

function SingleStickSvg({ dirKey, type }: { dirKey: StickDirection; type: 'L' | 'R' }) {
  const clipId = useId();
  const vec = STICK_VECTORS[dirKey] || STICK_VECTORS.neutral;
  const isL = type === 'L';
  const strokeAccent = isL ? '#22d3ee' : '#fbbf24';
  const wedgeFill = isL ? 'rgb(34 211 238 / 0.28)' : 'rgb(251 191 36 / 0.28)';
  const housingStroke = isL ? '#475569' : '#785a28';

  return (
    <svg className="w-16 h-16 shrink-0" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <defs>
        <clipPath id={clipId}>
          <polygon points={OCTAGON_POINTS} />
        </clipPath>
      </defs>

      {/* Outer circular controller gate housing */}
      <circle cx={CX} cy={CY} r="29.5" fill="#0b1220" stroke={housingStroke} strokeWidth="1.6" />

      {/* Inner octagonal cavity */}
      <polygon points={OCTAGON_POINTS} fill="#0f172a" />

      {/* Active ±22.5° octagonal notch wedge */}
      {vec.deg !== null && (
        <g clipPath={`url(#${clipId})`} transform={`rotate(${-vec.deg} ${CX} ${CY})`}>
          <path
            d={STICK_WEDGE_PATH}
            fill={wedgeFill}
            stroke={strokeAccent}
            strokeOpacity="0.7"
            strokeWidth="0.9"
          />
        </g>
      )}

      {/* Subtle cardinal & diagonal crosshairs */}
      <line
        x1={CX}
        y1={CY - GATE_R}
        x2={CX}
        y2={CY + GATE_R}
        stroke="#334155"
        strokeWidth="0.8"
        strokeDasharray="2 2"
      />
      <line
        x1={CX - GATE_R}
        y1={CY}
        x2={CX + GATE_R}
        y2={CY}
        stroke="#334155"
        strokeWidth="0.8"
        strokeDasharray="2 2"
      />

      {/* Crisp 8-notch GameCube octagonal gate outline */}
      <polygon
        points={OCTAGON_POINTS}
        fill="none"
        stroke="#94a3b8"
        strokeWidth="1.8"
        strokeLinejoin="miter"
      />

      {/* Stick vector & octagonal gate notch indicator */}
      {vec.deg === null ? (
        <circle cx={CX} cy={CY} r="5.5" fill={strokeAccent} stroke="#070b14" strokeWidth="1.2" />
      ) : (
        <g transform={`rotate(${-vec.deg} ${CX} ${CY})`}>
          <line
            x1={CX}
            y1={CY}
            x2="49.5"
            y2={CY}
            stroke={strokeAccent}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <polygon points="55.5,32 47.8,27.6 47.8,36.4" fill={strokeAccent} />
          <circle
            cx={CX + GATE_R}
            cy={CY}
            r="3.2"
            fill={strokeAccent}
            stroke="#070b14"
            strokeWidth="1.15"
          />
          <circle cx={CX} cy={CY} r="2.4" fill="#070b14" stroke={strokeAccent} strokeWidth="1.2" />
        </g>
      )}

      {/* Stick badge label */}
      <text
        x="8"
        y="13"
        fontSize="8.5"
        fontWeight="800"
        fill={strokeAccent}
        fontFamily="JetBrains Mono, monospace"
      >
        {type}
      </text>
    </svg>
  );
}

export function DualStickVisualizer({
  lDir,
  rDir,
  mode = 'defensive',
}: {
  lDir?: StickDirection | null;
  rDir?: StickDirection | null;
  mode?: 'defensive' | 'opponent';
}) {
  if (!lDir && !rDir) return null;

  const isOpponent = mode === 'opponent';
  const lVec = lDir ? STICK_VECTORS[lDir] || STICK_VECTORS.neutral : null;
  const rVec = rDir ? STICK_VECTORS[rDir] || STICK_VECTORS.neutral : null;

  const lDisplayLabel = lVec
    ? isOpponent && lDir === 'neutral'
      ? 'No DI (Neutral)'
      : lVec.label
    : null;

  const rMeaning = rDir
    ? rDir === 'down'
      ? 'Floorhug / SSDI Down'
      : rDir === 'down-out'
        ? 'SSDI Down-Out'
        : rDir === 'down-in'
          ? 'SSDI Down-In'
          : rDir === 'out'
            ? 'SSDI Out'
            : rDir === 'in'
              ? 'SSDI In (Tech)'
              : rDir === 'neutral'
                ? 'Neutral C-Stick'
                : `SSDI ${rVec?.label ?? rDir}`
    : null;

  return (
    <div className="flex flex-wrap items-center gap-3 sm:gap-5 bg-slate-950/75 border border-slate-800 rounded-xl p-3">
      {lDir && lDisplayLabel && (
        <div className="flex items-center gap-2.5">
          <SingleStickSvg dirKey={lDir} type="L" />
          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-cyan-400 font-bold">
              {isOpponent ? 'L · Opponent DI' : 'L · Trajectory DI'}
            </div>
            <div className="text-sm font-bold text-slate-100">{lDisplayLabel}</div>
            <div className="text-[11px] text-slate-400">Opp ← · → Away</div>
          </div>
        </div>
      )}

      {lDir && rDir && <div className="hidden sm:block w-px h-12 bg-slate-800" />}

      {rDir && rMeaning && (
        <div className="flex items-center gap-2.5">
          <SingleStickSvg dirKey={rDir} type="R" />
          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-amber-400 font-bold">
              {isOpponent ? 'R · Opponent SSDI / FH' : 'R · SSDI / FH'}
            </div>
            <div className="text-sm font-bold text-slate-100">{rMeaning}</div>
            <div className="text-[11px] text-slate-400">C-Stick / Floorhug</div>
          </div>
        </div>
      )}
    </div>
  );
}
