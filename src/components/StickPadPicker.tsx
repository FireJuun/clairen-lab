import type { StickDirection } from '../types/matchup';

export const STICK_GRID: Array<{
  dir: StickDirection;
  arrow: string;
  short: string;
  full: string;
}> = [
  { dir: 'up-in', arrow: '↖', short: 'Up-In', full: 'Up-In' },
  { dir: 'up', arrow: '↑', short: 'Up', full: 'Up' },
  { dir: 'up-out', arrow: '↗', short: 'Up-Out', full: 'Up-Out' },
  { dir: 'in', arrow: '←', short: 'In', full: 'In (Toward)' },
  { dir: 'neutral', arrow: '●', short: 'Neutral', full: 'Neutral' },
  { dir: 'out', arrow: '→', short: 'Out', full: 'Out (Away)' },
  { dir: 'down-in', arrow: '↙', short: 'Dn-In', full: 'Down-In' },
  { dir: 'down', arrow: '↓', short: 'Down', full: 'Down' },
  { dir: 'down-out', arrow: '↘', short: 'Dn-Out', full: 'Down-Out' },
];

export const PCT_WINDOW_EXAMPLES = ['All %', '0–40%', '40–80%', '80%+'];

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
  const activeCls =
    accent === 'cyan'
      ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100 shadow-sm'
      : 'bg-amber-500/25 border-amber-400 text-amber-100 shadow-sm';
  const headingCls = accent === 'cyan' ? 'text-cyan-300' : 'text-amber-300';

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
      <div className="grid grid-cols-3 gap-1" role="group" aria-label={label}>
        {STICK_GRID.map((cell) => {
          const active = value === cell.dir;
          const cellShort = cell.dir === 'neutral' && neutralLabel ? neutralLabel : cell.short;
          return (
            <button
              key={cell.dir}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(allowDeselect && active ? null : cell.dir)}
              className={`min-h-[40px] rounded-lg border px-1 py-1 flex flex-col items-center justify-center leading-tight transition cursor-pointer ${
                active
                  ? activeCls
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              <span className="text-sm leading-none" aria-hidden="true">
                {cell.arrow}
              </span>
              <span className="font-mono text-[9.5px] font-bold mt-0.5">{cellShort}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
