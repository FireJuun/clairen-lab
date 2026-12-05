import { useMemo } from 'react';
import { STAGES_META } from '../data/stages';
import { scoreBadgeClass } from '../lib/rosterUtils';
import { useLabStore } from '../store/useLabStore';
import type { RivalMatchupDossier, StageEvaluation, StageMeta } from '../types/matchup';
import { MarkdownLinkText } from './MarkdownLinkText';
import { StageSilhouette } from './StageSilhouette';

export function StageBar({ rival }: { rival: RivalMatchupDossier }) {
  const selectedStageId = useLabStore((s) => s.selectedStageId);
  const toggleStage = useLabStore((s) => s.toggleStage);
  const stagesOpen = useLabStore((s) => s.stagesOpen);
  const setStagesOpen = useLabStore((s) => s.setStagesOpen);

  const stageMap = useMemo(() => {
    const map: Partial<Record<string, StageEvaluation>> = {};
    rival.stages.forEach((s) => {
      map[s.id] = s;
    });
    return map;
  }, [rival.stages]);

  const starters = useMemo(() => STAGES_META.filter((s) => s.type === 'Starter'), []);
  const counterpicks = useMemo(() => STAGES_META.filter((s) => s.type === 'Counterpick'), []);

  const selectedMeta = selectedStageId
    ? STAGES_META.find((s) => s.id === selectedStageId) ?? null
    : null;
  const selectedEntry = selectedStageId ? stageMap[selectedStageId] ?? null : null;

  const renderStagePill = (meta: StageMeta) => {
    const entry = stageMap[meta.id] || {
      id: meta.id,
      score: 5,
      ban: false,
      cl: '',
      opp: '',
    };
    const active = selectedStageId === meta.id;

    return (
      <button
        key={meta.id}
        type="button"
        onClick={() => toggleStage(meta.id)}
        aria-expanded={active}
        className={`relative min-w-0 min-h-[78px] p-2 rounded-xl border text-left flex flex-col items-center justify-between gap-1 transition active:scale-95 ${
          active
            ? 'bg-slate-800 border-cyan-400 ring-1 ring-cyan-400/40'
            : entry.ban
              ? 'bg-rose-950/30 border-rose-500/45 hover:border-rose-400'
              : 'bg-slate-950/75 border-slate-800 hover:border-slate-600'
        }`}
      >
        {entry.ban && (
          <span className="absolute -top-2 right-1.5 px-1.5 py-0.5 rounded bg-rose-600 text-white font-mono text-[9px] font-extrabold tracking-wide shadow">
            ✕ BAN
          </span>
        )}
        <StageSilhouette stageId={meta.id} active={active} />
        <div className="text-[11px] font-semibold text-slate-200 truncate max-w-full">
          {meta.short}
        </div>
        <span
          className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded-md border tabular-nums ${scoreBadgeClass(
            entry.score,
            entry.ban
          )}`}
        >
          {entry.score}/10
        </span>
      </button>
    );
  };

  return (
    <details
      className="lab-accordion bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden"
      open={stagesOpen}
      onToggle={(e) => setStagesOpen((e.currentTarget as HTMLDetailsElement).open)}
    >
      <summary className="w-full min-h-[54px] px-4 py-3 flex items-center justify-between gap-2 hover:bg-slate-800/60 transition text-left select-none">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
            Stages
          </span>
          <span className="hidden sm:inline text-[11px] text-slate-400">
            · Tap stage for notes &amp; 1.8.0 BZ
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

      <div className="px-4 pb-4 pt-2 border-t border-slate-800/80">
        <div className="space-y-3">
          <div>
            <div className="text-[11px] font-mono uppercase text-cyan-400 font-bold mb-1.5">
              5 Starters
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 pt-1.5 pb-1">
              {starters.map(renderStagePill)}
            </div>
          </div>

          <div>
            <div className="text-[11px] font-mono uppercase text-amber-400 font-bold mb-1.5">
              5 Counterpicks
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 pt-1.5 pb-1">
              {counterpicks.map(renderStagePill)}
            </div>
          </div>
        </div>

        {selectedMeta && selectedEntry && (
          <div className="mt-3 bg-slate-950/90 border border-cyan-500/40 rounded-xl p-3.5 space-y-2.5 tab-animate">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-sm text-white">{selectedMeta.name}</span>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-slate-800 text-slate-300">
                  {selectedMeta.type}
                </span>
                <span
                  className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-md border tabular-nums ${scoreBadgeClass(
                    selectedEntry.score,
                    selectedEntry.ban
                  )}`}
                >
                  {selectedEntry.score}/10
                </span>
                {selectedEntry.ban && (
                  <span className="text-[11px] font-mono font-extrabold px-2 py-0.5 rounded-md bg-rose-600 text-white">
                    ✕ BAN
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => toggleStage(null)}
                className="min-h-[36px] px-2.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white text-xs font-semibold"
              >
                Close
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div className="bg-slate-900/90 border border-emerald-500/30 rounded-xl p-2.5">
                <div className="font-mono font-bold text-emerald-400 uppercase mb-1">
                  Good for Clairen
                </div>
                <p className="text-slate-200 leading-relaxed">
                  <MarkdownLinkText
                    text={selectedEntry.cl}
                    contextTitle={`${rival.name} · ${selectedMeta.name} (Clairen)`}
                  />
                </p>
              </div>
              <div className="bg-slate-900/90 border border-rose-500/30 rounded-xl p-2.5">
                <div className="font-mono font-bold text-rose-400 uppercase mb-1">
                  Good for {rival.name}
                </div>
                <p className="text-slate-200 leading-relaxed">
                  <MarkdownLinkText
                    text={selectedEntry.opp}
                    contextTitle={`${rival.name} · ${selectedMeta.name} (${rival.name})`}
                  />
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono text-slate-400 pt-1 border-t border-slate-800/80">
              <span>
                <strong className="text-cyan-300">1.8.0 Side BZ:</strong> {selectedMeta.bz}
              </span>
              <span>
                <strong className="text-slate-300">Skin:</strong> {selectedMeta.skin}
              </span>
            </div>
          </div>
        )}
      </div>
    </details>
  );
}
