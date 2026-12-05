import { useMemo } from 'react';
import { DRAGDOWN_STAGES_URL, STAGES_META } from '../data/stages';
import { scoreBadgeClass } from '../lib/rosterUtils';
import { useLabStore } from '../store/useLabStore';
import type { RivalMatchupDossier, StageEvaluation, StageMeta } from '../types/matchup';
import { MarkdownLinkText } from './MarkdownLinkText';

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

  const isMirrorNeutralStage = (entry: StageEvaluation) => entry.score === null;

  const renderStageCard = (meta: StageMeta) => {
    const entry: StageEvaluation = stageMap[meta.id] || {
      id: meta.id,
      score: 5,
      ban: false,
      cl: '',
      opp: '',
    };
    const active = selectedStageId === meta.id;
    const isMirror = isMirrorNeutralStage(entry);
    const isBan = !isMirror && entry.ban;
    const isPick = !isMirror && !entry.ban && entry.score !== null && entry.score >= 8;
    const dimsCompact = `Len: ${meta.dims.len} · T: ${meta.dims.top} · S: ${meta.dims.side}`;
    const dimsFull = `Len: ${meta.dims.len} · Top: ${meta.dims.top} · Side: ${meta.dims.side}`;

    return (
      <button
        key={meta.id}
        type="button"
        onClick={() => toggleStage(meta.id)}
        aria-expanded={active}
        className={`group relative min-w-0 p-1.5 rounded-xl border text-left flex flex-col gap-1.5 transition active:scale-[0.98] ${
          active
            ? 'bg-slate-800/95 border-cyan-400 ring-1 ring-cyan-400/40'
            : isBan
              ? 'bg-rose-950/30 border-rose-500/50 hover:border-rose-400'
              : isPick
                ? 'bg-emerald-950/20 border-emerald-500/35 hover:border-emerald-400/70'
                : 'bg-slate-950/75 border-slate-800 hover:border-slate-600'
        }`}
      >
        {/* Stage .webp Screenshot + Geometry Overlay + Tag */}
        <div
          className="aspect-video w-full rounded-lg overflow-hidden border border-slate-800 bg-slate-900 relative"
          title={dimsFull}
        >
          <img
            src={`/stages/${meta.id}.webp`}
            alt={`${meta.name} stage preview`}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
          />
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-slate-950/85 via-slate-950/30 to-transparent"
            aria-hidden="true"
          />

          {/* Top-right Status Badge: BAN / PICK (suppressed on Mirror Neutral) */}
          {isBan && (
            <span className="absolute top-1 right-1 px-1.5 py-0.5 rounded bg-rose-600/95 text-white font-mono text-[9px] font-extrabold tracking-wide shadow-sm">
              BAN
            </span>
          )}
          {isPick && (
            <span className="absolute top-1 right-1 px-1.5 py-0.5 rounded bg-emerald-600/90 text-white font-mono text-[9px] font-extrabold tracking-wide shadow-sm">
              PICK
            </span>
          )}

          {/* Translucent Bottom-Left Geometry Overlay Pill */}
          <span className="absolute bottom-1 left-1 max-w-[calc(100%-8px)] truncate px-1.5 py-0.5 rounded bg-slate-950/75 backdrop-blur-[2px] border border-slate-700/60 font-mono text-[8.5px] leading-none text-slate-200 tabular-nums">
            {dimsCompact}
          </span>
        </div>

        {/* Stage Name + Score / Mirror Neutral Badge */}
        <div className="flex items-center justify-between gap-1 px-0.5">
          <span className="text-[11px] font-semibold text-slate-100 truncate">{meta.short}</span>
          {isMirror ? (
            <span className="font-mono text-[9px] font-bold uppercase tracking-tight px-1.5 py-0.5 rounded border bg-slate-800/90 text-slate-300 border-slate-600/80 shrink-0">
              MIRROR NEUTRAL
            </span>
          ) : (
            <span
              className={`font-mono text-[10.5px] font-bold px-1.5 py-0.5 rounded-md border tabular-nums shrink-0 ${scoreBadgeClass(
                entry.score,
                entry.ban
              )}`}
            >
              {entry.score}/10
            </span>
          )}
        </div>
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
            · Tap stage for notes, dimensions &amp; 1.8.0 BZ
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

      <div className="px-3.5 sm:px-4 pb-4 pt-2 border-t border-slate-800/80">
        <div className="space-y-3">
          <div>
            <div className="text-[11px] font-mono uppercase text-cyan-400 font-bold mb-1.5">
              5 Starters
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 pt-1 pb-1">
              {starters.map(renderStageCard)}
            </div>
          </div>

          <div>
            <div className="text-[11px] font-mono uppercase text-amber-400 font-bold mb-1.5">
              5 Counterpicks
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 pt-1 pb-1">
              {counterpicks.map(renderStageCard)}
            </div>
          </div>
        </div>

        {/* Expanded Stage Details Panel */}
        {selectedMeta && selectedEntry && (
          <div className="mt-3 bg-slate-950/90 border border-cyan-500/40 rounded-xl p-3.5 space-y-3 tab-animate">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-sm text-white">{selectedMeta.name}</span>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-slate-800 text-slate-300">
                  {selectedMeta.type}
                </span>
                {selectedEntry.score === null ? (
                  <span className="text-[10.5px] font-mono font-bold uppercase px-2 py-0.5 rounded-md border bg-slate-800/90 text-slate-200 border-slate-600/80">
                    MIRROR NEUTRAL
                  </span>
                ) : (
                  <>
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
                        BAN
                      </span>
                    )}
                    {!selectedEntry.ban && selectedEntry.score >= 8 && (
                      <span className="text-[11px] font-mono font-extrabold px-2 py-0.5 rounded-md bg-emerald-600 text-white">
                        PICK
                      </span>
                    )}
                  </>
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

            {/* Featured Stage Screenshot + Full Dimensions Pill + Notes */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
              <div className="md:col-span-5 aspect-video rounded-lg overflow-hidden border border-slate-800 bg-slate-900 relative">
                <img
                  src={`/stages/${selectedMeta.id}.webp`}
                  alt={`${selectedMeta.name} stage geometry`}
                  className="w-full h-full object-cover"
                />
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-transparent"
                  aria-hidden="true"
                />
                <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-slate-950/80 backdrop-blur-sm border border-slate-700/70 font-mono text-[10.5px] font-semibold text-slate-100 tabular-nums">
                  Len: {selectedMeta.dims.len} · Top: {selectedMeta.dims.top} · Side:{' '}
                  {selectedMeta.dims.side}
                </span>
              </div>

              <div className="md:col-span-7 grid grid-cols-1 gap-2.5 text-xs">
                <div className="bg-slate-900/90 border border-emerald-500/30 rounded-xl p-2.5">
                  <div className="font-mono font-bold text-emerald-400 uppercase mb-1">
                    Good for Clairen
                  </div>
                  <div className="text-slate-200 leading-relaxed">
                    <MarkdownLinkText
                      text={selectedEntry.cl}
                      contextTitle={`${rival.name} · ${selectedMeta.name} (Clairen)`}
                    />
                  </div>
                </div>
                <div className="bg-slate-900/90 border border-rose-500/30 rounded-xl p-2.5">
                  <div className="font-mono font-bold text-rose-400 uppercase mb-1">
                    Good for {rival.name}
                  </div>
                  <div className="text-slate-200 leading-relaxed">
                    <MarkdownLinkText
                      text={selectedEntry.opp}
                      contextTitle={`${rival.name} · ${selectedMeta.name} (${rival.name})`}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-400 pt-2 border-t border-slate-800/80">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <span>
                  <strong className="text-cyan-300">1.8.0 Side BZ:</strong> {selectedMeta.bz}
                </span>
                <span>
                  <strong className="text-slate-300">Skin:</strong> {selectedMeta.skin}
                </span>
              </div>
              <MarkdownLinkText
                text={`[Dragdown Stages · ${selectedMeta.name}](${selectedMeta.wikiUrl})`}
                contextTitle={`${selectedMeta.name} — Len: ${selectedMeta.dims.len} · Top: ${selectedMeta.dims.top} · Side: ${selectedMeta.dims.side} (${selectedMeta.bz})`}
                renderMoves={false}
                chipPlacement="inline"
              />
            </div>
          </div>
        )}

        {/* Stage Source Attribution Link (Dragdown Wiki RoA2/Stages) */}
        <div className="flex justify-end mt-2.5 pt-2 border-t border-slate-800/60">
          <MarkdownLinkText
            text={`[Dragdown Wiki · RoA2 Stages](${DRAGDOWN_STAGES_URL})`}
            contextTitle="Rivals of Aether II — Stage Geometry, Screenshots & Blastzone Reference"
            renderMoves={false}
            chipPlacement="inline"
          />
        </div>
      </div>
    </details>
  );
}
