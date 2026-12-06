import { useMemo, useState } from 'react';
import { Wifi } from 'lucide-react';
import { useLabStore } from '../store/useLabStore';
import type { MoveHitboxRef, MoveSectionKey, RivalMatchupDossier } from '../types/matchup';
import { MoveChip } from './MoveChip';

export interface MoveSectionStyle {
  key: MoveSectionKey;
  label: string;
  shortLabel: string;
  subtitle: string;
  headingCls: string;
  cardBorderCls: string;
  pillActiveCls: string;
  pillIdleCls: string;
  dotCls: string;
}

export const MOVE_SECTION_STYLES: MoveSectionStyle[] = [
  {
    key: 'attacks',
    label: 'Green — Attacks',
    shortLabel: 'Attacks',
    subtitle: 'Ground Bar = Ground · Wing Arc = Air',
    headingCls: 'text-emerald-300',
    cardBorderCls: 'border-emerald-500/25',
    pillActiveCls: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/70',
    pillIdleCls: 'bg-slate-950 text-slate-400 border-slate-800 hover:text-emerald-200',
    dotCls: 'bg-emerald-400',
  },
  {
    key: 'specials',
    label: 'Red — Specials',
    shortLabel: 'Specials',
    subtitle: 'Hex Frame',
    headingCls: 'text-red-300',
    cardBorderCls: 'border-red-500/25',
    pillActiveCls: 'bg-red-500/20 text-red-200 border-red-400/70',
    pillIdleCls: 'bg-slate-950 text-slate-400 border-slate-800 hover:text-red-200',
    dotCls: 'bg-red-400',
  },
  {
    key: 'grabs',
    label: 'Purple — Grabs & Throws',
    shortLabel: 'Grabs',
    subtitle: 'Hand = Grab · Dashed Ring = Throws',
    headingCls: 'text-purple-300',
    cardBorderCls: 'border-purple-500/25',
    pillActiveCls: 'bg-purple-500/20 text-purple-200 border-purple-400/70',
    pillIdleCls: 'bg-slate-950 text-slate-400 border-slate-800 hover:text-purple-200',
    dotCls: 'bg-purple-400',
  },
  {
    key: 'strongs',
    label: 'Orange — Strongs',
    shortLabel: 'Strongs',
    subtitle: 'Diamond Frame',
    headingCls: 'text-orange-300',
    cardBorderCls: 'border-orange-500/25',
    pillActiveCls: 'bg-orange-500/20 text-orange-200 border-orange-400/70',
    pillIdleCls: 'bg-slate-950 text-slate-400 border-slate-800 hover:text-orange-200',
    dotCls: 'bg-orange-400',
  },
];

type SectionFilter = 'all' | MoveSectionKey;

export function MovesCard({ rival }: { rival: RivalMatchupDossier }) {
  const movesOpen = useLabStore((s) => s.movesOpen);
  const setMovesOpen = useLabStore((s) => s.setMovesOpen);
  const openMoveHitbox = useLabStore((s) => s.openMoveHitbox);
  const activeMoveCode = useLabStore((s) => s.activeMoveCode);
  const gouieBig = useLabStore((s) => s.gouieBig);

  const [sectionFilter, setSectionFilter] = useState<SectionFilter>('all');

  const grouped = useMemo(() => {
    const map: Record<MoveSectionKey, MoveHitboxRef[]> = {
      attacks: [],
      specials: [],
      grabs: [],
      strongs: [],
    };
    for (const mv of rival.moves) {
      map[mv.section]?.push(mv);
    }
    return map;
  }, [rival.moves]);

  if (!rival.moves.length) return null;

  const visibleSections =
    sectionFilter === 'all'
      ? MOVE_SECTION_STYLES
      : MOVE_SECTION_STYLES.filter((s) => s.key === sectionFilter);

  const isBigGouie = rival.id === 'gouie' && gouieBig;

  return (
    <details
      className="lab-accordion bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-md"
      open={movesOpen}
      onToggle={(e) => setMovesOpen((e.currentTarget as HTMLDetailsElement).open)}
    >
      <summary className="w-full min-h-[50px] px-4 py-2.5 flex items-center justify-between gap-2 hover:bg-slate-800/60 transition text-left select-none">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-200">
            Moves
          </span>
          <span className="font-mono text-[10.5px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 tabular-nums">
            {rival.moves.length}
          </span>
          {isBigGouie && (
            <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-200 border border-blue-500/40">
              Big Stance
            </span>
          )}
          <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold px-2 py-0.5 rounded bg-sky-500/10 text-sky-300 border border-sky-500/30">
            <Wifi className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
            <span>Live Hitboxes</span>
          </span>
          <span className="hidden sm:inline text-[11px] text-slate-400">
            · Tap any move for real-time Dragdown hitboxes
          </span>
        </div>
        <svg
          className="accordion-chevron w-5 h-5 text-slate-400 shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          aria-hidden="true"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </summary>

      <div className="px-3.5 sm:px-4 pb-4 pt-3 border-t border-slate-800/80 space-y-3">
        {/* Big Color Section Swapper: All | Green | Red | Purple | Orange */}
        <div
          role="group"
          aria-label="Filter move color section"
          data-no-swipe=""
          className="flex flex-wrap items-center gap-1.5"
        >
          <button
            type="button"
            aria-pressed={sectionFilter === 'all'}
            onClick={() => setSectionFilter('all')}
            className={`min-h-[36px] px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
              sectionFilter === 'all'
                ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/55'
                : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-100'
            }`}
          >
            All ({rival.moves.length})
          </button>

          {MOVE_SECTION_STYLES.map((sec) => {
            const count = grouped[sec.key].length;
            if (!count) return null;
            const active = sectionFilter === sec.key;
            return (
              <button
                key={sec.key}
                type="button"
                aria-pressed={active}
                onClick={() => setSectionFilter(active ? 'all' : sec.key)}
                className={`min-h-[36px] px-2.5 rounded-xl text-xs font-bold border transition inline-flex items-center gap-1.5 cursor-pointer ${
                  active ? sec.pillActiveCls : sec.pillIdleCls
                }`}
              >
                <span className={`w-2 h-2 rounded-full shrink-0 ${sec.dotCls}`} aria-hidden="true" />
                <span>{sec.shortLabel}</span>
                <span className="font-mono text-[10px] opacity-75 tabular-nums">{count}</span>
              </button>
            );
          })}
        </div>

        {/* Visual Layout Matching the Move Chip Color Key (2x2 on sm+ when All, full-width when focused) */}
        <div
          className={`grid gap-2.5 text-xs ${
            sectionFilter === 'all' ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'
          }`}
        >
          {visibleSections.map((sec) => {
            const items = grouped[sec.key];
            if (!items.length) return null;

            return (
              <div
                key={sec.key}
                className={`bg-slate-950/80 border rounded-xl p-3 space-y-2.5 ${sec.cardBorderCls}`}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                  <div className={`font-bold ${sec.headingCls}`}>{sec.label}</div>
                  <span className="text-[10.5px] font-mono text-slate-500">{sec.subtitle}</span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {items.map((mv) => (
                    <div key={mv.code} className="inline-flex items-center gap-1.5">
                      <MoveChip
                        code={mv.code}
                        selected={activeMoveCode === mv.code}
                        onSelect={() => openMoveHitbox(mv.code)}
                      />
                      {sectionFilter !== 'all' && mv.label && (
                        <span className="text-[11px] font-mono text-slate-400 mr-1.5">
                          {mv.label}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </details>
  );
}
