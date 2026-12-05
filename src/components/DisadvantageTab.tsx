import React from 'react';
import { useLabStore } from '../store/useLabStore';
import type { RivalMatchupDossier } from '../types/matchup';
import { DualStickVisualizer } from './DualStickVisualizer';
import { MarkdownLinkText } from './MarkdownLinkText';
import { MoveChip } from './MoveChip';

export function DisadvantageTab({ rival }: { rival: RivalMatchupDossier }) {
  const diWindowIdx = useLabStore((s) => s.diWindowIdx);
  const setDiWindowIdx = useLabStore((s) => s.setDiWindowIdx);

  if (!rival.disadvantage || !rival.disadvantage.length) {
    return (
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 text-sm text-slate-400">
        Pending enemy threat &amp; Dual-Stick DI windows for {rival.name}.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {rival.disadvantage.map((card, idx) => {
        const key = `${rival.id}:${idx}`;
        const activeWinIdx = Math.min(diWindowIdx[key] || 0, card.windows.length - 1);
        const win = card.windows[activeWinIdx];

        return (
          <div
            key={`${card.threat}-${idx}`}
            className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3.5 shadow-md"
          >
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-bold text-base text-slate-100">{card.threat}</h3>
                <span className="text-[11px] font-mono text-rose-400 uppercase font-bold">
                  DI Card #{idx + 1}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {card.chain.map((m, i) => (
                  <React.Fragment key={`${m}-${i}`}>
                    <MoveChip code={m} />
                    {i < card.chain.length - 1 && (
                      <span className="text-slate-500 font-mono text-xs">→</span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>

            <div data-no-swipe="" className="flex flex-wrap gap-1.5">
              {card.windows.map((w, wIdx) => {
                const isAct = wIdx === activeWinIdx;
                return (
                  <button
                    key={`${w.pct}-${wIdx}`}
                    type="button"
                    onClick={() => setDiWindowIdx(rival.id, idx, wIdx)}
                    aria-pressed={isAct}
                    className={`min-h-[44px] px-3.5 rounded-xl font-mono text-xs sm:text-sm font-bold border transition ${
                      isAct
                        ? 'bg-rose-500/20 text-rose-200 border-rose-400'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-100'
                    }`}
                  >
                    {w.pct}
                  </button>
                );
              })}
            </div>

            <DualStickVisualizer lDir={win.l} rDir={win.r} />

            <div className="bg-slate-950/70 border-l-4 border-cyan-400 rounded-r-xl px-3.5 py-2.5 text-sm text-slate-100 leading-relaxed">
              <MarkdownLinkText
                text={win.rule}
                contextTitle={`${rival.name} · ${card.threat} (${win.pct})`}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
