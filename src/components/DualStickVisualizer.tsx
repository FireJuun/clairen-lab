import type { StickDirection } from '../types/matchup';

const STICK_VECTORS: Record<StickDirection, { x: number; y: number; label: string }> = {
  neutral: { x: 0, y: 0, label: 'Neutral' },
  out: { x: 1, y: 0, label: 'Out (Away)' },
  in: { x: -1, y: 0, label: 'In (Toward)' },
  up: { x: 0, y: -1, label: 'Up' },
  down: { x: 0, y: 1, label: 'Down' },
  'up-out': { x: 0.72, y: -0.72, label: 'Up-Out' },
  'down-out': { x: 0.72, y: 0.72, label: 'Down-Out' },
  'up-in': { x: -0.72, y: -0.72, label: 'Up-In' },
  'down-in': { x: -0.72, y: 0.72, label: 'Down-In' },
};

function SingleStickSvg({ dirKey, type }: { dirKey: StickDirection; type: 'L' | 'R' }) {
  const vec = STICK_VECTORS[dirKey] || STICK_VECTORS.neutral;
  const isL = type === 'L';
  const strokeAccent = isL ? '#22d3ee' : '#fbbf24';
  const gateStroke = isL ? '#334155' : '#42361c';
  const cx = 32;
  const cy = 32;
  const r = 18;
  const tx = cx + vec.x * r;
  const ty = cy + vec.y * r;

  const renderIndicator = () => {
    if (dirKey === 'neutral') {
      return <circle cx={cx} cy={cy} r="5.5" fill={strokeAccent} />;
    }
    const angle = Math.atan2(ty - cy, tx - cx);
    const headLen = 6.5;
    const hx1 = tx - headLen * Math.cos(angle - 0.55);
    const hy1 = ty - headLen * Math.sin(angle - 0.55);
    const hx2 = tx - headLen * Math.cos(angle + 0.55);
    const hy2 = ty - headLen * Math.sin(angle + 0.55);

    return (
      <>
        <line
          x1={cx}
          y1={cy}
          x2={tx.toFixed(1)}
          y2={ty.toFixed(1)}
          stroke={strokeAccent}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <polygon
          points={`${tx.toFixed(1)},${ty.toFixed(1)} ${hx1.toFixed(1)},${hy1.toFixed(1)} ${hx2.toFixed(1)},${hy2.toFixed(1)}`}
          fill={strokeAccent}
        />
        <circle cx={cx} cy={cy} r="2.8" fill="#94a3b8" />
      </>
    );
  };

  return (
    <svg className="w-16 h-16 shrink-0" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <polygon
        points="22,7 42,7 57,22 57,42 42,57 22,57 7,42 7,22"
        fill="#0b1220"
        stroke={gateStroke}
        strokeWidth="2"
      />
      <line
        x1="32"
        y1="11"
        x2="32"
        y2="53"
        stroke="#1e293b"
        strokeWidth="1"
        strokeDasharray="2 2"
      />
      <line
        x1="11"
        y1="32"
        x2="53"
        y2="32"
        stroke="#1e293b"
        strokeWidth="1"
        strokeDasharray="2 2"
      />
      {renderIndicator()}
      <text
        x="10"
        y="14"
        fontSize="9"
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
}: {
  lDir: StickDirection;
  rDir: StickDirection;
}) {
  const lVec = STICK_VECTORS[lDir] || STICK_VECTORS.neutral;
  const rVec = STICK_VECTORS[rDir] || STICK_VECTORS.neutral;

  const rMeaning =
    rDir === 'down'
      ? 'Floorhug / ASDI Down'
      : rDir === 'down-out'
        ? 'ASDI Down-Out'
        : rDir === 'down-in'
          ? 'ASDI Down-In'
          : rDir === 'out'
            ? 'SSDI / ASDI Out'
            : rDir === 'in'
              ? 'ASDI In (Tech)'
              : rDir === 'neutral'
                ? 'Neutral C-Stick'
                : `ASDI ${rVec.label}`;

  return (
    <div className="flex flex-wrap items-center gap-3 sm:gap-5 bg-slate-950/75 border border-slate-800 rounded-xl p-3">
      <div className="flex items-center gap-2.5">
        <SingleStickSvg dirKey={lDir} type="L" />
        <div>
          <div className="text-[11px] font-mono uppercase tracking-wider text-cyan-400 font-bold">
            L · Trajectory DI
          </div>
          <div className="text-sm font-bold text-slate-100">{lVec.label}</div>
          <div className="text-[11px] text-slate-400">Opp ← · → Away</div>
        </div>
      </div>

      <div className="hidden sm:block w-px h-12 bg-slate-800" />

      <div className="flex items-center gap-2.5">
        <SingleStickSvg dirKey={rDir} type="R" />
        <div>
          <div className="text-[11px] font-mono uppercase tracking-wider text-amber-400 font-bold">
            R · ASDI / FH
          </div>
          <div className="text-sm font-bold text-slate-100">{rMeaning}</div>
          <div className="text-[11px] text-slate-400">C-Stick / Floorhug</div>
        </div>
      </div>
    </div>
  );
}
