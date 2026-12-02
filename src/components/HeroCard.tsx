import { ELEM_STYLES, muBadgeClass } from '../lib/rosterUtils';
import { useLabStore } from '../store/useLabStore';
import type { RivalMatchupDossier } from '../types/matchup';
import { MoveChip, ProseWithMoves } from './MoveChip';

export function HeroCard({ rival }: { rival: RivalMatchupDossier }) {
  const gouieBig = useLabStore((s) => s.gouieBig);
  const setGouieBig = useLabStore((s) => s.setGouieBig);
  const movesOpen = useLabStore((s) => s.movesOpen);
  const setMovesOpen = useLabStore((s) => s.setMovesOpen);

  const es = ELEM_STYLES[rival.elem];
  const useBig = rival.id === 'gouie' && gouieBig && Boolean(rival.bigPhysics);
  const wt = useBig && rival.bigPhysics ? rival.bigPhysics.wt : rival.wt;
  const fall = useBig && rival.bigPhysics ? rival.bigPhysics.fall : rival.fall;
  const ff = useBig && rival.bigPhysics ? rival.bigPhysics.ff : rival.ff;
  const run = useBig && rival.bigPhysics ? rival.bigPhysics.run : rival.run;
  const kbFactor = (255 / (wt + 150)).toFixed(3);
  const dragdownUrl = `https://dragdown.wiki/wiki/RoA2/${encodeURIComponent(
    rival.name.replace(/\s+/g, '_')
  )}`;
  const vodsUrl = 'https://rivals2vods.com/';

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-lg">
      {/* Always Visible: Rival Identity + Physics Stats (Wt / Fall / FF / Run) */}
      <div className="p-4 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-12 h-12 rounded-2xl font-mono font-extrabold text-base flex items-center justify-center shrink-0 border ${es.mono}`}
            >
              {rival.code}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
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
              <div className="text-xs font-mono text-slate-400 mt-0.5">
                1.7.3 Wt Factor: <span className="text-slate-200 tabular-nums">{kbFactor}</span> ·
                Clairen vs {rival.name}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {rival.id === 'gouie' && rival.bigPhysics && (
              <div className="inline-flex items-center bg-slate-950 border border-slate-800 rounded-xl p-0.5">
                <button
                  type="button"
                  onClick={() => setGouieBig(false)}
                  className={`min-h-[38px] px-3 rounded-lg text-xs font-bold transition ${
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
                  className={`min-h-[38px] px-3 rounded-lg text-xs font-bold transition ${
                    gouieBig
                      ? 'bg-blue-500/25 text-blue-200 border border-blue-500/50'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  Big
                </button>
              </div>
            )}

            <a
              href={dragdownUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-3 rounded-xl bg-slate-950 border border-slate-800 hover:border-cyan-500/50 text-xs font-semibold text-cyan-300 flex items-center gap-1.5 transition"
            >
              <span>Dragdown</span>
              <svg
                className="w-3.5 h-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                <polyline points="15 3 21 3 21 9" />
                <line x1="10" y1="14" x2="21" y2="3" />
              </svg>
            </a>

            <a
              href={vodsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-3 rounded-xl bg-slate-950 border border-slate-800 hover:border-cyan-500/50 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition"
            >
              <span>Rivals2VODs</span>
              <svg
                className="w-3.5 h-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
            </a>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2">
          <div className="bg-slate-950/80 border border-slate-800/90 rounded-xl px-3 py-2">
            <div className="text-[11px] font-mono uppercase text-slate-400">Wt</div>
            <div className="text-base font-mono font-bold text-slate-100 tabular-nums">{wt}</div>
          </div>
          <div className="bg-slate-950/80 border border-slate-800/90 rounded-xl px-3 py-2">
            <div className="text-[11px] font-mono uppercase text-slate-400">Fall</div>
            <div className="text-base font-mono font-bold text-slate-100 tabular-nums">{fall}</div>
          </div>
          <div className="bg-slate-950/80 border border-slate-800/90 rounded-xl px-3 py-2">
            <div className="text-[11px] font-mono uppercase text-slate-400">FF</div>
            <div className="text-base font-mono font-bold text-slate-100 tabular-nums">{ff}</div>
          </div>
          <div className="bg-slate-950/80 border border-slate-800/90 rounded-xl px-3 py-2">
            <div className="text-[11px] font-mono uppercase text-slate-400">Run</div>
            <div className="text-base font-mono font-bold text-slate-100 tabular-nums">{run}</div>
          </div>
        </div>
      </div>

      {/* Collapsible Special Moves (N / F / U / D) */}
      <details
        className="lab-accordion border-t border-slate-800/80"
        open={movesOpen}
        onToggle={(e) => setMovesOpen((e.currentTarget as HTMLDetailsElement).open)}
      >
        <summary className="w-full min-h-[46px] px-4 py-2.5 flex items-center justify-between gap-2 hover:bg-slate-800/50 transition text-left select-none">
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

        <div className="px-4 pb-4 pt-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-2.5 flex items-start gap-2">
            <div className="shrink-0 pt-0.5">
              <MoveChip code="N-Spec" />
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              <ProseWithMoves text={rival.specials.ns} />
            </p>
          </div>
          <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-2.5 flex items-start gap-2">
            <div className="shrink-0 pt-0.5">
              <MoveChip code="F-Spec" />
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              <ProseWithMoves text={rival.specials.fs} />
            </p>
          </div>
          <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-2.5 flex items-start gap-2">
            <div className="shrink-0 pt-0.5">
              <MoveChip code="U-Spec" />
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              <ProseWithMoves text={rival.specials.us} />
            </p>
          </div>
          <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-2.5 flex items-start gap-2">
            <div className="shrink-0 pt-0.5">
              <MoveChip code="D-Spec" />
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              <ProseWithMoves text={rival.specials.ds} />
            </p>
          </div>
        </div>
      </details>
    </div>
  );
}
