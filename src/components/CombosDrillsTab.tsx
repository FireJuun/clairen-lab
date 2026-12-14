import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Dumbbell,
  ExternalLink,
  Flame,
  Pencil,
  Plus,
  Swords,
  Target,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import { summarizeTargetRivals } from '../lib/castCategories';
import { UNIVERSAL_DRILLS } from '../lib/drillsLoader';
import { countThrowEntries } from '../lib/rosterUtils';
import { useLabStore } from '../store/useLabStore';
import type {
  PersonalCombo,
  RivalMatchupDossier,
  ThrowDiKey,
  ThrowKey,
} from '../types/matchup';
import { ComboEditorSheet } from './ComboEditorSheet';
import {
  DualStickVisualizer,
  formatCompactDiBadge,
  MiniOctagonalStickSvg,
} from './DualStickVisualizer';
import { MoveChip, ProseWithMoves } from './MoveChip';
import { SourceBadge } from './SourceBadge';

const THROW_OPTIONS: Array<{ key: ThrowKey; label: string }> = [
  { key: 'uthrow', label: 'U-Throw' },
  { key: 'bthrow', label: 'B-Throw' },
  { key: 'fthrow', label: 'F-Throw' },
  { key: 'spummel', label: 'S-Pummel' },
];

const DI_OPTIONS: Array<{ key: ThrowDiKey; label: string; stickDir: 'neutral' | 'in' | 'out' }> = [
  { key: 'noDi', label: 'No DI', stickDir: 'neutral' },
  { key: 'in', label: 'DI In', stickDir: 'in' },
  { key: 'out', label: 'DI Out', stickDir: 'out' },
];

function difficultyBadgeClass(difficulty: string): string {
  const lower = difficulty.toLowerCase();
  if (lower.includes('adv')) {
    return 'bg-purple-500/15 text-purple-300 border-purple-500/40';
  }
  return 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40';
}

export function PersonalComboCard({
  card,
  rival,
  rosterMap,
  confirmingDelete,
  onEdit,
  onDelete,
}: {
  card: PersonalCombo;
  rival: RivalMatchupDossier;
  rosterMap: Record<string, RivalMatchupDossier>;
  confirmingDelete: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const diBadge = formatCompactDiBadge(card.l, card.r);
  const castSummary = summarizeTargetRivals(card.targetRivals, rosterMap);
  const showCastRow =
    castSummary.rivals.length > 1 ||
    (castSummary.rivals.length === 1 && castSummary.rivals[0].id !== rival.id);

  return (
    <article className="bg-slate-900 border border-cyan-500/45 rounded-2xl overflow-hidden shadow-md shadow-slate-950/45">
      <div className="px-4 py-3 bg-cyan-950/30 border-b border-cyan-500/25 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <h3 className="font-bold text-base text-white">{card.title}</h3>
            <span className="font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded-md bg-cyan-500/15 text-cyan-200 border border-cyan-500/40">
              Personal · Local
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {card.isTrueCombo && (
              <span className="inline-flex items-center gap-1 font-mono text-[10.5px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-200 border border-emerald-500/45">
                <Check className="w-3 h-3" aria-hidden="true" />
                <span>True Combo</span>
              </span>
            )}
            {card.isKillConfirm && (
              <span className="inline-flex items-center gap-1 font-mono text-[10.5px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-orange-500/20 text-orange-200 border border-orange-500/45">
                <Flame className="w-3 h-3" aria-hidden="true" />
                <span>Kill Confirm</span>
              </span>
            )}
            {card.pct && (
              <span className="font-mono text-[10.5px] font-bold px-2 py-0.5 rounded-md bg-slate-950 text-amber-300 border border-slate-700 tabular-nums">
                {card.pct}
              </span>
            )}
            {diBadge && (
              <span className="font-mono text-[10.5px] font-bold px-2 py-0.5 rounded-md bg-slate-950 text-cyan-200 border border-cyan-500/35">
                {diBadge}
              </span>
            )}
          </div>
        </div>

        {card.seq.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {card.seq.map((m, i) => (
              <React.Fragment key={`${m}-${i}`}>
                <MoveChip code={m} />
                {i < card.seq.length - 1 && (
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
        {(card.l || card.r) && (
          <DualStickVisualizer lDir={card.l} rDir={card.r} mode="opponent" />
        )}

        {showCastRow && (
          <div className="flex flex-wrap items-center gap-1.5 bg-slate-950/75 border border-slate-800 rounded-xl px-3 py-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-bold text-slate-300 mr-1">
              <Users className="w-3.5 h-3.5 text-cyan-400 shrink-0" aria-hidden="true" />
              <span>Applies to:</span>
              <span className="text-cyan-200">{castSummary.label}</span>
            </span>
            {!castSummary.isAllCast && (
              <div className="flex flex-wrap items-center gap-1">
                {castSummary.rivals.map((member) => {
                  const isCurrent = member.id === rival.id;
                  return (
                    <span
                      key={member.id}
                      title={member.name}
                      className={`font-mono text-[10px] font-bold px-1.5 py-0.5 rounded border ${
                        isCurrent
                          ? 'bg-cyan-500/20 border-cyan-400/70 text-cyan-100'
                          : 'bg-slate-900 border-slate-800 text-slate-400'
                      }`}
                    >
                      {member.code}
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {card.notes && (
          <div className="bg-slate-950 border-l-4 border-cyan-400 rounded-r-xl px-3.5 py-2.5 text-sm text-slate-100 leading-relaxed">
            <ProseWithMoves text={card.notes} />
          </div>
        )}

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
              <span className="text-[11px] font-mono text-slate-400">Saved in this browser</span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onEdit}
              className="min-h-[36px] px-2.5 rounded-lg bg-slate-800/90 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold inline-flex items-center gap-1 transition cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={onDelete}
              className={`min-h-[36px] px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 transition cursor-pointer ${
                confirmingDelete
                  ? 'bg-rose-600 border-rose-400 text-white'
                  : 'bg-rose-500/10 hover:bg-rose-500/20 border-rose-500/35 text-rose-300'
              }`}
            >
              <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                {confirmingDelete
                  ? card.targetRivals.length > 1
                    ? `Confirm (all ${card.targetRivals.length})?`
                    : 'Confirm?'
                  : 'Delete'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

export function CombosDrillsTab({ rival }: { rival: RivalMatchupDossier }) {
  const rosterMap = useLabStore((s) => s.rosterMap);
  const throwKey = useLabStore((s) => s.throwKey);
  const throwDi = useLabStore((s) => s.throwDi);
  const setThrowKey = useLabStore((s) => s.setThrowKey);
  const setThrowDi = useLabStore((s) => s.setThrowDi);
  const openInfoModal = useLabStore((s) => s.openInfoModal);
  const personalCombos = useLabStore((s) => s.personalCombos);
  const deletePersonalCombo = useLabStore((s) => s.deletePersonalCombo);
  const showToast = useLabStore((s) => s.showToast);

  const [killOnly, setKillOnly] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingCombo, setEditingCombo] = useState<PersonalCombo | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setConfirmDeleteId(null);
    setEditorOpen(false);
    setEditingCombo(null);
    setKillOnly(false);
  }, [rival.id]);

  const rivalPersonalCombos = useMemo(
    () => personalCombos.filter((c) => c.targetRivals.includes(rival.id)),
    [personalCombos, rival.id]
  );

  const totalThrowCount = useMemo(() => countThrowEntries(rival.throws), [rival.throws]);

  const totalComboCount = rival.combos.length + rivalPersonalCombos.length;

  const killConfirmCount = useMemo(
    () =>
      rival.combos.filter((c) => c.isKillConfirm).length +
      rivalPersonalCombos.filter((c) => c.isKillConfirm).length,
    [rival.combos, rivalPersonalCombos]
  );

  const visibleVerifiedCombos = useMemo(
    () => (killOnly ? rival.combos.filter((c) => c.isKillConfirm) : rival.combos),
    [rival.combos, killOnly]
  );

  const visiblePersonalCombos = useMemo(
    () =>
      killOnly
        ? rivalPersonalCombos.filter((c) => c.isKillConfirm)
        : rivalPersonalCombos,
    [rivalPersonalCombos, killOnly]
  );

  const hasVerified = rival.combos.length > 0;
  const hasPersonal = rivalPersonalCombos.length > 0;

  const openAddSheet = () => {
    setEditingCombo(null);
    setEditorOpen(true);
  };

  const openEditSheet = (combo: PersonalCombo) => {
    setEditingCombo(combo);
    setEditorOpen(true);
  };

  const handleDeleteCombo = (combo: PersonalCombo) => {
    if (confirmDeleteId !== combo.id) {
      setConfirmDeleteId(combo.id);
      return;
    }
    deletePersonalCombo(combo.id);
    setConfirmDeleteId(null);
    showToast('Deleted local combo.');
  };

  const rawThrowEntries = rival.throws?.[throwKey]?.[throwDi] || [];
  const validThrowEntries = rawThrowEntries.filter((e) => e && e.move && e.pct);

  const activeThrowLabel = THROW_OPTIONS.find((t) => t.key === throwKey)?.label ?? throwKey;
  const activeDiLabel = DI_OPTIONS.find((d) => d.key === throwDi)?.label ?? throwDi;

  const getThrowCount = (tk: ThrowKey) => {
    const map = rival.throws?.[tk];
    if (!map) return 0;
    return (map.noDi?.length ?? 0) + (map.in?.length ?? 0) + (map.out?.length ?? 0);
  };

  const getDiCount = (dk: ThrowDiKey) => rival.throws?.[throwKey]?.[dk]?.length ?? 0;

  return (
    <div className="space-y-5">
      {/* 1. Character-Specific Clipped Combos, Kill Confirms & Local Custom Combos */}
      <section className="space-y-4">
        {(hasVerified || hasPersonal) && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-cyan-400 shrink-0" aria-hidden="true" />
              <h2 className="text-sm sm:text-[15px] font-bold tracking-tight text-white">
                Combo Routes &amp; Kill Confirms
              </h2>
              {hasVerified && (
                <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-cyan-500/15 text-cyan-200 border border-cyan-500/35 tabular-nums">
                  {rival.combos.length} Verified
                </span>
              )}
              {hasPersonal && (
                <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-sky-500/15 text-sky-200 border border-sky-500/35 tabular-nums">
                  {rivalPersonalCombos.length} Local
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {killConfirmCount > 0 && killConfirmCount < totalComboCount && (
                <div className="inline-flex items-center bg-slate-900 border border-slate-800 rounded-xl p-0.5">
                  <button
                    type="button"
                    onClick={() => setKillOnly(false)}
                    aria-pressed={!killOnly}
                    className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                      !killOnly
                        ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/45'
                        : 'text-slate-400 hover:text-slate-200 border border-transparent'
                    }`}
                  >
                    All ({totalComboCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setKillOnly(true)}
                    aria-pressed={killOnly}
                    className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold transition flex items-center gap-1 cursor-pointer ${
                      killOnly
                        ? 'bg-orange-500/20 text-orange-200 border border-orange-500/45'
                        : 'text-slate-400 hover:text-slate-200 border border-transparent'
                    }`}
                  >
                    <Flame className="w-3 h-3" aria-hidden="true" />
                    <span>Kill Confirms ({killConfirmCount})</span>
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={openAddSheet}
                className="min-h-[38px] px-3 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/50 text-cyan-200 text-xs font-extrabold inline-flex items-center gap-1.5 transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Add Local Combo</span>
              </button>
            </div>
          </div>
        )}

        {/* Verified Community Combo Clips */}
        {visibleVerifiedCombos.length > 0 && (
          <div className="space-y-3">
            {visibleVerifiedCombos.map((rt) => (
              <article
                key={rt.id}
                className="bg-slate-900 border border-cyan-500/40 rounded-2xl overflow-hidden shadow-md shadow-slate-950/45"
              >
                <div className="px-4 py-3 bg-cyan-950/30 border-b border-cyan-500/25 flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="font-bold text-sm sm:text-[15px] text-white">{rt.title}</h3>
                      {rt.isKillConfirm && (
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-orange-500/20 text-orange-200 border border-orange-500/45">
                          <Flame className="w-3 h-3" aria-hidden="true" />
                          Kill Confirm
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {rt.difficulty && (
                        <span
                          className={`font-mono text-[10.5px] font-bold px-2 py-0.5 rounded-md border ${difficultyBadgeClass(
                            rt.difficulty
                          )}`}
                        >
                          {rt.difficulty}
                        </span>
                      )}
                      {rt.startPct && (
                        <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-950 border border-slate-800 text-amber-300 tabular-nums">
                          {rt.startPct}
                        </span>
                      )}
                      {rt.di && (
                        <span className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-slate-950 border border-slate-800 text-slate-200">
                          DI {rt.di}
                        </span>
                      )}
                    </div>
                  </div>

                  <SourceBadge
                    source={rt.source}
                    contextTitle={`${rival.name} · ${rt.title}`}
                    contextExcerpt={rt.notes}
                  />
                </div>

                <div className="p-4 space-y-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {rt.seq.map((m, idx) => (
                      <React.Fragment key={`${m}-${idx}`}>
                        <MoveChip code={m} />
                        {idx < rt.seq.length - 1 && (
                          <span className="text-slate-500 font-mono text-xs px-0.5" aria-hidden="true">
                            →
                          </span>
                        )}
                      </React.Fragment>
                    ))}
                  </div>

                  {rt.notes && (
                    <div className="text-[13px] text-slate-200 leading-relaxed bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5">
                      <ProseWithMoves text={rt.notes} />
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Personal Local Combos */}
        {visiblePersonalCombos.length > 0 && (
          <div className="space-y-3.5">
            {hasVerified && (
              <div className="flex items-center gap-2 px-1 pt-1">
                <UserCheck className="w-4 h-4 text-cyan-400 shrink-0" aria-hidden="true" />
                <h3 className="text-sm font-bold tracking-tight text-cyan-200">
                  Your Local Combos vs {rival.name}
                </h3>
              </div>
            )}

            {visiblePersonalCombos.map((card) => (
              <PersonalComboCard
                key={card.id}
                card={card}
                rival={rival}
                rosterMap={rosterMap}
                confirmingDelete={confirmDeleteId === card.id}
                onEdit={() => openEditSheet(card)}
                onDelete={() => handleDeleteCombo(card)}
              />
            ))}
          </div>
        )}

        {/* Empty-State Card (mirrors DI Check empty-state layout) */}
        {!hasVerified && !hasPersonal && (
          <div className="bg-slate-900 border border-cyan-500/45 rounded-2xl p-5 sm:p-6 space-y-4 shadow-md shadow-slate-950/45">
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 flex items-center justify-center shrink-0">
                <Swords className="w-5 h-5" aria-hidden="true" />
              </span>
              <div className="space-y-1 min-w-0">
                <h2 className="text-base font-bold text-white">
                  {rival.name} - No combos yet
                </h2>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Add your own here, saves locally
                </p>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={openAddSheet}
                className="min-h-[42px] px-3.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/50 text-cyan-200 text-xs font-extrabold inline-flex items-center gap-1.5 transition cursor-pointer"
              >
                <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Add Combo</span>
              </button>
            </div>
          </div>
        )}
      </section>

      {/* 2. Confirmed Throw Routes Lookup (Throw Sheet) */}
      <section className="bg-slate-900 border border-cyan-500/45 rounded-2xl overflow-hidden shadow-md shadow-slate-950/45">
        <div className="px-4 py-3 bg-cyan-950/30 border-b border-cyan-500/25 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Target className="w-4 h-4 text-cyan-300 shrink-0" aria-hidden="true" />
            <h2 className="text-sm sm:text-[15px] font-bold tracking-tight text-cyan-50">
              Throw Route Lookup
            </h2>
            {totalThrowCount > 0 && (
              <span className="font-mono text-[10.5px] font-bold px-2 py-0.5 rounded-md bg-cyan-500/15 text-cyan-200 border border-cyan-500/35 tabular-nums">
                {totalThrowCount} windows
              </span>
            )}
          </div>
          {rival.throws.source ? (
            <SourceBadge
              source={rival.throws.source}
              contextTitle={`${rival.name} · Throw Routes (${activeThrowLabel}, ${activeDiLabel})`}
              compact
            />
          ) : (
            <a
              href={rival.links.throwRoutesSheet}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-500/15 text-emerald-200 border border-emerald-500/40 hover:bg-emerald-500/25 transition"
            >
              <span>Throw Sheet</span>
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
          )}
        </div>

        <div className="p-4 space-y-3.5">

        {totalThrowCount === 0 ? (
          <div className="bg-slate-950/70 border border-slate-800/90 rounded-xl p-3.5 text-xs text-slate-400 leading-relaxed">
            No confirmed entries for {rival.name} in the Throw Sheet yet.
            Estimated/TBD placeholder rows have been stripped.
          </div>
        ) : (
          <>
            <div className="space-y-1.5">
              <div className="text-[11px] font-mono uppercase text-purple-300 font-bold">Throw</div>
              <div className="flex flex-wrap gap-1.5">
                {THROW_OPTIONS.map((o) => {
                  const active = throwKey === o.key;
                  const count = getThrowCount(o.key);
                  return (
                    <button
                      key={o.key}
                      type="button"
                      onClick={() => setThrowKey(o.key)}
                      aria-pressed={active}
                      className={`min-h-[44px] px-3 rounded-xl text-xs sm:text-sm font-bold border transition inline-flex items-center gap-1.5 ${
                        active
                          ? 'bg-purple-500/25 text-purple-200 border-purple-400'
                          : count > 0
                            ? 'bg-slate-950 text-slate-300 border-slate-800 hover:text-slate-100'
                            : 'bg-slate-950/50 text-slate-500 border-slate-800/70 hover:text-slate-300'
                      }`}
                    >
                      <span>{o.label}</span>
                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-900/90 text-slate-300 tabular-nums">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-mono uppercase text-cyan-300 font-bold">
                Opponent DI
              </div>
              <div className="flex flex-wrap gap-1.5">
                {DI_OPTIONS.map((o) => {
                  const active = throwDi === o.key;
                  const count = getDiCount(o.key);
                  return (
                    <button
                      key={o.key}
                      type="button"
                      onClick={() => setThrowDi(o.key)}
                      aria-pressed={active}
                      className={`min-h-[44px] px-3 rounded-xl text-xs sm:text-sm font-bold border transition inline-flex items-center gap-1.5 ${
                        active
                          ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400'
                          : count > 0
                            ? 'bg-slate-950 text-slate-300 border-slate-800 hover:text-slate-100'
                            : 'bg-slate-950/50 text-slate-500 border-slate-800/70 hover:text-slate-300'
                      }`}
                    >
                      <MiniOctagonalStickSvg dirKey={o.stickDir} accent="cyan" />
                      <span>{o.label}</span>
                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-900/90 text-slate-300 tabular-nums">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {validThrowEntries.length ? (
              <div
                tabIndex={0}
                role="region"
                aria-label={`${rival.name} ${activeThrowLabel} (${activeDiLabel}) Follow-ups`}
                className="lab-table-wrap thin-scroll pt-1"
              >
                <table className="lab-table text-left">
                  <caption className="sr-only">
                    Confirmed Clairen follow-ups for {activeThrowLabel} on {activeDiLabel} against{' '}
                    {rival.name} (Throw Sheet)
                  </caption>
                  <thead>
                    <tr className="bg-slate-950/95 text-[11px] font-mono uppercase tracking-wider">
                      <th
                        scope="col"
                        className="py-2 px-3 font-extrabold text-purple-300 border-b border-slate-800 w-[1%] whitespace-nowrap rounded-tl-xl"
                      >
                        Follow-Up
                      </th>
                      <th
                        scope="col"
                        className="py-2 px-3 font-extrabold text-cyan-300 border-b border-slate-800 w-[1%] whitespace-nowrap"
                      >
                        % Window
                      </th>
                      <th
                        scope="col"
                        className="py-2 px-3 font-extrabold text-slate-300 border-b border-slate-800 rounded-tr-xl"
                      >
                        Sheet Note
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {validThrowEntries.map((item, idx) => {
                      const isLast = idx === validThrowEntries.length - 1;
                      const rowBorderCls = isLast ? '' : 'border-b border-slate-800/80';
                      return (
                        <tr
                          key={`${item.move}-${item.pct}-${idx}`}
                          className="throw-row bg-slate-950/70 hover:bg-slate-950/95 transition-colors"
                        >
                          <th
                            scope="row"
                            className={`align-middle py-2.5 px-3 font-normal ${rowBorderCls}`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <MoveChip code={item.move} />
                              <span className="throw-mobile-label font-mono text-xs font-extrabold px-2 py-0.5 rounded-md bg-cyan-500/15 text-cyan-300 border border-cyan-500/40 tabular-nums">
                                {item.pct}
                              </span>
                            </div>
                          </th>
                          <td
                            className={`throw-cell-pct align-middle py-2.5 px-3 whitespace-nowrap ${rowBorderCls}`}
                          >
                            <span className="font-mono text-xs font-extrabold px-2 py-0.5 rounded-md bg-cyan-500/15 text-cyan-300 border border-cyan-500/40 tabular-nums">
                              {item.pct}
                            </span>
                          </td>
                          <td
                            className={`align-middle py-2.5 px-3 text-xs text-slate-300 leading-relaxed ${rowBorderCls}`}
                          >
                            {item.note ? (
                              <ProseWithMoves text={item.note} />
                            ) : (
                              <span className="text-slate-500">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3.5 text-xs text-slate-400">
                No confirmed entries in the Throw Sheet for {activeThrowLabel} on{' '}
                {activeDiLabel}. Pick a branch with a non-zero count badge above.
              </div>
            )}
          </>
        )}
        </div>
      </section>

      {/* 3. Verified Practice Drills & Universal Warmup Lab */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-cyan-400 shrink-0" aria-hidden="true" />
            <h2 className="text-sm sm:text-[15px] font-bold tracking-tight text-cyan-50">
              Practice Drills
            </h2>
            <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-cyan-500/15 text-cyan-200 border border-cyan-500/35 tabular-nums">
              {rival.drills.length}
            </span>
          </div>
          <button
            type="button"
            onClick={() => openInfoModal('warmup')}
            className="min-h-[36px] px-3 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-200 font-bold text-xs inline-flex items-center gap-1.5 transition cursor-pointer"
          >
            <Dumbbell className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              Open Clipped Warmup Lab (
              {UNIVERSAL_DRILLS.movementWarmup.length + UNIVERSAL_DRILLS.universalCombos.length})
            </span>
          </button>
        </div>

        {rival.drills.length > 0 ? (
          <div className="space-y-3">
            {rival.drills.map((drill) => (
              <article
                key={drill.id}
                className="bg-slate-900 border border-cyan-500/40 rounded-2xl overflow-hidden shadow-md shadow-slate-950/45"
              >
                <div className="px-4 py-3 bg-cyan-950/30 border-b border-cyan-500/25 flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <h3 className="font-bold text-sm sm:text-[15px] text-white leading-snug">
                      {drill.name}
                    </h3>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`font-mono text-[10.5px] font-bold px-2 py-0.5 rounded-md border ${difficultyBadgeClass(
                          drill.difficulty
                        )}`}
                      >
                        {drill.difficulty}
                      </span>
                      {drill.estTimeMin !== undefined && (
                        <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-950 border border-slate-800 text-slate-200 tabular-nums">
                          {drill.estTimeMin} min
                        </span>
                      )}
                      <span className="font-mono text-[10.5px] px-2 py-0.5 rounded-md bg-slate-950 border border-slate-800 text-slate-300">
                        {drill.type}
                      </span>
                    </div>
                  </div>

                  <SourceBadge
                    source={drill.source}
                    contextTitle={`${rival.name} · ${drill.name}`}
                    contextExcerpt={drill.goal || drill.notes}
                  />
                </div>

                <div className="p-4 space-y-3">
                  {(drill.setup || drill.goal) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[13px]">
                      {drill.setup && (
                        <div className="bg-slate-950 border border-slate-800 rounded-xl p-3">
                          <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                            Setup
                          </div>
                          <div className="text-slate-200 leading-relaxed">
                            <ProseWithMoves text={drill.setup} />
                          </div>
                        </div>
                      )}
                      {drill.goal && (
                        <div className="bg-slate-950 border border-cyan-500/30 rounded-xl p-3">
                          <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-cyan-300 mb-1">
                            Goal
                          </div>
                          <div className="text-slate-100 leading-relaxed">
                            <ProseWithMoves text={drill.goal} />
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {drill.notes && (
                    <div className="text-[13px] text-slate-300 leading-relaxed pt-1 border-t border-slate-800/80">
                      <ProseWithMoves text={drill.notes} />
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="bg-slate-900 border border-cyan-500/40 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-md shadow-slate-950/45">
            <div className="text-[13px] text-slate-300 leading-relaxed">
              No character-specific clipped drills recorded for {rival.name} yet. Universal
              Medal.tv &amp; YouTube warmup drills are always available in the Warmup Lab.
            </div>
            <a
              href={rival.links.dragdownClairenStrategy}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[38px] px-3 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-200 text-xs font-bold inline-flex items-center gap-1.5 transition shrink-0"
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Dragdown Clairen Strategy</span>
            </a>
          </div>
        )}
      </section>
      {/* Add / Edit Personal Local Combo Bottom Sheet */}
      <ComboEditorSheet
        open={editorOpen}
        rival={rival}
        editingCombo={editingCombo}
        onClose={() => setEditorOpen(false)}
      />
    </div>
  );
}
