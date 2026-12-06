import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Ban,
  Check,
  Minus,
  ShieldAlert,
  StickyNote,
  ThumbsDown,
  ThumbsUp,
  X,
} from 'lucide-react';
import { DRAGDOWN_STAGES_URL, STAGES_META } from '../data/stages';
import { useLabStore } from '../store/useLabStore';
import type {
  PersonalStagePref,
  PersonalStageTag,
  RivalMatchupDossier,
  StageBanNote,
  StageMeta,
} from '../types/matchup';
import { ProseWithMoves } from './MoveChip';
import { SourceBadge } from './SourceBadge';

type NonNullStageTag = Exclude<PersonalStageTag, null>;

const STAGE_TAG_STYLES: Record<
  NonNullStageTag,
  {
    label: string;
    upper: string;
    overlayCls: string;
    cardCls: string;
    headerBadgeCls: string;
    summaryPillCls: string;
    activeBtnCls: string;
    hoverBtnCls: string;
  }
> = {
  pick: {
    label: 'Pick',
    upper: 'PICK',
    overlayCls: 'bg-emerald-600/95 text-white',
    cardCls: 'bg-emerald-950/25 border-emerald-500/50 hover:border-emerald-400/80',
    headerBadgeCls: 'bg-emerald-600 text-white',
    summaryPillCls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
    activeBtnCls: 'bg-emerald-500/25 text-emerald-200 border-emerald-400 shadow-sm',
    hoverBtnCls: 'hover:text-emerald-200 hover:border-emerald-500/40',
  },
  prefer: {
    label: 'Prefer',
    upper: 'PREFER',
    overlayCls: 'bg-sky-600/95 text-white',
    cardCls: 'bg-sky-950/25 border-sky-500/45 hover:border-sky-400/75',
    headerBadgeCls: 'bg-sky-600 text-white',
    summaryPillCls: 'bg-sky-500/15 text-sky-300 border-sky-500/35',
    activeBtnCls: 'bg-sky-500/25 text-sky-200 border-sky-400 shadow-sm',
    hoverBtnCls: 'hover:text-sky-200 hover:border-sky-500/40',
  },
  avoid: {
    label: 'Avoid',
    upper: 'AVOID',
    overlayCls: 'bg-amber-600/95 text-white',
    cardCls: 'bg-amber-950/25 border-amber-500/45 hover:border-amber-400/75',
    headerBadgeCls: 'bg-amber-600 text-white',
    summaryPillCls: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
    activeBtnCls: 'bg-amber-500/25 text-amber-200 border-amber-400 shadow-sm',
    hoverBtnCls: 'hover:text-amber-200 hover:border-amber-500/40',
  },
  ban: {
    label: 'Ban',
    upper: 'BAN',
    overlayCls: 'bg-rose-600/95 text-white',
    cardCls: 'bg-rose-950/30 border-rose-500/50 hover:border-rose-400',
    headerBadgeCls: 'bg-rose-600 text-white',
    summaryPillCls: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
    activeBtnCls: 'bg-rose-500/25 text-rose-200 border-rose-400 shadow-sm',
    hoverBtnCls: 'hover:text-rose-200 hover:border-rose-500/40',
  },
};

const PLAN_OPTIONS: Array<{
  tag: PersonalStageTag;
  label: string;
  Icon: typeof Check;
}> = [
  { tag: 'pick', label: 'Pick', Icon: Check },
  { tag: 'prefer', label: 'Prefer', Icon: ThumbsUp },
  { tag: null, label: 'None', Icon: Minus },
  { tag: 'avoid', label: 'Avoid', Icon: ThumbsDown },
  { tag: 'ban', label: 'Ban', Icon: Ban },
];

export function StageBar({ rival }: { rival: RivalMatchupDossier }) {
  const selectedStageId = useLabStore((s) => s.selectedStageId);
  const toggleStage = useLabStore((s) => s.toggleStage);
  const stagesOpen = useLabStore((s) => s.stagesOpen);
  const setStagesOpen = useLabStore((s) => s.setStagesOpen);
  const rivalStagePrefs = useLabStore((s) => s.stagePrefs[rival.id]);
  const setStageTag = useLabStore((s) => s.setStageTag);
  const setStageNote = useLabStore((s) => s.setStageNote);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const dragStartYRef = useRef<number | null>(null);
  const [dragOffsetY, setDragOffsetY] = useState(0);

  const citedBanMap = useMemo(() => {
    const map: Partial<Record<string, StageBanNote>> = {};
    rival.stageBans.forEach((b) => {
      map[b.id] = b;
    });
    return map;
  }, [rival.stageBans]);

  const starters = useMemo(() => STAGES_META.filter((s) => s.type === 'Starter'), []);
  const counterpicks = useMemo(() => STAGES_META.filter((s) => s.type === 'Counterpick'), []);

  const personalCounts = useMemo(() => {
    let picks = 0;
    let prefers = 0;
    let avoids = 0;
    let bans = 0;
    let notes = 0;
    if (rivalStagePrefs) {
      for (const pref of Object.values(rivalStagePrefs)) {
        if (!pref) continue;
        if (pref.tag === 'pick') picks += 1;
        if (pref.tag === 'prefer') prefers += 1;
        if (pref.tag === 'avoid') avoids += 1;
        if (pref.tag === 'ban') bans += 1;
        if (pref.note?.trim()) notes += 1;
      }
    }
    return { picks, prefers, avoids, bans, notes };
  }, [rivalStagePrefs]);

  const selectedMeta = selectedStageId
    ? STAGES_META.find((s) => s.id === selectedStageId) ?? null
    : null;
  const selectedCitedBan = selectedStageId ? citedBanMap[selectedStageId] ?? null : null;
  const selectedPref: PersonalStagePref =
    (selectedStageId && rivalStagePrefs?.[selectedStageId]) || {};

  const isOpen = Boolean(selectedMeta);

  const lastSelectionRef = useRef<{ meta: StageMeta; citedBan: StageBanNote | null } | null>(null);
  if (selectedMeta) {
    lastSelectionRef.current = { meta: selectedMeta, citedBan: selectedCitedBan };
  }
  const activeSelection = selectedMeta
    ? { meta: selectedMeta, citedBan: selectedCitedBan }
    : lastSelectionRef.current;

  const activePref: PersonalStagePref =
    (activeSelection && rivalStagePrefs?.[activeSelection.meta.id]) || selectedPref;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      setDragOffsetY(0);
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  // Light-dismiss fallback for browsers without native closedby="any" (e.g., Safari)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype) {
      return;
    }

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    let pressedOutside = false;
    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, []);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('textarea') || target.closest('button')) return;
    if (e.touches.length !== 1) return;
    dragStartYRef.current = e.touches[0].clientY;
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (dragStartYRef.current === null || e.touches.length !== 1) return;
    const delta = e.touches[0].clientY - dragStartYRef.current;
    if (delta > 0) {
      setDragOffsetY(Math.min(delta, 220));
    }
  };

  const handleTouchEnd = () => {
    if (dragStartYRef.current === null) return;
    dragStartYRef.current = null;
    if (dragOffsetY > 72) {
      setDragOffsetY(0);
      toggleStage(null);
    } else {
      setDragOffsetY(0);
    }
  };

  const handleTagSelect = (stageId: StageMeta['id'], next: PersonalStageTag) => {
    if (next === null) {
      setStageTag(rival.id, stageId, null);
      return;
    }
    const current = rivalStagePrefs?.[stageId]?.tag ?? null;
    setStageTag(rival.id, stageId, current === next ? null : next);
  };

  const renderStageCard = (meta: StageMeta) => {
    const citedBan = citedBanMap[meta.id];
    const pref = rivalStagePrefs?.[meta.id];
    const personalTag = pref?.tag ?? null;
    const hasPersonalNote = Boolean(pref?.note && pref.note.trim());
    const active = selectedStageId === meta.id;

    const tagStyle = personalTag ? STAGE_TAG_STYLES[personalTag] : null;
    const isCitedBan = Boolean(citedBan);

    const cardSurfaceCls = active
      ? 'bg-slate-800/95 border-cyan-400 ring-1 ring-cyan-400/40'
      : tagStyle
        ? tagStyle.cardCls
        : isCitedBan
          ? 'bg-rose-950/30 border-rose-500/50 hover:border-rose-400'
          : 'bg-slate-950/75 border-slate-800 hover:border-slate-600';

    return (
      <button
        key={meta.id}
        type="button"
        onClick={() => toggleStage(meta.id)}
        aria-expanded={active}
        className={`group relative min-w-0 p-1.5 rounded-xl border text-left flex flex-col gap-1.5 transition active:scale-[0.98] cursor-pointer ${cardSurfaceCls}`}
      >
        <div className="aspect-video w-full rounded-lg overflow-hidden border border-slate-800 bg-slate-900 relative">
          <img
            src={`/stages/${meta.id}.webp`}
            alt={`${meta.name} stage preview`}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
          />
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-9 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent"
            aria-hidden="true"
          />

          {/* Top-Left Personal Note pill */}
          {hasPersonalNote && (
            <span className="absolute top-1 left-1 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-950/80 backdrop-blur-[2px] border border-cyan-500/45 font-mono text-[8.5px] leading-none text-cyan-200">
              <StickyNote className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
              <span>Note</span>
            </span>
          )}

          {/* Top-Right Community Suggestion (CITED BAN) + Local Personal Plan (PICK / PREFER / AVOID / BAN) */}
          {(isCitedBan || tagStyle) && (
            <div className="absolute top-1 right-1 flex flex-col items-end gap-0.5">
              {isCitedBan && (
                <span className="px-1.5 py-0.5 rounded bg-rose-950/90 backdrop-blur-[2px] border border-rose-400/80 text-rose-100 font-mono text-[8.5px] font-extrabold tracking-wide leading-none shadow-sm">
                  CITED BAN
                </span>
              )}
              {tagStyle && (
                <span
                  className={`px-1.5 py-0.5 rounded font-mono text-[9px] font-extrabold tracking-wide leading-none shadow-sm ${tagStyle.overlayCls}`}
                >
                  {tagStyle.upper}
                </span>
              )}
            </div>
          )}

          {/* Bottom-Left Verified Dragdown Stage Dimensions Overlay (L / T / S) */}
          <span
            title={`Length ${meta.dims.len} · Top Blastzone ${meta.dims.top} · Side Blastzone ${meta.dims.side}`}
            className="pointer-events-none absolute bottom-1 left-1 max-w-[calc(100%-0.5rem)] truncate px-1.5 py-0.5 rounded bg-slate-950/80 backdrop-blur-[2px] border border-slate-700/60 font-mono text-[8.5px] leading-none text-slate-200 tabular-nums"
          >
            L:{meta.dims.len} · T:{meta.dims.top} · S:{meta.dims.side}
          </span>
        </div>

        <div className="flex items-center justify-between gap-1 px-0.5 min-w-0">
          <span className="text-[11px] font-semibold text-slate-100 leading-tight truncate">
            {meta.name}
          </span>
        </div>
      </button>
    );
  };

  const activeTagStyle = activePref.tag ? STAGE_TAG_STYLES[activePref.tag] : null;

  return (
    <>
      <details
        className="lab-accordion bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-md"
        open={stagesOpen}
        onToggle={(e) => setStagesOpen((e.currentTarget as HTMLDetailsElement).open)}
      >
        <summary className="w-full min-h-[50px] px-4 py-2.5 flex items-center justify-between gap-2 hover:bg-slate-800/60 transition text-left select-none">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-200">
              Stages
            </span>
            {personalCounts.picks > 0 && (
              <span
                className={`font-mono text-[10px] font-bold px-1.5 py-0.5 rounded border tabular-nums ${STAGE_TAG_STYLES.pick.summaryPillCls}`}
              >
                {personalCounts.picks} Pick{personalCounts.picks === 1 ? '' : 's'}
              </span>
            )}
            {personalCounts.prefers > 0 && (
              <span
                className={`font-mono text-[10px] font-bold px-1.5 py-0.5 rounded border tabular-nums ${STAGE_TAG_STYLES.prefer.summaryPillCls}`}
              >
                {personalCounts.prefers} Prefer
              </span>
            )}
            {personalCounts.avoids > 0 && (
              <span
                className={`font-mono text-[10px] font-bold px-1.5 py-0.5 rounded border tabular-nums ${STAGE_TAG_STYLES.avoid.summaryPillCls}`}
              >
                {personalCounts.avoids} Avoid
              </span>
            )}
            {personalCounts.bans > 0 && (
              <span
                className={`font-mono text-[10px] font-bold px-1.5 py-0.5 rounded border tabular-nums ${STAGE_TAG_STYLES.ban.summaryPillCls}`}
              >
                {personalCounts.bans} Ban{personalCounts.bans === 1 ? '' : 's'}
              </span>
            )}
            {personalCounts.notes > 0 && (
              <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/35 tabular-nums">
                {personalCounts.notes} Note{personalCounts.notes === 1 ? '' : 's'}
              </span>
            )}
            {rival.stageBans.length > 0 && (
              <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-200 border border-rose-500/45 tabular-nums">
                {rival.stageBans.length} Cited Ban{rival.stageBans.length === 1 ? '' : 's'}
              </span>
            )}
            <span className="hidden sm:inline text-[11px] text-slate-400">
              · Tap stage for Plan &amp; Notes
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

        <div className="px-3.5 sm:px-4 pb-3.5 pt-2.5 border-t border-slate-800/80 space-y-3">
          {/* Cited Matchup-Specific Bans (if any) */}
          {rival.stageBans.length > 0 && (
            <div className="space-y-2">
              {rival.stageBans.map((ban) => {
                const meta = STAGES_META.find((s) => s.id === ban.id);
                return (
                  <div
                    key={ban.id}
                    className="bg-rose-950/30 border border-rose-500/45 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <ShieldAlert
                        className="w-4 h-4 text-rose-400 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div className="text-xs text-rose-100 leading-relaxed">
                        <strong className="font-mono uppercase text-rose-300 mr-1.5">
                          Cited Ban · {meta?.name ?? ban.id}:
                        </strong>
                        {ban.reason}
                      </div>
                    </div>
                    <SourceBadge
                      source={ban.source}
                      contextTitle={`${rival.name} · Cited Ban: ${meta?.name ?? ban.id}`}
                      contextExcerpt={ban.reason}
                      compact
                      className="shrink-0 self-start sm:self-center"
                    />
                  </div>
                );
              })}
            </div>
          )}

          <div className="space-y-3">
            <div>
              <div className="text-[11px] font-mono uppercase text-cyan-400 font-bold mb-1.5">
                5 Starters
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                {starters.map(renderStageCard)}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-mono uppercase text-amber-400 font-bold mb-1.5">
                5 Counterpicks
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                {counterpicks.map(renderStageCard)}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/60">
            <span className="text-[10.5px] font-mono text-slate-500">
              L = Length · T = Top Blastzone · S = Side Blastzone
            </span>
            <SourceBadge
              source={{
                category: 'dragdown',
                label: 'Dragdown · RoA2 Stages',
                url: DRAGDOWN_STAGES_URL,
              }}
              contextTitle="Rivals of Aether II — Stage Dimensions & Reference"
              compact
            />
          </div>
        </div>
      </details>

      {/* Instant Stage Pop-up (5-Option Personal Plan + Notes + Dragdown Notes) */}
      <dialog
        ref={dialogRef}
        aria-labelledby="stageDetailTitle"
        onClose={() => {
          setDragOffsetY(0);
          toggleStage(null);
        }}
        style={
          dragOffsetY > 0
            ? { transform: `translateY(${dragOffsetY}px)`, transition: 'none' }
            : undefined
        }
        className="lab-sheet w-full sm:max-w-lg"
        {...({ closedby: 'any' } as Record<string, string>)}
      >
        {activeSelection && (
          <div
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            className="flex flex-col max-h-[85dvh]"
          >
            <div
              className="sm:hidden flex justify-center pt-2.5 pb-1 cursor-grab"
              aria-hidden="true"
            >
              <span className="w-10 h-1.5 rounded-full bg-slate-700" />
            </div>

            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <h1 id="stageDetailTitle" className="font-bold text-base text-white truncate">
                  {activeSelection.meta.name}
                </h1>
                <span className="text-[10.5px] font-mono px-2 py-0.5 rounded-md bg-slate-800 text-slate-300">
                  {activeSelection.meta.type}
                </span>
                {activeSelection.citedBan && (
                  <span className="text-[10.5px] font-mono font-extrabold px-2 py-0.5 rounded-md bg-rose-950/90 border border-rose-400/80 text-rose-100">
                    CITED BAN
                  </span>
                )}
                {activeTagStyle && (
                  <span
                    className={`text-[10.5px] font-mono font-extrabold px-2 py-0.5 rounded-md ${activeTagStyle.headerBadgeCls}`}
                  >
                    {activeTagStyle.upper}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => toggleStage(null)}
                aria-label="Close stage details"
                className="min-w-[40px] min-h-[40px] rounded-xl bg-slate-800/80 hover:bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center shrink-0 transition"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-4 space-y-3.5 overflow-y-auto thin-scroll">
              {/* Stage Preview Image with Live Plan Overlay + L/T/S Dimensions */}
              <div className="aspect-video w-full rounded-lg overflow-hidden border border-slate-800 bg-slate-900 relative">
                <img
                  src={`/stages/${activeSelection.meta.id}.webp`}
                  alt={`${activeSelection.meta.name} stage preview`}
                  className="w-full h-full object-cover"
                />
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-slate-950/85 via-slate-950/30 to-transparent"
                  aria-hidden="true"
                />
                {(activeSelection.citedBan || activeTagStyle) && (
                  <div className="absolute top-2 right-2 flex flex-col items-end gap-1">
                    {activeSelection.citedBan && (
                      <span className="px-2 py-0.5 rounded bg-rose-950/90 backdrop-blur-[2px] border border-rose-400/80 text-rose-100 font-mono text-[10.5px] font-extrabold tracking-wide shadow-md">
                        CITED BAN
                      </span>
                    )}
                    {activeTagStyle && (
                      <span
                        className={`px-2 py-0.5 rounded font-mono text-[11px] font-extrabold tracking-wide shadow-md ${activeTagStyle.overlayCls}`}
                      >
                        {activeTagStyle.upper}
                      </span>
                    )}
                  </div>
                )}
                <span className="pointer-events-none absolute bottom-2 left-2 px-2 py-1 rounded bg-slate-950/80 backdrop-blur-[2px] border border-slate-700/70 font-mono text-[11px] leading-none text-slate-100 tabular-nums">
                  L:{activeSelection.meta.dims.len} · T:{activeSelection.meta.dims.top} · S:
                  {activeSelection.meta.dims.side}
                </span>
              </div>

              {/* 5-Option Personal Stage Plan & Notes (Saved Locally per Matchup) */}
              <div className="bg-slate-950/85 border border-slate-800 rounded-xl p-3 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-300">
                    Your Stage Plan vs {rival.name}
                  </span>
                  <span className="text-[10.5px] font-mono text-slate-500">Saved locally</span>
                </div>

                <div
                  role="group"
                  aria-label={`Personal stage preference for ${activeSelection.meta.name} vs ${rival.name}`}
                  className="grid grid-cols-5 gap-1 sm:gap-1.5"
                >
                  {PLAN_OPTIONS.map(({ tag, label, Icon }) => {
                    const isSelected = (activePref.tag ?? null) === tag;
                    const style = tag ? STAGE_TAG_STYLES[tag] : null;
                    const btnCls = isSelected
                      ? style
                        ? style.activeBtnCls
                        : 'bg-slate-800 text-slate-100 border-slate-600'
                      : `bg-slate-900 text-slate-400 border-slate-800 ${
                          style ? style.hoverBtnCls : 'hover:text-slate-200'
                        }`;

                    return (
                      <button
                        key={label}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => handleTagSelect(activeSelection.meta.id, tag)}
                        className={`min-h-[46px] px-1 py-1.5 rounded-xl text-[11px] font-extrabold border transition flex flex-col items-center justify-center gap-0.5 cursor-pointer ${btnCls}`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="personalStageNoteInput"
                      className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-cyan-300"
                    >
                      Personal Stage Notes
                    </label>
                    <span className="font-mono text-[10px] text-slate-500 tabular-nums">
                      {(activePref.note || '').length} chars
                    </span>
                  </div>
                  <textarea
                    id="personalStageNoteInput"
                    rows={3}
                    value={activePref.note || ''}
                    onChange={(e) =>
                      setStageNote(rival.id, activeSelection.meta.id, e.target.value)
                    }
                    placeholder={`Write your personal notes for ${activeSelection.meta.name} vs ${rival.name}...`}
                    className="w-full rounded-xl bg-slate-900 border border-slate-800 focus:border-cyan-500/70 focus:outline-none p-2.5 text-sm sm:text-xs text-slate-100 placeholder:text-slate-500 leading-relaxed"
                  />
                </div>
              </div>

              {activeSelection.citedBan && (
                <div className="bg-rose-950/40 border border-rose-500/45 rounded-xl p-3 space-y-2 text-xs">
                  <div className="font-mono text-[11px] font-bold text-rose-300 uppercase">
                    Cited Matchup Ban ({rival.name})
                  </div>
                  <p className="text-rose-100 leading-relaxed">{activeSelection.citedBan.reason}</p>
                  <div className="flex justify-end">
                    <SourceBadge
                      source={activeSelection.citedBan.source}
                      contextTitle={`${rival.name} · ${activeSelection.meta.name} Ban`}
                      contextExcerpt={activeSelection.citedBan.reason}
                      compact
                    />
                  </div>
                </div>
              )}

              <div className="bg-slate-950/85 border border-cyan-500/30 rounded-xl p-3 space-y-2 text-xs">
                <div className="font-mono text-[11px] font-bold text-cyan-300 uppercase">
                  Clairen Stage Notes
                </div>
                <div className="text-slate-200 leading-relaxed">
                  <ProseWithMoves text={activeSelection.meta.clairenNote} />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-800/70">
                  <a
                    href={activeSelection.meta.wikiUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] font-mono text-sky-400 hover:text-sky-300 underline underline-offset-2"
                  >
                    Open Stage Dimensions on Dragdown →
                  </a>
                  <SourceBadge
                    source={activeSelection.meta.source}
                    contextTitle={`Clairen · ${activeSelection.meta.name}`}
                    contextExcerpt={activeSelection.meta.clairenNote}
                    compact
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
