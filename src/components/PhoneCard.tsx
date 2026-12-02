import { useLabStore } from '../store/useLabStore';
import type { RivalMatchupDossier } from '../types/matchup';
import { ProseWithMoves } from './MoveChip';

export function PhoneCard({ rival }: { rival: RivalMatchupDossier }) {
  const phoneCardOpen = useLabStore((s) => s.phoneCardOpen);
  const setPhoneCardOpen = useLabStore((s) => s.setPhoneCardOpen);

  return (
    <details
      className="lab-accordion bg-gradient-to-br from-cyan-950/45 via-slate-900 to-slate-900 border border-cyan-500/40 rounded-2xl overflow-hidden shadow-lg"
      open={phoneCardOpen}
      onToggle={(e) => setPhoneCardOpen((e.currentTarget as HTMLDetailsElement).open)}
    >
      <summary className="w-full min-h-[54px] px-4 py-3 flex items-center justify-between gap-2 hover:bg-cyan-950/35 transition text-left select-none">
        <span className="text-xs font-extrabold uppercase tracking-wider text-cyan-300">
          ⚡ 10-Second Pre-Set Card
        </span>
        <svg
          className="accordion-chevron w-5 h-5 text-cyan-300/80 shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          aria-hidden="true"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </summary>

      <div className="px-4 pb-4 pt-2 border-t border-cyan-500/20 space-y-2 text-sm leading-relaxed">
        <div className="flex flex-col sm:flex-row sm:items-baseline gap-0.5 sm:gap-2.5">
          <span className="font-mono text-xs font-bold uppercase text-emerald-400 shrink-0 sm:w-32">
            Neutral
          </span>
          <span className="text-slate-100">
            <ProseWithMoves text={rival.phoneCard.n} />
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-baseline gap-0.5 sm:gap-2.5 pt-1.5 border-t border-slate-800/70">
          <span className="font-mono text-xs font-bold uppercase text-orange-400 shrink-0 sm:w-32">
            Kill / Edgeguard
          </span>
          <span className="text-slate-100">
            <ProseWithMoves text={rival.phoneCard.k} />
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-baseline gap-0.5 sm:gap-2.5 pt-1.5 border-t border-slate-800/70">
          <span className="font-mono text-xs font-bold uppercase text-rose-400 shrink-0 sm:w-32">
            #1 Survival / DI
          </span>
          <span className="text-slate-100">
            <ProseWithMoves text={rival.phoneCard.s} />
          </span>
        </div>
      </div>
    </details>
  );
}
