import { useEffect, useId, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  ChevronDown,
  ChevronRight,
  Copy,
  ExternalLink,
  Gamepad2,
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
  formatBindingsDisplay,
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
  onChange,
  onReset,
}: {
  label: string;
  value: boolean;
  defaultValue: boolean;
  onChange: (next: boolean) => void;
  onReset: () => void;
}) {
  const changed = value !== defaultValue;
  const labelId = useId();

  return (
    <div
      className={`px-3 py-2 flex items-center justify-between gap-2 transition ${changed ? 'bg-cyan-500/[0.06] border-l-2 border-l-cyan-400' : ''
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
            onClick={onReset}
            aria-label={`Reset ${label} to ${formatOnOff(defaultValue)}`}
            title={`Reset to ${formatOnOff(defaultValue)}`}
            className="min-w-[32px] min-h-[32px] rounded-lg text-slate-400 hover:text-cyan-200 hover:bg-slate-800 flex items-center justify-center transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          role="switch"
          aria-checked={value}
          aria-labelledby={labelId}
          onClick={() => onChange(!value)}
          className={`min-h-[36px] min-w-[74px] px-2.5 rounded-xl border font-mono text-xs font-extrabold flex items-center justify-between gap-2 transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 ${value
              ? 'bg-cyan-500/20 border-cyan-400/70 text-cyan-100'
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
  onChange,
  onReset,
}: {
  label: string;
  value: number;
  defaultValue: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  warning?: string;
  onChange: (next: number) => void;
  onReset: () => void;
}) {
  const changed = value !== defaultValue;
  const inputId = useId();

  const clamp = (n: number) => Math.max(min, Math.min(max, Math.round(n)));

  return (
    <div
      className={`px-3 py-2.5 space-y-1.5 transition ${changed ? 'bg-cyan-500/[0.06] border-l-2 border-l-cyan-400' : ''
        }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <label htmlFor={inputId} className="text-xs sm:text-[13px] font-semibold text-slate-100">
            {label}
          </label>
          {changed && (
            <span className="font-mono text-[10px] text-slate-400 tabular-nums">
              Default: {defaultValue}
              {unit}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {changed && (
            <button
              type="button"
              onClick={onReset}
              aria-label={`Reset ${label} to ${defaultValue}${unit}`}
              title={`Reset to ${defaultValue}${unit}`}
              className="min-w-[32px] min-h-[32px] rounded-lg text-slate-400 hover:text-cyan-200 hover:bg-slate-800 flex items-center justify-center transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
          <div className="inline-flex items-center bg-slate-950 border border-slate-800 rounded-xl p-0.5">
            <button
              type="button"
              onClick={() => onChange(clamp(value - step))}
              disabled={value <= min}
              aria-label={`Decrease ${label}`}
              className="min-w-[34px] min-h-[34px] rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white disabled:opacity-35 font-mono text-sm font-bold flex items-center justify-center transition cursor-pointer"
            >
              −
            </button>
            <span
              className={`min-w-[54px] text-center font-mono text-xs sm:text-sm font-extrabold tabular-nums px-1 ${changed ? 'text-cyan-200' : 'text-slate-100'
                }`}
            >
              {value}
              {unit}
            </span>
            <button
              type="button"
              onClick={() => onChange(clamp(value + step))}
              disabled={value >= max}
              aria-label={`Increase ${label}`}
              className="min-w-[34px] min-h-[34px] rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white disabled:opacity-35 font-mono text-sm font-bold flex items-center justify-center transition cursor-pointer"
            >
              +
            </button>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <span className="font-mono text-[10px] text-slate-500 tabular-nums w-8">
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
          onChange={(e) => onChange(clamp(Number(e.target.value)))}
          className="flex-1 accent-cyan-400 h-1.5 cursor-pointer"
        />
        <span className="font-mono text-[10px] text-slate-500 tabular-nums w-9 text-right">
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
  const setBinding = useLabStore((s) => s.setControllerBinding);
  const assignControllerButton = useLabStore((s) => s.assignControllerButton);
  const setControlVal = useLabStore((s) => s.setControllerControlValue);
  const setAnalogVal = useLabStore((s) => s.setControllerAnalogValue);
  const setAdvancedVal = useLabStore((s) => s.setControllerAdvancedValue);
  const resetActiveProfile = useLabStore((s) => s.resetActiveControllerProfile);
  const showToast = useLabStore((s) => s.showToast);

  const [activeTab, setActiveTab] = useState<ControllerSectionTab>('visual');
  const [editingAction, setEditingAction] = useState<BindingActionKey | null>(null);
  const [showCustomInputFor, setShowCustomInputFor] = useState<BindingActionKey | null>(null);
  const [customBtnInput, setCustomBtnInput] = useState('');
  const [resetConfirm, setResetConfirm] = useState(false);

  const controller = settings.activeController;
  const controllerSelected = settings.controllerSelected;
  const changesOnly = settings.changesOnly;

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
    setShowCustomInputFor(null);
    setCustomBtnInput('');
    setResetConfirm(false);
    if (open) {
      setActiveTab('visual');
    }
  }, [controller, open]);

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

  const toggleButtonForAction = (action: BindingActionKey, btn: string) => {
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
    const current = resolved.bindings[action] || [];
    if (!current.some((b) => b.toLowerCase() === clean.toLowerCase())) {
      if (current.length >= 4) {
        showToast('Up to 4 buttons per action.', 'error');
        return;
      }
      setBinding(action, [...current, clean]);
    }
    setCustomBtnInput('');
    setShowCustomInputFor(null);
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
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-300">
            <span>Controls</span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
            <span>Customize Controls</span>
          </div>
          {sectionCounts.customize > 0 && (
            <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-200 border border-emerald-500/35 tabular-nums">
              {sectionCounts.customize} changed
            </span>
          )}
        </div>

        <div className="divide-y divide-slate-800/75">
          {rows.map((row) => {
            const defBtns = defaults.bindings[row.key] || [];
            const curBtns = resolved.bindings[row.key] || [];
            const changed = !areBindingsEqual(defBtns, curBtns);
            const isEditing = editingAction === row.key;
            const showingCustom = showCustomInputFor === row.key;

            return (
              <div
                key={row.key}
                className={changed ? 'bg-cyan-500/[0.06] border-l-2 border-l-cyan-400' : ''}
              >
                <div className="px-3 py-2 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    aria-expanded={isEditing}
                    onClick={() => {
                      setEditingAction(isEditing ? null : row.key);
                      setShowCustomInputFor(null);
                      setCustomBtnInput('');
                    }}
                    className="flex-1 min-h-[38px] flex items-center justify-between gap-2 text-left cursor-pointer group"
                  >
                    <div className="min-w-0 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="text-xs sm:text-[13px] font-semibold text-slate-100 group-hover:text-emerald-200 transition">
                        {row.label}
                      </span>
                      {changed && (
                        <span className="font-mono text-[10px] text-slate-400">
                          Default: {formatBindingsDisplay(defBtns)}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <ButtonCapList controller={controller} buttons={curBtns} />
                      <ChevronDown
                        className={`w-4 h-4 text-slate-500 transition-transform ${isEditing ? 'rotate-180 text-emerald-300' : ''
                          }`}
                        aria-hidden="true"
                      />
                    </div>
                  </button>

                  {changed && (
                    <button
                      type="button"
                      onClick={() => setBinding(row.key, defBtns)}
                      aria-label={`Reset ${row.label} to ${formatBindingsDisplay(defBtns)}`}
                      title={`Reset to ${formatBindingsDisplay(defBtns)}`}
                      className="min-w-[32px] min-h-[32px] rounded-lg text-slate-400 hover:text-cyan-200 hover:bg-slate-800 flex items-center justify-center shrink-0 transition cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>

                {isEditing && (
                  <div className="px-3 pb-2.5 pt-1.5 bg-slate-900/80 border-t border-slate-800/80 space-y-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {palette.map((btn) => {
                        const active = curBtns.some(
                          (b) => b.toLowerCase() === btn.toLowerCase()
                        );
                        const owner = findActionForButton(resolved.bindings, btn, controller);
                        const ownedByOther = owner && owner !== row.key;
                        const ownerLabel = ownedByOther ? actionLabelMap.get(owner) : null;

                        return (
                          <button
                            key={btn}
                            type="button"
                            aria-pressed={active}
                            title={
                              ownerLabel
                                ? `Currently on ${ownerLabel} — tap to move to ${row.label}`
                                : `Toggle ${btn}`
                            }
                            onClick={() => toggleButtonForAction(row.key, btn)}
                            className={`min-h-[32px] min-w-[34px] px-2 rounded-lg border font-mono text-xs font-extrabold transition cursor-pointer inline-flex items-center gap-1 ${active
                                ? `${getButtonCapStyle(controller, btn)} ring-2 ring-cyan-400/70`
                                : ownedByOther
                                  ? 'bg-slate-950/60 border-slate-800/80 text-slate-400 hover:text-slate-100 hover:border-slate-600'
                                  : 'bg-slate-950 border-slate-700/90 text-slate-200 hover:text-white hover:border-slate-500'
                              }`}
                          >
                            <span>{btn}</span>
                            {ownedByOther && (
                              <span className="text-[9px] font-normal text-slate-500">
                                ({ownerLabel})
                              </span>
                            )}
                          </button>
                        );
                      })}

                      {/* Compact + chip for optional custom key/button (zero space until clicked) */}
                      <button
                        type="button"
                        onClick={() => {
                          setShowCustomInputFor(showingCustom ? null : row.key);
                          setCustomBtnInput('');
                        }}
                        aria-label="Add custom button or key"
                        title="Add custom button / key"
                        className={`min-h-[32px] px-2 rounded-lg border font-mono text-xs font-bold inline-flex items-center gap-0.5 transition cursor-pointer ${showingCustom
                            ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                            : 'bg-slate-950 border-dashed border-slate-700 text-slate-400 hover:text-slate-200 hover:border-slate-500'
                          }`}
                      >
                        <Plus className="w-3 h-3" aria-hidden="true" />
                      </button>

                      {curBtns.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setBinding(row.key, [])}
                          className="min-h-[32px] px-2 rounded-lg bg-slate-950 hover:bg-rose-500/15 border border-slate-800 hover:border-rose-500/40 font-mono text-[10.5px] text-slate-400 hover:text-rose-200 transition cursor-pointer ml-auto"
                        >
                          Clear
                        </button>
                      )}
                    </div>

                    {showingCustom && (
                      <div className="flex items-center gap-1.5 pt-0.5">
                        <input
                          type="text"
                          value={customBtnInput}
                          onChange={(e) => setCustomBtnInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                              e.preventDefault();
                              handleAddCustomButton(row.key);
                            }
                          }}
                          placeholder="Custom button (e.g. LZ, Back)..."
                          maxLength={16}
                          autoCorrect="off"
                          spellCheck={false}
                          autoFocus
                          className="flex-1 min-h-[34px] px-2.5 rounded-lg bg-slate-950 border border-cyan-500/50 focus:border-cyan-400 focus:outline-none font-mono text-base sm:text-xs text-slate-100 placeholder:text-slate-500"
                        />
                        <button
                          type="button"
                          onClick={() => handleAddCustomButton(row.key)}
                          className="min-h-[34px] px-3 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/50 text-cyan-200 font-mono text-xs font-bold cursor-pointer"
                        >
                          Add
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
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
          <span className="text-xs font-extrabold text-amber-300">Controls</span>
          {sectionCounts.controls > 0 && (
            <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-200 border border-amber-500/35 tabular-nums">
              {sectionCounts.controls} changed
            </span>
          )}
        </div>
        <div className="divide-y divide-slate-800/75">
          {show(resolved.controls.tapJump !== defaults.controls.tapJump) && (
            <OnOffRow
              label="Tap Jump"
              value={resolved.controls.tapJump}
              defaultValue={defaults.controls.tapJump}
              onChange={(v) => setControlVal('tapJump', v)}
              onReset={() => setControlVal('tapJump', defaults.controls.tapJump)}
            />
          )}
          {show(resolved.controls.tapWalljump !== defaults.controls.tapWalljump) && (
            <OnOffRow
              label="Tap Walljump"
              value={resolved.controls.tapWalljump}
              defaultValue={defaults.controls.tapWalljump}
              onChange={(v) => setControlVal('tapWalljump', v)}
              onReset={() => setControlVal('tapWalljump', defaults.controls.tapWalljump)}
            />
          )}
          {show(resolved.controls.tapStrong !== defaults.controls.tapStrong) && (
            <OnOffRow
              label="Tap Strong"
              value={resolved.controls.tapStrong}
              defaultValue={defaults.controls.tapStrong}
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
                    onClick={() => setControlVal('rightStick', defaults.controls.rightStick)}
                    aria-label="Reset Right Stick to default"
                    title={`Reset to ${defaults.controls.rightStick}`}
                    className="min-w-[32px] min-h-[32px] rounded-lg text-slate-400 hover:text-cyan-200 hover:bg-slate-800 flex items-center justify-center transition cursor-pointer"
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
                      aria-pressed={active}
                      onClick={() => setControlVal('rightStick', opt)}
                      className={`min-h-[36px] px-2 rounded-lg border font-mono text-[11px] font-extrabold transition cursor-pointer ${active
                          ? 'bg-amber-500/20 border-amber-400 text-amber-100 shadow-sm'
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
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-purple-300">
            <span>Advanced Controls</span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
            <span>Analog Settings</span>
          </div>
          {sectionCounts.analog > 0 && (
            <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-purple-500/15 text-purple-200 border border-purple-500/35 tabular-nums">
              {sectionCounts.analog} changed
            </span>
          )}
        </div>
        <div className="divide-y divide-slate-800/75">
          {ANALOG_SETTING_META.map((meta) => {
            const val = resolved.analog[meta.key];
            const defVal = defaults.analog[meta.key];
            if (!show(val !== defVal)) return null;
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
                onChange={(next) => setAnalogVal(meta.key, next)}
                onReset={() => setAnalogVal(meta.key, defVal)}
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
          <span className="text-xs font-extrabold text-rose-300">Advanced Controls</span>
          {sectionCounts.advanced > 0 && (
            <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-200 border border-rose-500/35 tabular-nums">
              {sectionCounts.advanced} changed
            </span>
          )}
        </div>
        <div className="divide-y divide-slate-800/75">
          {show(resolved.advanced.dpadMovement !== defaults.advanced.dpadMovement) && (
            <OnOffRow
              label="Dpad Movement"
              value={resolved.advanced.dpadMovement}
              defaultValue={defaults.advanced.dpadMovement}
              onChange={(v) => setAdvancedVal('dpadMovement', v)}
              onReset={() => setAdvancedVal('dpadMovement', defaults.advanced.dpadMovement)}
            />
          )}
          {show(resolved.advanced.autoWalk !== defaults.advanced.autoWalk) && (
            <OnOffRow
              label="Auto Walk"
              value={resolved.advanced.autoWalk}
              defaultValue={defaults.advanced.autoWalk}
              onChange={(v) => setAdvancedVal('autoWalk', v)}
              onReset={() => setAdvancedVal('autoWalk', defaults.advanced.autoWalk)}
            />
          )}
          {show(resolved.advanced.doubleTapDash !== defaults.advanced.doubleTapDash) && (
            <OnOffRow
              label="Double Tap Dash"
              value={resolved.advanced.doubleTapDash}
              defaultValue={defaults.advanced.doubleTapDash}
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
                    onClick={() => setAdvancedVal('airGrab', defaults.advanced.airGrab)}
                    aria-label="Reset Air Grab to default"
                    className="min-w-[32px] min-h-[32px] rounded-lg text-slate-400 hover:text-cyan-200 hover:bg-slate-800 flex items-center justify-center transition cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
                <select
                  id="ctrlAirGrab"
                  value={resolved.advanced.airGrab}
                  onChange={(e) => setAdvancedVal('airGrab', e.target.value as AirActionOption)}
                  className="min-h-[38px] px-2.5 rounded-xl bg-slate-900 border border-slate-700 focus:border-cyan-400 focus:outline-none font-mono text-xs font-bold text-slate-100 cursor-pointer"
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
                    onClick={() => setAdvancedVal('airParry', defaults.advanced.airParry)}
                    aria-label="Reset Air Parry to default"
                    className="min-w-[32px] min-h-[32px] rounded-lg text-slate-400 hover:text-cyan-200 hover:bg-slate-800 flex items-center justify-center transition cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
                <select
                  id="ctrlAirParry"
                  value={resolved.advanced.airParry}
                  onChange={(e) => setAdvancedVal('airParry', e.target.value as AirActionOption)}
                  className="min-h-[38px] px-2.5 rounded-xl bg-slate-900 border border-slate-700 focus:border-cyan-400 focus:outline-none font-mono text-xs font-bold text-slate-100 cursor-pointer"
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
                    onClick={() => setAdvancedVal('itemGrabToss', defaults.advanced.itemGrabToss)}
                    aria-label="Reset Item Grab/Toss to default"
                    className="min-w-[32px] min-h-[32px] rounded-lg text-slate-400 hover:text-cyan-200 hover:bg-slate-800 flex items-center justify-center transition cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
                <select
                  id="ctrlItemGrab"
                  value={resolved.advanced.itemGrabToss}
                  onChange={(e) => setAdvancedVal('itemGrabToss', e.target.value as ItemGrabOption)}
                  className="min-h-[38px] px-2.5 rounded-xl bg-slate-900 border border-slate-700 focus:border-cyan-400 focus:outline-none font-mono text-xs font-bold text-slate-100 cursor-pointer"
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
                    onClick={() => setAdvancedVal('rollSetting', defaults.advanced.rollSetting)}
                    aria-label="Reset Roll Setting to default"
                    className="min-w-[32px] min-h-[32px] rounded-lg text-slate-400 hover:text-cyan-200 hover:bg-slate-800 flex items-center justify-center transition cursor-pointer"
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
                      aria-pressed={active}
                      onClick={() => setAdvancedVal('rollSetting', opt)}
                      className={`min-h-[36px] px-2 rounded-lg border font-mono text-[10.5px] font-extrabold leading-tight transition cursor-pointer ${active
                          ? 'bg-rose-500/20 border-rose-400 text-rose-100 shadow-sm'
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
              onChange={(v) => setAdvancedVal('diAssist', v)}
              onReset={() => setAdvancedVal('diAssist', defaults.advanced.diAssist)}
            />
          )}
          {show(resolved.advanced.wavedashAssist !== defaults.advanced.wavedashAssist) && (
            <OnOffRow
              label="Wavedash Assist"
              value={resolved.advanced.wavedashAssist}
              defaultValue={defaults.advanced.wavedashAssist}
              onChange={(v) => setAdvancedVal('wavedashAssist', v)}
              onReset={() => setAdvancedVal('wavedashAssist', defaults.advanced.wavedashAssist)}
            />
          )}
          {show(
            resolved.advanced.airdodgeRoundingAngle !== defaults.advanced.airdodgeRoundingAngle
          ) && (
              <NumericSettingRow
                label="Airdodge Rounding Angle"
                value={resolved.advanced.airdodgeRoundingAngle}
                defaultValue={defaults.advanced.airdodgeRoundingAngle}
                min={0}
                max={45}
                step={1}
                unit="°"
                onChange={(v) => setAdvancedVal('airdodgeRoundingAngle', v)}
                onReset={() =>
                  setAdvancedVal('airdodgeRoundingAngle', defaults.advanced.airdodgeRoundingAngle)
                }
              />
            )}
          {show(resolved.advanced.holdToTaunt !== defaults.advanced.holdToTaunt) && (
            <OnOffRow
              label="Hold to Taunt"
              value={resolved.advanced.holdToTaunt}
              defaultValue={defaults.advanced.holdToTaunt}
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
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="w-8 h-8 rounded-lg bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 flex items-center justify-center shrink-0">
            <Gamepad2 className="w-4 h-4" aria-hidden="true" />
          </span>
          <h1 id="controllerModalTitle" className="font-bold text-base text-slate-100 truncate">
            My Controller Settings
          </h1>
          {controllerSelected && (
            <button
              type="button"
              onClick={() => setControllerSelected(false)}
              title="Switch controller type"
              className="min-h-[30px] px-2.5 rounded-lg bg-slate-800/90 hover:bg-slate-800 border border-slate-700 hover:border-cyan-500/50 text-cyan-200 font-mono text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              <span>{controllerLabel}</span>
              <ArrowLeftRight className="w-3 h-3 opacity-75" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {controllerSelected && (
            <>
              <button
                type="button"
                aria-pressed={changesOnly}
                onClick={() => setChangesOnly(!changesOnly)}
                className={`min-h-[38px] px-2.5 sm:px-3 rounded-xl border text-xs font-extrabold inline-flex items-center gap-1.5 transition cursor-pointer ${changesOnly
                    ? 'bg-cyan-500/20 border-cyan-400 text-cyan-100 shadow-sm'
                    : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white hover:border-slate-500'
                  }`}
              >
                <span>Changes Only</span>
                <span
                  className={`font-mono text-[10.5px] px-1.5 py-0.5 rounded tabular-nums ${changesOnly
                      ? 'bg-cyan-500/30 text-cyan-100'
                      : 'bg-slate-800 text-slate-300'
                    }`}
                >
                  {diffs.length}
                </span>
              </button>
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
            </>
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

      {/* Color-Coded Section Swapper Tabs (matches Hitbox Viewer color pills) */}
      {controllerSelected && !changesOnly && (
        <div
          role="tablist"
          aria-label="Controller setting groups"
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
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(t.id)}
                className={`min-h-[38px] px-1.5 sm:px-2.5 rounded-xl text-[11px] sm:text-xs font-extrabold border transition flex items-center justify-center gap-1.5 cursor-pointer ${active ? t.activeCls : t.idleCls
                  }`}
              >
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${t.dotCls}`}
                  aria-hidden="true"
                />
                <span className="sm:hidden truncate">{t.shortLabel}</span>
                <span className="hidden sm:inline truncate">{t.label}</span>
                {count > 0 && (
                  <span className="font-mono text-[9.5px] px-1 py-0.2 rounded bg-slate-950/60 tabular-nums">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Modal Scrollable Body */}
      <div className="flex-1 overflow-y-auto thin-scroll p-4 space-y-4">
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
          diffs.length === 0 ? (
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
              {controller !== 'keyboard' && sectionCounts.analog > 0 && renderAnalogList(true)}
              {sectionCounts.advanced > 0 && renderAdvancedList(true)}
            </div>
          )
        ) : activeTab === 'visual' ? (
          /* TAB 1: VISUAL CONTROLLER OVERVIEW */
          <div className="space-y-3.5">
            <ControllerDiagram
              controller={controller}
              profile={resolved}
              onAssignButton={(btn, action) => assignControllerButton(btn, action)}
              onChangeRightStick={(mode) => setControlVal('rightStick', mode)}
              onOpenCustomizeAction={(action) => {
                setActiveTab('customize');
                setEditingAction(action);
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
                        onClick={() => setActiveTab(targetTab)}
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
          renderCustomizeList(false)
        ) : activeTab === 'controls' ? (
          renderControlsList(false)
        ) : activeTab === 'analog' ? (
          renderAnalogList(false)
        ) : (
          renderAdvancedList(false)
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
            disabled={diffs.length === 0}
            className={`min-h-[38px] px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${resetConfirm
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
    </ModalDialog>
  );
}
