import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  ExternalLink,
  Pencil,
  Plus,
  ShieldAlert,
  Trash2,
  UserCheck,
  Video,
  X,
} from 'lucide-react';
import { useLabStore } from '../store/useLabStore';
import type {
  DiSeverity,
  PersonalDiCheck,
  RivalMatchupDossier,
  StickDirection,
} from '../types/matchup';
import { DualStickVisualizer } from './DualStickVisualizer';
import { ModalDialog } from './ModalDialog';
import { MoveChip, ProseWithMoves } from './MoveChip';
import { SourceBadge } from './SourceBadge';

const SEVERITY_META: Record<DiSeverity, { label: string; cls: string; activeBtnCls: string }> = {
  kill_check: {
    label: 'Kill Check',
    cls: 'bg-rose-500/20 text-rose-200 border-rose-500/50',
    activeBtnCls: 'bg-rose-500/25 text-rose-200 border-rose-400',
  },
  combo_escape: {
    label: 'Combo Escape',
    cls: 'bg-amber-500/20 text-amber-200 border-amber-500/50',
    activeBtnCls: 'bg-amber-500/25 text-amber-200 border-amber-400',
  },
  tech_check: {
    label: 'Tech Check',
    cls: 'bg-cyan-500/20 text-cyan-200 border-cyan-500/50',
    activeBtnCls: 'bg-cyan-500/25 text-cyan-200 border-cyan-400',
  },
};

const STICK_GRID: Array<{ dir: StickDirection; arrow: string; short: string; full: string }> = [
  { dir: 'up-in', arrow: '↖', short: 'Up-In', full: 'Up-In' },
  { dir: 'up', arrow: '↑', short: 'Up', full: 'Up' },
  { dir: 'up-out', arrow: '↗', short: 'Up-Out', full: 'Up-Out' },
  { dir: 'in', arrow: '←', short: 'In', full: 'In (Toward)' },
  { dir: 'neutral', arrow: '●', short: 'Neutral', full: 'Neutral' },
  { dir: 'out', arrow: '→', short: 'Out', full: 'Out (Away)' },
  { dir: 'down-in', arrow: '↙', short: 'Dn-In', full: 'Down-In' },
  { dir: 'down', arrow: '↓', short: 'Down', full: 'Down' },
  { dir: 'down-out', arrow: '↘', short: 'Dn-Out', full: 'Down-Out' },
];

const QUICK_MOVE_GROUPS: Array<{
  id: string;
  label: string;
  dotCls: string;
  labelCls: string;
  moves: string[];
}> = [
  {
    id: 'grb',
    label: 'Grabs & Throws',
    dotCls: 'bg-purple-400',
    labelCls: 'text-purple-300',
    moves: ['Grab', 'U-Throw', 'D-Throw', 'F-Throw', 'B-Throw'],
  },
  {
    id: 'atk',
    label: 'Attacks',
    dotCls: 'bg-emerald-400',
    labelCls: 'text-emerald-300',
    moves: ['Jab', 'F-Tilt', 'U-Tilt', 'D-Tilt', 'D-Atk', 'N-Air', 'F-Air', 'B-Air', 'U-Air', 'D-Air'],
  },
  {
    id: 'str',
    label: 'Strongs',
    dotCls: 'bg-orange-400',
    labelCls: 'text-orange-300',
    moves: ['F-Strong', 'U-Strong', 'D-Strong'],
  },
  {
    id: 'spc',
    label: 'Specials',
    dotCls: 'bg-red-400',
    labelCls: 'text-red-300',
    moves: ['N-Spec', 'F-Spec', 'U-Spec', 'D-Spec'],
  },
];

const PCT_WINDOW_EXAMPLES = ['All %', '0–40%', '40–80%', '80%+'];

function formatDefaultDiRule(l: StickDirection, r: StickDirection): string {
  const lLabel = STICK_GRID.find((s) => s.dir === l)?.full ?? 'Neutral';
  const rLabel =
    r === 'down'
      ? 'Floorhug / ASDI Down'
      : r === 'neutral'
        ? ''
        : `ASDI ${STICK_GRID.find((s) => s.dir === r)?.full ?? r}`;

  if (l === 'neutral' && !rLabel) return 'Keep sticks neutral.';
  if (l === 'neutral') return `Hold ${rLabel}.`;
  if (!rLabel) return `Hold DI ${lLabel}.`;
  return `Hold DI ${lLabel} + ${rLabel}.`;
}

function StickPadPicker({
  label,
  hint,
  accent,
  value,
  onChange,
}: {
  label: string;
  hint: string;
  accent: 'cyan' | 'amber';
  value: StickDirection;
  onChange: (dir: StickDirection) => void;
}) {
  const activeCls =
    accent === 'cyan'
      ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100 shadow-sm'
      : 'bg-amber-500/25 border-amber-400 text-amber-100 shadow-sm';
  const headingCls = accent === 'cyan' ? 'text-cyan-300' : 'text-amber-300';

  return (
    <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-2.5 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className={`font-mono text-[11px] font-bold uppercase tracking-wider ${headingCls}`}>
          {label}
        </span>
        <span className="font-mono text-[10px] text-slate-500">{hint}</span>
      </div>
      <div className="grid grid-cols-3 gap-1" role="group" aria-label={label}>
        {STICK_GRID.map((cell) => {
          const active = value === cell.dir;
          return (
            <button
              key={cell.dir}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(cell.dir)}
              className={`min-h-[40px] rounded-lg border px-1 py-1 flex flex-col items-center justify-center leading-tight transition cursor-pointer ${active
                ? activeCls
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                }`}
            >
              <span className="text-sm leading-none" aria-hidden="true">
                {cell.arrow}
              </span>
              <span className="font-mono text-[9.5px] font-bold mt-0.5">{cell.short}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

const EMPTY_PERSONAL_CHECKS: PersonalDiCheck[] = [];

export function DiChecksTab({ rival }: { rival: RivalMatchupDossier }) {
  const diWindowIdx = useLabStore((s) => s.diWindowIdx);
  const setDiWindowIdx = useLabStore((s) => s.setDiWindowIdx);
  const personalChecks =
    useLabStore((s) => s.personalDiChecks[rival.id]) ?? EMPTY_PERSONAL_CHECKS;
  const addPersonalDiCheck = useLabStore((s) => s.addPersonalDiCheck);
  const updatePersonalDiCheck = useLabStore((s) => s.updatePersonalDiCheck);
  const deletePersonalDiCheck = useLabStore((s) => s.deletePersonalDiCheck);
  const showToast = useLabStore((s) => s.showToast);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [threat, setThreat] = useState('');
  const [severity, setSeverity] = useState<DiSeverity>('kill_check');
  const [chain, setChain] = useState<string[]>([]);
  const [pct, setPct] = useState('');
  const [lDir, setLDir] = useState<StickDirection>('in');
  const [rDir, setRDir] = useState<StickDirection>('neutral');
  const [rule, setRule] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setConfirmDeleteId(null);
    setEditorOpen(false);
    setEditingId(null);
  }, [rival.id]);

  const openAddModal = () => {
    setEditingId(null);
    setThreat('');
    setSeverity('kill_check');
    setChain([]);
    setPct('');
    setLDir('in');
    setRDir('neutral');
    setRule('');
    setSourceUrl('');
    setFormError(null);
    setEditorOpen(true);
  };

  const openEditModal = (item: PersonalDiCheck) => {
    setEditingId(item.id);
    setThreat(item.threat);
    setSeverity(item.severity);
    setChain(item.chain);
    setPct(item.pct || 'All %');
    setLDir(item.l);
    setRDir(item.r);
    setRule(item.rule);
    setSourceUrl(item.sourceUrl || '');
    setFormError(null);
    setEditorOpen(true);
  };

  const handleQuickMoveTap = (code: string) => {
    setChain((prev) => [...prev, code]);
    if (!threat.trim()) {
      setThreat(code);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanThreat = threat.trim();
    if (!cleanThreat) {
      setFormError('Enter the opponent move or setup (e.g., Up-Throw).');
      return;
    }

    const cleanUrl = sourceUrl.trim();
    if (cleanUrl && !/^https?:\/\/\S+/i.test(cleanUrl)) {
      setFormError('Reference link must start with https:// or http:// (or leave blank).');
      return;
    }

    const payload: Omit<PersonalDiCheck, 'id' | 'createdAt'> = {
      threat: cleanThreat,
      severity,
      chain: chain.filter(Boolean),
      pct: pct.trim() || 'All %',
      l: lDir,
      r: rDir,
      rule: rule.trim() || formatDefaultDiRule(lDir, rDir),
      ...(cleanUrl ? { sourceUrl: cleanUrl } : {}),
    };

    if (editingId) {
      updatePersonalDiCheck(rival.id, editingId, payload);
      showToast(`Updated local DI check for ${rival.name}.`);
    } else {
      addPersonalDiCheck(rival.id, payload);
      showToast(`Added local DI check for ${rival.name}.`);
    }
    setEditorOpen(false);
  };

  const handleDelete = (id: string) => {
    if (confirmDeleteId !== id) {
      setConfirmDeleteId(id);
      return;
    }
    deletePersonalDiCheck(rival.id, id);
    setConfirmDeleteId(null);
    showToast('Deleted local DI check.');
  };

  const wikiUrl = rival.links.dragdownCounterplay || rival.links.dragdownCharacter;
  const wikiLabel = rival.links.dragdownCounterplay
    ? `Dragdown · ${rival.name} Counterplay`
    : `Dragdown · ${rival.name}`;

  const hasVerified = rival.diChecks.length > 0;
  const hasPersonal = personalChecks.length > 0;

  return (
    <div className="space-y-5">
      {/* Top Action Bar when Verified or Personal DI checks exist */}
      {(hasVerified || hasPersonal) && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-rose-400 shrink-0" aria-hidden="true" />
            <h2 className="text-sm sm:text-[15px] font-bold tracking-tight text-white">
              DI Checks
            </h2>
            {hasVerified && (
              <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-rose-500/15 text-rose-200 border border-rose-500/35 tabular-nums">
                {rival.diChecks.length} Verified
              </span>
            )}
            {hasPersonal && (
              <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-cyan-500/15 text-cyan-200 border border-cyan-500/35 tabular-nums">
                {personalChecks.length} Local
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={openAddModal}
            className="min-h-[38px] px-3 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/50 text-cyan-200 text-xs font-extrabold inline-flex items-center gap-1.5 transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Add Local DI Check</span>
          </button>
        </div>
      )}

      {/* Verified Community DI Knowledge Checks */}
      {hasVerified && (
        <div className="space-y-4">
          {rival.diChecks.map((card) => {
            const key = `${rival.id}:${card.id}`;
            const activeWinIdx = Math.min(diWindowIdx[key] || 0, card.windows.length - 1);
            const win = card.windows[activeWinIdx];
            const sev = SEVERITY_META[card.severity];

            return (
              <article
                key={card.id}
                className="bg-slate-900 border border-slate-700/75 rounded-2xl overflow-hidden shadow-md shadow-slate-950/45"
              >
                <div className="px-4 py-3 bg-slate-800/40 border-b border-slate-700/55 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-bold text-base text-white">{card.threat}</h3>
                    <span
                      className={`text-[10.5px] font-mono uppercase font-extrabold px-2 py-0.5 rounded-md border ${sev.cls}`}
                    >
                      {sev.label}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {card.chain.map((m, i) => (
                      <React.Fragment key={`${m}-${i}`}>
                        <MoveChip code={m} />
                        {i < card.chain.length - 1 && (
                          <span className="text-slate-500 font-mono text-xs" aria-hidden="true">
                            →
                          </span>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </div>

                <div className="p-4 space-y-3.5">
                  <div className="flex flex-wrap gap-1.5">
                    {card.windows.map((w, wIdx) => {
                      const isAct = wIdx === activeWinIdx;
                      return (
                        <button
                          key={`${w.pct}-${wIdx}`}
                          type="button"
                          onClick={() => setDiWindowIdx(rival.id, card.id, wIdx)}
                          aria-pressed={isAct}
                          className={`min-h-[44px] px-3.5 rounded-xl font-mono text-xs sm:text-sm font-bold border transition ${
                            isAct
                              ? 'bg-rose-500/20 text-rose-200 border-rose-400'
                              : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-100'
                          }`}
                        >
                          {w.pct}
                        </button>
                      );
                    })}
                  </div>

                  <DualStickVisualizer lDir={win.l} rDir={win.r} />

                  <div className="bg-slate-950 border-l-4 border-cyan-400 rounded-r-xl px-3.5 py-2.5 text-sm text-slate-100 leading-relaxed">
                    <ProseWithMoves text={win.rule} />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
                    <span className="text-[11px] font-mono text-slate-400">
                      {card.source.author ? `Credit: ${card.source.author}` : 'Verified Direct Source'}
                    </span>
                    <SourceBadge
                      source={card.source}
                      contextTitle={`${rival.name} · ${card.threat} (${win.pct})`}
                      contextExcerpt={win.rule}
                    />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Personal Local DI Checks */}
      {hasPersonal && (
        <div className="space-y-3.5">
          {hasVerified && (
            <div className="flex items-center gap-2 px-1 pt-1">
              <UserCheck className="w-4 h-4 text-cyan-400 shrink-0" aria-hidden="true" />
              <h3 className="text-sm font-bold tracking-tight text-cyan-200">
                Your Local DI Checks vs {rival.name}
              </h3>
            </div>
          )}

          {personalChecks.map((card) => {
            const sev = SEVERITY_META[card.severity] || SEVERITY_META.kill_check;
            const confirmingDelete = confirmDeleteId === card.id;

            return (
              <article
                key={card.id}
                className="bg-slate-900 border border-cyan-500/40 rounded-2xl overflow-hidden shadow-md shadow-slate-950/45"
              >
                <div className="px-4 py-3 bg-slate-800/40 border-b border-slate-700/55 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <h3 className="font-bold text-base text-white">{card.threat}</h3>
                      <span className="font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded-md bg-cyan-500/15 text-cyan-200 border border-cyan-500/40">
                        Personal · Local
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="font-mono text-[10.5px] font-bold px-2 py-0.5 rounded-md bg-slate-950 text-slate-200 border border-slate-700">
                        {card.pct}
                      </span>
                      <span
                        className={`text-[10.5px] font-mono uppercase font-extrabold px-2 py-0.5 rounded-md border ${sev.cls}`}
                      >
                        {sev.label}
                      </span>
                    </div>
                  </div>

                  {card.chain.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {card.chain.map((m, i) => (
                        <React.Fragment key={`${m}-${i}`}>
                          <MoveChip code={m} />
                          {i < card.chain.length - 1 && (
                            <span className="text-slate-500 font-mono text-xs" aria-hidden="true">
                              →
                            </span>
                          )}
                        </React.Fragment>
                      ))}
                    </div>
                  )}
                </div>

                <div className="p-4 space-y-3.5">
                  <DualStickVisualizer lDir={card.l} rDir={card.r} />

                  <div className="bg-slate-950 border-l-4 border-cyan-400 rounded-r-xl px-3.5 py-2.5 text-sm text-slate-100 leading-relaxed">
                    <ProseWithMoves text={card.rule} />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
                    <div className="flex flex-wrap items-center gap-2">
                      {card.sourceUrl ? (
                        <a
                          href={card.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-mono text-sky-300 hover:text-sky-200 inline-flex items-center gap-1 underline underline-offset-2"
                        >
                          <span>Reference Link</span>
                          <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                        </a>
                      ) : (
                        <span className="text-[11px] font-mono text-slate-400">
                          Saved in this browser
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(card)}
                        className="min-h-[36px] px-2.5 rounded-lg bg-slate-800/90 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold inline-flex items-center gap-1 transition cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(card.id)}
                        className={`min-h-[36px] px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 transition cursor-pointer ${
                          confirmingDelete
                            ? 'bg-rose-600 border-rose-400 text-white'
                            : 'bg-rose-500/10 hover:bg-rose-500/20 border-rose-500/35 text-rose-300'
                        }`}
                      >
                        <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{confirmingDelete ? 'Confirm?' : 'Delete'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Empty-State Card (full when 0 verified + 0 personal; compact footer when personal checks exist) */}
      {!hasVerified && !hasPersonal && (
        <div className="bg-slate-900 border border-slate-700/75 rounded-2xl p-5 sm:p-6 space-y-4 shadow-md shadow-slate-950/45">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="space-y-1 min-w-0">
              <h2 className="text-base font-bold text-white">
                No verified DI checks yet for {rival.name}
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Add your own local DI checks below (saved in your browser &amp; JSON backup) or
                check primary sources.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={openAddModal}
              className="min-h-[42px] px-3.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/50 text-cyan-200 text-xs font-extrabold inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Add Local DI Check</span>
            </button>
            <a
              href={wikiUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[42px] px-3.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-200 text-xs font-bold inline-flex items-center gap-1.5 transition"
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{wikiLabel}</span>
              <ExternalLink className="w-3 h-3 opacity-75 shrink-0" aria-hidden="true" />
            </a>
            <a
              href={rival.links.vods}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[42px] px-3.5 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/40 text-purple-200 text-xs font-bold inline-flex items-center gap-1.5 transition"
            >
              <Video className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Clairen vs {rival.name} VODs</span>
              <ExternalLink className="w-3 h-3 opacity-75 shrink-0" aria-hidden="true" />
            </a>
          </div>
        </div>
      )}

      {!hasVerified && hasPersonal && (
        <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2.5 text-xs">
          <span className="text-slate-400">
            0 verified community DI clips yet for {rival.name}.
          </span>
          <div className="flex flex-wrap gap-2">
            <a
              href={wikiUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[34px] px-2.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/35 text-sky-200 font-bold inline-flex items-center gap-1 transition"
            >
              <span>{wikiLabel}</span>
              <ExternalLink className="w-3 h-3 opacity-75 shrink-0" aria-hidden="true" />
            </a>
            <a
              href={rival.links.vods}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[34px] px-2.5 rounded-lg bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/35 text-purple-200 font-bold inline-flex items-center gap-1 transition"
            >
              <span>VODs</span>
              <ExternalLink className="w-3 h-3 opacity-75 shrink-0" aria-hidden="true" />
            </a>
          </div>
        </div>
      )}

      {/* Add / Edit Personal DI Check Modal */}
      <ModalDialog
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        ariaLabelledBy="personalDiModalTitle"
        className="w-full max-w-xl"
      >
        <form onSubmit={handleSave} className="flex flex-col max-h-[88dvh]">
          <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <h1 id="personalDiModalTitle" className="font-bold text-base text-slate-100 truncate">
                {editingId ? `Edit Local DI Check · ${rival.name}` : `Add Local DI Check · ${rival.name}`}
              </h1>
              <span className="font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-200 border border-cyan-500/40 shrink-0">
                Local
              </span>
            </div>
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              aria-label="Close DI check editor"
              className="min-w-[40px] min-h-[40px] rounded-xl bg-slate-800/80 hover:bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center transition"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          <div className="p-4 space-y-4 overflow-y-auto thin-scroll">
            {formError && (
              <div
                role="alert"
                className="rounded-xl bg-rose-950/60 border border-rose-500/50 px-3 py-2 text-xs text-rose-200 font-semibold"
              >
                {formError}
              </div>
            )}

            {/* Setup / Threat Name */}
            <div className="space-y-1.5">
              <label
                htmlFor="personalDiThreat"
                className="block font-mono text-[11px] font-bold uppercase tracking-wider text-slate-300"
              >
                Opponent Move / Setup *
              </label>
              <input
                id="personalDiThreat"
                type="text"
                value={threat}
                onChange={(e) => {
                  setThreat(e.target.value);
                  if (formError) setFormError(null);
                }}
                placeholder={`e.g. ${rival.name} Up-Throw, F-Air -> U-Strong`}
                className="w-full min-h-[42px] px-3 rounded-xl bg-slate-950 border border-slate-800 focus:border-cyan-500/70 focus:outline-none text-sm text-slate-100 placeholder:text-slate-500"
              />
            </div>

            {/* Optional Quick Move Chain Builder */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Move Chips (Optional)
                </span>
                {chain.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setChain([])}
                    className="font-mono text-[10.5px] text-rose-300 hover:text-rose-200 cursor-pointer"
                  >
                    Clear chips
                  </button>
                )}
              </div>

              {chain.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 p-2 rounded-xl bg-slate-950/90 border border-slate-800">
                  {chain.map((code, idx) => (
                    <React.Fragment key={`${code}-${idx}`}>
                      <span className="inline-flex items-center gap-0.5">
                        <MoveChip
                          code={code}
                          onSelect={() => setChain((prev) => prev.filter((_, i) => i !== idx))}
                        />
                        <button
                          type="button"
                          onClick={() => setChain((prev) => prev.filter((_, i) => i !== idx))}
                          aria-label={`Remove ${code} from chain`}
                          title="Remove chip"
                          className="w-5 h-5 rounded text-[11px] font-mono text-slate-500 hover:text-rose-300 hover:bg-rose-500/15 flex items-center justify-center transition cursor-pointer"
                        >
                          ×
                        </button>
                      </span>
                      {idx < chain.length - 1 && (
                        <span className="text-slate-500 font-mono text-xs" aria-hidden="true">
                          →
                        </span>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              )}

              <div className="rounded-xl bg-slate-950/80 border border-slate-800/90 p-2.5 space-y-2">
                {QUICK_MOVE_GROUPS.map((group) => (
                  <div key={group.id} className="space-y-1">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${group.dotCls}`}
                        aria-hidden="true"
                      />
                      <span
                        className={`font-mono text-[9.5px] font-bold uppercase tracking-wider ${group.labelCls}`}
                      >
                        {group.label}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {group.moves.map((code) => (
                        <MoveChip
                          key={code}
                          code={code}
                          onSelect={() => handleQuickMoveTap(code)}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Severity & % Window */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-7 space-y-1.5">
                <span className="block font-mono text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Check Type
                </span>
                <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Check Type">
                  {(['kill_check', 'combo_escape', 'tech_check'] as DiSeverity[]).map((sevKey) => {
                    const active = severity === sevKey;
                    const meta = SEVERITY_META[sevKey];
                    return (
                      <button
                        key={sevKey}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setSeverity(sevKey)}
                        className={`min-h-[40px] px-2 rounded-xl text-xs font-bold border transition cursor-pointer ${active
                          ? meta.activeBtnCls
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                          }`}
                      >
                        {meta.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="sm:col-span-5 space-y-1.5">
                <label
                  htmlFor="personalDiPct"
                  className="block font-mono text-[11px] font-bold uppercase tracking-wider text-slate-400"
                >
                  % Window
                </label>
                <input
                  id="personalDiPct"
                  type="text"
                  value={pct}
                  onChange={(e) => setPct(e.target.value)}
                  placeholder="e.g. All %, 0–40%, 60–90%, 80%+"
                  aria-describedby="personalDiPctHint"
                  className="w-full min-h-[40px] px-3 rounded-xl bg-slate-950 border border-slate-800 focus:border-cyan-500/70 focus:outline-none font-mono text-base sm:text-xs text-slate-100 placeholder:text-slate-500"
                />
                <div
                  id="personalDiPctHint"
                  className="flex flex-wrap items-center gap-1 pt-0.5"
                >
                  <span className="font-mono text-[10px] text-slate-500 mr-0.5">Examples:</span>
                  {PCT_WINDOW_EXAMPLES.map((example) => {
                    const active = pct.trim() === example;
                    return (
                      <button
                        key={example}
                        type="button"
                        onClick={() => setPct(example)}
                        className={`px-1.5 py-0.5 rounded-md border font-mono text-[10px] font-bold transition cursor-pointer ${active
                          ? 'bg-cyan-500/20 border-cyan-400/70 text-cyan-200'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-600'
                          }`}
                      >
                        {example}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Interactive L-Stick & R-Stick Directional Pickers */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <StickPadPicker
                label="L · Trajectory DI"
                hint="Opp ← · → Away"
                accent="cyan"
                value={lDir}
                onChange={setLDir}
              />
              <StickPadPicker
                label="R · ASDI / Floorhug"
                hint="Optional C-Stick"
                accent="amber"
                value={rDir}
                onChange={setRDir}
              />
            </div>

            {/* Live DualStickVisualizer Preview */}
            <DualStickVisualizer lDir={lDir} rDir={rDir} />

            {/* Optional Note / Rule */}
            <div className="space-y-1.5">
              <label
                htmlFor="personalDiRule"
                className="block font-mono text-[11px] font-bold uppercase tracking-wider text-slate-400"
              >
                Short Rule / Note (Optional)
              </label>
              <textarea
                id="personalDiRule"
                rows={2}
                value={rule}
                onChange={(e) => setRule(e.target.value)}
                placeholder={`Leave blank to auto-fill: "${formatDefaultDiRule(lDir, rDir)}"`}
                className="w-full rounded-xl bg-slate-950 border border-slate-800 focus:border-cyan-500/70 focus:outline-none p-2.5 text-sm sm:text-xs text-slate-100 placeholder:text-slate-500 leading-relaxed"
              />
            </div>

            {/* Optional Reference Link */}
            <div className="space-y-1.5">
              <label
                htmlFor="personalDiSourceUrl"
                className="block font-mono text-[11px] font-bold uppercase tracking-wider text-slate-400"
              >
                Reference Link / Clip URL (Optional)
              </label>
              <input
                id="personalDiSourceUrl"
                type="url"
                value={sourceUrl}
                onChange={(e) => {
                  setSourceUrl(e.target.value);
                  if (formError) setFormError(null);
                }}
                placeholder="https://..."
                className="w-full min-h-[40px] px-3 rounded-xl bg-slate-950 border border-slate-800 focus:border-cyan-500/70 focus:outline-none font-mono text-xs text-slate-100 placeholder:text-slate-500"
              />
            </div>
          </div>

          <div className="px-4 py-3 border-t border-slate-800 flex items-center justify-end gap-2 shrink-0 bg-slate-950/60">
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              className="min-h-[42px] px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[42px] px-4 rounded-xl bg-cyan-500/25 hover:bg-cyan-500/35 border border-cyan-400 text-cyan-100 text-xs font-extrabold transition cursor-pointer"
            >
              {editingId ? 'Save Changes' : 'Save Local DI Check'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
