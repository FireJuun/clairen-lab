import { useMemo } from 'react';
import { Gamepad2 } from 'lucide-react';
import { getControllerDiffs } from '../data/controllerDefaults';
import { ELEM_STYLES } from '../lib/rosterUtils';
import { useLabStore } from '../store/useLabStore';
import type { MoveDisplayMode, RivalMatchupDossier } from '../types/matchup';

const MOVE_MODES: Array<{ mode: MoveDisplayMode; title: string; short: string; label: string }> = [
  { mode: 'icon', title: 'Icons Only', short: 'Icon', label: 'Icon' },
  { mode: 'both', title: 'Icon + Text', short: 'I+T', label: 'Icon+T' },
  { mode: 'text', title: 'Text Only', short: 'Text', label: 'Text' },
];

export function Header({ rival }: { rival: RivalMatchupDossier }) {
  const moveMode = useLabStore((s) => s.moveMode);
  const setMoveMode = useLabStore((s) => s.setMoveMode);
  const showHeaderMoveMode = useLabStore((s) => s.showHeaderMoveMode);
  const toggleMobileView = useLabStore((s) => s.toggleMobileView);
  const setNotesModalOpen = useLabStore((s) => s.setNotesModalOpen);
  const setControllerModalOpen = useLabStore((s) => s.setControllerModalOpen);
  const openInfoModal = useLabStore((s) => s.openInfoModal);
  const hasNote = useLabStore((s) => Boolean(s.notes[rival.id] && s.notes[rival.id].trim()));
  const controllerSettings = useLabStore((s) => s.controllerSettings);

  const controllerDiffCount = useMemo(
    () => getControllerDiffs(controllerSettings).length,
    [controllerSettings]
  );

  const es = ELEM_STYLES[rival.elem];

  const handleMobileGridToggle = () => {
    toggleMobileView();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleScrollTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header
      id="mainHeader"
      className="fixed-header fixed top-0 left-0 right-0 z-50 w-full bg-slate-950/95 backdrop-blur-md border-b border-slate-800/90 px-1.5 sm:px-3 flex items-center justify-between gap-1 sm:gap-2"
    >
      {/* Left Group: Mobile Roster Grid Switcher + Active Rival Scroll-to-Top Trigger */}
      <div className="flex items-center gap-1 sm:gap-2 min-w-0 flex-1">
        <button
          id="mobileGridBtn"
          type="button"
          onClick={handleMobileGridToggle}
          aria-label="Toggle Opponent Roster"
          className="lg:hidden min-w-[44px] min-h-[44px] px-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-cyan-500/50 active:scale-95 text-slate-200 flex items-center justify-center shrink-0 transition"
        >
          <svg
            className="w-5 h-5 text-cyan-400"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="3" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="3" width="7" height="7" rx="1.5" />
            <rect x="3" y="14" width="7" height="7" rx="1.5" />
            <rect x="14" y="14" width="7" height="7" rx="1.5" />
          </svg>
        </button>

        <button
          id="headerTitleBtn"
          type="button"
          onClick={handleScrollTop}
          title="Scroll to top"
          className="min-h-[44px] flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1 text-left px-1 sm:px-1.5 rounded-xl hover:bg-slate-900/80 active:bg-slate-900 transition overflow-hidden"
        >
          <span
            className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg font-mono font-bold text-xs flex items-center justify-center shrink-0 border ${es.mono}`}
          >
            {rival.code}
          </span>
          <span className="font-bold text-sm sm:text-base tracking-tight text-slate-100 truncate">
            {rival.name}
          </span>
          <span className="hidden xl:inline-flex items-center text-[11px] font-mono text-slate-500 ml-1 shrink-0">
            Clairen Lab · RoA2
          </span>
        </button>
      </div>

      {/* Right Group: Optional 3-Way Global Move Renderer Toggle + Quick Notes / Controller / ? Info Modal */}
      <div className="flex items-center gap-3 sm:gap-4 shrink-0">
        {showHeaderMoveMode && (
          <div
            id="moveModeToggle"
            role="group"
            aria-label="Move Display Mode"
            className="inline-flex items-center bg-slate-900 border border-slate-800 rounded-xl p-0.5 h-[44px]"
          >
            {MOVE_MODES.map((m) => {
              const active = moveMode === m.mode;
              return (
                <button
                  key={m.mode}
                  type="button"
                  title={m.title}
                  aria-pressed={active}
                  onClick={() => setMoveMode(m.mode)}
                  className={`min-w-[32px] sm:min-w-[46px] h-[38px] px-1.5 sm:px-2.5 rounded-lg text-[11px] sm:text-xs font-semibold transition flex items-center justify-center whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/50 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  {m.mode === 'both' ? (
                    <>
                      <span className="sm:hidden">{m.short}</span>
                      <span className="hidden sm:inline">{m.label}</span>
                    </>
                  ) : (
                    m.label
                  )}
                </button>
              );
            })}
          </div>
        )}

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            id="openNotesModalBtn"
            type="button"
            onClick={() => setNotesModalOpen(true)}
            aria-label="Open Rival Lab Notes Overlay"
            title="Quick Lab Notes (n)"
            className="relative min-w-[44px] min-h-[44px] rounded-xl bg-slate-900 border border-slate-800 hover:border-cyan-500/60 hover:text-cyan-300 active:scale-95 text-slate-200 flex items-center justify-center shrink-0 transition"
          >
            <svg
              className="w-5 h-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
            </svg>
            {hasNote && (
              <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-cyan-400 ring-2 ring-slate-900" />
            )}
          </button>

          <button
            id="openControllerModalBtn"
            type="button"
            onClick={() => setControllerModalOpen(true)}
            aria-label="Open Controller Settings"
            title="Controller Settings (c)"
            className="relative min-w-[44px] min-h-[44px] rounded-xl bg-slate-900 border border-slate-800 hover:border-cyan-500/60 hover:text-cyan-300 active:scale-95 text-slate-200 flex items-center justify-center shrink-0 transition cursor-pointer"
          >
            <Gamepad2 className="w-5 h-5" aria-hidden="true" />
            {controllerDiffCount > 0 && (
              <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-cyan-400 ring-2 ring-slate-900" />
            )}
          </button>

          <button
            id="openInfoModalBtn"
            type="button"
            onClick={() => openInfoModal()}
            aria-label="Warmup Lab, Icon Key, Cast Physics & Backup"
            title="Reference & Settings"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-900 border border-slate-800 hover:border-cyan-500/60 hover:text-cyan-300 active:scale-95 text-slate-200 font-bold text-base flex items-center justify-center shrink-0 transition cursor-pointer"
          >
            ?
          </button>
        </div>
      </div>
    </header>
  );
}
