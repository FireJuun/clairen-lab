import React, { useState, useEffect, useRef } from 'react';
import { useLabStore } from '../store/useLabStore';

type MoveCategory = 'atk' | 'spc' | 'grb' | 'str' | 'tip' | 'def';
type MoveShape = 'grd' | 'air' | 'spc' | 'hand' | 'grb' | 'str' | 'tip' | 'def';
type MoveDir =
  | 'right'
  | 'left'
  | 'up'
  | 'down'
  | 'jab'
  | 'dash'
  | 'ring'
  | 'dot'
  | 'ns1'
  | 'ns2'
  | 'grab'
  | 'star'
  | 'tipper'
  | 'shield'
  | 'parry'
  | 'fh'
  | 'tech'
  | 'wd';

interface MoveMeta {
  cat: MoveCategory;
  shape: MoveShape;
  full: string;
  dir: MoveDir;
  wdPrefix?: boolean;
}

export const MOVE_META: Record<string, MoveMeta> = {
  // Attacks (Green) — Ground bar motif vs Aerial wing-arc motif
  Jab: { cat: 'atk', shape: 'grd', full: 'Jab (Neutral Attack)', dir: 'jab' },
  'F-Tilt': { cat: 'atk', shape: 'grd', full: 'Forward Tilt', dir: 'right' },
  'U-Tilt': { cat: 'atk', shape: 'grd', full: 'Up Tilt', dir: 'up' },
  'D-Tilt': { cat: 'atk', shape: 'grd', full: 'Down Tilt', dir: 'down' },
  'D-Atk': { cat: 'atk', shape: 'grd', full: 'Dash Attack', dir: 'dash' },
  'N-Air': { cat: 'atk', shape: 'air', full: 'Neutral Air', dir: 'ring' },
  'F-Air': { cat: 'atk', shape: 'air', full: 'Forward Air', dir: 'right' },
  'B-Air': { cat: 'atk', shape: 'air', full: 'Back Air', dir: 'left' },
  'U-Air': { cat: 'atk', shape: 'air', full: 'Up Air', dir: 'up' },
  'D-Air': { cat: 'atk', shape: 'air', full: 'Down Air', dir: 'down' },
  // Specials (Red) — Hex frame motif
  'N-Spec': { cat: 'spc', shape: 'spc', full: 'Neutral Special', dir: 'ring' },
  'F-Spec': { cat: 'spc', shape: 'spc', full: 'Forward Special', dir: 'right' },
  'U-Spec': { cat: 'spc', shape: 'spc', full: 'Up Special', dir: 'up' },
  'D-Spec': { cat: 'spc', shape: 'spc', full: 'Down Special', dir: 'down' },
  NS1: { cat: 'spc', shape: 'spc', full: 'Neutral Special (Uncharged / NS1)', dir: 'ns1' },
  NS2: { cat: 'spc', shape: 'spc', full: 'Neutral Special (Charged / NS2)', dir: 'ns2' },
  // Grab / Throw (Purple) — Hand icon for Grab, dashed ring motif for Throws
  Grab: { cat: 'grb', shape: 'hand', full: 'Grab', dir: 'grab' },
  'F-Throw': { cat: 'grb', shape: 'grb', full: 'Forward Throw', dir: 'right' },
  'B-Throw': { cat: 'grb', shape: 'grb', full: 'Back Throw', dir: 'left' },
  'U-Throw': { cat: 'grb', shape: 'grb', full: 'Up Throw', dir: 'up' },
  'D-Throw': { cat: 'grb', shape: 'grb', full: 'Down Throw', dir: 'down' },
  Pummel: { cat: 'grb', shape: 'grb', full: 'Pummel', dir: 'star' },
  'S-Pummel': { cat: 'grb', shape: 'grb', full: 'Special Pummel', dir: 'star' },
  // Strongs (Orange) — Diamond frame motif
  'F-Strong': { cat: 'str', shape: 'str', full: 'Forward Strong', dir: 'right' },
  'U-Strong': { cat: 'str', shape: 'str', full: 'Up Strong', dir: 'up' },
  'D-Strong': { cat: 'str', shape: 'str', full: 'Down Strong', dir: 'down' },
  // Tipper (Cyan)
  Tipper: { cat: 'tip', shape: 'tip', full: 'Clairen Plasma Tipper', dir: 'tipper' },
  // Defense / System (Blue)
  Shield: { cat: 'def', shape: 'def', full: 'Shield', dir: 'shield' },
  Parry: { cat: 'def', shape: 'def', full: 'Parry', dir: 'parry' },
  Floorhug: { cat: 'def', shape: 'def', full: 'Floorhug (SSDI Down)', dir: 'fh' },
  Tech: { cat: 'def', shape: 'def', full: 'Tech', dir: 'tech' },
  'WD OoS': { cat: 'def', shape: 'def', full: 'Wavedash Out of Shield (12f)', dir: 'wd' },
  'Shield Grab': {
    cat: 'grb',
    shape: 'hand',
    full: 'Shield Grab (f8)',
    dir: 'grab',
    wdPrefix: false,
  },
  'WD Grab': {
    cat: 'grb',
    shape: 'hand',
    full: 'Wavedash OoS Grab (-21)',
    dir: 'grab',
    wdPrefix: true,
  },
  'WD U-Tilt': {
    cat: 'atk',
    shape: 'grd',
    full: 'Wavedash OoS Up Tilt (-21)',
    dir: 'up',
    wdPrefix: true,
  },
  'WD D-Strong': {
    cat: 'str',
    shape: 'str',
    full: 'Wavedash OoS Down Strong (-20)',
    dir: 'down',
    wdPrefix: true,
  },
  'WD F-Strong': {
    cat: 'str',
    shape: 'str',
    full: 'Wavedash OoS Forward Strong (-24)',
    dir: 'right',
    wdPrefix: true,
  },
};

export const CAT_COLORS: Record<MoveCategory, string> = {
  atk: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/45 hover:bg-emerald-500/25',
  spc: 'bg-red-500/15 text-red-300 border-red-500/45 hover:bg-red-500/25',
  grb: 'bg-purple-500/15 text-purple-300 border-purple-500/45 hover:bg-purple-500/25',
  str: 'bg-orange-500/15 text-orange-300 border-orange-500/45 hover:bg-orange-500/25',
  tip: 'bg-cyan-400/20 text-cyan-200 border-cyan-300/75 hover:bg-cyan-400/30',
  def: 'bg-blue-600/25 text-blue-300 border-blue-500/65 hover:bg-blue-600/35',
};

function renderInnerGlyph(dir: MoveDir): React.ReactNode {
  switch (dir) {
    case 'right':
      return (
        <path
          d="M6 12h12M13 7l5 5-5 5"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    case 'left':
      return (
        <path
          d="M18 12H6M11 7l-5 5 5 5"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    case 'up':
      return (
        <path
          d="M12 18V6M7 11l5-5 5 5"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    case 'down':
      return (
        <path
          d="M12 6v12M7 13l5 5 5-5"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    case 'jab':
      return (
        <>
          <circle cx="8" cy="12" r="2.5" fill="currentColor" />
          <circle cx="16" cy="12" r="2.5" fill="currentColor" />
        </>
      );
    case 'dash':
      return (
        <path
          d="M5 8l4 4-4 4M12 8l4 4-4 4"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    case 'ring':
      return (
        <>
          <circle cx="12" cy="12" r="5" stroke="currentColor" strokeWidth="2.4" fill="none" />
          <circle cx="12" cy="12" r="1.8" fill="currentColor" />
        </>
      );
    case 'dot':
      return <circle cx="12" cy="12" r="4.2" fill="currentColor" />;
    case 'ns1':
      return (
        <>
          <circle cx="12" cy="12" r="5.5" stroke="currentColor" strokeWidth="2.1" fill="none" />
          <text x="12" y="15" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="currentColor">
            1
          </text>
        </>
      );
    case 'ns2':
      return (
        <>
          <circle cx="12" cy="12" r="6.5" stroke="currentColor" strokeWidth="2.2" fill="none" />
          <text x="12" y="15" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="currentColor">
            2
          </text>
        </>
      );
    case 'grab':
      return (
        <path
          d="M7 13V8a1.5 1.5 0 0 1 3 0v3m0-4a1.5 1.5 0 0 1 3 0v4m0-3a1.5 1.5 0 0 1 3 0v5a5 5 0 0 1-5 5h-1a4 4 0 0 1-4-4v-2a1.5 1.5 0 0 1 1-1.4"
          stroke="currentColor"
          strokeWidth="1.9"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    case 'star':
    case 'tipper':
      return (
        <path
          d="M12 4.5l2 5.5 5.5 2-5.5 2-2 5.5-2-5.5-5.5-2 5.5-2 2-5.5z"
          fill="currentColor"
        />
      );
    case 'shield':
      return (
        <path
          d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z"
          stroke="currentColor"
          strokeWidth="2.1"
          fill="none"
          strokeLinejoin="round"
        />
      );
    case 'parry':
      return (
        <>
          <polygon
            points="12,3 20,8 20,16 12,21 4,16 4,8"
            stroke="currentColor"
            strokeWidth="2.1"
            fill="none"
          />
          <circle cx="12" cy="12" r="2.2" fill="currentColor" />
        </>
      );
    case 'fh':
      return (
        <path
          d="M12 4v10M8 10l4 4 4-4M5 19h14"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    case 'tech':
      return (
        <>
          <path
            d="M6 17l4-10 4 6 4-4"
            stroke="currentColor"
            strokeWidth="2.2"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="18" cy="9" r="2" fill="currentColor" />
        </>
      );
    case 'wd':
      return (
        <path
          d="M4 17l7-9 4 5 5-3M4 17h16"
          stroke="currentColor"
          strokeWidth="2.1"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
  }
}

function MoveSvg({
  meta,
  isTipper,
  sizeCls = 'w-4 h-4',
}: {
  meta: MoveMeta;
  isTipper: boolean;
  sizeCls?: string;
}) {
  const inner = renderInnerGlyph(meta.dir);

  let motif: React.ReactNode = null;
  let innerGroup: React.ReactNode = inner;

  if (meta.shape === 'air') {
    motif = (
      <path
        d="M3.5 6.2Q12 1.8 20.5 6.2"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
        opacity="0.9"
      />
    );
    innerGroup = (
      <g transform="translate(0, 2) scale(0.86)" style={{ transformOrigin: '12px 12px' }}>
        {inner}
      </g>
    );
  } else if (meta.shape === 'grd') {
    motif = (
      <line
        x1="3.5"
        y1="21"
        x2="20.5"
        y2="21"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        opacity="0.92"
      />
    );
    innerGroup = (
      <g transform="translate(0, -1.8) scale(0.86)" style={{ transformOrigin: '12px 12px' }}>
        {inner}
      </g>
    );
  } else if (meta.shape === 'str') {
    motif = (
      <polygon
        points="12,1.5 22.5,12 12,22.5 1.5,12"
        stroke="currentColor"
        strokeWidth="1.4"
        fill="none"
        opacity="0.58"
      />
    );
    innerGroup = (
      <g transform="scale(0.82)" style={{ transformOrigin: '12px 12px' }}>
        {inner}
      </g>
    );
  } else if (meta.shape === 'spc') {
    motif = (
      <polygon
        points="12,2 21,7 21,17 12,22 3,17 3,7"
        stroke="currentColor"
        strokeWidth="1.4"
        fill="none"
        opacity="0.58"
      />
    );
    innerGroup = (
      <g transform="scale(0.82)" style={{ transformOrigin: '12px 12px' }}>
        {inner}
      </g>
    );
  } else if (meta.shape === 'grb') {
    motif = (
      <rect
        x="2.5"
        y="2.5"
        width="19"
        height="19"
        rx="9.5"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeDasharray="3 2"
        fill="none"
        opacity="0.58"
      />
    );
    innerGroup = (
      <g transform="scale(0.8)" style={{ transformOrigin: '12px 12px' }}>
        {inner}
      </g>
    );
  }

  return (
    <svg className={`${sizeCls} shrink-0`} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      {motif}
      {innerGroup}
      {isTipper && (
        <path
          d="M19.5 1.5l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9.9-2.6z"
          fill="#22d3ee"
        />
      )}
    </svg>
  );
}

export function MoveChip({
  code,
  inline = false,
  size = 'default',
  onSelect,
  selected = false,
}: {
  code: string;
  inline?: boolean;
  size?: 'default' | 'lg';
  onSelect?: () => void;
  selected?: boolean;
}) {
  const mode = useLabStore((s) => s.moveMode);
  const [tipOpen, setTipOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!tipOpen) return;
    const handleDocClick = (e: MouseEvent) => {
      if (btnRef.current && !btnRef.current.contains(e.target as Node)) {
        setTipOpen(false);
      }
    };
    document.addEventListener('click', handleDocClick);
    return () => document.removeEventListener('click', handleDocClick);
  }, [tipOpen]);

  const raw = String(code || '').trim();
  if (!raw) return null;

  let isTipper = false;
  let cleanCode = raw;

  if (/^tipper\s+/i.test(raw)) {
    isTipper = true;
    cleanCode = raw.replace(/^tipper\s+/i, '');
  } else if (raw.endsWith('✦') || raw.endsWith('*')) {
    isTipper = true;
    cleanCode = raw.slice(0, -1).trim();
  }

  const meta: MoveMeta = MOVE_META[cleanCode] || {
    cat: 'def',
    shape: 'def',
    full: raw,
    dir: 'dot',
  };
  const fullLabel = isTipper ? `Tipper ${meta.full}` : meta.full;
  const colorCls = CAT_COLORS[meta.cat] || CAT_COLORS.def;
  const tipRing = isTipper ? ' ring-1 ring-cyan-400/70' : '';
  const selectedRing = selected ? ' ring-2 ring-white/90 shadow-md scale-[1.03]' : '';
  const interactiveCls = onSelect ? ' cursor-pointer active:scale-95' : '';

  if (mode === 'text') {
    const padCls = inline
      ? 'px-1.5 py-0 min-h-[22px] text-[11.5px] leading-snug align-middle mx-0.5 rounded-md'
      : size === 'lg'
        ? 'px-3.5 py-1.5 min-h-[38px] text-sm sm:text-base rounded-xl'
        : 'px-2.5 py-1 min-h-[34px] text-xs rounded-md';
    const cls = `move-chip inline-flex items-center gap-1 border font-mono font-bold whitespace-nowrap transition ${padCls} ${colorCls}${tipRing}${selectedRing}${interactiveCls}`;
    if (onSelect) {
      return (
        <button
          type="button"
          onClick={onSelect}
          aria-pressed={selected || undefined}
          className={cls}
          title={fullLabel}
        >
          {isTipper && <span className="text-cyan-300 font-bold leading-none">✦</span>}
          <span>{cleanCode}</span>
        </button>
      );
    }
    return (
      <span tabIndex={0} className={cls} title={fullLabel}>
        {isTipper && <span className="text-cyan-300 font-bold leading-none">✦</span>}
        <span>{cleanCode}</span>
      </span>
    );
  }

  if (mode === 'icon') {
    const padCls = inline
      ? 'min-w-[24px] min-h-[24px] px-1 py-0.5 align-middle mx-0.5 rounded-md'
      : size === 'lg'
        ? 'min-w-[42px] min-h-[42px] px-2.5 rounded-xl'
        : 'min-w-[38px] min-h-[38px] px-2 rounded-lg';
    const iconSizeCls = inline ? 'w-3.5 h-3.5' : size === 'lg' ? 'w-5 h-5' : 'w-4 h-4';
    return (
      <button
        ref={btnRef}
        type="button"
        aria-pressed={onSelect ? selected || undefined : undefined}
        onClick={(e) => {
          e.stopPropagation();
          if (onSelect) {
            onSelect();
          } else {
            setTipOpen((prev) => !prev);
          }
        }}
        className={`move-chip inline-flex items-center justify-center gap-0.5 border text-xs font-mono font-bold transition ${padCls} ${colorCls}${tipRing}${selectedRing}${interactiveCls} ${
          tipOpen ? 'tip-open' : ''
        }`}
        aria-label={fullLabel}
        title={fullLabel}
      >
        {meta.wdPrefix && (
          <span className="text-[10px] font-mono text-blue-300 font-bold mr-0.5">WD</span>
        )}
        <MoveSvg meta={meta} isTipper={isTipper} sizeCls={iconSizeCls} />
        {isTipper && <span className="text-cyan-300 font-bold leading-none">✦</span>}
        <span className="move-tip absolute bottom-full left-1/2 mb-1.5 px-2 py-1 rounded-md bg-slate-950 border border-slate-700 text-slate-100 text-[11px] font-sans font-semibold whitespace-nowrap shadow-xl z-50">
          {fullLabel}
        </span>
      </button>
    );
  }

  const padCls = inline
    ? 'px-1.5 py-0.5 min-h-[23px] text-[11.5px] leading-none align-middle mx-0.5 rounded-md gap-1'
    : size === 'lg'
      ? 'px-3.5 py-1.5 min-h-[38px] text-sm sm:text-base rounded-xl gap-2'
      : 'px-2.5 py-1 min-h-[34px] text-xs rounded-lg gap-1.5';
  const bothIconSizeCls = inline
    ? 'w-3.5 h-3.5'
    : size === 'lg'
      ? 'w-4 h-4 sm:w-5 sm:h-5'
      : 'w-4 h-4';
  const bothCls = `move-chip inline-flex items-center border font-mono font-bold whitespace-nowrap transition ${padCls} ${colorCls}${tipRing}${selectedRing}${interactiveCls}`;
  if (onSelect) {
    return (
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={selected || undefined}
        className={bothCls}
        title={fullLabel}
      >
        <MoveSvg meta={meta} isTipper={isTipper} sizeCls={bothIconSizeCls} />
        {isTipper && <span className="text-cyan-300 font-bold leading-none">✦</span>}
        <span>{cleanCode}</span>
      </button>
    );
  }
  return (
    <span tabIndex={0} className={bothCls} title={fullLabel}>
      <MoveSvg meta={meta} isTipper={isTipper} sizeCls={bothIconSizeCls} />
      {isTipper && <span className="text-cyan-300 font-bold leading-none">✦</span>}
      <span>{cleanCode}</span>
    </span>
  );
}

const PROSE_MOVE_RE =
  /(?:([Tt]ipper)\s+)?(WD\s+F-Strong|WD\s+D-Strong|WD\s+U-Tilt|WD\s+Grab|WD\s+OoS|[Ss]hield[\s-][Gg]rab|Dash\s+Attack|D-Attack|D-Atk|Special\s+Pummel|Spec\s+Pummel|S-Pummel|N-Special|F-Special|U-Special|D-Special|N-Spec|F-Spec|U-Spec|D-Spec|F-Strong|U-Strong|D-Strong|F-Throw|B-Throw|U-Throw|D-Throw|F-Tilt|U-Tilt|D-Tilt|N-Air|F-Air|B-Air|U-Air|D-Air|NS1|NS2|\bGrab\b|\bPummel\b|\bJab\b|\bParry\b|\bFloorhug\b)/g;

function normalizeProseMove(token: string): string {
  const t = token.trim();
  const lower = t.toLowerCase();
  if (lower === 'shield-grab' || lower === 'shield grab') return 'Shield Grab';
  if (lower === 'dash attack' || lower === 'd-attack') return 'D-Atk';
  if (lower === 'special pummel' || lower === 'spec pummel') return 'S-Pummel';
  if (lower === 'n-special') return 'N-Spec';
  if (lower === 'f-special') return 'F-Spec';
  if (lower === 'u-special') return 'U-Spec';
  if (lower === 'd-special') return 'D-Spec';
  return t.replace(/\s+/g, ' ');
}

export function ProseWithMoves({ text }: { text: string }) {
  if (!text) return null;

  const nodes: React.ReactNode[] = [];
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  const re = new RegExp(PROSE_MOVE_RE.source, 'g');

  while ((match = re.exec(text)) !== null) {
    if (match.index > lastIdx) {
      nodes.push(text.slice(lastIdx, match.index));
    }
    const tipPrefix = match[1];
    const moveToken = match[2];
    const canonical = normalizeProseMove(moveToken);
    const code = tipPrefix ? `Tipper ${canonical}` : canonical;
    nodes.push(<MoveChip key={`${match.index}-${code}`} code={code} inline />);
    lastIdx = match.index + match[0].length;
  }

  if (lastIdx < text.length) {
    nodes.push(text.slice(lastIdx));
  }

  return <>{nodes}</>;
}
