import type { RivalMatchupDossier } from '../types/matchup';
import { ProseWithMoves } from './MoveChip';

export function PhoneCard({ rival }: { rival: RivalMatchupDossier }) {
  return (
    <div className="bg-gradient-to-br from-cyan-950/45 via-slate-900 to-slate-900 border border-cyan-500/40 rounded-2xl p-4 shadow-lg">
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <span className="text-xs font-extrabold uppercase tracking-wider text-cyan-300">
          ⚡ 10-Second Pre-Set Card
        </span>
        <span className="text-[11px] font-mono text-slate-400">Always Visible</span>
      </div>

      <div className="space-y-2 text-sm leading-relaxed">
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
    </div>
  );
}
