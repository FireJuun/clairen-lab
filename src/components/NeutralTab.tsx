import { useLabStore } from '../store/useLabStore';
import type { RivalMatchupDossier } from '../types/matchup';
import { MoveChip, ProseWithMoves } from './MoveChip';

export function NeutralTab({ rival }: { rival: RivalMatchupDossier }) {
  const oosOpen = useLabStore((s) => s.oosOpen);
  const setOosOpen = useLabStore((s) => s.setOosOpen);
  const n = rival.neutral;

  return (
    <div className="space-y-5">
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3.5">
        <div>
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-cyan-300 mb-1.5">
            Neutral Gameplan
          </h2>
          <p className="text-sm sm:text-[15px] text-slate-200 leading-relaxed">
            <ProseWithMoves text={n.plan} />
          </p>
        </div>

        <div className="bg-cyan-950/30 border border-cyan-500/35 rounded-xl p-3.5">
          <div className="flex items-center gap-2 mb-1">
            <MoveChip code="D-Spec" />
            <span className="text-xs font-extrabold uppercase tracking-wider text-cyan-300">
              No-Fun Zone (NFZ) Interaction
            </span>
          </div>
          <p className="text-sm text-slate-200 leading-relaxed">
            <ProseWithMoves text={n.nfz} />
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <div className="bg-slate-900/90 border border-rose-500/30 rounded-2xl p-4">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-rose-400 mb-2.5">
            Avoid — Approaching
          </h3>
          <ul className="space-y-2 text-sm text-slate-200 leading-relaxed">
            {n.avoidApp.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="text-rose-400 font-bold mt-0.5">•</span>
                <span>
                  <ProseWithMoves text={item} />
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-slate-900/90 border border-amber-500/30 rounded-2xl p-4">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-400 mb-2.5">
            Avoid — Defending
          </h3>
          <ul className="space-y-2 text-sm text-slate-200 leading-relaxed">
            {n.avoidDef.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="text-amber-400 font-bold mt-0.5">•</span>
                <span>
                  <ProseWithMoves text={item} />
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-400 mb-2.5">
          Primary Approach &amp; Poke Tools
        </h3>
        <div className="flex flex-wrap gap-2">
          {n.tools.map((tool, idx) => (
            <MoveChip key={`${tool}-${idx}`} code={tool} />
          ))}
        </div>
      </div>

      <details
        className="lab-accordion bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden"
        open={oosOpen}
        onToggle={(e) => setOosOpen((e.currentTarget as HTMLDetailsElement).open)}
      >
        <summary className="w-full min-h-[54px] px-4 py-3 flex items-center justify-between gap-2 hover:bg-slate-800/60 transition text-left select-none">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-base" aria-hidden="true">
              💥
            </span>
            <span className="font-bold text-sm sm:text-base text-slate-100 truncate">
              Shield Punishes (OoS Explode List)
            </span>
            <span className="font-mono text-xs px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 shrink-0 tabular-nums">
              {n.oos.length}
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

        <div className="px-4 pb-4 pt-2 border-t border-slate-800/80 space-y-2.5">
          <div className="text-xs font-mono text-slate-400 pb-1">
            Clairen OoS: Shield Grab f8 · WD OoS 12f · WD D-Strong -20 · WD Grab / U-Tilt -21 · WD
            F-Strong -24
          </div>
          {n.oos.length ? (
            n.oos.map((row, idx) => (
              <div
                key={`${row.move}-${idx}`}
                className="bg-slate-950/80 border border-slate-800/90 rounded-xl p-3 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <MoveChip code={row.move} />
                    <span className="font-mono text-xs font-extrabold px-2 py-0.5 rounded-md bg-rose-500/15 text-rose-300 border border-rose-500/40 tabular-nums">
                      {row.safety} on shield
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {row.punishes.map((p, pIdx) => (
                      <MoveChip key={`${p}-${pIdx}`} code={p} />
                    ))}
                  </div>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  <ProseWithMoves text={row.note} />
                </p>
              </div>
            ))
          ) : (
            <div className="p-3 text-sm text-slate-400">
              No shield punish entries recorded for this matchup yet.
            </div>
          )}
        </div>
      </details>
    </div>
  );
}
