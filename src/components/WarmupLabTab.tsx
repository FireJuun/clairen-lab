import { useMemo, useState } from 'react';
import {
  rollWarmupRoutine,
  UNIVERSAL_DRILLS,
  type WarmupRoutineItem,
  type WarmupSlotKind,
} from '../lib/drillsLoader';
import { useLabStore } from '../store/useLabStore';
import { MarkdownLinkText } from './MarkdownLinkText';

const SLOT_BADGE_STYLES: Record<WarmupSlotKind, string> = {
  movement: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40',
  defense: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
  combo: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
};

function difficultyBadgeClass(difficulty: string): string {
  const lower = difficulty.toLowerCase();
  if (lower.includes('adv')) {
    return 'bg-purple-500/15 text-purple-300 border-purple-500/40';
  }
  return 'bg-sky-500/15 text-sky-300 border-sky-500/35';
}

export function WarmupLabTab() {
  const rosterMap = useLabStore((s) => s.rosterMap);
  const showToast = useLabStore((s) => s.showToast);

  const [routine, setRoutine] = useState<WarmupRoutineItem[]>(() =>
    rollWarmupRoutine(rosterMap)
  );
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});

  const totalMinutes = useMemo(
    () => routine.reduce((sum, item) => sum + item.estTimeMin, 0),
    [routine]
  );

  const completedCount = useMemo(
    () => routine.filter((item) => Boolean(checkedIds[item.id])).length,
    [routine, checkedIds]
  );

  const handleRoll = () => {
    const previousIds: Partial<Record<WarmupSlotKind, string>> = {};
    for (const item of routine) {
      previousIds[item.slot] = item.id;
    }
    setRoutine(rollWarmupRoutine(rosterMap, previousIds));
    setCheckedIds({});
    showToast('Rolled a fresh 3-drill warmup routine.');
  };

  const toggleChecked = (id: string) => {
    setCheckedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-4">
      {/* Header & Roll Trigger */}
      <div className="bg-gradient-to-br from-cyan-950/45 via-slate-950 to-slate-950 border border-cyan-500/40 rounded-xl p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="min-w-0">
            <h2 className="text-sm font-extrabold text-white">
              10-Minute Handwarmer Routine Generator
            </h2>
            <p className="text-[11px] font-mono text-slate-400 mt-0.5">
              {UNIVERSAL_DRILLS.metadata.source} · Patch {UNIVERSAL_DRILLS.metadata.version}
            </p>
          </div>
          <button
            type="button"
            onClick={handleRoll}
            className="min-h-[42px] px-4 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 active:scale-[0.98] border border-cyan-400/60 text-cyan-100 font-bold text-xs sm:text-sm flex items-center gap-2 transition shrink-0 shadow-sm cursor-pointer"
          >
            <span aria-hidden="true">🎲</span>
            <span>Roll 10-Min Routine</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-300 pt-2 border-t border-cyan-500/20">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 tabular-nums">
              ⏱️ ~{totalMinutes} min total
            </span>
            <span className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800">
              1 Movement · 1 Defense/DI · 1 Combo
            </span>
          </div>
          <span
            className={`px-2 py-0.5 rounded-md border font-bold tabular-nums ${
              completedCount === routine.length
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                : 'bg-slate-900 text-slate-300 border-slate-800'
            }`}
          >
            {completedCount}/{routine.length} checked
          </span>
        </div>
      </div>

      {/* 3-Drill Interactive Handwarmer Checklist */}
      <div className="space-y-2.5">
        {routine.map((item, idx) => {
          const checked = Boolean(checkedIds[item.id]);
          return (
            <div
              key={item.id}
              className={`rounded-xl border p-3.5 transition ${
                checked
                  ? 'bg-emerald-950/20 border-emerald-500/40'
                  : 'bg-slate-950/85 border-slate-800'
              }`}
            >
              <div className="flex items-start gap-3">
                <label className="pt-0.5 shrink-0 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleChecked(item.id)}
                    aria-label={`Mark "${item.name}" complete`}
                    className="w-5 h-5 accent-emerald-400 rounded cursor-pointer"
                  />
                </label>

                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`font-mono text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${SLOT_BADGE_STYLES[item.slot]}`}
                        >
                          {idx + 1}. {item.slotLabel}
                        </span>
                        <span
                          className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded border ${difficultyBadgeClass(
                            item.difficulty
                          )}`}
                        >
                          {item.difficulty}
                        </span>
                        <span className="font-mono text-[10.5px] px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-300 tabular-nums">
                          ⏱️ {item.estTimeMin} min
                        </span>
                        {item.rivalCode && (
                          <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-200">
                            vs {item.rivalName}
                          </span>
                        )}
                      </div>
                      <div
                        className={`font-bold text-sm leading-snug ${
                          checked ? 'line-through text-slate-400' : 'text-slate-100'
                        }`}
                      >
                        {item.name}
                      </div>
                    </div>

                    {item.video && (
                      <a
                        href={item.video}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-purple-500/15 text-purple-200 border border-purple-500/40 hover:bg-purple-500/25 transition shrink-0"
                      >
                        <span aria-hidden="true">▶</span>
                        <span>Watch Clip</span>
                      </a>
                    )}
                  </div>

                  {(item.reps || item.startPct || item.di) && (
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
                      {item.reps && (
                        <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-cyan-300">
                          Reps: {item.reps}
                        </span>
                      )}
                      {item.startPct && (
                        <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-amber-300 tabular-nums">
                          Start: {item.startPct}
                        </span>
                      )}
                      {item.di && (
                        <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-300">
                          DI: {item.di}
                        </span>
                      )}
                    </div>
                  )}

                  {item.setup && (
                    <div className="text-xs text-slate-400 leading-relaxed">
                      <strong className="text-slate-300">Setup:</strong>{' '}
                      <MarkdownLinkText text={item.setup} renderMoves={false} />
                    </div>
                  )}

                  <div className="text-xs text-slate-200 leading-relaxed">
                    <MarkdownLinkText
                      text={item.goal}
                      contextTitle={`Warmup Lab · ${item.name}`}
                    />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Collapsible Full Universal Drills Library from src/data/drills.json */}
      <details className="lab-accordion bg-slate-950/70 border border-slate-800 rounded-xl overflow-hidden">
        <summary className="px-3.5 py-2.5 flex items-center justify-between gap-2 hover:bg-slate-900/80 transition select-none">
          <div className="flex items-center gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-cyan-300">
              All Universal Drills Library
            </span>
            <span className="font-mono text-[10.5px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 tabular-nums">
              {UNIVERSAL_DRILLS.movementWarmup.length + UNIVERSAL_DRILLS.universalCombos.length}
            </span>
          </div>
          <svg
            className="accordion-chevron w-4 h-4 text-slate-400 shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            aria-hidden="true"
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </summary>

        <div className="px-3.5 pb-3.5 pt-2 border-t border-slate-800/80 space-y-3">
          <div className="space-y-1.5">
            <div className="text-[11px] font-mono uppercase font-bold text-cyan-400">
              Movement Warmup ({UNIVERSAL_DRILLS.movementWarmup.length})
            </div>
            <div className="space-y-1.5">
              {UNIVERSAL_DRILLS.movementWarmup.map((d, idx) => (
                <div
                  key={`${d.name}-${idx}`}
                  className="bg-slate-900/75 border border-slate-800/90 rounded-lg p-2.5 space-y-1 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-slate-100">{d.name}</span>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[10.5px] text-slate-400 tabular-nums">
                        ⏱️ {d.estTimeMin} min
                      </span>
                      {d.video && (
                        <a
                          href={d.video}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10.5px] font-bold bg-purple-500/15 text-purple-200 border border-purple-500/40 hover:bg-purple-500/25 transition"
                        >
                          ▶ Watch Clip
                        </a>
                      )}
                    </div>
                  </div>
                  <p className="text-slate-300 leading-relaxed">{d.description}</p>
                  {d.reps && (
                    <div className="font-mono text-[10.5px] text-cyan-300/90">Reps: {d.reps}</div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-[11px] font-mono uppercase font-bold text-emerald-400">
              Universal Combos ({UNIVERSAL_DRILLS.universalCombos.length})
            </div>
            <div className="space-y-1.5">
              {UNIVERSAL_DRILLS.universalCombos.map((c, idx) => (
                <div
                  key={`${c.name}-${idx}`}
                  className="bg-slate-900/75 border border-slate-800/90 rounded-lg p-2.5 space-y-1 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-slate-100">{c.name}</span>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[10.5px] text-amber-300 tabular-nums">
                        {c.startPct} · DI {c.di}
                      </span>
                      {c.video && (
                        <a
                          href={c.video}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10.5px] font-bold bg-purple-500/15 text-purple-200 border border-purple-500/40 hover:bg-purple-500/25 transition"
                        >
                          ▶ Watch Clip
                        </a>
                      )}
                    </div>
                  </div>
                  <p className="text-slate-300 leading-relaxed">{c.notes}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </details>
    </div>
  );
}
