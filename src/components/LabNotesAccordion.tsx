import { useLabStore } from '../store/useLabStore';
import type { RivalMatchupDossier } from '../types/matchup';

export function LabNotesAccordion({ rival }: { rival: RivalMatchupDossier }) {
  const notesOpen = useLabStore((s) => s.notesOpen);
  const setNotesOpen = useLabStore((s) => s.setNotesOpen);
  const noteVal = useLabStore((s) => s.notes[rival.id] || '');
  const updateActiveNote = useLabStore((s) => s.updateActiveNote);
  const charCount = noteVal.length;

  return (
    <details
      className="lab-accordion bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden"
      open={notesOpen}
      onToggle={(e) => setNotesOpen((e.currentTarget as HTMLDetailsElement).open)}
    >
      <summary className="w-full min-h-[54px] px-4 py-3 flex items-center justify-between gap-2 hover:bg-slate-800/60 transition text-left select-none">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-300 truncate">
            Notes – {rival.name}
          </span>
          {charCount > 0 ? (
            <span className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-cyan-500/15 text-cyan-300 border border-cyan-500/35 tabular-nums shrink-0">
              {charCount} chars
            </span>
          ) : (
            <span className="font-mono text-[11px] text-slate-500 shrink-0">Empty</span>
          )}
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

      <div className="px-4 pb-4 pt-2 border-t border-slate-800/80 space-y-2">
        <textarea
          id="rivalNoteTextarea"
          rows={5}
          value={noteVal}
          onChange={(e) => updateActiveNote(e.target.value)}
          placeholder={`Write personal set notes, player habits, stage thoughts for ${rival.name}... (Auto-saved locally)`}
          className="w-full rounded-xl bg-slate-950 border border-slate-800 focus:border-cyan-500/70 focus:outline-none p-3 text-sm text-slate-100 placeholder:text-slate-500 leading-relaxed"
        />
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>Saved automatically in browser storage</span>
          <span className="font-mono tabular-nums">{charCount} chars</span>
        </div>
      </div>
    </details>
  );
}
