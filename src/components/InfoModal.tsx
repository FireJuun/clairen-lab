import React, { useEffect, useMemo, useState } from 'react';
import { getControllerDiffs, sanitizeControllerState } from '../data/controllerDefaults';
import { sanitizePersonalCombos, useLabStore } from '../store/useLabStore';
import type {
  DiSeverity,
  InfoModalTab,
  MoveDisplayMode,
  PersonalDiCheck,
  PersonalDiChecksByRival,
  PersonalStagePref,
  PersonalStagePrefsByRival,
  StageId,
  StickDirection,
} from '../types/matchup';
import { CastPhysicsTable } from './CastMatrixAccordion';
import { DualStickVisualizer } from './DualStickVisualizer';
import { ModalDialog } from './ModalDialog';
import { MoveChip } from './MoveChip';
import { WarmupLabTab } from './WarmupLabTab';

const MODAL_TABS: Array<{ id: InfoModalTab; label: string }> = [
  { id: 'warmup', label: 'Warmup Lab' },
  { id: 'key', label: 'Icon & DI Key' },
  { id: 'physics', label: 'Cast Physics' },
  { id: 'backup', label: 'Notes Backup' },
];

const MOVE_MODE_OPTIONS: Array<{ mode: MoveDisplayMode; label: string; title: string }> = [
  { mode: 'icon', label: 'Icon', title: 'Icons Only' },
  { mode: 'both', label: 'Icon+T', title: 'Icon + Text' },
  { mode: 'text', label: 'Text', title: 'Text Only' },
];

export function InfoModal() {
  const infoModalOpen = useLabStore((s) => s.infoModalOpen);
  const infoModalTab = useLabStore((s) => s.infoModalTab);
  const closeInfoModal = useLabStore((s) => s.closeInfoModal);
  const setInfoModalTab = useLabStore((s) => s.setInfoModalTab);
  const notes = useLabStore((s) => s.notes);
  const stagePrefs = useLabStore((s) => s.stagePrefs);
  const personalDiChecks = useLabStore((s) => s.personalDiChecks);
  const personalCombos = useLabStore((s) => s.personalCombos);
  const controllerSettings = useLabStore((s) => s.controllerSettings);
  const importNotes = useLabStore((s) => s.importNotes);
  const importStagePrefs = useLabStore((s) => s.importStagePrefs);
  const importPersonalDiChecks = useLabStore((s) => s.importPersonalDiChecks);
  const importPersonalCombos = useLabStore((s) => s.importPersonalCombos);
  const importControllerSettings = useLabStore((s) => s.importControllerSettings);
  const clearAllNotes = useLabStore((s) => s.clearAllNotes);
  const clearConfirmStep = useLabStore((s) => s.clearConfirmStep);
  const setClearConfirmStep = useLabStore((s) => s.setClearConfirmStep);
  const directLinks = useLabStore((s) => s.directLinks);
  const setDirectLinks = useLabStore((s) => s.setDirectLinks);
  const moveMode = useLabStore((s) => s.moveMode);
  const setMoveMode = useLabStore((s) => s.setMoveMode);
  const showHeaderMoveMode = useLabStore((s) => s.showHeaderMoveMode);
  const setShowHeaderMoveMode = useLabStore((s) => s.setShowHeaderMoveMode);
  const showToast = useLabStore((s) => s.showToast);

  const [backupJsonText, setBackupJsonText] = useState('');

  useEffect(() => {
    if (infoModalOpen && infoModalTab === 'backup') {
      setBackupJsonText(
        JSON.stringify(
          { notes, stagePrefs, personalDiChecks, personalCombos, controllerSettings },
          null,
          2
        )
      );
    }
  }, [infoModalOpen, infoModalTab, notes, stagePrefs, personalDiChecks, personalCombos, controllerSettings]);

  const noteCount = Object.values(notes).filter((v) => v && v.trim()).length;
  const stagePrefCount = useMemo(() => {
    let count = 0;
    for (const rivalMap of Object.values(stagePrefs)) {
      if (!rivalMap) continue;
      count += Object.keys(rivalMap).length;
    }
    return count;
  }, [stagePrefs]);
  const personalDiCount = useMemo(() => {
    let count = 0;
    for (const list of Object.values(personalDiChecks)) {
      if (Array.isArray(list)) count += list.length;
    }
    return count;
  }, [personalDiChecks]);
  const personalComboCount = personalCombos.length;
  const controllerDiffCount = useMemo(
    () => getControllerDiffs(controllerSettings).length,
    [controllerSettings]
  );

  const parseBackupPayload = (parsed: unknown) => {
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Invalid format');
    }
    const obj = parsed as Record<string, unknown>;
    const validStageIds = new Set<StageId>([
      'af',
      'gd',
      'hd',
      'jv',
      'mr',
      'fc',
      'hh',
      'mp',
      'rw',
      'tp',
    ]);

    const validStageTags = new Set(['pick', 'prefer', 'avoid', 'ban']);
    const validSeverities = new Set<DiSeverity>(['kill_check', 'combo_escape', 'tech_check']);
    const validStickDirs = new Set<StickDirection>([
      'neutral',
      'out',
      'in',
      'up',
      'down',
      'up-out',
      'down-out',
      'up-in',
      'down-in',
    ]);

    // Support both structured { notes, stagePrefs, personalDiChecks, personalCombos, controllerSettings } and legacy flat backups
    if (
      'notes' in obj ||
      'stagePrefs' in obj ||
      'personalDiChecks' in obj ||
      'personalCombos' in obj ||
      'controllerSettings' in obj
    ) {
      if (obj.notes && typeof obj.notes === 'object' && !Array.isArray(obj.notes)) {
        const sanitizedNotes: Record<string, string> = {};
        for (const [k, v] of Object.entries(obj.notes as Record<string, unknown>)) {
          if (typeof v === 'string') sanitizedNotes[k] = v;
        }
        importNotes(sanitizedNotes);
      }
      if (obj.stagePrefs && typeof obj.stagePrefs === 'object' && !Array.isArray(obj.stagePrefs)) {
        const sanitizedPrefs: PersonalStagePrefsByRival = {};
        for (const [rivalId, stageMap] of Object.entries(obj.stagePrefs as Record<string, unknown>)) {
          if (!stageMap || typeof stageMap !== 'object' || Array.isArray(stageMap)) continue;
          const cleanRival: Partial<Record<StageId, PersonalStagePref>> = {};
          for (const [stgId, rawPref] of Object.entries(stageMap as Record<string, unknown>)) {
            if (!validStageIds.has(stgId as StageId)) continue;
            if (!rawPref || typeof rawPref !== 'object' || Array.isArray(rawPref)) continue;
            const prefObj = rawPref as Record<string, unknown>;
            const tag =
              typeof prefObj.tag === 'string' && validStageTags.has(prefObj.tag)
                ? (prefObj.tag as PersonalStagePref['tag'])
                : undefined;
            const note = typeof prefObj.note === 'string' && prefObj.note ? prefObj.note : undefined;
            if (tag || note) {
              cleanRival[stgId as StageId] = {
                ...(tag ? { tag } : {}),
                ...(note ? { note } : {}),
              };
            }
          }
          if (Object.keys(cleanRival).length > 0) {
            sanitizedPrefs[rivalId] = cleanRival;
          }
        }
        importStagePrefs(sanitizedPrefs);
      }
      if (
        obj.personalDiChecks &&
        typeof obj.personalDiChecks === 'object' &&
        !Array.isArray(obj.personalDiChecks)
      ) {
        const sanitizedDi: PersonalDiChecksByRival = {};
        for (const [rivalId, rawList] of Object.entries(
          obj.personalDiChecks as Record<string, unknown>
        )) {
          if (!Array.isArray(rawList)) continue;
          const cleanList: PersonalDiCheck[] = [];
          for (const rawItem of rawList) {
            if (!rawItem || typeof rawItem !== 'object' || Array.isArray(rawItem)) continue;
            const item = rawItem as Record<string, unknown>;
            if (typeof item.threat !== 'string' || !item.threat.trim()) continue;
            const sev: DiSeverity =
              typeof item.severity === 'string' && validSeverities.has(item.severity as DiSeverity)
                ? (item.severity as DiSeverity)
                : 'kill_check';
            const l: StickDirection =
              typeof item.l === 'string' && validStickDirs.has(item.l as StickDirection)
                ? (item.l as StickDirection)
                : 'neutral';
            const r: StickDirection =
              typeof item.r === 'string' && validStickDirs.has(item.r as StickDirection)
                ? (item.r as StickDirection)
                : 'neutral';
            const chain = Array.isArray(item.chain)
              ? item.chain.filter((c): c is string => typeof c === 'string' && Boolean(c.trim()))
              : [];
            const sourceUrl =
              typeof item.sourceUrl === 'string' && /^https?:\/\/\S+/i.test(item.sourceUrl.trim())
                ? item.sourceUrl.trim()
                : undefined;
            cleanList.push({
              id:
                typeof item.id === 'string' && item.id.trim()
                  ? item.id
                  : `local-di-${Date.now()}-${cleanList.length}`,
              threat: item.threat.trim(),
              severity: sev,
              chain,
              pct: typeof item.pct === 'string' && item.pct.trim() ? item.pct.trim() : 'All %',
              l,
              r,
              rule:
                typeof item.rule === 'string' && item.rule.trim()
                  ? item.rule.trim()
                  : `Hold DI ${l}.`,
              ...(sourceUrl ? { sourceUrl } : {}),
              createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
            });
          }
          if (cleanList.length > 0) {
            sanitizedDi[rivalId] = cleanList;
          }
        }
        importPersonalDiChecks(sanitizedDi);
      }
      if (Array.isArray(obj.personalCombos)) {
        importPersonalCombos(sanitizePersonalCombos(obj.personalCombos));
      }
      if (obj.controllerSettings && typeof obj.controllerSettings === 'object') {
        importControllerSettings(sanitizeControllerState(obj.controllerSettings));
      }
      return;
    }

    const sanitized: Record<string, string> = {};
    for (const [k, v] of Object.entries(obj)) {
      if (typeof v === 'string') sanitized[k] = v;
    }
    importNotes(sanitized);
  };

  const handleDownloadJson = () => {
    const blob = new Blob(
      [
        JSON.stringify(
          { notes, stagePrefs, personalDiChecks, personalCombos, controllerSettings },
          null,
          2
        ),
      ],
      {
        type: 'application/json',
      }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'clairen_lab_backup.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported notes, stage plans, combos, DI checks & controller settings.');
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
      parseBackupPayload(JSON.parse(backupJsonText));
      showToast('Imported local notes, stage plans, combos, DI checks & controller settings.');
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
        parseBackupPayload(JSON.parse(String(reader.result || '{}')));
        showToast('Loaded JSON backup file.');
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
      showToast('All local notes, stage plans, combos & DI checks cleared.');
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
              className={`min-h-[44px] rounded-xl text-xs sm:text-sm font-bold transition px-2 border ${act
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
            <div className="bg-slate-950/85 border border-slate-800 rounded-xl p-3 flex flex-wrap items-start justify-between gap-2.5">
              <div className="min-w-0">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-cyan-300">
                  Move Chip Display
                </h2>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Choose how move chips render across the app.
                </p>
              </div>
              <div className="flex flex-col items-end gap-1.5 shrink-0">
                <div
                  role="group"
                  aria-label="Move Display Mode"
                  className="inline-flex items-center bg-slate-900 border border-slate-800 rounded-xl p-0.5 h-[40px]"
                >
                  {MOVE_MODE_OPTIONS.map((m) => {
                    const active = moveMode === m.mode;
                    return (
                      <button
                        key={m.mode}
                        type="button"
                        title={m.title}
                        aria-pressed={active}
                        onClick={() => setMoveMode(m.mode)}
                        className={`min-w-[56px] h-[34px] px-2.5 rounded-lg text-xs font-bold transition flex items-center justify-center whitespace-nowrap cursor-pointer ${active
                          ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/50 shadow-sm'
                          : 'text-slate-400 hover:text-slate-200 border border-transparent'
                          }`}
                      >
                        {m.label}
                      </button>
                    );
                  })}
                </div>

                <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-300 hover:text-slate-100 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={showHeaderMoveMode}
                    onChange={(e) => setShowHeaderMoveMode(e.target.checked)}
                    className="w-3.5 h-3.5 accent-cyan-400 rounded shrink-0 cursor-pointer"
                  />
                  <span>show on main page</span>
                </label>
              </div>
            </div>

            <div className="space-y-2.5">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-cyan-300">
                Move Chip Color Key
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div className="bg-slate-950/80 border border-emerald-500/25 rounded-xl p-3 space-y-2.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                    <div className="font-bold text-emerald-300">Green — Attacks</div>
                    <span className="text-[10.5px] font-mono text-slate-500">
                      Bar = Ground · Arc = Air
                    </span>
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

                <div className="bg-slate-950/80 border border-red-500/25 rounded-xl p-3 space-y-2.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                    <div className="font-bold text-red-300">Red — Specials</div>
                    <span className="text-[10.5px] font-mono text-slate-500">Hex</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {['N-Spec', 'F-Spec', 'U-Spec', 'D-Spec', 'NS1', 'NS2'].map((m) => (
                      <MoveChip key={m} code={m} />
                    ))}
                  </div>
                </div>

                <div className="bg-slate-950/80 border border-purple-500/25 rounded-xl p-3 space-y-2.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                    <div className="font-bold text-purple-300">Purple — Grabs &amp; Throws</div>
                    <span className="text-[10.5px] font-mono text-slate-500">
                      Hand = Grab · Dash = Throws
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {['Grab', 'F-Throw', 'B-Throw', 'U-Throw', 'D-Throw', 'Pummel', 'S-Pummel'].map(
                      (m) => (
                        <MoveChip key={m} code={m} />
                      )
                    )}
                  </div>
                </div>

                <div className="bg-slate-950/80 border border-orange-500/25 rounded-xl p-3 space-y-2.5">
                  <div className="flex items-start justify-between gap-1.5 text-[11px] sm:text-xs">
                    <div className="text-left leading-tight">
                      <div className="font-bold text-orange-300 whitespace-nowrap">
                        Orange — Strongs
                      </div>
                      <span className="text-[10.5px] font-mono text-slate-500">Diamond</span>
                    </div>
                    <div className="font-bold text-blue-400 text-center leading-tight whitespace-nowrap">
                      Blue — System
                    </div>
                    <div className="font-bold text-cyan-200 text-right leading-tight whitespace-nowrap">
                      Cyan — Tipper
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      'F-Strong',
                      'U-Strong',
                      'D-Strong',
                      'Shield',
                      'Parry',
                      'Floorhug',
                      'Tech',
                      'WD OoS',
                      'Tipper',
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
                Link Handling Preference
              </h2>
              <label className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-3 cursor-pointer select-none">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-100">
                    Always open links directly in new tab
                  </div>
                  <div className="text-[11px] text-slate-400 leading-relaxed mt-0.5">
                    By default, tapping source badges opens a non-disruptive Sources preview so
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
                        : 'Sources preview enabled for source badges.'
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
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 font-mono text-xs">
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between">
                  <span className="text-slate-400">Search</span>
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300 font-bold">/</kbd>
                </div>
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between">
                  <span className="text-slate-400">Tabs</span>
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300 font-bold">
                    1/2/3
                  </kbd>
                </div>
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between">
                  <span className="text-slate-400">Notes</span>
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300 font-bold">n</kbd>
                </div>
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between">
                  <span className="text-slate-400">Controls</span>
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300 font-bold">c</kbd>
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

        {infoModalTab === 'physics' && <CastPhysicsTable onSelectRival={closeInfoModal} />}

        {infoModalTab === 'backup' && (
          <div className="space-y-4">
            <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-bold text-sm text-slate-100">
                  Local Notes, Stage Plans, Combos, DI &amp; Controller Backup
                </div>
                <div className="text-xs text-slate-400">
                  <span className="font-mono text-cyan-300 tabular-nums">{noteCount}</span> note(s)
                  {' · '}
                  <span className="font-mono text-emerald-300 tabular-nums">{stagePrefCount}</span>{' '}
                  stage plan(s) ·{' '}
                  <span className="font-mono text-sky-300 tabular-nums">{personalComboCount}</span>{' '}
                  local combo(s) ·{' '}
                  <span className="font-mono text-rose-300 tabular-nums">{personalDiCount}</span>{' '}
                  local DI ·{' '}
                  <span className="font-mono text-amber-300 tabular-nums">
                    {controllerDiffCount}
                  </span>{' '}
                  controller change(s).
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
                  className={`min-h-[44px] px-4 rounded-xl text-xs font-bold border transition ${clearConfirmStep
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
