import React, { type CSSProperties, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  ChevronRight,
  Copy,
  ExternalLink,
  Gamepad2,
  Lock,
  LockOpen,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  AIR_ACTION_OPTIONS,
  ANALOG_SETTING_META,
  BUTTON_PALETTES,
  CONTROLLER_DEFAULTS,
  CONTROLLER_TYPES,
  DRAGDOWN_CONTROLS_URL,
  ITEM_GRAB_OPTIONS,
  RIGHT_STICK_OPTIONS,
  ROLL_SETTING_OPTIONS,
  areBindingsEqual,
  findActionForButton,
  formatControllerSummaryText,
  formatOnOff,
  getBindingRowsForController,
  getControllerDiffs,
  getResolvedControllerProfile,
} from '../data/controllerDefaults';
import { useLabStore } from '../store/useLabStore';
import type {
  AirActionOption,
  BindingActionKey,
  ControllerType,
  ItemGrabOption,
} from '../types/controller';
import {
  ButtonCapList,
  ControllerDiagram,
  ControllerSilhouetteSvg,
  getButtonCapStyle,
} from './ControllerDiagram';
import { ModalDialog } from './ModalDialog';

type ControllerSectionTab = 'visual' | 'customize' | 'controls' | 'analog' | 'advanced';

const CONTROLLER_PICKER_SUBTITLES: Record<ControllerType, string> = {
  gamecube: 'Default L-Stick 130% · DZ 20%',
  xbox: 'Default L-Stick 100% · DZ 20%',
  playstation: 'Default L-Stick 100% · DZ 20%',
  switch_pro: 'Default L-Stick 120% · DZ 10%',
  other: 'Standard gamepad · L-Stick 100%',
  keyboard: 'Arrows + customizable keys',
};

const SECTION_TABS: Array<{
  id: ControllerSectionTab;
  label: string;
  shortLabel: string;
  dotCls: string;
  activeCls: string;
  idleCls: string;
}> = [
    {
      id: 'visual',
      label: 'Visual',
      shortLabel: 'Visual',
      dotCls: 'bg-cyan-400',
      activeCls: 'bg-cyan-500/20 text-cyan-200 border-cyan-500/55 shadow-sm',
      idleCls: 'bg-slate-950/90 text-slate-400 border-slate-800 hover:text-cyan-200 hover:border-cyan-500/40',
    },
    {
      id: 'customize',
      label: 'Customize',
      shortLabel: 'Buttons',
      dotCls: 'bg-emerald-400',
      activeCls: 'bg-emerald-500/20 text-emerald-200 border-emerald-500/55 shadow-sm',
      idleCls: 'bg-slate-950/90 text-slate-400 border-slate-800 hover:text-emerald-200 hover:border-emerald-500/40',
    },
    {
      id: 'controls',
      label: 'Controls',
      shortLabel: 'Controls',
      dotCls: 'bg-amber-400',
      activeCls: 'bg-amber-500/20 text-amber-200 border-amber-500/55 shadow-sm',
      idleCls: 'bg-slate-950/90 text-slate-400 border-slate-800 hover:text-amber-200 hover:border-amber-500/40',
    },
    {
      id: 'analog',
      label: 'Analog',
      shortLabel: 'Analog',
      dotCls: 'bg-purple-400',
      activeCls: 'bg-purple-500/20 text-purple-200 border-purple-500/55 shadow-sm',
      idleCls: 'bg-slate-950/90 text-slate-400 border-slate-800 hover:text-purple-200 hover:border-purple-500/40',
    },
    {
      id: 'advanced',
      label: 'Advanced',
      shortLabel: 'Adv.',
      dotCls: 'bg-rose-400',
      activeCls: 'bg-rose-500/20 text-rose-200 border-rose-500/55 shadow-sm',
      idleCls: 'bg-slate-950/90 text-slate-400 border-slate-800 hover:text-rose-200 hover:border-rose-500/40',
    },
  ];

function OnOffRow({
  label,
  value,
  defaultValue,
  locked = false,
  onChange,
  onReset,
}: {
  label: string;
  value: boolean;
  defaultValue: boolean;
  locked?: boolean;
  onChange: (next: boolean) => void;
  onReset: () => void;
}) {
  const changed = value !== defaultValue;
  const labelId = useId();

  return (
    <div
      className={`px-3 py-2 flex items-center justify-between gap-2 border-l-2 transition ${changed ? 'bg-cyan-500/[0.06] border-l-cyan-400' : 'border-l-transparent'
        }`}
    >
      <div className="min-w-0 flex flex-wrap items-center gap-x-2 gap-y-0.5">
        <span id={labelId} className="text-xs sm:text-[13px] font-semibold text-slate-100">
          {label}
        </span>
        {changed && (
          <span className="font-mono text-[10px] text-slate-400">
            Default: {formatOnOff(defaultValue)}
          </span>
        )}
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        {changed && (
          <button
            type="button"
            disabled={locked}
            onClick={() => !locked && onReset()}
            aria-label={`Reset ${label} to ${formatOnOff(defaultValue)}`}
            title={`Reset to ${formatOnOff(defaultValue)}`}
            className={`min-w-[32px] min-h-[32px] rounded-lg text-slate-400 flex items-center justify-center transition ${
              locked
                ? 'opacity-30 pointer-events-none cursor-not-allowed'
                : 'hover:text-cyan-200 hover:bg-slate-800 cursor-pointer'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          role="switch"
          disabled={locked}
          aria-checked={value}
          aria-labelledby={labelId}
          onClick={() => !locked && onChange(!value)}
          className={`min-h-[36px] min-w-[74px] px-2.5 rounded-xl border font-mono text-xs font-extrabold flex items-center justify-between gap-2 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 ${
            locked ? 'pointer-events-none cursor-not-allowed opacity-75' : 'cursor-pointer'
          } ${value
              ? 'bg-cyan-500/20 border-cyan-400/70 text-cyan-100'
              : locked
                ? 'bg-slate-950 border-slate-700 text-slate-400'
                : 'bg-slate-950 border-slate-700 text-slate-400 hover:text-slate-200'
            }`}
        >
          <span>{value ? 'ON' : 'OFF'}</span>
          <span
            aria-hidden="true"
            className={`w-3.5 h-3.5 rounded-full transition-colors ${value ? 'bg-cyan-400' : 'bg-slate-600'
              }`}
          />
        </button>
      </div>
    </div>
  );
}

function NumericSettingRow({
  label,
  value,
  defaultValue,
  min,
  max,
  step,
  unit,
  warning,
  locked = false,
  onChange,
  onReset,
  onInteractStart,
  onInteractEnd,
}: {
  label: string;
  value: number;
  defaultValue: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  warning?: string;
  locked?: boolean;
  onChange: (next: number) => void;
  onReset: () => void;
  onInteractStart?: () => void;
  onInteractEnd?: () => void;
}) {
  const changed = value !== defaultValue;
  const inputId = useId();

  const clamp = (n: number) => Math.max(min, Math.min(max, Math.round(n)));
  const sliderStyle = {
    '--attr-min': String(min),
    '--attr-max': String(max),
    '--control-value': String(value),
  } as CSSProperties;

  return (
    <div
      className={`px-3 py-2.5 space-y-1 border-l-2 transition-colors ${changed ? 'bg-cyan-500/[0.06] border-l-cyan-400' : 'border-l-transparent'
        }`}
    >
      {/* Non-wrapping header row: Default subtitle & Reset slot are always reserved so slider never shifts mid-drag */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <label
            htmlFor={inputId}
            className="block text-xs sm:text-[13px] font-semibold text-slate-100 truncate"
          >
            {label}
          </label>
          <span
            className={`block font-mono text-[10px] tabular-nums leading-tight mt-0.5 truncate ${changed ? 'text-cyan-300/85' : 'text-slate-500'
              }`}
          >
            Default: {defaultValue}
            {unit}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => !locked && onReset()}
            disabled={!changed || locked}
            tabIndex={changed && !locked ? 0 : -1}
            aria-hidden={!changed}
            aria-label={`Reset ${label} to ${defaultValue}${unit}`}
            title={`Reset to ${defaultValue}${unit}`}
            className={`w-8 h-8 rounded-lg text-slate-400 flex items-center justify-center transition shrink-0 ${
              !changed
                ? 'invisible pointer-events-none'
                : locked
                  ? 'opacity-30 pointer-events-none cursor-not-allowed'
                  : 'opacity-100 hover:text-cyan-200 hover:bg-slate-800 cursor-pointer'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <div className="inline-flex items-center bg-slate-950 border border-slate-800 rounded-xl p-0.5 shrink-0">
            <button
              type="button"
              onClick={() => !locked && onChange(clamp(value - step))}
              disabled={locked || value <= min}
              aria-label={`Decrease ${label}`}
              className={`w-8 h-8 rounded-lg text-slate-300 disabled:opacity-30 font-mono text-sm font-bold flex items-center justify-center transition ${
                locked
                  ? 'pointer-events-none cursor-not-allowed'
                  : 'hover:bg-slate-800 hover:text-white cursor-pointer'
              }`}
            >
              −
            </button>
            <span
              className={`min-w-[50px] text-center font-mono text-xs sm:text-sm font-extrabold tabular-nums px-1 ${changed ? 'text-cyan-200' : 'text-slate-100'
                }`}
            >
              {value}
              {unit}
            </span>
            <button
              type="button"
              onClick={() => !locked && onChange(clamp(value + step))}
              disabled={locked || value >= max}
              aria-label={`Increase ${label}`}
              className={`w-8 h-8 rounded-lg text-slate-300 disabled:opacity-30 font-mono text-sm font-bold flex items-center justify-center transition ${
                locked
                  ? 'pointer-events-none cursor-not-allowed'
                  : 'hover:bg-slate-800 hover:text-white cursor-pointer'
              }`}
            >
              +
            </button>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <span className="font-mono text-[10px] text-slate-500 tabular-nums w-8 shrink-0">
          {min}
          {unit}
        </span>
        <input
          id={inputId}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          disabled={locked}
          aria-valuetext={`${value}${unit}`}
          style={sliderStyle}
          onPointerDown={() => !locked && onInteractStart?.()}
          onTouchStart={() => !locked && onInteractStart?.()}
          onKeyDown={(e) => {
            if (locked) return;
            if (
              [
                'ArrowLeft',
                'ArrowRight',
                'ArrowUp',
                'ArrowDown',
                'Home',
                'End',
                'PageUp',
                'PageDown',
              ].includes(e.key)
            ) {
              onInteractStart?.();
            }
          }}
          onKeyUp={() => onInteractEnd?.()}
          onBlur={() => onInteractEnd?.()}
          onChange={(e) => !locked && onChange(clamp(Number(e.target.value)))}
          className="lab-slider flex-1"
        />
        <span className="font-mono text-[10px] text-slate-500 tabular-nums w-9 text-right shrink-0">
          {max}
          {unit}
        </span>
      </div>

      {warning && (
        <div className="flex items-center gap-1.5 text-[11px] text-amber-300 font-medium">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{warning}</span>
        </div>
      )}
    </div>
  );
}

export function ControllerModal() {
  const open = useLabStore((s) => s.controllerModalOpen);
  const setOpen = useLabStore((s) => s.setControllerModalOpen);
  const settings = useLabStore((s) => s.controllerSettings);
  const setActiveController = useLabStore((s) => s.setActiveController);
  const setControllerSelected = useLabStore((s) => s.setControllerSelected);
  const setChangesOnly = useLabStore((s) => s.setControllerChangesOnly);
  const setLocked = useLabStore((s) => s.setControllerLocked);
  const setBinding = useLabStore((s) => s.setControllerBinding);
  const assignControllerButton = useLabStore((s) => s.assignControllerButton);
  const setControlVal = useLabStore((s) => s.setControllerControlValue);
  const setAnalogVal = useLabStore((s) => s.setControllerAnalogValue);
  const setAdvancedVal = useLabStore((s) => s.setControllerAdvancedValue);
  const resetActiveProfile = useLabStore((s) => s.resetActiveControllerProfile);
  const showToast = useLabStore((s) => s.showToast);

  const [activeTab, setActiveTab] = useState<ControllerSectionTab>('visual');
  const [editingAction, setEditingAction] = useState<BindingActionKey | null>(null);
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [customBtnInput, setCustomBtnInput] = useState('');
  const [actionResetConfirm, setActionResetConfirm] = useState(false);
  const [resetConfirm, setResetConfirm] = useState(false);
  const [activeSliderKey, setActiveSliderKey] = useState<string | null>(null);
  const [sheetDragOffsetY, setSheetDragOffsetY] = useState(0);

  const actionSheetRef = useRef<HTMLDialogElement>(null);
  const bodyScrollRef = useRef<HTMLDivElement>(null);
  const sheetDragStartYRef = useRef<number | null>(null);
  const tabButtonRefs = useRef<Partial<Record<ControllerSectionTab, HTMLButtonElement | null>>>({});
  const bodySwipeStartRef = useRef<{ x: number; y: number; ignored: boolean }>({
    x: 0,
    y: 0,
    ignored: true,
  });

  const controller = settings.activeController;
  const controllerSelected = settings.controllerSelected;
  const changesOnly = settings.changesOnly;
  const locked = settings.locked;

  const defaults = CONTROLLER_DEFAULTS[controller];
  const resolved = useMemo(
    () => getResolvedControllerProfile(settings, controller),
    [settings, controller]
  );
  const diffs = useMemo(() => getControllerDiffs(settings, controller), [settings, controller]);
  const bindingRows = useMemo(() => getBindingRowsForController(controller), [controller]);
  const actionLabelMap = useMemo(
    () => new Map(bindingRows.map((r) => [r.key, r.label])),
    [bindingRows]
  );
  const palette = BUTTON_PALETTES[controller];

  const controllerLabel =
    CONTROLLER_TYPES.find((c) => c.id === controller)?.label ?? controller;

  const visibleTabs = useMemo(
    () => SECTION_TABS.filter((t) => !(controller === 'keyboard' && t.id === 'analog')),
    [controller]
  );

  // Reset transient modal state cleanly when opening or switching controllers
  useEffect(() => {
    setEditingAction(null);
    setShowCustomInput(false);
    setCustomBtnInput('');
    setActionResetConfirm(false);
    setResetConfirm(false);
    setActiveSliderKey(null);
    setSheetDragOffsetY(0);
    if (open) {
      setActiveTab('visual');
    }
  }, [controller, open]);

  // Clear transient edit states when locking editing
  useEffect(() => {
    if (!locked) return;
    setEditingAction(null);
    setShowCustomInput(false);
    setCustomBtnInput('');
    setActionResetConfirm(false);
    setResetConfirm(false);
    setActiveSliderKey(null);
    setSheetDragOffsetY(0);
  }, [locked]);

  // Clear active slider tracking when Changes Only toggles or pointer/touch ends anywhere
  useEffect(() => {
    setActiveSliderKey(null);
  }, [changesOnly]);

  useEffect(() => {
    if (!activeSliderKey) return;
    const endDrag = () => setActiveSliderKey(null);
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    window.addEventListener('touchend', endDrag);
    window.addEventListener('touchcancel', endDrag);
    return () => {
      window.removeEventListener('pointerup', endDrag);
      window.removeEventListener('pointercancel', endDrag);
      window.removeEventListener('touchend', endDrag);
      window.removeEventListener('touchcancel', endDrag);
    };
  }, [activeSliderKey]);

  // Open/close native <dialog className="lab-sheet"> for action button editing
  useEffect(() => {
    const dialog = actionSheetRef.current;
    if (!dialog) return;
    if (editingAction && !dialog.open) {
      dialog.showModal();
    } else if (!editingAction && dialog.open) {
      dialog.close();
    }
  }, [editingAction]);

  // Light-dismiss fallback for browsers without native closedby="any" (e.g., Safari)
  useEffect(() => {
    const dialog = actionSheetRef.current;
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
      pressedOutside = e.target === dialog && isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && e.target === dialog && isOutside(e)) {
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

  useEffect(() => {
    if (controller === 'keyboard' && activeTab === 'analog') {
      setActiveTab('visual');
    }
  }, [controller, activeTab]);

  const sectionCounts = useMemo(
    () => ({
      customize: diffs.filter((d) => d.section === 'customize').length,
      controls: diffs.filter((d) => d.section === 'controls').length,
      analog: diffs.filter((d) => d.section === 'analog').length,
      advanced: diffs.filter((d) => d.section === 'advanced').length,
    }),
    [diffs]
  );

  const nonBindingDiffs = useMemo(
    () => diffs.filter((d) => d.section !== 'customize'),
    [diffs]
  );

  const openActionSheet = (action: BindingActionKey) => {
    if (locked) return;
    setEditingAction(action);
    setShowCustomInput(false);
    setCustomBtnInput('');
    setActionResetConfirm(false);
    setSheetDragOffsetY(0);
  };

  const selectSectionTab = (nextTab: ControllerSectionTab) => {
    setActiveTab(nextTab);
    bodyScrollRef.current?.scrollTo({ top: 0 });
  };

  const handleTabListKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    const currentId = target?.getAttribute('data-ctrl-tab') as ControllerSectionTab | null;
    if (!currentId) return;
    const idx = visibleTabs.findIndex((t) => t.id === currentId);
    if (idx === -1) return;

    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % visibleTabs.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + visibleTabs.length) % visibleTabs.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = visibleTabs.length - 1;

    if (nextIdx !== null) {
      e.preventDefault();
      const nextTab = visibleTabs[nextIdx].id;
      selectSectionTab(nextTab);
      tabButtonRefs.current[nextTab]?.focus();
    }
  };

  // Horizontal touch swipe inside controller modal body to switch between Visual / Customize / Controls / Analog / Advanced
  const handleBodyTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!controllerSelected || changesOnly || e.touches.length !== 1) {
      bodySwipeStartRef.current = { x: 0, y: 0, ignored: true };
      return;
    }
    const target = e.target as HTMLElement | null;
    if (!target || target.closest('[data-no-swipe]')) {
      bodySwipeStartRef.current = { x: 0, y: 0, ignored: true };
      return;
    }

    const inputEl = target.closest('input, textarea, select') as
      | HTMLInputElement
      | HTMLTextAreaElement
      | HTMLSelectElement
      | null;
    if (inputEl && !inputEl.disabled) {
      bodySwipeStartRef.current = { x: 0, y: 0, ignored: true };
      return;
    }

    // Do not hijack swipe if an ancestor inside the modal body scrolls horizontally
    let node: HTMLElement | null = target;
    while (node && node !== bodyScrollRef.current) {
      if (node.scrollWidth > node.clientWidth + 4) {
        const overflowX = window.getComputedStyle(node).overflowX;
        if (overflowX === 'auto' || overflowX === 'scroll') {
          bodySwipeStartRef.current = { x: 0, y: 0, ignored: true };
          return;
        }
      }
      node = node.parentElement;
    }

    bodySwipeStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
      ignored: false,
    };
  };

  const handleBodyTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (bodySwipeStartRef.current.ignored || !e.changedTouches.length) return;
    const dx = e.changedTouches[0].clientX - bodySwipeStartRef.current.x;
    const dy = e.changedTouches[0].clientY - bodySwipeStartRef.current.y;
    bodySwipeStartRef.current = { x: 0, y: 0, ignored: true };

    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      const curIdx = visibleTabs.findIndex((t) => t.id === activeTab);
      if (curIdx === -1) return;
      if (dx < 0 && curIdx < visibleTabs.length - 1) {
        selectSectionTab(visibleTabs[curIdx + 1].id);
      } else if (dx > 0 && curIdx > 0) {
        selectSectionTab(visibleTabs[curIdx - 1].id);
      }
    }
  };

  const handleBodyTouchCancel = () => {
    bodySwipeStartRef.current = { x: 0, y: 0, ignored: true };
  };

  const closeActionSheet = () => {
    setEditingAction(null);
    setShowCustomInput(false);
    setCustomBtnInput('');
    setActionResetConfirm(false);
    setSheetDragOffsetY(0);
  };

  const handleActionSheetTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('input')) return;
    if (e.touches.length !== 1) return;
    sheetDragStartYRef.current = e.touches[0].clientY;
  };

  const handleActionSheetTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (sheetDragStartYRef.current === null || e.touches.length !== 1) return;
    const delta = e.touches[0].clientY - sheetDragStartYRef.current;
    if (delta > 0) {
      setSheetDragOffsetY(Math.min(delta, 200));
    }
  };

  const handleActionSheetTouchEnd = () => {
    if (sheetDragStartYRef.current === null) return;
    sheetDragStartYRef.current = null;
    if (sheetDragOffsetY > 72) {
      closeActionSheet();
    } else {
      setSheetDragOffsetY(0);
    }
  };

  const toggleButtonForAction = (action: BindingActionKey, btn: string) => {
    setActionResetConfirm(false);
    const current = resolved.bindings[action] || [];
    if (current.some((b) => b.toLowerCase() === btn.toLowerCase())) {
      setBinding(
        action,
        current.filter((b) => b.toLowerCase() !== btn.toLowerCase())
      );
    } else if (current.length < 4) {
      setBinding(action, [...current, btn]);
    } else {
      showToast('Up to 4 buttons per action.', 'error');
    }
  };

  const handleAddCustomButton = (action: BindingActionKey) => {
    const clean = customBtnInput.trim();
    if (!clean) return;
    setActionResetConfirm(false);
    const current = resolved.bindings[action] || [];
    if (!current.some((b) => b.toLowerCase() === clean.toLowerCase())) {
      if (current.length >= 4) {
        showToast('Up to 4 buttons per action.', 'error');
        return;
      }
      setBinding(action, [...current, clean]);
    }
    setCustomBtnInput('');
    setShowCustomInput(false);
  };

  const handleResetAction = (action: BindingActionKey) => {
    if (!actionResetConfirm) {
      setActionResetConfirm(true);
      return;
    }
    const defBtns = defaults.bindings[action] || [];
    setBinding(action, defBtns);
    closeActionSheet();
    const label = actionLabelMap.get(action) ?? action;
    showToast(`Reset ${label} to default.`);
  };

  const handlePickController = (type: ControllerType) => {
    setActiveController(type);
    setActiveTab('visual');
  };

  const handleCopySummary = async () => {
    const text = formatControllerSummaryText(settings);
    try {
      await navigator.clipboard.writeText(text);
      showToast('Copied controller setup summary.');
    } catch {
      showToast('Could not copy to clipboard.', 'error');
    }
  };

  const handleReset = () => {
    if (locked) return;
    if (!resetConfirm) {
      setResetConfirm(true);
      return;
    }
    resetActiveProfile();
    setResetConfirm(false);
    setEditingAction(null);
    showToast(`Reset ${controllerLabel} settings to RoA2 defaults.`);
  };

  const renderCustomizeList = (onlyChanged: boolean) => {
    const rows = onlyChanged
      ? bindingRows.filter(
        (r) => !areBindingsEqual(defaults.bindings[r.key], resolved.bindings[r.key])
      )
      : bindingRows;

    return (
      <div className="bg-slate-950/85 border border-slate-800 rounded-2xl overflow-hidden">
        <div className="px-3.5 py-2.5 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-300 min-w-0 truncate">
            <span className="truncate">Controls</span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
            <span className="truncate">Customize Controls</span>
          </div>
          <span
            className={`font-mono text-[10px] font-bold px-1.5 py-0.5 rounded border tabular-nums shrink-0 whitespace-nowrap ${sectionCounts.customize > 0
                ? 'bg-emerald-500/15 text-emerald-200 border-emerald-500/35'
                : 'bg-slate-950/60 text-slate-500 border-slate-800'
              }`}
          >
            {sectionCounts.customize > 0 ? `${sectionCounts.customize} changed` : 'Default'}
          </span>
        </div>

        <div className="p-3 grid grid-cols-2 gap-2">
          {rows.map((row) => {
            const defBtns = defaults.bindings[row.key] || [];
            const curBtns = resolved.bindings[row.key] || [];
            const changed = !areBindingsEqual(defBtns, curBtns);
            const active = editingAction === row.key;

            return (
              <button
                key={row.key}
                type="button"
                disabled={locked}
                aria-expanded={active}
                onClick={() => openActionSheet(row.key)}
                className={`min-h-[44px] px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition ${
                  locked ? 'pointer-events-none cursor-default' : 'cursor-pointer'
                } ${active
                    ? 'bg-cyan-500/20 border-cyan-400 text-cyan-100 shadow-sm'
                    : changed
                      ? locked
                        ? 'bg-cyan-500/[0.09] border-cyan-500/50 text-slate-100'
                        : 'bg-cyan-500/[0.09] border-cyan-500/50 text-slate-100 hover:border-cyan-400'
                      : locked
                        ? 'bg-slate-950 border-slate-800 text-slate-200'
                        : 'bg-slate-950 border-slate-800 text-slate-200 hover:border-slate-600 hover:text-white'
                  }`}
              >
                <span className="text-xs font-bold truncate">{row.label}</span>
                <span
                  className={`font-mono text-[10.5px] shrink-0 truncate max-w-[78px] ${curBtns.length === 0
                      ? 'text-slate-600'
                      : changed
                        ? 'text-cyan-200 font-extrabold'
                        : 'text-slate-400 font-bold'
                    }`}
                >
                  {curBtns.length > 0 ? curBtns.join(' · ') : '—'}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const renderControlsList = (onlyChanged: boolean) => {
    const show = (changed: boolean) => !onlyChanged || changed;
    return (
      <div className="bg-slate-950/85 border border-slate-800 rounded-2xl overflow-hidden">
        <div className="px-3.5 py-2.5 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-amber-300 truncate">Controls</span>
          <span
            className={`font-mono text-[10px] font-bold px-1.5 py-0.5 rounded border tabular-nums shrink-0 whitespace-nowrap ${sectionCounts.controls > 0
                ? 'bg-amber-500/15 text-amber-200 border-amber-500/35'
                : 'bg-slate-950/60 text-slate-500 border-slate-800'
              }`}
          >
            {sectionCounts.controls > 0 ? `${sectionCounts.controls} changed` : 'Default'}
          </span>
        </div>
        <div className="divide-y divide-slate-800/75">
          {show(resolved.controls.tapJump !== defaults.controls.tapJump) && (
            <OnOffRow
              label="Tap Jump"
              value={resolved.controls.tapJump}
              defaultValue={defaults.controls.tapJump}
              locked={locked}
              onChange={(v) => setControlVal('tapJump', v)}
              onReset={() => setControlVal('tapJump', defaults.controls.tapJump)}
            />
          )}
          {show(resolved.controls.tapWalljump !== defaults.controls.tapWalljump) && (
            <OnOffRow
              label="Tap Walljump"
              value={resolved.controls.tapWalljump}
              defaultValue={defaults.controls.tapWalljump}
              locked={locked}
              onChange={(v) => setControlVal('tapWalljump', v)}
              onReset={() => setControlVal('tapWalljump', defaults.controls.tapWalljump)}
            />
          )}
          {show(resolved.controls.tapStrong !== defaults.controls.tapStrong) && (
            <OnOffRow
              label="Tap Strong"
              value={resolved.controls.tapStrong}
              defaultValue={defaults.controls.tapStrong}
              locked={locked}
              onChange={(v) => setControlVal('tapStrong', v)}
              onReset={() => setControlVal('tapStrong', defaults.controls.tapStrong)}
            />
          )}
          {show(resolved.controls.rightStick !== defaults.controls.rightStick) && (
            <div
              className={`px-3 py-2.5 space-y-2 transition ${resolved.controls.rightStick !== defaults.controls.rightStick
                  ? 'bg-cyan-500/[0.06] border-l-2 border-l-cyan-400'
                  : ''
                }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span className="text-xs sm:text-[13px] font-semibold text-slate-100">
                    Right Stick
                  </span>
                  {resolved.controls.rightStick !== defaults.controls.rightStick && (
                    <span className="font-mono text-[10px] text-slate-400">
                      Default: {defaults.controls.rightStick}
                    </span>
                  )}
                </div>
                {resolved.controls.rightStick !== defaults.controls.rightStick && (
                  <button
                    type="button"
                    disabled={locked}
                    onClick={() => !locked && setControlVal('rightStick', defaults.controls.rightStick)}
                    aria-label="Reset Right Stick to default"
                    title={`Reset to ${defaults.controls.rightStick}`}
                    className={`min-w-[32px] min-h-[32px] rounded-lg text-slate-400 flex items-center justify-center transition ${
                      locked
                        ? 'opacity-30 pointer-events-none cursor-not-allowed'
                        : 'hover:text-cyan-200 hover:bg-slate-800 cursor-pointer'
                    }`}
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
              <div
                role="group"
                aria-label="Right Stick mode"
                className="grid grid-cols-3 sm:grid-cols-5 gap-1"
              >
                {RIGHT_STICK_OPTIONS.map((opt) => {
                  const active = resolved.controls.rightStick === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={locked}
                      aria-pressed={active}
                      onClick={() => !locked && setControlVal('rightStick', opt)}
                      className={`min-h-[36px] px-2 rounded-lg border font-mono text-[11px] font-extrabold transition ${
                        locked ? 'pointer-events-none cursor-not-allowed' : 'cursor-pointer'
                      } ${active
                          ? 'bg-amber-500/20 border-amber-400 text-amber-100 shadow-sm'
                          : locked
                            ? 'bg-slate-900 border-slate-800 text-slate-500 opacity-65'
                            : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          {show(resolved.controls.rumble !== defaults.controls.rumble) && (
            <OnOffRow
              label="Rumble"
              value={resolved.controls.rumble}
              defaultValue={defaults.controls.rumble}
              locked={locked}
              onChange={(v) => setControlVal('rumble', v)}
              onReset={() => setControlVal('rumble', defaults.controls.rumble)}
            />
          )}
        </div>
      </div>
    );
  };

  const renderAnalogList = (onlyChanged: boolean) => {
    const show = (changed: boolean) => !onlyChanged || changed;
    return (
      <div className="bg-slate-950/85 border border-slate-800 rounded-2xl overflow-hidden">
        <div className="px-3.5 py-2.5 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-purple-300 min-w-0 truncate">
            <span className="truncate">Advanced Controls</span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
            <span className="truncate">Analog Settings</span>
          </div>
          <span
            className={`font-mono text-[10px] font-bold px-1.5 py-0.5 rounded border tabular-nums shrink-0 whitespace-nowrap ${sectionCounts.analog > 0
                ? 'bg-purple-500/15 text-purple-200 border-purple-500/35'
                : 'bg-slate-950/60 text-slate-500 border-slate-800'
              }`}
          >
            {sectionCounts.analog > 0 ? `${sectionCounts.analog} changed` : 'Default'}
          </span>
        </div>
        <div className="divide-y divide-slate-800/75">
          {ANALOG_SETTING_META.map((meta) => {
            const val = resolved.analog[meta.key];
            const defVal = defaults.analog[meta.key];
            const sliderKey = `analog:${meta.key}`;
            if (!show(val !== defVal || activeSliderKey === sliderKey)) return null;
            const warn =
              meta.key === 'leftStickSensitivity' && val < 100 ? meta.note : undefined;
            return (
              <NumericSettingRow
                key={meta.key}
                label={meta.label}
                value={val}
                defaultValue={defVal}
                min={meta.min}
                max={meta.max}
                step={meta.step}
                unit={meta.unit}
                warning={warn}
                locked={locked}
                onChange={(next) => setAnalogVal(meta.key, next)}
                onReset={() => setAnalogVal(meta.key, defVal)}
                onInteractStart={() => setActiveSliderKey(sliderKey)}
                onInteractEnd={() => setActiveSliderKey(null)}
              />
            );
          })}
        </div>
      </div>
    );
  };

  const renderAdvancedList = (onlyChanged: boolean) => {
    const show = (changed: boolean) => !onlyChanged || changed;
    return (
      <div className="bg-slate-950/85 border border-slate-800 rounded-2xl overflow-hidden">
        <div className="px-3.5 py-2.5 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-rose-300 truncate">Advanced Controls</span>
          <span
            className={`font-mono text-[10px] font-bold px-1.5 py-0.5 rounded border tabular-nums shrink-0 whitespace-nowrap ${sectionCounts.advanced > 0
                ? 'bg-rose-500/15 text-rose-200 border-rose-500/35'
                : 'bg-slate-950/60 text-slate-500 border-slate-800'
              }`}
          >
            {sectionCounts.advanced > 0 ? `${sectionCounts.advanced} changed` : 'Default'}
          </span>
        </div>
        <div className="divide-y divide-slate-800/75">
          {show(resolved.advanced.dpadMovement !== defaults.advanced.dpadMovement) && (
            <OnOffRow
              label="Dpad Movement"
              value={resolved.advanced.dpadMovement}
              defaultValue={defaults.advanced.dpadMovement}
              locked={locked}
              onChange={(v) => setAdvancedVal('dpadMovement', v)}
              onReset={() => setAdvancedVal('dpadMovement', defaults.advanced.dpadMovement)}
            />
          )}
          {show(resolved.advanced.autoWalk !== defaults.advanced.autoWalk) && (
            <OnOffRow
              label="Auto Walk"
              value={resolved.advanced.autoWalk}
              defaultValue={defaults.advanced.autoWalk}
              locked={locked}
              onChange={(v) => setAdvancedVal('autoWalk', v)}
              onReset={() => setAdvancedVal('autoWalk', defaults.advanced.autoWalk)}
            />
          )}
          {show(resolved.advanced.doubleTapDash !== defaults.advanced.doubleTapDash) && (
            <OnOffRow
              label="Double Tap Dash"
              value={resolved.advanced.doubleTapDash}
              defaultValue={defaults.advanced.doubleTapDash}
              locked={locked}
              onChange={(v) => setAdvancedVal('doubleTapDash', v)}
              onReset={() => setAdvancedVal('doubleTapDash', defaults.advanced.doubleTapDash)}
            />
          )}

          {show(resolved.advanced.airGrab !== defaults.advanced.airGrab) && (
            <div
              className={`px-3 py-2 flex items-center justify-between gap-2 transition ${resolved.advanced.airGrab !== defaults.advanced.airGrab
                  ? 'bg-cyan-500/[0.06] border-l-2 border-l-cyan-400'
                  : ''
                }`}
            >
              <div className="min-w-0 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <label
                  htmlFor="ctrlAirGrab"
                  className="text-xs sm:text-[13px] font-semibold text-slate-100"
                >
                  Air Grab
                </label>
                {resolved.advanced.airGrab !== defaults.advanced.airGrab && (
                  <span className="font-mono text-[10px] text-slate-400">
                    Default: {defaults.advanced.airGrab}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {resolved.advanced.airGrab !== defaults.advanced.airGrab && (
                  <button
                    type="button"
                    disabled={locked}
                    onClick={() => !locked && setAdvancedVal('airGrab', defaults.advanced.airGrab)}
                    aria-label="Reset Air Grab to default"
                    className={`min-w-[32px] min-h-[32px] rounded-lg text-slate-400 flex items-center justify-center transition ${
                      locked
                        ? 'opacity-30 pointer-events-none cursor-not-allowed'
                        : 'hover:text-cyan-200 hover:bg-slate-800 cursor-pointer'
                    }`}
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
                <select
                  id="ctrlAirGrab"
                  disabled={locked}
                  value={resolved.advanced.airGrab}
                  onChange={(e) => !locked && setAdvancedVal('airGrab', e.target.value as AirActionOption)}
                  className={`min-h-[38px] px-2.5 rounded-xl bg-slate-900 border border-slate-700 focus:border-cyan-400 focus:outline-none font-mono text-xs font-bold text-slate-100 ${
                    locked ? 'pointer-events-none cursor-not-allowed opacity-75' : 'cursor-pointer'
                  }`}
                >
                  {AIR_ACTION_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {show(resolved.advanced.airParry !== defaults.advanced.airParry) && (
            <div
              className={`px-3 py-2 flex items-center justify-between gap-2 transition ${resolved.advanced.airParry !== defaults.advanced.airParry
                  ? 'bg-cyan-500/[0.06] border-l-2 border-l-cyan-400'
                  : ''
                }`}
            >
              <div className="min-w-0 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <label
                  htmlFor="ctrlAirParry"
                  className="text-xs sm:text-[13px] font-semibold text-slate-100"
                >
                  Air Parry
                </label>
                {resolved.advanced.airParry !== defaults.advanced.airParry && (
                  <span className="font-mono text-[10px] text-slate-400">
                    Default: {defaults.advanced.airParry}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {resolved.advanced.airParry !== defaults.advanced.airParry && (
                  <button
                    type="button"
                    disabled={locked}
                    onClick={() => !locked && setAdvancedVal('airParry', defaults.advanced.airParry)}
                    aria-label="Reset Air Parry to default"
                    className={`min-w-[32px] min-h-[32px] rounded-lg text-slate-400 flex items-center justify-center transition ${
                      locked
                        ? 'opacity-30 pointer-events-none cursor-not-allowed'
                        : 'hover:text-cyan-200 hover:bg-slate-800 cursor-pointer'
                    }`}
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
                <select
                  id="ctrlAirParry"
                  disabled={locked}
                  value={resolved.advanced.airParry}
                  onChange={(e) => !locked && setAdvancedVal('airParry', e.target.value as AirActionOption)}
                  className={`min-h-[38px] px-2.5 rounded-xl bg-slate-900 border border-slate-700 focus:border-cyan-400 focus:outline-none font-mono text-xs font-bold text-slate-100 ${
                    locked ? 'pointer-events-none cursor-not-allowed opacity-75' : 'cursor-pointer'
                  }`}
                >
                  {AIR_ACTION_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {show(resolved.advanced.itemGrabToss !== defaults.advanced.itemGrabToss) && (
            <div
              className={`px-3 py-2 flex items-center justify-between gap-2 transition ${resolved.advanced.itemGrabToss !== defaults.advanced.itemGrabToss
                  ? 'bg-cyan-500/[0.06] border-l-2 border-l-cyan-400'
                  : ''
                }`}
            >
              <div className="min-w-0 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <label
                  htmlFor="ctrlItemGrab"
                  className="text-xs sm:text-[13px] font-semibold text-slate-100"
                >
                  Item Grab/Toss
                </label>
                {resolved.advanced.itemGrabToss !== defaults.advanced.itemGrabToss && (
                  <span className="font-mono text-[10px] text-slate-400">
                    Default: {defaults.advanced.itemGrabToss}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {resolved.advanced.itemGrabToss !== defaults.advanced.itemGrabToss && (
                  <button
                    type="button"
                    disabled={locked}
                    onClick={() => !locked && setAdvancedVal('itemGrabToss', defaults.advanced.itemGrabToss)}
                    aria-label="Reset Item Grab/Toss to default"
                    className={`min-w-[32px] min-h-[32px] rounded-lg text-slate-400 flex items-center justify-center transition ${
                      locked
                        ? 'opacity-30 pointer-events-none cursor-not-allowed'
                        : 'hover:text-cyan-200 hover:bg-slate-800 cursor-pointer'
                    }`}
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
                <select
                  id="ctrlItemGrab"
                  disabled={locked}
                  value={resolved.advanced.itemGrabToss}
                  onChange={(e) =>
                    !locked && setAdvancedVal('itemGrabToss', e.target.value as ItemGrabOption)
                  }
                  className={`min-h-[38px] px-2.5 rounded-xl bg-slate-900 border border-slate-700 focus:border-cyan-400 focus:outline-none font-mono text-xs font-bold text-slate-100 ${
                    locked ? 'pointer-events-none cursor-not-allowed opacity-75' : 'cursor-pointer'
                  }`}
                >
                  {ITEM_GRAB_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {show(
            resolved.advanced.disableAttackItemPickup !== defaults.advanced.disableAttackItemPickup
          ) && (
              <OnOffRow
                label="Disable Attack Item Pickup"
                value={resolved.advanced.disableAttackItemPickup}
                defaultValue={defaults.advanced.disableAttackItemPickup}
                locked={locked}
                onChange={(v) => setAdvancedVal('disableAttackItemPickup', v)}
                onReset={() =>
                  setAdvancedVal('disableAttackItemPickup', defaults.advanced.disableAttackItemPickup)
                }
              />
            )}
          {show(resolved.advanced.autoShorthopAerial !== defaults.advanced.autoShorthopAerial) && (
            <OnOffRow
              label="Auto Shorthop Aerial"
              value={resolved.advanced.autoShorthopAerial}
              defaultValue={defaults.advanced.autoShorthopAerial}
              locked={locked}
              onChange={(v) => setAdvancedVal('autoShorthopAerial', v)}
              onReset={() =>
                setAdvancedVal('autoShorthopAerial', defaults.advanced.autoShorthopAerial)
              }
            />
          )}
          {show(resolved.advanced.noAirdodgeInTumble !== defaults.advanced.noAirdodgeInTumble) && (
            <OnOffRow
              label="No Airdodge in Tumble"
              value={resolved.advanced.noAirdodgeInTumble}
              defaultValue={defaults.advanced.noAirdodgeInTumble}
              locked={locked}
              onChange={(v) => setAdvancedVal('noAirdodgeInTumble', v)}
              onReset={() =>
                setAdvancedVal('noAirdodgeInTumble', defaults.advanced.noAirdodgeInTumble)
              }
            />
          )}
          {show(resolved.advanced.suppressDashAttack !== defaults.advanced.suppressDashAttack) && (
            <OnOffRow
              label="Suppress Dash Attack"
              value={resolved.advanced.suppressDashAttack}
              defaultValue={defaults.advanced.suppressDashAttack}
              locked={locked}
              onChange={(v) => setAdvancedVal('suppressDashAttack', v)}
              onReset={() =>
                setAdvancedVal('suppressDashAttack', defaults.advanced.suppressDashAttack)
              }
            />
          )}

          {show(resolved.advanced.rollSetting !== defaults.advanced.rollSetting) && (
            <div
              className={`px-3 py-2.5 space-y-2 transition ${resolved.advanced.rollSetting !== defaults.advanced.rollSetting
                  ? 'bg-cyan-500/[0.06] border-l-2 border-l-cyan-400'
                  : ''
                }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span className="text-xs sm:text-[13px] font-semibold text-slate-100">
                    Roll Setting
                  </span>
                  {resolved.advanced.rollSetting !== defaults.advanced.rollSetting && (
                    <span className="font-mono text-[10px] text-slate-400">
                      Default: {defaults.advanced.rollSetting}
                    </span>
                  )}
                </div>
                {resolved.advanced.rollSetting !== defaults.advanced.rollSetting && (
                  <button
                    type="button"
                    disabled={locked}
                    onClick={() => !locked && setAdvancedVal('rollSetting', defaults.advanced.rollSetting)}
                    aria-label="Reset Roll Setting to default"
                    className={`min-w-[32px] min-h-[32px] rounded-lg text-slate-400 flex items-center justify-center transition ${
                      locked
                        ? 'opacity-30 pointer-events-none cursor-not-allowed'
                        : 'hover:text-cyan-200 hover:bg-slate-800 cursor-pointer'
                    }`}
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
              <div
                role="group"
                aria-label="Roll Setting"
                className="grid grid-cols-2 sm:grid-cols-4 gap-1"
              >
                {ROLL_SETTING_OPTIONS.map((opt) => {
                  const active = resolved.advanced.rollSetting === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={locked}
                      aria-pressed={active}
                      onClick={() => !locked && setAdvancedVal('rollSetting', opt)}
                      className={`min-h-[36px] px-2 rounded-lg border font-mono text-[10.5px] font-extrabold leading-tight transition ${
                        locked ? 'pointer-events-none cursor-not-allowed' : 'cursor-pointer'
                      } ${active
                          ? 'bg-rose-500/20 border-rose-400 text-rose-100 shadow-sm'
                          : locked
                            ? 'bg-slate-900 border-slate-800 text-slate-500 opacity-65'
                            : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {show(resolved.advanced.diAssist !== defaults.advanced.diAssist) && (
            <OnOffRow
              label="DI Assist"
              value={resolved.advanced.diAssist}
              defaultValue={defaults.advanced.diAssist}
              locked={locked}
              onChange={(v) => setAdvancedVal('diAssist', v)}
              onReset={() => setAdvancedVal('diAssist', defaults.advanced.diAssist)}
            />
          )}
          {show(resolved.advanced.wavedashAssist !== defaults.advanced.wavedashAssist) && (
            <OnOffRow
              label="Wavedash Assist"
              value={resolved.advanced.wavedashAssist}
              defaultValue={defaults.advanced.wavedashAssist}
              locked={locked}
              onChange={(v) => setAdvancedVal('wavedashAssist', v)}
              onReset={() => setAdvancedVal('wavedashAssist', defaults.advanced.wavedashAssist)}
            />
          )}
          {show(
            resolved.advanced.airdodgeRoundingAngle !== defaults.advanced.airdodgeRoundingAngle ||
              activeSliderKey === 'advanced:airdodgeRoundingAngle'
          ) && (
              <NumericSettingRow
                label="Airdodge Rounding Angle"
                value={resolved.advanced.airdodgeRoundingAngle}
                defaultValue={defaults.advanced.airdodgeRoundingAngle}
                min={0}
                max={45}
                step={1}
                unit="°"
                locked={locked}
                onChange={(v) => setAdvancedVal('airdodgeRoundingAngle', v)}
                onReset={() =>
                  setAdvancedVal('airdodgeRoundingAngle', defaults.advanced.airdodgeRoundingAngle)
                }
                onInteractStart={() => setActiveSliderKey('advanced:airdodgeRoundingAngle')}
                onInteractEnd={() => setActiveSliderKey(null)}
              />
            )}
          {show(resolved.advanced.holdToTaunt !== defaults.advanced.holdToTaunt) && (
            <OnOffRow
              label="Hold to Taunt"
              value={resolved.advanced.holdToTaunt}
              defaultValue={defaults.advanced.holdToTaunt}
              locked={locked}
              onChange={(v) => setAdvancedVal('holdToTaunt', v)}
              onReset={() => setAdvancedVal('holdToTaunt', defaults.advanced.holdToTaunt)}
            />
          )}
        </div>
      </div>
    );
  };

  return (
    <ModalDialog
      open={open}
      onClose={() => setOpen(false)}
      ariaLabelledBy="controllerModalTitle"
      className="w-full max-w-3xl"
    >
      {/* Modal Header */}
      <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-8 h-8 rounded-lg bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 flex items-center justify-center shrink-0">
            <Gamepad2 className="w-4 h-4" aria-hidden="true" />
          </span>
          <h1 id="controllerModalTitle" className="font-bold text-base text-slate-100 truncate">
            My Controller Settings
          </h1>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {controllerSelected && (
            <button
              type="button"
              onClick={handleCopySummary}
              title="Copy setup summary"
              aria-label="Copy setup summary"
              className="min-w-[38px] min-h-[38px] px-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Copy</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close controller settings"
            className="min-w-[40px] min-h-[40px] rounded-xl bg-slate-800/80 hover:bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Sub-Bar Directly Below Title: Changes Only (left) + Lock Toggle (center) + Controller Picker (right) */}
      {controllerSelected && (
        <div className="px-3 sm:px-4 py-2 border-b border-slate-800 bg-slate-900/65 grid grid-cols-[1fr_auto_1fr] items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            aria-pressed={changesOnly}
            onClick={() => setChangesOnly(!changesOnly)}
            className={`justify-self-start min-h-[36px] px-2 sm:px-3 rounded-xl border text-xs font-extrabold inline-flex items-center gap-1.5 transition whitespace-nowrap cursor-pointer ${changesOnly
                ? 'bg-cyan-500/20 border-cyan-400 text-cyan-100 shadow-sm'
                : 'bg-slate-950/90 border-slate-700 text-slate-300 hover:text-white hover:border-slate-500'
              }`}
          >
            <span>Changes Only</span>
            <span
              className={`min-w-[20px] text-center font-mono text-[10.5px] px-1.5 py-0.5 rounded tabular-nums ${changesOnly
                  ? 'bg-cyan-500/30 text-cyan-100'
                  : 'bg-slate-800 text-slate-300'
                }`}
            >
              {diffs.length}
            </span>
          </button>

          <button
            id="controllerLockBtn"
            type="button"
            aria-pressed={locked}
            aria-label={locked ? 'Unlock controller settings' : 'Lock controller settings'}
            title={locked ? 'Locked (read-only) — tap to unlock editing' : 'Lock settings (read-only)'}
            onClick={() => setLocked(!locked)}
            className={`justify-self-center min-w-[36px] min-h-[36px] px-2 rounded-xl border inline-flex items-center justify-center transition cursor-pointer ${locked
                ? 'bg-amber-500/20 border-amber-400/80 text-amber-200 shadow-sm shadow-amber-950/50'
                : 'bg-slate-950/90 border-slate-700 text-slate-400 hover:text-slate-100 hover:border-slate-500'
              }`}
          >
            {locked ? (
              <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <LockOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setControllerSelected(false)}
            title="Switch controller type"
            className="justify-self-end min-h-[36px] px-2.5 sm:px-3 rounded-xl bg-slate-950/90 hover:bg-slate-800 border border-slate-700 hover:border-cyan-500/50 text-cyan-200 font-mono text-xs font-bold inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{controllerLabel}</span>
            <ArrowLeftRight className="w-3.5 h-3.5 opacity-75 shrink-0" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Color-Coded Section Swapper Tabs (fixed height so count badges never shift sliders below) */}
      {controllerSelected && !changesOnly && (
        <div
          role="tablist"
          aria-label="Controller setting groups"
          onKeyDown={handleTabListKeyDown}
          className={`px-3 py-2 border-b border-slate-800 bg-slate-950/75 grid gap-1.5 shrink-0 ${visibleTabs.length === 4 ? 'grid-cols-4' : 'grid-cols-5'
            }`}
        >
          {visibleTabs.map((t) => {
            const active = activeTab === t.id;
            const count =
              t.id === 'customize'
                ? sectionCounts.customize
                : t.id === 'controls'
                  ? sectionCounts.controls
                  : t.id === 'analog'
                    ? sectionCounts.analog
                    : t.id === 'advanced'
                      ? sectionCounts.advanced
                      : 0;

            return (
              <button
                key={t.id}
                ref={(el) => {
                  tabButtonRefs.current[t.id] = el;
                }}
                id={`ctrl-tab-${t.id}`}
                type="button"
                role="tab"
                data-ctrl-tab={t.id}
                aria-selected={active}
                tabIndex={active ? 0 : -1}
                onClick={() => selectSectionTab(t.id)}
                className={`controller-tab relative h-[38px] px-1 sm:px-2.5 rounded-xl text-[11px] sm:text-xs font-extrabold border transition flex items-center justify-center gap-1 sm:gap-1.5 whitespace-nowrap cursor-pointer ${active ? t.activeCls : t.idleCls
                  }`}
              >
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${t.dotCls}`}
                  aria-hidden="true"
                />
                <span className="sm:hidden truncate">{t.shortLabel}</span>
                <span className="hidden sm:inline truncate">{t.label}</span>
                {count > 0 && (
                  <span className="absolute -top-1.5 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-slate-950 border border-cyan-400/70 text-cyan-200 font-mono text-[9.5px] font-extrabold leading-none flex items-center justify-center tabular-nums shadow-sm">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Modal Scrollable Body (Swipe left/right to switch views) */}
      <div
        ref={bodyScrollRef}
        onTouchStart={handleBodyTouchStart}
        onTouchEnd={handleBodyTouchEnd}
        onTouchCancel={handleBodyTouchCancel}
        className="flex-1 overflow-y-auto thin-scroll touch-pan-y p-4 space-y-4"
      >
        {!controllerSelected ? (
          /* STEP 1: Choose Your Controller First */
          <div className="space-y-4">
            <div className="space-y-1">
              <h2 className="text-sm font-extrabold text-slate-100">
                Choose your controller
              </h2>
              <p className="text-xs text-slate-400">
                Pick the controller you play Rivals of Aether II on to load its exact defaults and
                visual layout.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {CONTROLLER_TYPES.map((c) => {
                const savedDiffCount = getControllerDiffs(settings, c.id).length;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handlePickController(c.id)}
                    className={`group relative rounded-2xl border p-3 text-left flex flex-col items-center gap-2 transition active:scale-[0.98] cursor-pointer ${savedDiffCount > 0
                        ? 'bg-cyan-950/20 border-cyan-500/45 hover:border-cyan-400'
                        : 'bg-slate-950/85 border-slate-800 hover:border-cyan-500/50 hover:bg-slate-900/90'
                      }`}
                  >
                    {savedDiffCount > 0 && (
                      <span className="absolute top-2 right-2 font-mono text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-200 border border-cyan-500/40 tabular-nums">
                        {savedDiffCount} saved
                      </span>
                    )}
                    <div className="w-28 h-20 flex items-center justify-center opacity-90 group-hover:opacity-100 group-hover:scale-[1.03] transition">
                      <ControllerSilhouetteSvg type={c.id} />
                    </div>
                    <div className="text-center space-y-0.5">
                      <div className="text-sm font-extrabold text-slate-100">{c.label}</div>
                      <div className="font-mono text-[10px] text-slate-400">
                        {CONTROLLER_PICKER_SUBTITLES[c.id]}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : changesOnly ? (
          /* CHANGES ONLY CHECKLIST VIEW */
          diffs.length === 0 && !activeSliderKey ? (
            <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-6 text-center space-y-3">
              <div className="text-sm font-bold text-slate-100">
                All settings match RoA2 {controllerLabel} defaults
              </div>
              <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                Turn off <strong>Changes Only</strong> to edit buttons on the controller visual or
                adjust Controls, Analog, and Advanced settings.
              </p>
              <button
                type="button"
                onClick={() => setChangesOnly(false)}
                className="min-h-[40px] px-4 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/50 text-cyan-200 text-xs font-extrabold transition cursor-pointer"
              >
                Show Visual &amp; All Settings
              </button>
            </div>
          ) : (
            <div className="space-y-3.5">
              {sectionCounts.customize > 0 && renderCustomizeList(true)}
              {sectionCounts.controls > 0 && renderControlsList(true)}
              {controller !== 'keyboard' &&
                (sectionCounts.analog > 0 || activeSliderKey?.startsWith('analog:')) &&
                renderAnalogList(true)}
              {(sectionCounts.advanced > 0 || activeSliderKey?.startsWith('advanced:')) &&
                renderAdvancedList(true)}
            </div>
          )
        ) : activeTab === 'visual' ? (
          /* TAB 1: VISUAL CONTROLLER OVERVIEW */
          <div
            key="visual"
            role="tabpanel"
            aria-labelledby="ctrl-tab-visual"
            className="tab-animate space-y-3.5"
          >
            <ControllerDiagram
              controller={controller}
              profile={resolved}
              locked={locked}
              onAssignButton={(btn, action) => assignControllerButton(btn, action)}
              onChangeRightStick={(mode) => setControlVal('rightStick', mode)}
              onOpenCustomizeAction={(action) => {
                if (locked) return;
                selectSectionTab('customize');
                openActionSheet(action);
              }}
            />

            {/* Quick Non-Default Settings Strip (Analog / Controls / Advanced changes) */}
            {nonBindingDiffs.length > 0 && (
              <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                    Other Changes vs Default
                  </span>
                  <button
                    type="button"
                    onClick={() => setChangesOnly(true)}
                    className="font-mono text-[10.5px] font-bold text-cyan-300 hover:text-cyan-200 cursor-pointer"
                  >
                    Open Full Checklist →
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {nonBindingDiffs.map((d) => {
                    const targetTab: ControllerSectionTab =
                      d.section === 'controls'
                        ? 'controls'
                        : d.section === 'analog'
                          ? 'analog'
                          : 'advanced';
                    const badgeCls =
                      d.section === 'controls'
                        ? 'bg-amber-500/15 border-amber-500/40 text-amber-200'
                        : d.section === 'analog'
                          ? 'bg-purple-500/15 border-purple-500/40 text-purple-200'
                          : 'bg-rose-500/15 border-rose-500/40 text-rose-200';
                    return (
                      <button
                        key={`${d.section}-${d.key}`}
                        type="button"
                        onClick={() => selectSectionTab(targetTab)}
                        className={`px-2.5 py-1 rounded-lg border font-mono text-[11px] font-bold inline-flex items-center gap-1.5 transition hover:brightness-110 cursor-pointer ${badgeCls}`}
                      >
                        <span className="opacity-80">{d.label}:</span>
                        <span>{d.currentDisplay}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        ) : activeTab === 'customize' ? (
          <div key="customize" role="tabpanel" aria-labelledby="ctrl-tab-customize" className="tab-animate">
            {renderCustomizeList(false)}
          </div>
        ) : activeTab === 'controls' ? (
          <div key="controls" role="tabpanel" aria-labelledby="ctrl-tab-controls" className="tab-animate">
            {renderControlsList(false)}
          </div>
        ) : activeTab === 'analog' ? (
          <div key="analog" role="tabpanel" aria-labelledby="ctrl-tab-analog" className="tab-animate">
            {renderAnalogList(false)}
          </div>
        ) : (
          <div key="advanced" role="tabpanel" aria-labelledby="ctrl-tab-advanced" className="tab-animate">
            {renderAdvancedList(false)}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="px-4 py-2.5 border-t border-slate-800 bg-slate-950/80 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <a
          href={DRAGDOWN_CONTROLS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[11px] font-mono text-sky-400 hover:text-sky-300 inline-flex items-center gap-1 underline underline-offset-2"
        >
          <span>Dragdown · RoA2 Controls</span>
          <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
        </a>

        {controllerSelected && (
          <button
            type="button"
            onClick={handleReset}
            disabled={locked || diffs.length === 0}
            className={`min-h-[38px] px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${resetConfirm
                ? 'bg-rose-600 border-rose-400 text-white'
                : 'bg-rose-500/10 hover:bg-rose-500/20 border-rose-500/35 text-rose-300'
              }`}
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              {resetConfirm
                ? `Confirm Reset ${controllerLabel}?`
                : `Reset ${controllerLabel}`}
            </span>
          </button>
        )}
      </div>

      {/* Native Top-Layer Bottom Sheet (mobile) / Centered Popup (desktop) for Customize Action Bindings */}
      <dialog
        ref={actionSheetRef}
        aria-labelledby="actionBindSheetTitle"
        onCancel={(e) => {
          e.stopPropagation();
        }}
        onClose={(e) => {
          e.stopPropagation();
          closeActionSheet();
        }}
        className="lab-sheet"
        {...({ closedby: 'any' } as Record<string, string>)}
      >
        {editingAction && (() => {
          const actionLabel = actionLabelMap.get(editingAction) ?? editingAction;
          const defBtns = defaults.bindings[editingAction] || [];
          const curBtns = resolved.bindings[editingAction] || [];
          const changed = !areBindingsEqual(defBtns, curBtns);
          const customBoundBtns = curBtns.filter(
            (b) => !palette.some((p) => p.toLowerCase() === b.toLowerCase())
          );
          const allButtons = [...palette, ...customBoundBtns];

          return (
            <div
              onTouchStart={handleActionSheetTouchStart}
              onTouchMove={handleActionSheetTouchMove}
              onTouchEnd={handleActionSheetTouchEnd}
              style={sheetDragOffsetY > 0 ? { transform: `translateY(${sheetDragOffsetY}px)` } : undefined}
              className="flex flex-col max-h-[82dvh] transition-transform duration-150"
            >
              {/* Mobile grab handle */}
              <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
                <span className="w-10 h-1 rounded-full bg-slate-700" />
              </div>

              <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <h1
                    id="actionBindSheetTitle"
                    className="text-sm font-extrabold text-slate-100 truncate"
                  >
                    {actionLabel}
                  </h1>
                  <ButtonCapList controller={controller} buttons={curBtns} />
                </div>
                <button
                  type="button"
                  onClick={closeActionSheet}
                  aria-label={`Close ${actionLabel} button picker`}
                  className="min-w-[40px] min-h-[40px] rounded-xl bg-slate-800/80 hover:bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center transition cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              <div className="p-4 space-y-3 overflow-y-auto thin-scroll">
                <div className="grid grid-cols-2 gap-2">
                  {allButtons.map((btn) => {
                    const active = curBtns.some((b) => b.toLowerCase() === btn.toLowerCase());
                    const owner = findActionForButton(resolved.bindings, btn, controller);
                    const ownedByOther = owner && owner !== editingAction;
                    const ownerLabel = ownedByOther ? actionLabelMap.get(owner) : null;

                    return (
                      <button
                        key={btn}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleButtonForAction(editingAction, btn)}
                        className={`min-h-[44px] px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition cursor-pointer ${active
                            ? 'bg-cyan-500/20 border-cyan-400 text-cyan-100 shadow-sm'
                            : 'bg-slate-950 border-slate-800 text-slate-200 hover:border-slate-600 hover:text-white'
                          }`}
                      >
                        <span
                          className={`inline-flex items-center justify-center min-w-[26px] px-1.5 py-0.5 border font-mono text-[11px] font-extrabold leading-tight shrink-0 ${getButtonCapStyle(
                            controller,
                            btn
                          )}`}
                        >
                          {btn}
                        </span>
                        <span
                          className={`font-mono text-[10.5px] truncate ${active
                              ? 'text-cyan-200 font-bold'
                              : ownerLabel
                                ? 'text-slate-400'
                                : 'text-slate-600'
                            }`}
                        >
                          {active ? actionLabel : ownerLabel ?? '—'}
                        </span>
                      </button>
                    );
                  })}

                  {/* Compact custom key toggle card */}
                  <button
                    type="button"
                    onClick={() => {
                      setShowCustomInput((prev) => !prev);
                      setCustomBtnInput('');
                    }}
                    className={`min-h-[44px] px-3 py-2 rounded-xl border border-dashed text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${showCustomInput
                        ? 'bg-cyan-500/15 border-cyan-400 text-cyan-200'
                        : 'bg-slate-950/60 border-slate-700 text-slate-400 hover:text-slate-200 hover:border-slate-500'
                      }`}
                  >
                    <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Custom</span>
                  </button>
                </div>

                {showCustomInput && (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={customBtnInput}
                      onChange={(e) => setCustomBtnInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                          e.preventDefault();
                          handleAddCustomButton(editingAction);
                        }
                      }}
                      placeholder="Custom button (e.g. LZ, Back)..."
                      maxLength={16}
                      autoCorrect="off"
                      spellCheck={false}
                      autoFocus
                      className="flex-1 min-h-[38px] px-3 rounded-xl bg-slate-950 border border-cyan-500/50 focus:border-cyan-400 focus:outline-none font-mono text-base sm:text-xs text-slate-100 placeholder:text-slate-500"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddCustomButton(editingAction)}
                      className="min-h-[38px] px-3.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/50 text-cyan-200 font-mono text-xs font-bold cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                )}

                {/* Sheet Footer Actions: Clear + 2-Tap Confirmed Reset */}
                <div className="pt-1 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setBinding(editingAction, []);
                      setActionResetConfirm(false);
                    }}
                    disabled={curBtns.length === 0}
                    className="min-h-[40px] px-3.5 rounded-xl border border-slate-700 bg-slate-950 hover:bg-slate-800 text-slate-300 hover:text-white text-xs font-bold transition cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                  >
                    Clear
                  </button>

                  <button
                    type="button"
                    onClick={() => handleResetAction(editingAction)}
                    disabled={!changed}
                    className={`min-h-[40px] px-3.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${actionResetConfirm
                        ? 'bg-rose-600 border-rose-400 text-white'
                        : 'bg-rose-500/10 hover:bg-rose-500/20 border-rose-500/35 text-rose-300'
                      }`}
                  >
                    <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {actionResetConfirm
                        ? `Confirm Reset ${actionLabel}?`
                        : `Reset ${actionLabel}`}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          );
        })()}
      </dialog>
    </ModalDialog>
  );
}
