import { ExternalLink, Shield } from 'lucide-react';
import type { RivalMatchupDossier } from '../types/matchup';
import { MoveChip, ProseWithMoves } from './MoveChip';
import { SourceBadge } from './SourceBadge';

const OOS_THRESHOLDS = [
  { label: 'Shield Grab', frames: 'f8' },
  { label: 'WD OoS', frames: '12f' },
  { label: 'WD D-Strong', frames: '-20' },
  { label: 'WD Grab / U-Tilt', frames: '-21' },
  { label: 'WD F-Strong', frames: '-24' },
];

export function OosTab({ rival }: { rival: RivalMatchupDossier }) {
  const sheetSource = rival.oos[0]?.source ?? {
    category: 'sheet' as const,
    label: 'Shield Explode Sheet',
    url: rival.links.shieldExplodeSheet,
  };

  return (
    <div className="space-y-5">
      {/* 1. Shield Punish (OoS Explode Sheet) */}
      <section className="bg-slate-900 border border-slate-700/75 rounded-2xl overflow-hidden shadow-md shadow-slate-950/45">
        <div className="px-4 py-3 bg-slate-800/45 border-b border-slate-700/60 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Shield className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
            <h2 className="text-sm sm:text-[15px] font-bold tracking-tight text-white truncate">
              Shield Punish (OoS)
            </h2>
            <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-slate-900 border border-slate-700 text-slate-200 shrink-0 tabular-nums">
              {rival.oos.length}
            </span>
          </div>
          <SourceBadge
            source={sheetSource}
            contextTitle={`${rival.name} · Shield Explode Sheet`}
            compact
          />
        </div>

        <div className="p-4 space-y-3.5">
        {/* Clairen OoS Frame Reference Bar */}
        <div className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 flex flex-wrap items-center gap-x-2 gap-y-1.5">
          <span className="text-[11px] font-mono font-extrabold uppercase tracking-wider text-cyan-300 mr-1">
            Clairen OoS:
          </span>
          {OOS_THRESHOLDS.map((t) => (
            <span
              key={t.label}
              className="inline-flex items-center gap-1 font-mono text-[11px] px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-slate-200 tabular-nums"
            >
              <span>{t.label}</span>
              <strong className="text-amber-300 font-bold">{t.frames}</strong>
            </span>
          ))}
        </div>

        {rival.oos.length > 0 ? (
          <div
            tabIndex={0}
            role="region"
            aria-label={`${rival.name} Out of Shield Punishes`}
            className="lab-table-wrap thin-scroll"
          >
            <table className="lab-table text-left">
              <caption className="sr-only">
                {rival.name} unsafe attacks on shield, frame advantage, and Clairen punish responses
                from the Shield Explode Sheet
              </caption>
              <thead>
                <tr className="bg-slate-950/95 text-[11px] font-mono uppercase tracking-wider">
                  <th
                    scope="col"
                    className="py-2.5 px-3 font-extrabold text-rose-300 border-b border-slate-800 w-[1%] whitespace-nowrap rounded-tl-xl"
                  >
                    Their Attack ({rival.code})
                  </th>
                  <th
                    scope="col"
                    className="py-2.5 px-3 font-extrabold text-amber-300 border-b border-slate-800 w-[1%] whitespace-nowrap"
                  >
                    On Shield
                  </th>
                  <th
                    scope="col"
                    className="py-2.5 px-3 font-extrabold text-cyan-300 border-b border-slate-800 rounded-tr-xl"
                  >
                    Your Punish (Clairen) &amp; Sheet Notes
                  </th>
                </tr>
              </thead>
              <tbody>
                {rival.oos.map((row, idx) => {
                  const isLast = idx === rival.oos.length - 1;
                  const rowBorderCls = isLast ? '' : 'border-b border-slate-800/80';

                  return (
                    <tr
                      key={`${row.move}-${idx}`}
                      className="oos-row bg-slate-950/60 hover:bg-slate-950/90 transition-colors"
                    >
                      <th
                        scope="row"
                        className={`oos-cell-move align-top py-3 px-3 font-normal ${rowBorderCls}`}
                      >
                        <span className="oos-mobile-label text-[10px] font-mono font-extrabold uppercase tracking-wider text-rose-400 mb-1">
                          Their Attack
                        </span>
                        <div className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-rose-950/45 border border-rose-500/40 border-l-[3px] border-l-rose-400">
                          <span className="font-mono text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 shrink-0">
                            {rival.code}
                          </span>
                          <span className="font-mono text-xs sm:text-[13px] font-extrabold text-rose-50 whitespace-nowrap">
                            {row.move}
                          </span>
                        </div>
                      </th>

                      <td className={`oos-cell-safety align-top py-3 px-3 ${rowBorderCls}`}>
                        <span className="oos-mobile-label text-[10px] font-mono font-extrabold uppercase tracking-wider text-amber-400 mb-1">
                          On Shield
                        </span>
                        <div className="inline-flex flex-col items-end sm:items-start px-2.5 py-1.5 rounded-lg border font-mono tabular-nums bg-amber-500/10 border-amber-500/35 text-amber-300">
                          <span className="text-xs sm:text-[13px] font-extrabold leading-tight whitespace-nowrap">
                            {row.safety}
                          </span>
                          <span className="text-[10px] font-semibold uppercase tracking-wide text-amber-400/75 leading-tight mt-0.5">
                            frames
                          </span>
                        </div>
                      </td>

                      <td className={`oos-cell-punish align-top py-2.5 px-3 ${rowBorderCls}`}>
                        <span className="oos-mobile-label text-[10px] font-mono font-extrabold uppercase tracking-wider text-cyan-400 mb-1">
                          Your Punish (Clairen)
                        </span>
                        <div className="bg-cyan-950/20 border border-cyan-500/25 border-l-2 border-l-cyan-400 rounded-xl px-2.5 py-2 space-y-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className="font-mono text-xs font-extrabold text-cyan-400 mr-0.5 select-none"
                              aria-hidden="true"
                            >
                              →
                            </span>
                            {row.punishes.map((p, pIdx) => (
                              <MoveChip key={`${p}-${pIdx}`} code={p} />
                            ))}
                          </div>
                          {row.note && (
                            <div className="text-[13px] text-slate-200 leading-relaxed pt-1.5 border-t border-cyan-500/20">
                              <ProseWithMoves text={row.note} />
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-400 leading-relaxed">
              No verified entries for {rival.name} in the Shield Explode Sheet yet. Placeholder TBD
              rows have been removed.
            </p>
            <a
              href={rival.links.shieldExplodeSheet}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[38px] px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-200 text-xs font-bold inline-flex items-center gap-1.5 transition shrink-0"
            >
              <span>Open Shield Explode Sheet</span>
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
          </div>
        )}
        </div>
      </section>
    </div>
  );
}
