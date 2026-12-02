import { useEffect, useRef } from 'react';
import { ELEM_STYLES } from '../lib/rosterUtils';
import { useLabStore } from '../store/useLabStore';
import type { RivalMatchupDossier } from '../types/matchup';
import { ModalDialog } from './ModalDialog';

export function NotesModal({ rival }: { rival: RivalMatchupDossier }) {
  const notesModalOpen = useLabStore((s) => s.notesModalOpen);
  const setNotesModalOpen = useLabStore((s) => s.setNotesModalOpen);
  const openInfoModal = useLabStore((s) => s.openInfoModal);
  const noteVal = useLabStore((s) => s.notes[rival.id] || '');
  const updateActiveNote = useLabStore((s) => s.updateActiveNote);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const es = ELEM_STYLES[rival.elem];

  useEffect(() => {
    if (notesModalOpen) {
      const id = window.setTimeout(() => {
        textareaRef.current?.focus();
      }, 20);
      return () => window.clearTimeout(id);
    }
  }, [notesModalOpen]);

  const handleOpenBackup = () => {
    setNotesModalOpen(false);
    openInfoModal('backup');
  };

  return (
    <ModalDialog
      open={notesModalOpen}
      onClose={() => setNotesModalOpen(false)}
      ariaLabelledBy="notesModalTitle"
      className="w-full max-w-xl"
    >
      {/* Modal Header */}
      <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`w-8 h-8 rounded-lg font-mono font-bold text-xs flex items-center justify-center shrink-0 border ${es.mono}`}
          >
            {rival.code}
          </span>
          <div className="min-w-0">
            <h1 id="notesModalTitle" className="font-bold text-base text-slate-100 truncate">
              Lab Notes — {rival.name}
            </h1>
            <div className="text-[11px] text-slate-400">
              Auto-saved locally · Keeps your scroll position
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setNotesModalOpen(false)}
          aria-label="Close lab notes"
          className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-800/80 hover:bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center text-xl font-bold shrink-0 transition"
        >
          ×
        </button>
      </div>

      {/* Modal Body */}
      <div className="p-4 space-y-3 overflow-y-auto thin-scroll">
        <textarea
          ref={textareaRef}
          id="overlayNoteTextarea"
          rows={8}
          value={noteVal}
          onChange={(e) => updateActiveNote(e.target.value)}
          placeholder="Jot down mid-set habits, parry timings, stage notes, or throw DI reads..."
          className="w-full rounded-xl bg-slate-950 border border-slate-800 focus:border-cyan-500/70 focus:outline-none p-3.5 text-base sm:text-sm text-slate-100 placeholder:text-slate-500 leading-relaxed"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-xs text-slate-400 tabular-nums">
            {noteVal.length} chars
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleOpenBackup}
              className="min-h-[44px] px-3.5 rounded-xl bg-slate-800 border border-slate-700 hover:border-cyan-500/50 text-xs font-semibold text-cyan-300 transition"
            >
              Export / Backup JSON
            </button>
            <button
              type="button"
              onClick={() => setNotesModalOpen(false)}
              className="min-h-[44px] px-4 rounded-xl bg-cyan-500/20 border border-cyan-500/50 hover:bg-cyan-500/30 text-xs font-bold text-cyan-100 transition"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </ModalDialog>
  );
}
