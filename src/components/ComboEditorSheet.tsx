import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Flame, Info, Sparkles, X } from 'lucide-react';
import {
  CAST_CATEGORIES,
  getRivalsForCategory,
  getSortedRosterList,
  summarizeTargetRivals,
} from '../lib/castCategories';
import { ELEM_STYLES } from '../lib/rosterUtils';
import { useLabStore } from '../store/useLabStore';
import type {
  CastCategoryId,
  PersonalCombo,
  RivalMatchupDossier,
  StickDirection,
} from '../types/matchup';
import { DualStickVisualizer, formatCompactDiBadge } from './DualStickVisualizer';
import { MoveChip } from './MoveChip';
import { PCT_WINDOW_EXAMPLES, StickPadPicker } from './StickPadPicker';

const COMBO_MOVE_GROUPS: Array<{
  id: string;
  label: string;
  dotCls: string;
  labelCls: string;
  supportsTipper: boolean;
  moves: string[];
}> = [
  {
    id: 'grb',
    label: 'Grabs & Throws',
    dotCls: 'bg-purple-400',
    labelCls: 'text-purple-300',
    supportsTipper: false,
    moves: ['Grab', 'U-Throw', 'D-Throw', 'F-Throw', 'B-Throw', 'Pummel', 'S-Pummel'],
  },
  {
    id: 'atk',
    label: 'Attacks',
    dotCls: 'bg-emerald-400',
    labelCls: 'text-emerald-300',
    supportsTipper: true,
    moves: ['Jab', 'F-Tilt', 'U-Tilt', 'D-Tilt', 'D-Atk', 'N-Air', 'F-Air', 'B-Air', 'U-Air', 'D-Air'],
  },
  {
    id: 'str',
    label: 'Strongs',
    dotCls: 'bg-orange-400',
    labelCls: 'text-orange-300',
    supportsTipper: true,
    moves: ['F-Strong', 'U-Strong', 'D-Strong'],
  },
  {
    id: 'spc',
    label: 'Specials',
    dotCls: 'bg-red-400',
    labelCls: 'text-red-300',
    supportsTipper: true,
    moves: ['N-Spec', 'F-Spec', 'U-Spec', 'D-Spec', 'NS1', 'NS2'],
  },
];

interface ComboEditorSheetProps {
  open: boolean;
  rival: RivalMatchupDossier;
  editingCombo: PersonalCombo | null;
  onClose: () => void;
}

export function ComboEditorSheet({
  open,
  rival,
  editingCombo,
  onClose,
}: ComboEditorSheetProps) {
  const rosterMap = useLabStore((s) => s.rosterMap);
  const addPersonalCombo = useLabStore((s) => s.addPersonalCombo);
  const updatePersonalCombo = useLabStore((s) => s.updatePersonalCombo);
  const showToast = useLabStore((s) => s.showToast);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const dragStartYRef = useRef<number | null>(null);

  const [dragOffsetY, setDragOffsetY] = useState(0);
  const [title, setTitle] = useState('');
  const [seq, setSeq] = useState<string[]>([]);
  const [tipperMode, setTipperMode] = useState(false);
  const [pct, setPct] = useState('');
  const [lDir, setLDir] = useState<StickDirection | null>(null);
  const [rDir, setRDir] = useState<StickDirection | null>(null);
  const [isTrueCombo, setIsTrueCombo] = useState(false);
  const [isKillConfirm, setIsKillConfirm] = useState(false);
  const [targetRivals, setTargetRivals] = useState<string[]>([rival.id]);
  const [hasTouchedCast, setHasTouchedCast] = useState(false);
  const [notes, setNotes] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const allRivals = useMemo(() => getSortedRosterList(rosterMap), [rosterMap]);

  const categoryMembers = useMemo(() => {
    const map: Record<CastCategoryId, RivalMatchupDossier[]> = {
      fastfaller: getRivalsForCategory(allRivals, 'fastfaller'),
      mid_faller: getRivalsForCategory(allRivals, 'mid_faller'),
      floaty: getRivalsForCategory(allRivals, 'floaty'),
      heavy: getRivalsForCategory(allRivals, 'heavy'),
      midweight: getRivalsForCategory(allRivals, 'midweight'),
      lightweight: getRivalsForCategory(allRivals, 'lightweight'),
    };
    return map;
  }, [allRivals]);

  // Reset form fields whenever sheet opens for add or edit
  useEffect(() => {
    if (!open) return;
    if (editingCombo) {
      setTitle(editingCombo.title);
      setSeq(editingCombo.seq);
      setTipperMode(false);
      setPct(editingCombo.pct || 'All %');
      setLDir(editingCombo.l);
      setRDir(editingCombo.r);
      setIsTrueCombo(Boolean(editingCombo.isTrueCombo));
      setIsKillConfirm(Boolean(editingCombo.isKillConfirm));
      setTargetRivals(
        editingCombo.targetRivals.length > 0 ? editingCombo.targetRivals : [rival.id]
      );
      setHasTouchedCast(true);
      setNotes(editingCombo.notes || '');
      setSourceUrl(editingCombo.sourceUrl || '');
    } else {
      setTitle('');
      setSeq([]);
      setTipperMode(false);
      setPct('');
      setLDir(null);
      setRDir(null);
      setIsTrueCombo(false);
      setIsKillConfirm(false);
      setTargetRivals([rival.id]);
      setHasTouchedCast(false);
      setNotes('');
      setSourceUrl('');
    }
    setFormError(null);
    setDragOffsetY(0);
  }, [open, editingCombo, rival.id]);

  // Sync native <dialog> modal open/close
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      setDragOffsetY(0);
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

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

  // Swipe-down-to-close on mobile header
  const handleHeaderTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    dragStartYRef.current = e.touches[0].clientY;
  };
  const handleHeaderTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (dragStartYRef.current === null || e.touches.length !== 1) return;
    const delta = e.touches[0].clientY - dragStartYRef.current;
    if (delta > 0) setDragOffsetY(Math.min(delta, 220));
  };
  const handleHeaderTouchEnd = () => {
    if (dragStartYRef.current === null) return;
    dragStartYRef.current = null;
    if (dragOffsetY > 72) {
      setDragOffsetY(0);
      onClose();
    } else {
      setDragOffsetY(0);
    }
  };

  const handleQuickMoveTap = (code: string, supportsTipper: boolean) => {
    const token = tipperMode && supportsTipper ? `Tipper ${code}` : code;
    setSeq((prev) => [...prev, token]);
    if (formError) setFormError(null);
  };

  const selectedSet = useMemo(() => new Set(targetRivals), [targetRivals]);
  const targetSummary = useMemo(
    () => summarizeTargetRivals(targetRivals, rosterMap),
    [targetRivals, rosterMap]
  );

  const toggleCharacter = (id: string) => {
    setHasTouchedCast(true);
    setTargetRivals((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
    if (formError) setFormError(null);
  };

  const toggleCategory = (categoryId: CastCategoryId) => {
    const memberIds = categoryMembers[categoryId].map((r) => r.id);
    if (memberIds.length === 0) return;

    setTargetRivals((prev) => {
      const prevSet = new Set(prev);
      const allSelected = memberIds.every((id) => prevSet.has(id));
      if (allSelected) {
        const memberSet = new Set(memberIds);
        return prev.filter((id) => !memberSet.has(id));
      }
      if (!hasTouchedCast) {
        return memberIds;
      }
      return Array.from(new Set([...prev, ...memberIds]));
    });
    setHasTouchedCast(true);
    if (formError) setFormError(null);
  };

  const handleSelectAllCast = () => {
    const allIds = allRivals.map((r) => r.id);
    setHasTouchedCast(true);
    setTargetRivals((prev) => (prev.length === allIds.length ? [rival.id] : allIds));
    if (formError) setFormError(null);
  };

  const handleSelectOnlyCurrent = () => {
    setHasTouchedCast(false);
    setTargetRivals([rival.id]);
    if (formError) setFormError(null);
  };

  const handleClearCast = () => {
    setHasTouchedCast(true);
    setTargetRivals([]);
  };

  const failValidation = (msg: string) => {
    setFormError(msg);
    window.requestAnimationFrame(() => {
      errorRef.current?.focus();
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanSeq = seq.filter(Boolean);
    const cleanTitle = title.trim() || (cleanSeq.length > 0 ? cleanSeq.join(' → ') : '');

    if (!cleanTitle) {
      failValidation('Select at least one move chip or enter a combo name.');
      return;
    }

    const cleanTargets = Array.from(new Set(targetRivals.filter((id) => Boolean(rosterMap[id]))));
    if (cleanTargets.length === 0) {
      failValidation('Choose at least one character or cast category this combo applies to.');
      return;
    }

    const cleanUrl = sourceUrl.trim();
    if (cleanUrl && !/^https?:\/\/\S+/i.test(cleanUrl)) {
      failValidation('Reference link must start with https:// or http:// (or leave blank).');
      return;
    }

    const cleanNotes = notes.trim();
    const payload: Omit<PersonalCombo, 'id' | 'createdAt'> = {
      title: cleanTitle,
      seq: cleanSeq,
      pct: pct.trim() || 'All %',
      l: lDir,
      r: rDir,
      isTrueCombo,
      ...(isKillConfirm ? { isKillConfirm: true } : {}),
      targetRivals: cleanTargets,
      ...(cleanNotes ? { notes: cleanNotes } : {}),
      ...(cleanUrl ? { sourceUrl: cleanUrl } : {}),
    };

    const summary = summarizeTargetRivals(cleanTargets, rosterMap);
    if (editingCombo) {
      updatePersonalCombo(editingCombo.id, payload);
      showToast(`Updated local combo (${summary.label}).`);
    } else {
      addPersonalCombo(payload);
      showToast(`Saved local combo for ${summary.label}.`);
    }
    onClose();
  };

  const diBadgeText = formatCompactDiBadge(lDir, rDir);
  const isAllCastSelected = allRivals.length > 0 && targetRivals.length === allRivals.length;
  const isOnlyCurrentRival = targetRivals.length === 1 && targetRivals[0] === rival.id;
  const excludesCurrentRival = targetRivals.length > 0 && !selectedSet.has(rival.id);

  const fallCategories = CAST_CATEGORIES.filter((c) => c.group === 'fall');
  const weightCategories = CAST_CATEGORIES.filter((c) => c.group === 'weight');

  const renderCategoryButton = (cat: (typeof CAST_CATEGORIES)[number]) => {
    const members = categoryMembers[cat.id];
    const selectedCount = members.filter((m) => selectedSet.has(m.id)).length;
    const allIn = members.length > 0 && selectedCount === members.length;
    const someIn = selectedCount > 0 && !allIn;
    const isFall = cat.group === 'fall';

    const activeCls = isFall
      ? 'bg-cyan-500/20 border-cyan-400 text-cyan-100 shadow-sm'
      : 'bg-purple-500/20 border-purple-400 text-purple-100 shadow-sm';
    const partialCls = isFall
      ? 'bg-cyan-500/10 border-cyan-500/45 text-cyan-200'
      : 'bg-purple-500/10 border-purple-500/45 text-purple-200';
    const badgeCls = allIn
      ? isFall
        ? 'bg-cyan-400/25 text-cyan-100 border-cyan-300/60'
        : 'bg-purple-400/25 text-purple-100 border-purple-300/60'
      : someIn
        ? isFall
          ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/45'
          : 'bg-purple-500/20 text-purple-200 border-purple-500/45'
        : 'bg-slate-900 text-slate-400 border-slate-700/80';

    return (
      <button
        key={cat.id}
        type="button"
        aria-pressed={allIn}
        onClick={() => toggleCategory(cat.id)}
        className={`rounded-xl border p-2 text-left transition cursor-pointer flex flex-col gap-1 min-h-[60px] ${
          allIn
            ? activeCls
            : someIn
              ? partialCls
              : 'bg-slate-900/85 border-slate-800 text-slate-300 hover:text-white hover:border-slate-700'
        }`}
      >
        <div className="flex items-center justify-between gap-1.5 w-full">
          <span className="text-xs font-bold leading-tight truncate">{cat.label}</span>
          <span
            className={`font-mono text-[9.5px] font-bold px-1.5 py-0.5 rounded border tabular-nums shrink-0 ${badgeCls}`}
          >
            {someIn ? `${selectedCount}/${members.length}` : members.length}
          </span>
        </div>
        <div className="font-mono text-[9.5px] text-slate-400 leading-none">{cat.ruleLabel}</div>
        <div className="font-mono text-[9.5px] leading-snug text-slate-300/90 tracking-tight break-words">
          {members.map((m) => m.code).join(' · ')}
        </div>
      </button>
    );
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="personalComboModalTitle"
      onClose={() => {
        setDragOffsetY(0);
        onClose();
      }}
      style={
        dragOffsetY > 0
          ? { transform: `translateY(${dragOffsetY}px)`, transition: 'none' }
          : undefined
      }
      className="lab-sheet lab-sheet-wide w-full"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <form onSubmit={handleSave} className="flex flex-col max-h-[88dvh]" noValidate>
        {/* Drag Handle + Header (Swipe down on mobile to dismiss) */}
        <div
          onTouchStart={handleHeaderTouchStart}
          onTouchMove={handleHeaderTouchMove}
          onTouchEnd={handleHeaderTouchEnd}
          className="shrink-0 border-b border-slate-800 bg-slate-900"
        >
          <div
            className="sm:hidden flex justify-center pt-2.5 pb-1 cursor-grab"
            aria-hidden="true"
          >
            <span className="w-10 h-1.5 rounded-full bg-slate-700" />
          </div>

          <div className="px-4 py-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <h1
                id="personalComboModalTitle"
                className="font-bold text-base text-slate-100 truncate"
              >
                {editingCombo
                  ? `Edit Local Combo · ${rival.name}`
                  : `Add Local Combo · ${rival.name}`}
              </h1>
              <span className="font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-200 border border-cyan-500/40 shrink-0">
                Local
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close combo editor"
              className="min-w-[40px] min-h-[40px] rounded-xl bg-slate-800/80 hover:bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center transition cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Scrollable Form Body */}
        <div className="p-4 space-y-4 overflow-y-auto thin-scroll">
          {formError && (
            <div
              ref={errorRef}
              tabIndex={-1}
              role="alert"
              className="rounded-xl bg-rose-950/60 border border-rose-500/50 px-3 py-2 text-xs text-rose-200 font-semibold focus:outline-2 focus:outline-rose-400"
            >
              {formError}
            </div>
          )}

          {/* Combo Name / Route */}
          <div className="space-y-1.5">
            <label
              htmlFor="personalComboTitle"
              className="block font-mono text-[11px] font-bold uppercase tracking-wider text-slate-300"
            >
              Combo Name / Route (Optional)
            </label>
            <input
              id="personalComboTitle"
              name="comboTitle"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder={
                seq.length > 0
                  ? `Auto-fills: ${seq.join(' → ')}`
                  : 'e.g. Up-Throw Juggle, N-Air Confirm, Pillar Loop'
              }
              className="w-full min-h-[42px] px-3 rounded-xl bg-slate-950 border border-slate-800 focus:border-cyan-500/70 focus:outline-none text-base sm:text-sm text-slate-100 placeholder:text-slate-500"
            />
          </div>

          {/* Move Chips Sequence Builder */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-300">
                Move Chips
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-pressed={tipperMode}
                  onClick={() => setTipperMode((v) => !v)}
                  className={`min-h-[28px] px-2 rounded-lg border font-mono text-[10.5px] font-bold inline-flex items-center gap-1 transition cursor-pointer ${
                    tipperMode
                      ? 'bg-cyan-400/25 border-cyan-300 text-cyan-100 shadow-sm'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-cyan-200 hover:border-cyan-500/45'
                  }`}
                  title="Prefix next attack/strong/special chip with Clairen Tipper"
                >
                  <Sparkles className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>Tipper ✦ {tipperMode ? 'ON' : 'OFF'}</span>
                </button>
                {seq.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSeq([])}
                    className="font-mono text-[10.5px] text-rose-300 hover:text-rose-200 cursor-pointer"
                  >
                    Clear chips
                  </button>
                )}
              </div>
            </div>

            {seq.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 p-2 rounded-xl bg-slate-950/90 border border-slate-800">
                {seq.map((code, idx) => (
                  <React.Fragment key={`${code}-${idx}`}>
                    <span className="inline-flex items-center gap-0.5">
                      <MoveChip
                        code={code}
                        onSelect={() => setSeq((prev) => prev.filter((_, i) => i !== idx))}
                      />
                      <button
                        type="button"
                        onClick={() => setSeq((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label={`Remove ${code} from combo`}
                        title="Remove chip"
                        className="w-5 h-5 rounded text-[11px] font-mono text-slate-500 hover:text-rose-300 hover:bg-rose-500/15 flex items-center justify-center transition cursor-pointer"
                      >
                        ×
                      </button>
                    </span>
                    {idx < seq.length - 1 && (
                      <span className="text-slate-500 font-mono text-xs" aria-hidden="true">
                        →
                      </span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            )}

            <div className="rounded-xl bg-slate-950/80 border border-slate-800/90 p-2.5 space-y-2">
              {COMBO_MOVE_GROUPS.map((group) => (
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
                        code={tipperMode && group.supportsTipper ? `Tipper ${code}` : code}
                        onSelect={() => handleQuickMoveTap(code, group.supportsTipper)}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* True Combo / Kill Confirm Toggles & % Window */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <fieldset className="sm:col-span-7 space-y-1.5 min-w-0">
              <legend className="block font-mono text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Combo Properties
              </legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <label
                  htmlFor="personalComboTrue"
                  className={`min-h-[48px] px-3 py-2 rounded-xl border flex items-center justify-between gap-2.5 cursor-pointer select-none transition ${
                    isTrueCombo
                      ? 'bg-emerald-500/15 border-emerald-400/70 text-emerald-100'
                      : 'bg-slate-950 border-slate-800 text-slate-200 hover:border-slate-700'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold leading-tight">True Combo</div>
                    <div className="text-[10px] font-mono text-slate-400 leading-tight mt-0.5">
                      Guaranteed hitstun
                    </div>
                  </div>
                  <input
                    id="personalComboTrue"
                    name="isTrueCombo"
                    type="checkbox"
                    role="switch"
                    checked={isTrueCombo}
                    onChange={(e) => setIsTrueCombo(e.target.checked)}
                    className="lab-switch"
                  />
                </label>

                <label
                  htmlFor="personalComboKill"
                  className={`min-h-[48px] px-3 py-2 rounded-xl border flex items-center justify-between gap-2.5 cursor-pointer select-none transition ${
                    isKillConfirm
                      ? 'bg-orange-500/15 border-orange-400/70 text-orange-100'
                      : 'bg-slate-950 border-slate-800 text-slate-200 hover:border-slate-700'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold leading-tight inline-flex items-center gap-1">
                      <Flame className="w-3.5 h-3.5 text-orange-300 shrink-0" aria-hidden="true" />
                      <span>Kill Confirm</span>
                    </div>
                    <div className="text-[10px] font-mono text-slate-400 leading-tight mt-0.5">
                      Takes the stock
                    </div>
                  </div>
                  <input
                    id="personalComboKill"
                    name="isKillConfirm"
                    type="checkbox"
                    role="switch"
                    checked={isKillConfirm}
                    onChange={(e) => setIsKillConfirm(e.target.checked)}
                    className="lab-switch lab-switch-amber"
                  />
                </label>
              </div>
            </fieldset>

            <div className="sm:col-span-5 space-y-1.5">
              <label
                htmlFor="personalComboPct"
                className="block font-mono text-[11px] font-bold uppercase tracking-wider text-slate-400"
              >
                % Window
              </label>
              <input
                id="personalComboPct"
                name="comboPct"
                type="text"
                value={pct}
                onChange={(e) => setPct(e.target.value)}
                placeholder="e.g. All %, 0–40%, 60–90%, 80%+"
                aria-describedby="personalComboPctHint"
                className="w-full min-h-[44px] px-3 rounded-xl bg-slate-950 border border-slate-800 focus:border-cyan-500/70 focus:outline-none font-mono text-base sm:text-xs text-slate-100 placeholder:text-slate-500"
              />
              <div id="personalComboPctHint" className="flex flex-wrap items-center gap-1 pt-0.5">
                <span className="font-mono text-[10px] text-slate-500 mr-0.5">Examples:</span>
                {PCT_WINDOW_EXAMPLES.map((example) => {
                  const active = pct.trim() === example;
                  return (
                    <button
                      key={example}
                      type="button"
                      onClick={() => setPct(example)}
                      className={`px-1.5 py-0.5 rounded-md border font-mono text-[10px] font-bold transition cursor-pointer ${
                        active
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

          {/* Opponent DI (Optional — can be left unselected) */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-300">
                Opponent DI (Optional)
              </span>
              <div className="flex items-center gap-1.5">
                {diBadgeText ? (
                  <>
                    <span className="font-mono text-[10.5px] font-bold px-2 py-0.5 rounded-md bg-cyan-500/15 border border-cyan-500/40 text-cyan-200">
                      {diBadgeText}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setLDir(null);
                        setRDir(null);
                      }}
                      className="font-mono text-[10.5px] text-rose-300 hover:text-rose-200 cursor-pointer"
                    >
                      Clear DI
                    </button>
                  </>
                ) : (
                  <span className="font-mono text-[10.5px] px-2 py-0.5 rounded-md bg-slate-950 border border-slate-800 text-slate-400">
                    No DI selected
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <StickPadPicker
                label="L · Opponent DI"
                hint="Opp ← · → Away"
                accent="cyan"
                value={lDir}
                onChange={setLDir}
                allowDeselect
                neutralLabel="No DI"
              />
              <StickPadPicker
                label="R · ASDI / Floorhug"
                hint="Optional C-Stick"
                accent="amber"
                value={rDir}
                onChange={setRDir}
                allowDeselect
              />
            </div>

            {lDir || rDir ? (
              <DualStickVisualizer lDir={lDir} rDir={rDir} mode="opponent" />
            ) : (
              <div className="rounded-xl bg-slate-950/60 border border-dashed border-slate-800 px-3 py-2 text-[11.5px] text-slate-400">
                No opponent DI selected — tap any stick direction above if this route depends on
                specific DI, or leave blank for DI-independent / unlisted DI.
              </div>
            )}
          </div>

          {/* Applies To: Cast Categories & Character Multi-Select */}
          <fieldset className="space-y-2.5 rounded-xl bg-slate-950/75 border border-slate-800 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <legend className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-300">
                  Applies To *
                </legend>
                <span className="font-mono text-[10.5px] font-bold px-2 py-0.5 rounded-md bg-cyan-500/15 border border-cyan-500/40 text-cyan-200 tabular-nums">
                  {targetSummary.label}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleSelectOnlyCurrent}
                  aria-pressed={isOnlyCurrentRival}
                  className={`px-2 py-1 rounded-lg border font-mono text-[10px] font-bold transition cursor-pointer ${
                    isOnlyCurrentRival
                      ? 'bg-cyan-500/20 border-cyan-400/70 text-cyan-200'
                      : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white hover:border-slate-700'
                  }`}
                >
                  Only {rival.name}
                </button>
                <button
                  type="button"
                  onClick={handleSelectAllCast}
                  aria-pressed={isAllCastSelected}
                  className={`px-2 py-1 rounded-lg border font-mono text-[10px] font-bold transition cursor-pointer ${
                    isAllCastSelected
                      ? 'bg-emerald-500/20 border-emerald-400/70 text-emerald-200'
                      : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white hover:border-slate-700'
                  }`}
                >
                  All Cast ({allRivals.length})
                </button>
                {targetRivals.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearCast}
                    className="px-2 py-1 rounded-lg border border-slate-800 bg-slate-900 font-mono text-[10px] font-bold text-rose-300 hover:text-rose-200 hover:border-rose-500/40 transition cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {/* General Physics Categories (shows applicable characters directly) */}
            <div className="space-y-2">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0" aria-hidden="true" />
                  <span className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-cyan-300">
                    Fall Speed Categories
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                  {fallCategories.map(renderCategoryButton)}
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-1.5">
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-purple-400 shrink-0"
                    aria-hidden="true"
                  />
                  <span className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-purple-300">
                    Weight Categories
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                  {weightCategories.map(renderCategoryButton)}
                </div>
              </div>
            </div>

            {/* Individual Cast Character Selector */}
            <div className="space-y-1.5 pt-1 border-t border-slate-800/80">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Characters ({targetRivals.length}/{allRivals.length} selected)
                </span>
                <span className="font-mono text-[10px] text-slate-500">
                  Tap to add or exclude individually
                </span>
              </div>
              <div
                className="grid grid-cols-2 sm:grid-cols-3 gap-1.5"
                role="group"
                aria-label="Select characters"
              >
                {allRivals.map((char) => {
                  const selected = selectedSet.has(char.id);
                  const es = ELEM_STYLES[char.elem];
                  return (
                    <button
                      key={char.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleCharacter(char.id)}
                      className={`min-h-[38px] px-2 py-1.5 rounded-xl border text-left flex items-center justify-between gap-1.5 transition cursor-pointer ${
                        selected
                          ? 'bg-cyan-500/20 border-cyan-400/75 text-white shadow-sm'
                          : 'bg-slate-900/75 border-slate-800 text-slate-400 hover:text-slate-100 hover:border-slate-700'
                      }`}
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        <span
                          className={`w-6 h-6 rounded-md font-mono text-[10px] font-bold flex items-center justify-center shrink-0 border ${es.mono}`}
                        >
                          {char.code}
                        </span>
                        <span className="text-xs font-semibold truncate">{char.name}</span>
                      </span>
                      {selected && (
                        <Check className="w-3.5 h-3.5 text-cyan-300 shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {excludesCurrentRival && (
              <div className="flex items-start gap-2 rounded-lg bg-amber-500/10 border border-amber-500/35 px-2.5 py-2 text-[11px] text-amber-200 leading-snug">
                <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-300" aria-hidden="true" />
                <span>
                  {rival.name} is not selected — this combo will appear under the{' '}
                  <strong className="font-mono">{targetRivals.length}</strong> selected rival(s).
                </span>
              </div>
            )}
          </fieldset>

          {/* Optional Note */}
          <div className="space-y-1.5">
            <label
              htmlFor="personalComboNotes"
              className="block font-mono text-[11px] font-bold uppercase tracking-wider text-slate-400"
            >
              Execution Note (Optional)
            </label>
            <textarea
              id="personalComboNotes"
              name="comboNotes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Delay D-Atk to catch tipper launcher; works off platform waveland..."
              className="w-full rounded-xl bg-slate-950 border border-slate-800 focus:border-cyan-500/70 focus:outline-none p-2.5 text-base sm:text-xs text-slate-100 placeholder:text-slate-500 leading-relaxed"
            />
          </div>

          {/* Optional Reference Link */}
          <div className="space-y-1.5">
            <label
              htmlFor="personalComboSourceUrl"
              className="block font-mono text-[11px] font-bold uppercase tracking-wider text-slate-400"
            >
              Reference Link / Clip URL (Optional)
            </label>
            <input
              id="personalComboSourceUrl"
              name="comboSourceUrl"
              type="url"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              value={sourceUrl}
              onChange={(e) => {
                setSourceUrl(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="https://..."
              className="w-full min-h-[42px] px-3 rounded-xl bg-slate-950 border border-slate-800 focus:border-cyan-500/70 focus:outline-none font-mono text-base sm:text-xs text-slate-100 placeholder:text-slate-500"
            />
          </div>
        </div>

        {/* Sticky Footer */}
        <div className="px-4 py-3 border-t border-slate-800 flex items-center justify-end gap-2 shrink-0 bg-slate-950/60">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="min-h-[42px] px-4 rounded-xl bg-cyan-500/25 hover:bg-cyan-500/35 border border-cyan-400 text-cyan-100 text-xs font-extrabold transition cursor-pointer"
          >
            {editingCombo ? 'Save Changes' : 'Save Local Combo'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
