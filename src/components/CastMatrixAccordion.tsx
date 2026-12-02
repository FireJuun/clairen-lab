import { useMemo } from 'react';
import { ELEM_STYLES, getSortedRivals, muBadgeClass } from '../lib/rosterUtils';
import { useLabStore } from '../store/useLabStore';
import type { MatrixSortKey } from '../types/matchup';

const COLS: Array<{ id: MatrixSortKey; label: string }> = [
  { id: 'name', label: 'Rival' },
  { id: 'elem', label: 'Elem' },
  { id: 'mu', label: 'MU' },
  { id: 'wt', label: 'Wt' },
  { id: 'fall', label: 'Fall' },
  { id: 'ff', label: 'FF' },
  { id: 'run', label: 'Run' },
];

export function CastMatrixAccordion() {
  const rosterMap = useLabStore((s) => s.rosterMap);
  const activeRivalId = useLabStore((s) => s.activeRivalId);
  const matrixOpen = useLabStore((s) => s.matrixOpen);
  const setMatrixOpen = useLabStore((s) => s.setMatrixOpen);
  const matrixSortBy = useLabStore((s) => s.matrixSortBy);
  const matrixSortDir = useLabStore((s) => s.matrixSortDir);
  const toggleMatrixSort = useLabStore((s) => s.toggleMatrixSort);
  const selectRival = useLabStore((s) => s.selectRival);

  const rosterList = useMemo(() => Object.values(rosterMap), [rosterMap]);
  const sorted = useMemo(
    () => getSortedRivals(rosterList, matrixSortBy, matrixSortDir),
    [rosterList, matrixSortBy, matrixSortDir]
  );

  const arrow = matrixSortDir === 'asc' ? '↑' : '↓';

  const handleRowSelect = (id: string) => {
    selectRival(id, false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="pt-2">
      <details
        className="lab-accordion bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden"
        open={matrixOpen}
        onToggle={(e) => setMatrixOpen((e.currentTarget as HTMLDetailsElement).open)}
      >
        <summary className="w-full min-h-[54px] px-4 py-3 flex items-center justify-between gap-2 hover:bg-slate-800/60 transition text-left select-none">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-slate-100">
              Cast Physics &amp; Matchup Matrix
            </span>
            <span className="font-mono text-xs px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 tabular-nums">
              {rosterList.length} Rivals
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

        <div className="border-t border-slate-800/80 overflow-x-auto thin-scroll" data-no-swipe="">
          <table className="w-full text-left border-collapse min-w-[540px]">
            <thead>
              <tr className="bg-slate-950/90 border-b border-slate-800 text-[11px] font-mono uppercase text-slate-400">
                {COLS.map((c) => {
                  const active = matrixSortBy === c.id;
                  return (
                    <th key={c.id} className="p-0">
                      <button
                        type="button"
                        onClick={() => toggleMatrixSort(c.id)}
                        className={`w-full min-h-[44px] px-3 text-left font-bold flex items-center gap-1 hover:text-cyan-300 ${
                          active ? 'text-cyan-300' : ''
                        }`}
                      >
                        <span>{c.label}</span>
                        {active && <span>{arrow}</span>}
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-sm">
              {sorted.map((r) => {
                const es = ELEM_STYLES[r.elem];
                const isAct = r.id === activeRivalId;
                return (
                  <tr
                    key={r.id}
                    onClick={() => handleRowSelect(r.id)}
                    className={`cursor-pointer transition ${
                      isAct ? 'bg-cyan-500/10' : 'hover:bg-slate-800/50'
                    }`}
                  >
                    <td className="px-3 py-2.5 font-semibold text-slate-100 flex items-center gap-2">
                      <span
                        className={`w-7 h-7 rounded-md font-mono text-[11px] font-bold flex items-center justify-center border ${es.mono}`}
                      >
                        {r.code}
                      </span>
                      <span>{r.name}</span>
                    </td>
                    <td className="px-3 py-2.5">
                      <span className={`text-xs px-2 py-0.5 rounded-md border ${es.pill}`}>
                        {r.elem}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`font-mono text-xs font-bold px-2 py-0.5 rounded-md border ${muBadgeClass(
                          r.mu
                        )}`}
                      >
                        {r.mu}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-slate-200 tabular-nums">{r.wt}</td>
                    <td className="px-3 py-2.5 font-mono text-slate-200 tabular-nums">{r.fall}</td>
                    <td className="px-3 py-2.5 font-mono text-slate-200 tabular-nums">{r.ff}</td>
                    <td className="px-3 py-2.5 font-mono text-slate-200 tabular-nums">{r.run}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
