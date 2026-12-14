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
      className="lab-accordion bg-slate-900 border border-sky-500/45 rounded-2xl overflow-hidden shadow-md shadow-slate-950/45"
      open={notesOpen}
      onToggle={(e) => setNotesOpen((e.currentTarget as HTMLDetailsElement).open)}
    >
      <summary className="w-full min-h-[50px] px-4 py-2.5 bg-sky-950/35 hover:bg-sky-950/55 flex items-center justify-between gap-2 transition text-left select-none">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-2 h-2 rounded-full bg-sky-400 shrink-0" aria-hidden="true" />
          <span className="text-sm sm:text-[15px] font-bold tracking-tight text-sky-50">Notes</span>
          {!notesOpen && charCount > 0 && (
            <span
              className="w-1.5 h-1.5 rounded-full bg-sky-300/90 shrink-0"
              title="Has saved notes"
            />
          )}
        </div>
        <svg
          className="accordion-chevron w-5 h-5 text-sky-300/80 shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          aria-hidden="true"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </summary>

      <div className="px-4 pb-3.5 pt-3 border-t border-sky-500/25 space-y-2">
        <textarea
          id="rivalNoteTextarea"
          rows={5}
          value={noteVal}
          onChange={(e) => updateActiveNote(e.target.value)}
          placeholder={`Write personal set notes, player habits, etc. for ${rival.name}...`}
          className="w-full rounded-xl bg-slate-950 border border-sky-500/30 focus:border-sky-400 focus:outline-none p-3 text-sm text-slate-100 placeholder:text-slate-500 leading-relaxed"
        />
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>Saved locally in this browser</span>
          <span className="font-mono text-sky-300/90 tabular-nums">{charCount} chars</span>
        </div>
      </div>
    </details>
  );
}
