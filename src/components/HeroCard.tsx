import { ELEM_STYLES } from '../lib/rosterUtils';
import { useLabStore } from '../store/useLabStore';
import type { RivalMatchupDossier } from '../types/matchup';
import { MatchupQuickLinks } from './MatchupQuickLinks';
import { SourceBadge } from './SourceBadge';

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
    <div className="bg-slate-900 border border-slate-700/80 rounded-2xl p-4 space-y-3.5 shadow-lg shadow-slate-950/60">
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
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-lg border ${es.pill}`}>
                {rival.elem}
              </span>
            </div>
            <div className="text-[11px] sm:text-xs font-mono text-slate-400 mt-0.5">
              Clairen vs {rival.name} · Wt Factor:{' '}
              <span className="text-slate-200 tabular-nums">{kbFactor}</span>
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

      <div className="space-y-2">
        <div className="grid grid-cols-4 gap-2">
          <div className="bg-slate-950 border border-slate-800 rounded-xl px-2.5 sm:px-3 py-2">
            <div className="text-[10.5px] font-mono uppercase tracking-wider text-slate-400">Wt</div>
            <div className="text-sm sm:text-base font-mono font-extrabold text-white tabular-nums mt-0.5">
              {wt}
            </div>
          </div>
          <div className="bg-slate-950 border border-slate-800 rounded-xl px-2.5 sm:px-3 py-2">
            <div className="text-[10.5px] font-mono uppercase tracking-wider text-slate-400">
              Fall
            </div>
            <div className="text-sm sm:text-base font-mono font-extrabold text-white tabular-nums mt-0.5">
              {fall}
            </div>
          </div>
          <div className="bg-slate-950 border border-slate-800 rounded-xl px-2.5 sm:px-3 py-2">
            <div className="text-[10.5px] font-mono uppercase tracking-wider text-slate-400">FF</div>
            <div className="text-sm sm:text-base font-mono font-extrabold text-white tabular-nums mt-0.5">
              {ff}
            </div>
          </div>
          <div className="bg-slate-950 border border-slate-800 rounded-xl px-2.5 sm:px-3 py-2">
            <div className="text-[10.5px] font-mono uppercase tracking-wider text-slate-400">
              Run
            </div>
            <div className="text-sm sm:text-base font-mono font-extrabold text-white tabular-nums mt-0.5">
              {run}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end">
          <SourceBadge
            source={rival.physicsSource}
            contextTitle={`${rival.name} · Character Physics Telemetry`}
            contextExcerpt={`Weight ${wt} · Fall ${fall} · Fastfall ${ff} · Run ${run}`}
            compact
          />
        </div>
      </div>
    </div>
  );
}
