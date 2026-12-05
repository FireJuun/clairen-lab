import { useLabStore } from '../store/useLabStore';
import type { RivalMatchupDossier } from '../types/matchup';
import { MarkdownLinkText } from './MarkdownLinkText';
import { MoveChip } from './MoveChip';

const OOS_THRESHOLDS = [
  { label: 'Shield Grab', frames: 'f8' },
  { label: 'WD OoS', frames: '12f' },
  { label: 'WD D-Strong', frames: '-20' },
  { label: 'WD Grab / U-Tilt', frames: '-21' },
  { label: 'WD F-Strong', frames: '-24' },
];

export function NeutralTab({ rival }: { rival: RivalMatchupDossier }) {
  const oosOpen = useLabStore((s) => s.oosOpen);
  const setOosOpen = useLabStore((s) => s.setOosOpen);
  const n = rival.neutral;

  return (
    <div className="space-y-5">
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

      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3.5">
        <div>
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-cyan-300 mb-1.5">
            Neutral Gameplan
          </h2>
          <p className="text-sm sm:text-[15px] text-slate-200 leading-relaxed">
            <MarkdownLinkText text={n.plan} contextTitle={`${rival.name} · Neutral Gameplan`} />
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
            <MarkdownLinkText
              text={n.nfz}
              contextTitle={`${rival.name} · No-Fun Zone (NFZ) Interaction`}
            />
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
                  <MarkdownLinkText
                    text={item}
                    contextTitle={`${rival.name} · Avoid Approaching`}
                  />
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
                  <MarkdownLinkText text={item} contextTitle={`${rival.name} · Avoid Defending`} />
                </span>
              </li>
            ))}
          </ul>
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

        <div className="px-3.5 sm:px-4 pb-4 pt-3 border-t border-slate-800/80 space-y-3">
          {/* Clairen OoS Frame Reference Bar */}
          <div className="bg-slate-950/80 border border-slate-800/90 rounded-xl px-3 py-2 flex flex-wrap items-center gap-x-2 gap-y-1.5">
            <span className="text-[10.5px] font-mono font-extrabold uppercase tracking-wider text-cyan-300 mr-1">
              Clairen OoS:
            </span>
            {OOS_THRESHOLDS.map((t) => (
              <span
                key={t.label}
                className="inline-flex items-center gap-1 font-mono text-[11px] px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-slate-300 tabular-nums"
              >
                <span>{t.label}</span>
                <strong className="text-amber-300 font-bold">{t.frames}</strong>
              </span>
            ))}
          </div>

          {n.oos.length ? (
            <div
              tabIndex={0}
              role="region"
              aria-label={`${rival.name} Out of Shield Punishes`}
              data-no-swipe=""
              className="lab-table-wrap thin-scroll"
            >
              <table className="lab-table text-left">
                <caption className="sr-only">
                  {rival.name} unsafe attacks on shield, frame advantage, and Clairen punish
                  responses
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
                      Your Punish (Clairen) &amp; Notes
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {n.oos.map((row, idx) => {
                    const isTbd = row.safety.trim().toUpperCase() === 'TBD';
                    const isLast = idx === n.oos.length - 1;
                    const rowBorderCls = isLast ? '' : 'border-b border-slate-800/80';

                    return (
                      <tr
                        key={`${row.move}-${idx}`}
                        className="oos-row bg-slate-950/60 hover:bg-slate-950/90 transition-colors"
                      >
                        {/* Column 1: Opponent's Attack (Rose Enemy Badge) */}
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

                        {/* Column 2: Frame Data on Shield (Amber Monospace Telemetry) */}
                        <td className={`oos-cell-safety align-top py-3 px-3 ${rowBorderCls}`}>
                          <span className="oos-mobile-label text-[10px] font-mono font-extrabold uppercase tracking-wider text-amber-400 mb-1">
                            On Shield
                          </span>
                          <div
                            className={`inline-flex flex-col items-end sm:items-start px-2.5 py-1.5 rounded-lg border font-mono tabular-nums ${
                              isTbd
                                ? 'bg-slate-900 border-slate-700 text-slate-300'
                                : 'bg-amber-500/10 border-amber-500/35 text-amber-300'
                            }`}
                          >
                            <span className="text-xs sm:text-[13px] font-extrabold leading-tight whitespace-nowrap">
                              {row.safety}
                            </span>
                            {!isTbd && (
                              <span className="text-[10px] font-semibold uppercase tracking-wide text-amber-400/75 leading-tight mt-0.5">
                                frames
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Column 3: Clairen's Punish Response (Cyan Panel + Chips + Notes) */}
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
                              <p className="text-xs text-slate-300 leading-relaxed pt-1.5 border-t border-cyan-500/15">
                                <MarkdownLinkText
                                  text={row.note}
                                  contextTitle={`${rival.name} · ${row.move} (${row.safety} on shield)`}
                                />
                              </p>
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
            <div className="p-3 text-sm text-slate-400">
              No shield punish entries recorded for this matchup yet.
            </div>
          )}
        </div>
      </details>
    </div>
  );
}
