import { useMemo } from 'react';
import { ELEM_STYLES, getSortedRivals } from '../lib/rosterUtils';
import { useLabStore } from '../store/useLabStore';
import type { MatrixSortKey } from '../types/matchup';

const COLS: Array<{ id: MatrixSortKey; label: string }> = [
  { id: 'name', label: 'Rival' },
  { id: 'elem', label: 'Elem' },
  { id: 'wt', label: 'Wt' },
  { id: 'fall', label: 'Fall' },
  { id: 'ff', label: 'FF' },
  { id: 'run', label: 'Run' },
];

export function CastPhysicsTable({ onSelectRival }: { onSelectRival?: () => void }) {
  const rosterMap = useLabStore((s) => s.rosterMap);
  const activeRivalId = useLabStore((s) => s.activeRivalId);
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
    onSelectRival?.();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-bold text-slate-300">
          Tap any column header to sort · Tap a rival to jump to their matchup
        </div>
        <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 tabular-nums">
          {rosterList.length} Rivals
        </span>
      </div>

      <div className="rounded-xl border border-slate-800 overflow-x-auto thin-scroll">
        <table className="w-full text-left border-collapse min-w-[460px]">
          <caption className="sr-only">
            Sortable Rivals of Aether II character physics table (Weight, Fall Speed, Fastfall, Run)
          </caption>
          <thead>
            <tr className="bg-slate-950 border-b border-slate-800 text-[11px] font-mono uppercase text-slate-400">
              {COLS.map((c) => {
                const active = matrixSortBy === c.id;
                return (
                  <th key={c.id} scope="col" className="p-0">
                    <button
                      type="button"
                      onClick={() => toggleMatrixSort(c.id)}
                      className={`w-full min-h-[42px] px-3 text-left font-bold flex items-center gap-1 hover:text-cyan-300 cursor-pointer ${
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
          <tbody className="divide-y divide-slate-800/75 text-sm bg-slate-900/60">
            {sorted.map((r) => {
              const es = ELEM_STYLES[r.elem];
              const isAct = r.id === activeRivalId;
              return (
                <tr
                  key={r.id}
                  onClick={() => handleRowSelect(r.id)}
                  className={`cursor-pointer transition ${
                    isAct ? 'bg-cyan-500/15' : 'hover:bg-slate-800/60'
                  }`}
                >
                  <th
                    scope="row"
                    className="px-3 py-2 font-semibold text-slate-100 flex items-center gap-2"
                  >
                    <span
                      className={`w-7 h-7 rounded-md font-mono text-[11px] font-bold flex items-center justify-center border ${es.mono}`}
                    >
                      {r.code}
                    </span>
                    <span>{r.name}</span>
                  </th>
                  <td className="px-3 py-2">
                    <span className={`text-xs px-2 py-0.5 rounded-md border ${es.pill}`}>
                      {r.elem}
                    </span>
                  </td>
                  <td className="px-3 py-2 font-mono text-slate-200 tabular-nums">{r.wt}</td>
                  <td className="px-3 py-2 font-mono text-slate-200 tabular-nums">{r.fall}</td>
                  <td className="px-3 py-2 font-mono text-slate-200 tabular-nums">{r.ff}</td>
                  <td className="px-3 py-2 font-mono text-slate-200 tabular-nums">{r.run}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
