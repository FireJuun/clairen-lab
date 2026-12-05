import React, { useEffect, useState } from 'react';
import { useLabStore } from '../store/useLabStore';
import type { InfoModalTab } from '../types/matchup';
import { DualStickVisualizer } from './DualStickVisualizer';
import { ModalDialog } from './ModalDialog';
import { MoveChip } from './MoveChip';
import { WarmupLabTab } from './WarmupLabTab';

const MODAL_TABS: Array<{ id: InfoModalTab; label: string }> = [
  { id: 'key', label: 'Icon & DI Key' },
  { id: 'warmup', label: 'Warmup Lab' },
  { id: 'patch', label: 'Patch 1.8.0' },
  { id: 'backup', label: 'Notes Backup' },
];

export function InfoModal() {
  const infoModalOpen = useLabStore((s) => s.infoModalOpen);
  const infoModalTab = useLabStore((s) => s.infoModalTab);
  const closeInfoModal = useLabStore((s) => s.closeInfoModal);
  const setInfoModalTab = useLabStore((s) => s.setInfoModalTab);
  const notes = useLabStore((s) => s.notes);
  const importNotes = useLabStore((s) => s.importNotes);
  const clearAllNotes = useLabStore((s) => s.clearAllNotes);
  const clearConfirmStep = useLabStore((s) => s.clearConfirmStep);
  const setClearConfirmStep = useLabStore((s) => s.setClearConfirmStep);
  const directLinks = useLabStore((s) => s.directLinks);
  const setDirectLinks = useLabStore((s) => s.setDirectLinks);
  const showToast = useLabStore((s) => s.showToast);

  const [backupJsonText, setBackupJsonText] = useState('');

  useEffect(() => {
    if (infoModalOpen && infoModalTab === 'backup') {
      setBackupJsonText(JSON.stringify(notes, null, 2));
    }
  }, [infoModalOpen, infoModalTab, notes]);

  const noteCount = Object.values(notes).filter((v) => v && v.trim()).length;

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(notes, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'clairen_lab_notes_180.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported JSON notes file.');
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(backupJsonText);
      showToast('Copied JSON to clipboard.');
    } catch {
      showToast('Select and copy JSON manually.', 'error');
    }
  };

  const handleImportJson = () => {
    try {
      const parsed = JSON.parse(backupJsonText);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('Invalid format');
      }
      const sanitized: Record<string, string> = {};
      for (const [k, v] of Object.entries(parsed)) {
        if (typeof v === 'string') sanitized[k] = v;
      }
      importNotes(sanitized);
      showToast('Imported lab notes.');
    } catch {
      showToast('Invalid JSON format. Check syntax and try again.', 'error');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          throw new Error('Invalid');
        }
        const sanitized: Record<string, string> = {};
        for (const [k, v] of Object.entries(parsed)) {
          if (typeof v === 'string') sanitized[k] = v;
        }
        importNotes(sanitized);
        showToast('Loaded JSON notes file.');
      } catch {
        showToast('Could not parse selected JSON file.', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleClearNotes = () => {
    if (!clearConfirmStep) {
      setClearConfirmStep(true);
    } else {
      clearAllNotes();
      showToast('All local lab notes cleared.');
    }
  };

  return (
    <ModalDialog
      open={infoModalOpen}
      onClose={closeInfoModal}
      ariaLabelledBy="infoModalTitle"
      className="w-full max-w-2xl"
    >
      {/* Modal Header */}
      <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-lg bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 font-bold flex items-center justify-center text-sm">
            ?
          </span>
          <h1 id="infoModalTitle" className="font-bold text-base text-slate-100">
            Clairen Lab Reference &amp; Settings
          </h1>
        </div>
        <button
          type="button"
          onClick={closeInfoModal}
          aria-label="Close modal"
          className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-800/80 hover:bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center text-xl font-bold transition"
        >
          ×
        </button>
      </div>

      {/* Modal Tabs */}
      <div className="px-3 pt-2.5 pb-2 border-b border-slate-800 bg-slate-950/50 grid grid-cols-2 sm:grid-cols-4 gap-1.5 shrink-0">
        {MODAL_TABS.map((t) => {
          const act = infoModalTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setInfoModalTab(t.id)}
              className={`min-h-[44px] rounded-xl text-xs sm:text-sm font-bold transition px-2 border ${
                act
                  ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/55'
                  : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-100'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Modal Scroll Body */}
      <div className="flex-1 overflow-y-auto thin-scroll p-4 space-y-4">
        {infoModalTab === 'key' && (
          <div className="space-y-4">
            <div className="space-y-2.5">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-cyan-300">
                Move Chip Color Key
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 space-y-2">
                  <div className="font-bold text-emerald-300">
                    Green — Attacks (Ground Bar = Ground, Wing Arc = Air)
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      'Jab',
                      'F-Tilt',
                      'U-Tilt',
                      'D-Tilt',
                      'D-Atk',
                      'N-Air',
                      'F-Air',
                      'B-Air',
                      'U-Air',
                      'D-Air',
                    ].map((m) => (
                      <MoveChip key={m} code={m} />
                    ))}
                  </div>
                </div>

                <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 space-y-2">
                  <div className="font-bold text-red-300">Red — Specials (Hex Frame)</div>
                  <div className="flex flex-wrap gap-1.5">
                    {['N-Spec', 'F-Spec', 'U-Spec', 'D-Spec', 'NS1', 'NS2'].map((m) => (
                      <MoveChip key={m} code={m} />
                    ))}
                  </div>
                </div>

                <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 space-y-2">
                  <div className="font-bold text-purple-300">
                    Purple — Grab (Hand) &amp; Throws (Dashed Ring)
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {['Grab', 'F-Throw', 'B-Throw', 'U-Throw', 'D-Throw', 'Pummel', 'S-Pummel'].map(
                      (m) => (
                        <MoveChip key={m} code={m} />
                      )
                    )}
                  </div>
                </div>

                <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 space-y-2">
                  <div className="font-bold text-orange-300">
                    Orange — Strongs (Diamond) · Cyan — Tipper · Blue — System
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      'F-Strong',
                      'U-Strong',
                      'D-Strong',
                      'Tipper',
                      'Shield',
                      'Parry',
                      'Floorhug',
                      'Tech',
                      'WD OoS',
                    ].map((m) => (
                      <MoveChip key={m} code={m} />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                Dual-Stick DI Legend
              </h2>
              <DualStickVisualizer lDir="down-out" rDir="down" />
              <p className="text-xs text-slate-300 leading-relaxed">
                <strong className="text-cyan-300">Left Stick (L):</strong> Trajectory DI (applied as
                hitstop ends). Out = away from opponent; In = toward opponent.
                <br />
                <strong className="text-amber-300">Right Stick (R):</strong> ASDI / Floorhug
                (C-Stick Down) or SSDI directional drift.
              </p>
            </div>

            <div className="space-y-2">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-sky-300">
                Clairen Out-of-Shield (OoS) Frame Thresholds
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-xs">
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 flex justify-between">
                  <span className="text-slate-300">WD OoS (Total Startup)</span>
                  <span className="text-cyan-300 font-bold">12f</span>
                </div>
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 flex justify-between">
                  <span className="text-slate-300">Shield Grab</span>
                  <span className="text-purple-300 font-bold">f8</span>
                </div>
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 flex justify-between">
                  <span className="text-slate-300">WD D-Strong Punish</span>
                  <span className="text-orange-300 font-bold">-20</span>
                </div>
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 flex justify-between">
                  <span className="text-slate-300">WD Grab / WD U-Tilt</span>
                  <span className="text-emerald-300 font-bold">-21</span>
                </div>
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 flex justify-between sm:col-span-2">
                  <span className="text-slate-300">WD F-Strong Punish</span>
                  <span className="text-orange-300 font-bold">-24</span>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-sky-300">
                Link Handling Preference
              </h2>
              <label className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-3 cursor-pointer select-none">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-100">
                    Always open links directly in new tab
                  </div>
                  <div className="text-[11px] text-slate-400 leading-relaxed mt-0.5">
                    By default, tapping citation chips opens a non-disruptive Sources drawer so
                    tournament taps never kick you off the matchup page.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={directLinks}
                  onChange={(e) => {
                    setDirectLinks(e.target.checked);
                    showToast(
                      e.target.checked
                        ? 'Direct links enabled — taps open immediately in a new tab.'
                        : 'Sources drawer enabled for citation chips.'
                    );
                  }}
                  className="w-4 h-4 accent-sky-400 rounded shrink-0 cursor-pointer"
                />
              </label>
            </div>

            <div className="space-y-2">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                Keyboard Shortcuts
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-xs">
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between">
                  <span className="text-slate-400">Search</span>
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300 font-bold">/</kbd>
                </div>
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between">
                  <span className="text-slate-400">Tabs</span>
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300 font-bold">
                    1 / 2 / 3
                  </kbd>
                </div>
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between">
                  <span className="text-slate-400">Notes</span>
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300 font-bold">n</kbd>
                </div>
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between">
                  <span className="text-slate-400">Close</span>
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300 font-bold">
                    Esc
                  </kbd>
                </div>
              </div>
            </div>
          </div>
        )}

        {infoModalTab === 'warmup' && <WarmupLabTab />}

        {infoModalTab === 'patch' && (
          <div className="space-y-3.5 text-sm text-slate-200">
            <div className="bg-slate-950/80 border border-cyan-500/35 rounded-xl p-3.5 space-y-1.5">
              <div className="font-mono text-xs font-bold uppercase text-cyan-300">
                Patch 1.8.0 — Season 2 Blastzones &amp; Burnette
              </div>
              <p className="leading-relaxed">
                8 tournament stages received horizontal side blastzone shrinks (all except
                Hyperborean Harbor &amp; Tempest Peak), making Clairen tipper F-Strong and B-Air
                kills significantly deadlier near corners while increasing survival DI importance
                against heavy hitters.
              </p>
              <p className="leading-relaxed text-slate-300">
                <strong>Burnette</strong> joins the Fire roster (Wt 92, Fall 28, FF 34, Run 18) with
                matchup assessment marked <span className="font-mono text-amber-300">TBD</span>{' '}
                while meta develops.
              </p>
            </div>

            <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 space-y-1.5">
              <div className="font-mono text-xs font-bold uppercase text-sky-300">
                Patch 1.7.5 — Asymmetric Shield Pushback
              </div>
              <p className="leading-relaxed text-slate-300">
                Shield pushback scales asymmetrically based on spacing and attacker momentum. Spaced
                tippers are safer than ever, while poorly spaced close strongs/specials remain fully
                vulnerable to Clairen’s 12f WD OoS punishes.
              </p>
            </div>

            <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 space-y-1.5">
              <div className="font-mono text-xs font-bold uppercase text-emerald-300">
                Patch 1.7.3 — Weight Knockback Formula
              </div>
              <p className="leading-relaxed text-slate-300">
                Knockback scaling uses{' '}
                <code className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 font-mono text-cyan-300">
                  255 / (Wt + 150)
                </code>
                . Lighter fast-fallers like Olympia (Wt 78 → 1.118) explode early off tipper
                confirms, whereas Loxodont (Wt 110 → 0.981) demands edgeguard conversion.
              </p>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <a
                href="https://dragdown.wiki/wiki/RoA2/Clairen"
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-4 rounded-xl bg-cyan-500/15 border border-cyan-500/45 text-cyan-200 font-semibold text-xs flex items-center gap-2 hover:bg-cyan-500/25 transition"
              >
                Open Dragdown Wiki (Clairen)
              </a>
              <a
                href="https://rivals2vods.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-4 rounded-xl bg-slate-800 border border-slate-700 text-slate-100 font-semibold text-xs flex items-center gap-2 hover:bg-slate-700 transition"
              >
                Open Rivals2VODs
              </a>
            </div>
          </div>
        )}

        {infoModalTab === 'backup' && (
          <div className="space-y-4">
            <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-bold text-sm text-slate-100">Local Lab Notes Backup</div>
                <div className="text-xs text-slate-400">
                  Stored notes across{' '}
                  <span className="font-mono text-cyan-300 tabular-nums">{noteCount}</span>{' '}
                  matchup(s).
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleDownloadJson}
                  className="min-h-[44px] px-3.5 rounded-xl bg-cyan-500/20 border border-cyan-500/50 text-cyan-200 text-xs font-bold hover:bg-cyan-500/30 transition"
                >
                  Download JSON
                </button>
                <button
                  type="button"
                  onClick={handleCopyJson}
                  className="min-h-[44px] px-3.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold hover:bg-slate-700 transition"
                >
                  Copy JSON
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="backupJsonArea"
                className="block text-xs font-mono uppercase font-bold text-slate-400"
              >
                Export Preview / Paste JSON to Import
              </label>
              <textarea
                id="backupJsonArea"
                rows={7}
                value={backupJsonText}
                onChange={(e) => setBackupJsonText(e.target.value)}
                className="w-full rounded-xl bg-slate-950 border border-slate-800 focus:border-cyan-500/60 focus:outline-none p-3 font-mono text-xs text-slate-200"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleImportJson}
                    className="min-h-[44px] px-4 rounded-xl bg-emerald-500/20 border border-emerald-500/50 text-emerald-200 text-xs font-bold hover:bg-emerald-500/30 transition"
                  >
                    Import JSON
                  </button>
                  <label className="min-h-[44px] px-4 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold hover:bg-slate-700 transition flex items-center cursor-pointer">
                    <span>Load .json File</span>
                    <input
                      type="file"
                      accept=".json,application/json"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                </div>

                <button
                  type="button"
                  onClick={handleClearNotes}
                  className={`min-h-[44px] px-4 rounded-xl text-xs font-bold border transition ${
                    clearConfirmStep
                      ? 'bg-rose-600 text-white border-rose-400'
                      : 'bg-rose-500/15 text-rose-300 border-rose-500/40 hover:bg-rose-500/25'
                  }`}
                >
                  {clearConfirmStep ? 'Tap Again to Confirm Clear' : 'Clear All Notes'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </ModalDialog>
  );
}
