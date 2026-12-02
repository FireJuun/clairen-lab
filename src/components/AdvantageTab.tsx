import React from 'react';
import { useLabStore } from '../store/useLabStore';
import type { RivalMatchupDossier, ThrowDiKey, ThrowKey } from '../types/matchup';
import { MoveChip, ProseWithMoves } from './MoveChip';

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

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-cyan-300 mb-1.5">
            Physics Calibration &amp; Combo Flow
          </h2>
          <p className="text-sm text-slate-200 leading-relaxed">
            <ProseWithMoves text={adv.plan} />
          </p>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-orange-400 mb-1.5">
            Edgeguarding &amp; Ledge Trap
          </h2>
          <p className="text-sm text-slate-200 leading-relaxed">
            <ProseWithMoves text={adv.edgeguard} />
          </p>
        </div>
      </div>

      <div className="bg-slate-900/90 border border-purple-500/35 rounded-2xl p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-slate-100">🎯 Throw Route Lookup</h3>
          <span className="text-[11px] font-mono text-slate-400">Select Throw × Opp DI</span>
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            {validEntries.map((item, idx) => (
              <div
                key={`${item.move}-${item.pct}-${idx}`}
                className="bg-slate-950/85 border border-slate-800 rounded-xl p-3 flex flex-col gap-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <MoveChip code={item.move} />
                  <span className="font-mono text-xs font-extrabold px-2 py-0.5 rounded-md bg-cyan-500/15 text-cyan-300 border border-cyan-500/40 tabular-nums">
                    {item.pct}
                  </span>
                </div>
                {item.note && (
                  <p className="text-xs text-slate-300 leading-relaxed">
                    <ProseWithMoves text={item.note} />
                  </p>
                )}
              </div>
            ))}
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
              <div className="font-bold text-sm text-slate-100">{rt.title}</div>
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
