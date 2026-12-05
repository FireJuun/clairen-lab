import React from 'react';
import { useLabStore } from '../store/useLabStore';
import type { RivalMatchupDossier, ThrowDiKey, ThrowKey } from '../types/matchup';
import { MarkdownLinkText } from './MarkdownLinkText';
import { MoveChip } from './MoveChip';

const THROW_OPTIONS: Array<{ key: ThrowKey; label: string }> = [
  { key: 'uthrow', label: 'U-Throw' },
  { key: 'bthrow', label: 'B-Throw' },
  { key: 'fthrow', label: 'F-Throw' },
  { key: 'spummel', label: 'S-Pummel' },
];

const DI_OPTIONS: Array<{ key: ThrowDiKey; label: string }> = [
  { key: 'noDi', label: 'No DI' },
  { key: 'in', label: 'DI In' },
  { key: 'out', label: 'DI Out' },
];

export function AdvantageTab({ rival }: { rival: RivalMatchupDossier }) {
  const throwKey = useLabStore((s) => s.throwKey);
  const throwDi = useLabStore((s) => s.throwDi);
  const setThrowKey = useLabStore((s) => s.setThrowKey);
  const setThrowDi = useLabStore((s) => s.setThrowDi);

  const adv = rival.advantage;
  const rawEntries = adv.throws?.[throwKey]?.[throwDi] || [];
  const validEntries = rawEntries.filter(
    (e) => e && e.move && e.pct && String(e.pct).toUpperCase() !== 'N/A'
  );

  const activeThrowLabel = THROW_OPTIONS.find((t) => t.key === throwKey)?.label ?? throwKey;
  const activeDiLabel = DI_OPTIONS.find((d) => d.key === throwDi)?.label ?? throwDi;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-cyan-300 mb-1.5">
            Physics Calibration &amp; Combo Flow
          </h2>
          <p className="text-sm text-slate-200 leading-relaxed">
            <MarkdownLinkText
              text={adv.plan}
              contextTitle={`${rival.name} · Physics & Combo Flow`}
            />
          </p>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-orange-400 mb-1.5">
            Edgeguarding &amp; Ledge Trap
          </h2>
          <p className="text-sm text-slate-200 leading-relaxed">
            <MarkdownLinkText
              text={adv.edgeguard}
              contextTitle={`${rival.name} · Edgeguarding & Ledge Trap`}
            />
          </p>
        </div>
      </div>

      <div className="bg-slate-900/90 border border-purple-500/35 rounded-2xl p-4 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-slate-100">🎯 Throw Route Lookup</h3>
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-400">
            <span>Select Throw × Opp DI</span>
            {rival.links?.throwRoutesSheet && (
              <MarkdownLinkText
                text={`[Throw Routes Sheet](${rival.links.throwRoutesSheet})`}
                contextTitle={`${rival.name} · Community Throw Routes Sheet (${activeThrowLabel}, ${activeDiLabel})`}
                renderMoves={false}
                chipPlacement="inline"
              />
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="text-[11px] font-mono uppercase text-purple-300 font-bold">Throw</div>
          <div data-no-swipe="" className="flex flex-wrap gap-1.5">
            {THROW_OPTIONS.map((o) => {
              const active = throwKey === o.key;
              return (
                <button
                  key={o.key}
                  type="button"
                  onClick={() => setThrowKey(o.key)}
                  aria-pressed={active}
                  className={`min-h-[44px] px-3.5 rounded-xl text-xs sm:text-sm font-bold border transition ${
                    active
                      ? 'bg-purple-500/25 text-purple-200 border-purple-400'
                      : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-100'
                  }`}
                >
                  {o.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="text-[11px] font-mono uppercase text-cyan-300 font-bold">Opponent DI</div>
          <div data-no-swipe="" className="flex flex-wrap gap-1.5">
            {DI_OPTIONS.map((o) => {
              const active = throwDi === o.key;
              return (
                <button
                  key={o.key}
                  type="button"
                  onClick={() => setThrowDi(o.key)}
                  aria-pressed={active}
                  className={`min-h-[44px] px-3.5 rounded-xl text-xs sm:text-sm font-bold border transition ${
                    active
                      ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400'
                      : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-100'
                  }`}
                >
                  {o.label}
                </button>
              );
            })}
          </div>
        </div>

        {validEntries.length ? (
          <div
            tabIndex={0}
            role="region"
            aria-label={`${rival.name} ${activeThrowLabel} (${activeDiLabel}) Follow-ups`}
            data-no-swipe=""
            className="lab-table-wrap thin-scroll pt-1"
          >
            <table className="lab-table text-left">
              <caption className="sr-only">
                Confirmed Clairen follow-ups for {activeThrowLabel} on {activeDiLabel} against{' '}
                {rival.name}
              </caption>
              <thead>
                <tr className="bg-slate-950/95 text-[11px] font-mono uppercase tracking-wider">
                  <th
                    scope="col"
                    className="py-2 px-3 font-extrabold text-purple-300 border-b border-slate-800 w-[1%] whitespace-nowrap rounded-tl-xl"
                  >
                    Follow-Up
                  </th>
                  <th
                    scope="col"
                    className="py-2 px-3 font-extrabold text-cyan-300 border-b border-slate-800 w-[1%] whitespace-nowrap"
                  >
                    % Window
                  </th>
                  <th
                    scope="col"
                    className="py-2 px-3 font-extrabold text-slate-300 border-b border-slate-800 rounded-tr-xl"
                  >
                    Notes
                  </th>
                </tr>
              </thead>
              <tbody>
                {validEntries.map((item, idx) => {
                  const isLast = idx === validEntries.length - 1;
                  const rowBorderCls = isLast ? '' : 'border-b border-slate-800/80';
                  return (
                    <tr
                      key={`${item.move}-${item.pct}-${idx}`}
                      className="throw-row bg-slate-950/70 hover:bg-slate-950/95 transition-colors"
                    >
                      <th
                        scope="row"
                        className={`align-middle py-2.5 px-3 font-normal ${rowBorderCls}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <MoveChip code={item.move} />
                          <span className="throw-mobile-label font-mono text-xs font-extrabold px-2 py-0.5 rounded-md bg-cyan-500/15 text-cyan-300 border border-cyan-500/40 tabular-nums">
                            {item.pct}
                          </span>
                        </div>
                      </th>
                      <td
                        className={`throw-cell-pct align-middle py-2.5 px-3 whitespace-nowrap ${rowBorderCls}`}
                      >
                        <span className="font-mono text-xs font-extrabold px-2 py-0.5 rounded-md bg-cyan-500/15 text-cyan-300 border border-cyan-500/40 tabular-nums">
                          {item.pct}
                        </span>
                      </td>
                      <td className={`align-middle py-2.5 px-3 text-xs text-slate-300 leading-relaxed ${rowBorderCls}`}>
                        {item.note ? (
                          <MarkdownLinkText
                            text={item.note}
                            contextTitle={`${rival.name} · ${activeThrowLabel} (${activeDiLabel}) → ${item.move} (${item.pct})`}
                          />
                        ) : (
                          <span className="text-slate-500">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3.5 text-sm text-slate-400">
            No confirmed direct follow-ups recorded for this Throw + DI branch.
          </div>
        )}
      </div>

      <div className="space-y-3.5">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 px-1">
          BnB &amp; Confirm Branches
        </h3>

        {adv.routes && adv.routes.length ? (
          adv.routes.map((rt, rIdx) => (
            <div
              key={`${rt.title}-${rIdx}`}
              className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <div className="font-bold text-sm text-slate-100">{rt.title}</div>
                  {rt.difficulty && (
                    <span
                      className={`font-mono text-[10.5px] font-bold px-2 py-0.5 rounded-md border ${
                        rt.difficulty.toLowerCase().includes('adv')
                          ? 'bg-purple-500/15 text-purple-300 border-purple-500/40'
                          : 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40'
                      }`}
                    >
                      {rt.difficulty}
                    </span>
                  )}
                  {rt.startPct && (
                    <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-950 border border-slate-800 text-amber-300 tabular-nums">
                      {rt.startPct}
                    </span>
                  )}
                  {rt.di && (
                    <span className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-slate-950 border border-slate-800 text-slate-300">
                      DI {rt.di}
                    </span>
                  )}
                </div>
                {rt.video && (
                  <a
                    href={rt.video}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-purple-500/15 text-purple-200 border border-purple-500/40 hover:bg-purple-500/25 transition shrink-0"
                  >
                    <span aria-hidden="true">▶</span>
                    <span>Watch Clip</span>
                  </a>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {rt.seq.map((m, idx) => (
                  <React.Fragment key={`${m}-${idx}`}>
                    <MoveChip code={m} />
                    {idx < rt.seq.length - 1 && (
                      <span className="text-slate-500 font-mono text-xs px-0.5">→</span>
                    )}
                  </React.Fragment>
                ))}
              </div>

              {rt.notes && (
                <div className="text-xs text-slate-300 leading-relaxed bg-slate-950/60 border border-slate-800/80 rounded-xl px-3 py-2">
                  <MarkdownLinkText
                    text={rt.notes}
                    contextTitle={`${rival.name} · ${rt.title}`}
                  />
                </div>
              )}

              {rt.branches && rt.branches.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                  {rt.branches.map((br, bIdx) => (
                    <div
                      key={`${br.cond}-${bIdx}`}
                      className="bg-slate-950/80 border border-slate-800/90 rounded-xl p-2.5 space-y-1.5"
                    >
                      <div className="text-[11px] font-mono font-bold uppercase text-cyan-300">
                        {br.cond}
                      </div>
                      <div className="flex flex-wrap items-center gap-1">
                        {br.follow.map((m, i) => (
                          <React.Fragment key={`${m}-${i}`}>
                            <MoveChip code={m} />
                            {i < br.follow.length - 1 && (
                              <span className="text-slate-500 text-xs">→</span>
                            )}
                          </React.Fragment>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))
        ) : (
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 text-sm text-slate-400">
            Pending BnB and confirm routes for {rival.name}.
          </div>
        )}
      </div>
    </div>
  );
}
