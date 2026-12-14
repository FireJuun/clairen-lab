import { useMemo, useState } from 'react';
import { ExternalLink, Shield } from 'lucide-react';
import { parseShieldSafetyMetric } from '../lib/shieldSafetyUtils';
import { useLabStore } from '../store/useLabStore';
import type { MoveHitboxRef, RivalMatchupDossier } from '../types/matchup';
import { MoveChip, ProseWithMoves } from './MoveChip';
import { SHIELD_TONE_CLASSES, ShieldSafetyCard } from './ShieldSafetyCard';
import { SourceBadge } from './SourceBadge';

const OOS_THRESHOLDS = [
  { label: 'Shield Grab', frames: 'f8' },
  { label: 'WD OoS', frames: '12f' },
  { label: 'WD D-Strong', frames: '-20' },
  { label: 'WD Grab / U-Tilt', frames: '-21' },
  { label: 'WD F-Strong', frames: '-24' },
];

export function OosTab({ rival }: { rival: RivalMatchupDossier }) {
  const openMoveHitbox = useLabStore((s) => s.openMoveHitbox);
  const activeMoveCode = useLabStore((s) => s.activeMoveCode);

  const [punishOpen, setPunishOpen] = useState(true);

  const movesByCode = useMemo(() => {
    const map = new Map<string, MoveHitboxRef>();
    for (const mv of rival.moves) {
      map.set(mv.code, mv);
    }
    return map;
  }, [rival.moves]);

  const sheetSource = rival.oos[0]?.source ?? {
    category: 'sheet' as const,
    label: 'Shield Explode Sheet',
    url: rival.links.shieldExplodeSheet,
  };

  return (
    <div className="space-y-5">
      {/* 1. Live Dragdown Shield Safety Table (collapsed by default) */}
      <ShieldSafetyCard rival={rival} />

      {/* 2. Shield Punish (OoS Explode Sheet) — collapsible, open by default */}
      <details
        className="lab-accordion bg-slate-900 border border-amber-500/45 rounded-2xl overflow-hidden shadow-md shadow-slate-950/45"
        open={punishOpen}
        onToggle={(e) => setPunishOpen((e.currentTarget as HTMLDetailsElement).open)}
      >
        <summary className="w-full min-h-[50px] px-4 py-2.5 bg-amber-950/35 hover:bg-amber-950/55 flex items-center justify-between gap-2 transition text-left select-none">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <Shield className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
            <span className="text-sm sm:text-[15px] font-bold tracking-tight text-amber-50 truncate">
              Shield Punish (OoS)
            </span>
            <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/40 text-amber-200 shrink-0 tabular-nums">
              {rival.oos.length}
            </span>
          </div>

          <svg
            className="accordion-chevron w-5 h-5 text-amber-300/80 shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            aria-hidden="true"
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </summary>

        <div className="p-4 border-t border-amber-500/25 space-y-3.5">
          {/* Clairen OoS Frame Reference Bar + Sheet Source */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="bg-slate-950 border border-amber-500/30 rounded-xl px-3 py-2 flex flex-wrap items-center gap-x-2 gap-y-1.5 flex-1 min-w-0">
              <span className="text-[11px] font-mono font-extrabold uppercase tracking-wider text-amber-300 mr-1">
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

            <SourceBadge
              source={sheetSource}
              contextTitle={`${rival.name} · Shield Explode Sheet`}
              compact
            />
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
                  {rival.name} unsafe attacks on shield, frame advantage, and Clairen punish
                  responses from the Shield Explode Sheet
                </caption>
                <thead>
                  <tr className="bg-slate-950/95 text-[11px] font-mono uppercase tracking-wider">
                    <th
                      scope="col"
                      className="py-2.5 px-3 font-extrabold text-slate-200 border-b border-slate-800 w-[1%] whitespace-nowrap rounded-tl-xl"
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
                      className="py-2.5 px-3 font-extrabold text-amber-200 border-b border-slate-800 rounded-tr-xl"
                    >
                      Your Punish (Clairen) &amp; Sheet Notes
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rival.oos.map((row, idx) => {
                    const isLast = idx === rival.oos.length - 1;
                    const rowBorderCls = isLast ? '' : 'border-b border-slate-800/80';
                    const matchedMove = movesByCode.get(row.move);
                    const safetyMetric = parseShieldSafetyMetric(row.safety);
                    const toneCls = SHIELD_TONE_CLASSES[safetyMetric.tone];

                    return (
                      <tr
                        key={`${row.move}-${idx}`}
                        className="oos-row bg-slate-950/60 hover:bg-slate-950/90 transition-colors"
                      >
                        <th
                          scope="row"
                          className={`oos-cell-move align-top py-3 px-3 font-normal ${rowBorderCls}`}
                        >
                          <span className="oos-mobile-label text-[10px] font-mono font-extrabold uppercase tracking-wider text-slate-400 mb-1">
                            Their Attack ({rival.code})
                          </span>
                          <div className="flex flex-col items-start gap-1">
                            <MoveChip
                              code={row.move}
                              selected={activeMoveCode === row.move}
                              onSelect={matchedMove ? () => openMoveHitbox(row.move) : undefined}
                            />
                            {matchedMove?.label && (
                              <span className="text-[10px] font-mono text-slate-400 leading-tight max-w-[120px] truncate">
                                {matchedMove.label}
                              </span>
                            )}
                          </div>
                        </th>

                        <td
                          className={`oos-cell-safety align-top py-3 px-3 whitespace-nowrap ${rowBorderCls}`}
                        >
                          <span className="oos-mobile-label text-[10px] font-mono font-extrabold uppercase tracking-wider text-amber-400 mb-1">
                            On Shield
                          </span>
                          {safetyMetric.tone === 'neutral' ? (
                            <span className="font-mono text-xs text-slate-500">{row.safety}</span>
                          ) : (
                            <span
                              className={`inline-flex items-center font-mono text-xs font-bold px-2 py-0.5 rounded-md border tabular-nums ${toneCls}`}
                            >
                              {row.safety}
                            </span>
                          )}
                        </td>

                        <td className={`oos-cell-punish align-top py-2.5 px-3 ${rowBorderCls}`}>
                          <span className="oos-mobile-label text-[10px] font-mono font-extrabold uppercase tracking-wider text-amber-300 mb-1">
                            Your Punish (Clairen)
                          </span>
                          <div className="bg-amber-950/20 border border-amber-500/25 border-l-2 border-l-amber-400 rounded-xl px-2.5 py-2 space-y-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className="font-mono text-xs font-extrabold text-amber-400 mr-0.5 select-none"
                                aria-hidden="true"
                              >
                                →
                              </span>
                              {row.punishes.map((p, pIdx) => (
                                <MoveChip key={`${p}-${pIdx}`} code={p} />
                              ))}
                            </div>
                            {row.note && (
                              <div className="text-[13px] text-slate-200 leading-relaxed pt-1.5 border-t border-amber-500/20">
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
                No verified entries for {rival.name} in the Shield Explode Sheet yet. Placeholder
                TBD rows have been removed.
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
      </details>
    </div>
  );
}
