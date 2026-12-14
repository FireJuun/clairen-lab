import { useId } from 'react';
import type { StickDirection } from '../types/matchup';
import { getOctagonalGatePoints } from './RoA2AngleSvg';

export const STICK_GRID: Array<{
  dir: StickDirection;
  arrow: string;
  short: string;
  full: string;
  deg: number | null;
}> = [
  { dir: 'up-in', arrow: '↖', short: 'Up-In', full: 'Up-In', deg: 135 },
  { dir: 'up', arrow: '↑', short: 'Up', full: 'Up', deg: 90 },
  { dir: 'up-out', arrow: '↗', short: 'Up-Out', full: 'Up-Out', deg: 45 },
  { dir: 'in', arrow: '←', short: 'In', full: 'In (Toward)', deg: 180 },
  { dir: 'neutral', arrow: '●', short: 'Neutral', full: 'Neutral', deg: null },
  { dir: 'out', arrow: '→', short: 'Out', full: 'Out (Away)', deg: 0 },
  { dir: 'down-in', arrow: '↙', short: 'Dn-In', full: 'Down-In', deg: 225 },
  { dir: 'down', arrow: '↓', short: 'Down', full: 'Down', deg: 270 },
  { dir: 'down-out', arrow: '↘', short: 'Dn-Out', full: 'Down-Out', deg: 315 },
];

export const PCT_WINDOW_EXAMPLES = ['0–40%', '40–80%', '80%+', 'All %'];

const CX = 90;
const CY = 90;
const GATE_R = 66;
const BTN_R = 64;
const OCTAGON_POINTS = getOctagonalGatePoints(CX, CY, GATE_R);

const WEDGE_R = 68;
const WEDGE_HALF_RAD = (22.5 * Math.PI) / 180;
const WEDGE_X = +(WEDGE_R * Math.cos(WEDGE_HALF_RAD)).toFixed(2);
const WEDGE_Y = +(WEDGE_R * Math.sin(WEDGE_HALF_RAD)).toFixed(2);
const ACTIVE_WEDGE_PATH = `M ${CX} ${CY} L ${(CX + WEDGE_X).toFixed(2)} ${(CY + WEDGE_Y).toFixed(2)} A ${WEDGE_R} ${WEDGE_R} 0 0 0 ${(CX + WEDGE_X).toFixed(2)} ${(CY - WEDGE_Y).toFixed(2)} Z`;

export function StickPadPicker({
  label,
  hint,
  accent,
  value,
  onChange,
  allowDeselect = false,
  neutralLabel,
}: {
  label: string;
  hint: string;
  accent: 'cyan' | 'amber';
  value: StickDirection | null;
  onChange: (dir: StickDirection | null) => void;
  allowDeselect?: boolean;
  neutralLabel?: string;
}) {
  const clipId = useId();
  const isCyan = accent === 'cyan';
  const strokeHex = isCyan ? '#22d3ee' : '#fbbf24';
  const wedgeFill = isCyan ? 'rgb(34 211 238 / 0.24)' : 'rgb(251 191 36 / 0.24)';
  const headingCls = isCyan ? 'text-cyan-300' : 'text-amber-300';
  const activeBtnCls = isCyan
    ? 'bg-cyan-400 text-slate-950 border-cyan-200 shadow-md shadow-cyan-500/35'
    : 'bg-amber-400 text-slate-950 border-amber-200 shadow-md shadow-amber-500/35';
  const statusPillCls = isCyan
    ? 'bg-cyan-500/15 border-cyan-500/45 text-cyan-200'
    : 'bg-amber-500/15 border-amber-500/45 text-amber-200';

  const activeCell = value ? STICK_GRID.find((c) => c.dir === value) ?? null : null;
  const selectedText = activeCell
    ? activeCell.dir === 'neutral' && neutralLabel
      ? neutralLabel
      : activeCell.full
    : 'Not set';

  return (
    <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-2.5 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className={`font-mono text-[11px] font-bold uppercase tracking-wider ${headingCls}`}>
          {label}
        </span>
        <div className="flex items-center gap-1.5">
          <span className="font-mono text-[10px] text-slate-500">{hint}</span>
          {allowDeselect && (
            <button
              type="button"
              aria-pressed={value === null}
              onClick={() => onChange(null)}
              className={`px-1.5 py-0.5 rounded-md border font-mono text-[9.5px] font-bold transition cursor-pointer ${
                value === null
                  ? 'bg-slate-800 border-slate-600 text-slate-100'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-rose-200 hover:border-rose-500/40'
              }`}
            >
              {value === null ? 'Not set' : 'Clear'}
            </button>
          )}
        </div>
      </div>

      {/* Interactive Octagonal Control Gate */}
      <div className="flex flex-col items-center gap-1.5">
        <div className="relative w-44 h-44 select-none" role="group" aria-label={label}>
          <svg
            viewBox="0 0 180 180"
            fill="none"
            className="w-full h-full pointer-events-none"
            aria-hidden="true"
          >
            <defs>
              <clipPath id={clipId}>
                <polygon points={OCTAGON_POINTS} />
              </clipPath>
            </defs>

            {/* Outer circular controller gate housing */}
            <circle cx={CX} cy={CY} r="84" fill="#0b1220" stroke="#475569" strokeWidth="2.5" />

            {/* Inner octagonal cavity */}
            <polygon points={OCTAGON_POINTS} fill="#0f172a" />

            {/* Highlighted ±22.5° octagonal notch wedge for selected direction */}
            {activeCell && activeCell.deg !== null && (
              <g clipPath={`url(#${clipId})`} transform={`rotate(${-activeCell.deg} ${CX} ${CY})`}>
                <path
                  d={ACTIVE_WEDGE_PATH}
                  fill={wedgeFill}
                  stroke={strokeHex}
                  strokeOpacity="0.65"
                  strokeWidth="1.2"
                />
              </g>
            )}

            {/* Subtle cardinal & diagonal notch guides */}
            {[0, 45, 90, 135].map((deg) => {
              const rad = (deg * Math.PI) / 180;
              const dx = GATE_R * Math.cos(rad);
              const dy = GATE_R * Math.sin(rad);
              return (
                <line
                  key={deg}
                  x1={(CX - dx).toFixed(1)}
                  y1={(CY + dy).toFixed(1)}
                  x2={(CX + dx).toFixed(1)}
                  y2={(CY - dy).toFixed(1)}
                  stroke="#334155"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                  strokeOpacity="0.65"
                />
              );
            })}

            {/* Crisp 8-notch octagonal gate rim */}
            <polygon
              points={OCTAGON_POINTS}
              fill="none"
              stroke="#94a3b8"
              strokeWidth="2.4"
              strokeLinejoin="miter"
            />

            {/* Active stick vector arrow from center to selected notch */}
            {activeCell && activeCell.deg !== null && (
              <g transform={`rotate(${-activeCell.deg} ${CX} ${CY})`}>
                <line
                  x1={CX}
                  y1={CY}
                  x2={CX + 46}
                  y2={CY}
                  stroke={strokeHex}
                  strokeWidth="4.5"
                  strokeLinecap="round"
                />
                <circle cx={CX} cy={CY} r="5" fill="#0b1220" stroke={strokeHex} strokeWidth="2" />
              </g>
            )}
          </svg>

          {/* 9 Interactive Octagonal Gate Notch & Center Buttons */}
          {STICK_GRID.map((cell) => {
            const active = value === cell.dir;
            const cellLabel =
              cell.dir === 'neutral' && neutralLabel ? neutralLabel : cell.full;
            const leftPct =
              cell.deg === null
                ? 50
                : 50 + ((BTN_R * Math.cos((cell.deg * Math.PI) / 180)) / 180) * 100;
            const topPct =
              cell.deg === null
                ? 50
                : 50 - ((BTN_R * Math.sin((cell.deg * Math.PI) / 180)) / 180) * 100;

            return (
              <button
                key={cell.dir}
                type="button"
                aria-pressed={active}
                aria-label={cellLabel}
                title={cellLabel}
                onClick={() => onChange(allowDeselect && active ? null : cell.dir)}
                style={{
                  left: `${leftPct.toFixed(2)}%`,
                  top: `${topPct.toFixed(2)}%`,
                }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full border flex items-center justify-center text-xs font-extrabold transition cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-400 ${
                  active
                    ? `${activeBtnCls} scale-110 z-10`
                    : 'bg-slate-900/95 border-slate-700 text-slate-300 hover:text-white hover:border-slate-500 hover:bg-slate-800'
                }`}
              >
                <span aria-hidden="true" className="leading-none">
                  {cell.arrow}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-center gap-2 text-[10.5px] font-mono">
          <span
            className={`px-2 py-0.5 rounded-md border font-bold ${
              activeCell
                ? statusPillCls
                : 'bg-slate-900 border-slate-800 text-slate-400'
            }`}
          >
            {selectedText}
          </span>
        </div>
      </div>
    </div>
  );
}
