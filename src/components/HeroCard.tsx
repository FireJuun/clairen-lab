import { ELEM_STYLES, muBadgeClass } from '../lib/rosterUtils';
import { useLabStore } from '../store/useLabStore';
import type { RivalMatchupDossier } from '../types/matchup';
import { MarkdownLinkText } from './MarkdownLinkText';
import { MatchupQuickLinks } from './MatchupQuickLinks';
import { MoveChip } from './MoveChip';

export function HeroCard({ rival }: { rival: RivalMatchupDossier }) {
  const gouieBig = useLabStore((s) => s.gouieBig);
  const setGouieBig = useLabStore((s) => s.setGouieBig);

  const es = ELEM_STYLES[rival.elem];
  const useBig = rival.id === 'gouie' && gouieBig && Boolean(rival.bigPhysics);
  const wt = useBig && rival.bigPhysics ? rival.bigPhysics.wt : rival.wt;
  const fall = useBig && rival.bigPhysics ? rival.bigPhysics.fall : rival.fall;
  const ff = useBig && rival.bigPhysics ? rival.bigPhysics.ff : rival.ff;
  const run = useBig && rival.bigPhysics ? rival.bigPhysics.run : rival.run;
  const kbFactor = (255 / (wt + 150)).toFixed(3);

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 sm:p-4 space-y-2.5 sm:space-y-3.5 shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <div
            className={`w-11 h-11 sm:w-12 sm:h-12 rounded-2xl font-mono font-extrabold text-sm sm:text-base flex items-center justify-center shrink-0 border ${es.mono}`}
          >
            {rival.code}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight text-white">
                {rival.name}
              </h1>
              <span
                className={`font-mono text-xs font-bold px-2 py-0.5 rounded-lg border ${muBadgeClass(
                  rival.mu
                )}`}
              >
                MU {rival.mu}
              </span>
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-lg border ${es.pill}`}>
                {rival.elem}
              </span>
            </div>
            <div className="text-[11px] sm:text-xs font-mono text-slate-400 mt-0.5">
              Wt Factor: <span className="text-slate-200 tabular-nums">{kbFactor}</span> · Clairen
              vs {rival.name}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {rival.id === 'gouie' && rival.bigPhysics && (
            <div className="inline-flex items-center bg-slate-950 border border-slate-800 rounded-xl p-0.5">
              <button
                type="button"
                onClick={() => setGouieBig(false)}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-bold transition ${
                  !gouieBig
                    ? 'bg-blue-500/25 text-blue-200 border border-blue-500/50'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                Small
              </button>
              <button
                type="button"
                onClick={() => setGouieBig(true)}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-bold transition ${
                  gouieBig
                    ? 'bg-blue-500/25 text-blue-200 border border-blue-500/50'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                Big
              </button>
            </div>
          )}

          <MatchupQuickLinks links={rival.links} rivalName={rival.name} />
        </div>
      </div>

      <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
        <div className="bg-slate-950/80 border border-slate-800/90 rounded-xl px-2.5 sm:px-3 py-1.5 sm:py-2">
          <div className="text-[10px] sm:text-[11px] font-mono uppercase text-slate-400">Wt</div>
          <div className="text-sm sm:text-base font-mono font-bold text-slate-100 tabular-nums">
            {wt}
          </div>
        </div>
        <div className="bg-slate-950/80 border border-slate-800/90 rounded-xl px-2.5 sm:px-3 py-1.5 sm:py-2">
          <div className="text-[10px] sm:text-[11px] font-mono uppercase text-slate-400">Fall</div>
          <div className="text-sm sm:text-base font-mono font-bold text-slate-100 tabular-nums">
            {fall}
          </div>
        </div>
        <div className="bg-slate-950/80 border border-slate-800/90 rounded-xl px-2.5 sm:px-3 py-1.5 sm:py-2">
          <div className="text-[10px] sm:text-[11px] font-mono uppercase text-slate-400">FF</div>
          <div className="text-sm sm:text-base font-mono font-bold text-slate-100 tabular-nums">
            {ff}
          </div>
        </div>
        <div className="bg-slate-950/80 border border-slate-800/90 rounded-xl px-2.5 sm:px-3 py-1.5 sm:py-2">
          <div className="text-[10px] sm:text-[11px] font-mono uppercase text-slate-400">Run</div>
          <div className="text-sm sm:text-base font-mono font-bold text-slate-100 tabular-nums">
            {run}
          </div>
        </div>
      </div>
    </div>
  );
}

export function SpecialMovesCard({ rival }: { rival: RivalMatchupDossier }) {
  const movesOpen = useLabStore((s) => s.movesOpen);
  const setMovesOpen = useLabStore((s) => s.setMovesOpen);

  return (
    <details
      className="lab-accordion bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-lg"
      open={movesOpen}
      onToggle={(e) => setMovesOpen((e.currentTarget as HTMLDetailsElement).open)}
    >
      <summary className="w-full min-h-[54px] px-4 py-3 flex items-center justify-between gap-2 hover:bg-slate-800/60 transition text-left select-none">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
            Special Moves
          </span>
          <span className="font-mono text-[11px] text-slate-500">N · F · U · D</span>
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

      <div className="px-4 pb-4 pt-2 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-2.5 flex items-start gap-2">
          <div className="shrink-0 pt-0.5">
            <MoveChip code="N-Spec" />
          </div>
          <div className="text-xs text-slate-300 leading-relaxed flex-1 min-w-0">
            <MarkdownLinkText text={rival.specials.ns} contextTitle={`${rival.name} · N-Spec`} />
          </div>
        </div>
        <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-2.5 flex items-start gap-2">
          <div className="shrink-0 pt-0.5">
            <MoveChip code="F-Spec" />
          </div>
          <div className="text-xs text-slate-300 leading-relaxed flex-1 min-w-0">
            <MarkdownLinkText text={rival.specials.fs} contextTitle={`${rival.name} · F-Spec`} />
          </div>
        </div>
        <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-2.5 flex items-start gap-2">
          <div className="shrink-0 pt-0.5">
            <MoveChip code="U-Spec" />
          </div>
          <div className="text-xs text-slate-300 leading-relaxed flex-1 min-w-0">
            <MarkdownLinkText text={rival.specials.us} contextTitle={`${rival.name} · U-Spec`} />
          </div>
        </div>
        <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-2.5 flex items-start gap-2">
          <div className="shrink-0 pt-0.5">
            <MoveChip code="D-Spec" />
          </div>
          <div className="text-xs text-slate-300 leading-relaxed flex-1 min-w-0">
            <MarkdownLinkText text={rival.specials.ds} contextTitle={`${rival.name} · D-Spec`} />
          </div>
        </div>
      </div>
    </details>
  );
}
