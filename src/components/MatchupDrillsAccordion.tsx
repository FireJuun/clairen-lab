import { useLabStore } from '../store/useLabStore';
import type { RivalMatchupDossier } from '../types/matchup';
import { MarkdownLinkText } from './MarkdownLinkText';

function difficultyBadgeClass(difficulty: string): string {
  const lower = difficulty.toLowerCase();
  if (lower.includes('adv')) {
    return 'bg-purple-500/15 text-purple-300 border-purple-500/40';
  }
  return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40';
}

export function MatchupDrillsAccordion({ rival }: { rival: RivalMatchupDossier }) {
  const drillsOpen = useLabStore((s) => s.drillsOpen);
  const setDrillsOpen = useLabStore((s) => s.setDrillsOpen);
  const openInfoModal = useLabStore((s) => s.openInfoModal);

  const drills = rival.drills;
  if (!drills || drills.length === 0) return null;

  const totalMin = drills.reduce((acc, d) => acc + (d.estTimeMin ?? 0), 0);

  return (
    <details
      className="lab-accordion bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden"
      open={drillsOpen}
      onToggle={(e) => setDrillsOpen((e.currentTarget as HTMLDetailsElement).open)}
    >
      <summary className="w-full min-h-[54px] px-4 py-3 flex items-center justify-between gap-2 hover:bg-slate-800/60 transition text-left select-none">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-300 truncate">
            Matchup Drills
          </span>
          <span className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 tabular-nums shrink-0">
            {drills.length}
          </span>
          {totalMin > 0 && (
            <span className="hidden sm:inline font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
              · {totalMin} min
            </span>
          )}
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

      <div className="px-4 pb-4 pt-3 border-t border-slate-800/80 space-y-3">
        {drills.map((drill, idx) => (
          <div
            key={`${drill.name}-${idx}`}
            className="bg-slate-950/75 border border-slate-800/90 rounded-xl p-3.5 space-y-2.5"
          >
            {/* Header Row: Name + Badges + Video Pill */}
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="font-bold text-sm text-slate-100 leading-snug">{drill.name}</div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`font-mono text-[10.5px] font-bold px-2 py-0.5 rounded-md border ${difficultyBadgeClass(
                      drill.difficulty
                    )}`}
                  >
                    {drill.difficulty}
                  </span>
                  {drill.estTimeMin !== undefined && (
                    <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-slate-300 tabular-nums">
                      ⏱️ {drill.estTimeMin} min
                    </span>
                  )}
                  <span className="font-mono text-[10.5px] px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-slate-400">
                    {drill.type}
                  </span>
                  {drill.startPct && (
                    <span className="font-mono text-[10.5px] px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/30 text-amber-300 tabular-nums">
                      {drill.startPct}
                    </span>
                  )}
                  {drill.di && (
                    <span className="font-mono text-[10.5px] px-2 py-0.5 rounded-md bg-cyan-500/10 border border-cyan-500/30 text-cyan-300">
                      DI {drill.di}
                    </span>
                  )}
                </div>
              </div>

              {drill.video && (
                <a
                  href={drill.video}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-purple-500/15 text-purple-200 border border-purple-500/40 hover:bg-purple-500/25 transition shrink-0"
                >
                  <span aria-hidden="true">▶</span>
                  <span>Watch Clip</span>
                </a>
              )}
            </div>

            {/* Setup & Goal Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {drill.setup && (
                <div className="bg-slate-900/80 border border-slate-800/80 rounded-lg p-2.5">
                  <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Setup
                  </div>
                  <div className="text-slate-200 leading-relaxed">
                    <MarkdownLinkText
                      text={drill.setup}
                      contextTitle={`${rival.name} · ${drill.name} (Setup)`}
                    />
                  </div>
                </div>
              )}
              {drill.goal && (
                <div className="bg-slate-900/80 border border-cyan-500/25 rounded-lg p-2.5">
                  <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-cyan-400 mb-1">
                    Goal
                  </div>
                  <div className="text-slate-100 leading-relaxed">
                    <MarkdownLinkText
                      text={drill.goal}
                      contextTitle={`${rival.name} · ${drill.name} (Goal)`}
                    />
                  </div>
                </div>
              )}
            </div>

            {drill.notes && (
              <div className="text-xs text-slate-400 leading-relaxed pt-1 border-t border-slate-800/70">
                <MarkdownLinkText
                  text={drill.notes}
                  contextTitle={`${rival.name} · ${drill.name}`}
                />
              </div>
            )}
          </div>
        ))}

        {/* Quick shortcut to Global Warmup Lab */}
        <div className="flex items-center justify-between gap-2 pt-1 text-xs text-slate-400">
          <span>Want a randomized 3-drill handwarmer?</span>
          <button
            type="button"
            onClick={() => openInfoModal('warmup')}
            className="px-2.5 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-200 font-semibold text-xs transition shrink-0"
          >
            🎲 Open Warmup Lab
          </button>
        </div>
      </div>
    </details>
  );
}
