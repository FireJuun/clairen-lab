import type {
  AdvancedControlsConfig,
  AirActionOption,
  AnalogSettingsConfig,
  BindingActionKey,
  ControllerDiffEntry,
  ControllerProfileConfig,
  ControllerSettingsState,
  ControllerType,
  ControlsMenuConfig,
  ItemGrabOption,
  RightStickMode,
  RollSettingOption,
} from '../types/controller';

export const DRAGDOWN_CONTROLS_URL = 'https://dragdown.wiki/wiki/RoA2/Controls';

export const CONTROLLER_TYPES: Array<{ id: ControllerType; label: string; short: string }> = [
  { id: 'gamecube', label: 'GameCube', short: 'GCC' },
  { id: 'xbox', label: 'Xbox', short: 'Xbox' },
  { id: 'playstation', label: 'PlayStation', short: 'PS' },
  { id: 'switch_pro', label: 'Switch Pro', short: 'Pro' },
  { id: 'keyboard', label: 'Keyboard', short: 'KB' },
  { id: 'other', label: 'Other', short: 'Other' },
];

export const CORE_BINDING_ROWS: Array<{ key: BindingActionKey; label: string }> = [
  { key: 'jump', label: 'Jump' },
  { key: 'attack', label: 'Attack' },
  { key: 'strong', label: 'Strong' },
  { key: 'special', label: 'Special' },
  { key: 'grab', label: 'Grab' },
  { key: 'shield', label: 'Shield' },
  { key: 'parry', label: 'Parry' },
  { key: 'shortHop', label: 'Short Hop' },
  { key: 'fullHop', label: 'Full Hop' },
  { key: 'walkMod', label: 'Walk Mod.' },
  { key: 'allTaunt', label: 'All Taunt' },
  { key: 'modX', label: 'Mod X' },
  { key: 'modY', label: 'Mod Y' },
];

export const KEYBOARD_BINDING_ROWS: Array<{ key: BindingActionKey; label: string }> = [
  { key: 'moveUp', label: 'Up' },
  { key: 'moveDown', label: 'Down' },
  { key: 'moveLeft', label: 'Left' },
  { key: 'moveRight', label: 'Right' },
  ...CORE_BINDING_ROWS,
  { key: 'rightStickUp', label: 'Right Stick Up' },
  { key: 'rightStickDown', label: 'Right Stick Down' },
  { key: 'rightStickLeft', label: 'Right Stick Left' },
  { key: 'rightStickRight', label: 'Right Stick Right' },
  { key: 'taunt1', label: 'Taunt 1' },
  { key: 'taunt2', label: 'Taunt 2' },
  { key: 'taunt3', label: 'Taunt 3' },
  { key: 'taunt4', label: 'Taunt 4' },
];

export const RIGHT_STICK_OPTIONS: RightStickMode[] = [
  'STRONG',
  'ATTACK',
  'SPECIAL',
  'ADAPTIVE',
  'REVERSE',
];

export const AIR_ACTION_OPTIONS: AirActionOption[] = [
  'NAIR',
  'NSPECIAL',
  'AIRDODGE',
  'ATTACK',
  'STRONG',
  'SPECIAL',
  'NONE',
];

export const ITEM_GRAB_OPTIONS: ItemGrabOption[] = [
  'GRAB',
  'PARRY',
  'ATTACK',
  'STRONG',
  'SPECIAL',
  'NONE',
];

export const ROLL_SETTING_OPTIONS: RollSettingOption[] = [
  'DEFAULT',
  'LEFT STICK ONLY',
  'RIGHT STICK ONLY',
  'DOUBLE SHIELD LOCK',
];

export const ANALOG_SETTING_META: Array<{
  key: keyof AnalogSettingsConfig;
  label: string;
  min: number;
  max: number;
  step: number;
  unit: string;
  note?: string;
}> = [
    { key: 'rightTriggerDeadzone', label: 'Right Trigger Deadzone', min: 0, max: 95, step: 1, unit: '%' },
    { key: 'leftTriggerDeadzone', label: 'Left Trigger Deadzone', min: 0, max: 95, step: 1, unit: '%' },
    { key: 'leftStickDeadzone', label: 'Left Stick Deadzone', min: 0, max: 95, step: 1, unit: '%' },
    {
      key: 'leftStickSensitivity',
      label: 'Left Stick Sensitivity',
      min: 50,
      max: 200,
      step: 1,
      unit: '%',
      note: 'Avoid < 100% (caps max run speed & DI).',
    },
    { key: 'hardPressThreshold', label: 'Hard Press Threshold', min: 50, max: 95, step: 1, unit: '%' },
    { key: 'rightStickThreshold', label: 'Right Stick Threshold', min: 5, max: 95, step: 1, unit: '%' },
  ];

export const BUTTON_PALETTES: Record<ControllerType, string[]> = {
  gamecube: ['A', 'B', 'X', 'Y', 'L', 'R', 'LB', 'Z / RB', 'L-Click', 'C-Click'],
  xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'L-Click', 'R-Click'],
  playstation: ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'L3', 'R3'],
  switch_pro: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'L-Click', 'R-Click'],
  other: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'L-Click', 'R-Click'],
  keyboard: [
    'Space',
    'L-Shift',
    'R-Shift',
    'L-Ctrl',
    'W',
    'A',
    'S',
    'D',
    'Q',
    'E',
    'F',
    'R',
    '↑',
    '↓',
    '←',
    '→',
    'J',
    'K',
    'L',
    'I',
    'U',
    'O',
    '1',
    '2',
    '3',
    '4',
  ],
};

const DEFAULT_CONTROLS_MENU: ControlsMenuConfig = {
  tapJump: false,
  tapWalljump: false,
  tapStrong: false,
  rightStick: 'STRONG',
  rumble: true,
};

const DEFAULT_ADVANCED_CONTROLS: AdvancedControlsConfig = {
  dpadMovement: false,
  autoWalk: false,
  doubleTapDash: false,
  airGrab: 'NAIR',
  airParry: 'NSPECIAL',
  itemGrabToss: 'GRAB',
  disableAttackItemPickup: false,
  autoShorthopAerial: false,
  noAirdodgeInTumble: false,
  suppressDashAttack: true,
  rollSetting: 'DEFAULT',
  diAssist: true,
  wavedashAssist: false,
  airdodgeRoundingAngle: 20,
  holdToTaunt: false,
};

function makeAnalogDefaults(
  leftStickSensitivity: number,
  leftStickDeadzone = 20
): AnalogSettingsConfig {
  return {
    rightTriggerDeadzone: 20,
    leftTriggerDeadzone: 20,
    leftStickDeadzone,
    leftStickSensitivity,
    hardPressThreshold: 80,
    rightStickThreshold: 35,
  };
}

/**
 * Verified directly against RoA2 v1.8.0 in-game Controls defaults & Dragdown RoA2/Controls.
 */
export const CONTROLLER_DEFAULTS: Record<ControllerType, ControllerProfileConfig> = {
  gamecube: {
    bindings: {
      jump: ['Y'],
      attack: ['A'],
      strong: ['X'],
      special: ['B'],
      grab: ['Z / RB'],
      shield: ['L', 'R'],
      parry: [],
      shortHop: [],
      fullHop: [],
      walkMod: [],
      allTaunt: [],
      modX: [],
      modY: [],
    },
    controls: { ...DEFAULT_CONTROLS_MENU },
    analog: makeAnalogDefaults(130, 20),
    advanced: { ...DEFAULT_ADVANCED_CONTROLS },
  },
  xbox: {
    bindings: {
      jump: ['Y'],
      attack: ['A'],
      strong: ['B'],
      special: ['X'],
      grab: ['RB'],
      shield: ['LT', 'RT'],
      parry: ['LB'],
      shortHop: [],
      fullHop: [],
      walkMod: [],
      allTaunt: [],
      modX: [],
      modY: [],
    },
    controls: { ...DEFAULT_CONTROLS_MENU },
    analog: makeAnalogDefaults(100, 20),
    advanced: { ...DEFAULT_ADVANCED_CONTROLS },
  },
  playstation: {
    bindings: {
      jump: ['△'],
      attack: ['✕'],
      strong: ['○'],
      special: ['□'],
      grab: ['R1'],
      shield: ['L2', 'R2'],
      parry: ['L1'],
      shortHop: [],
      fullHop: [],
      walkMod: [],
      allTaunt: [],
      modX: [],
      modY: [],
    },
    controls: { ...DEFAULT_CONTROLS_MENU },
    analog: makeAnalogDefaults(100, 20),
    advanced: { ...DEFAULT_ADVANCED_CONTROLS },
  },
  switch_pro: {
    bindings: {
      jump: ['X'],
      attack: ['B'],
      strong: ['A'],
      special: ['Y'],
      grab: ['RB'],
      shield: ['LT', 'RT'],
      parry: ['LB'],
      shortHop: [],
      fullHop: [],
      walkMod: [],
      allTaunt: [],
      modX: [],
      modY: [],
    },
    controls: { ...DEFAULT_CONTROLS_MENU },
    analog: makeAnalogDefaults(120, 10),
    advanced: { ...DEFAULT_ADVANCED_CONTROLS },
  },
  other: {
    bindings: {
      jump: ['Y'],
      attack: ['A'],
      strong: ['B'],
      special: ['X'],
      grab: ['RB'],
      shield: ['LT', 'RT'],
      parry: ['LB'],
      shortHop: [],
      fullHop: [],
      walkMod: [],
      allTaunt: [],
      modX: [],
      modY: [],
    },
    controls: { ...DEFAULT_CONTROLS_MENU },
    analog: makeAnalogDefaults(100, 20),
    advanced: { ...DEFAULT_ADVANCED_CONTROLS },
  },
  keyboard: {
    bindings: {
      moveUp: ['↑'],
      moveDown: ['↓'],
      moveLeft: ['←'],
      moveRight: ['→'],
      jump: ['Space'],
      attack: ['A'],
      strong: ['D'],
      special: ['S'],
      grab: ['E'],
      shield: ['F'],
      parry: ['Q'],
      shortHop: [],
      fullHop: [],
      walkMod: ['L-Shift'],
      allTaunt: [],
      modX: [],
      modY: [],
      rightStickUp: [],
      rightStickDown: [],
      rightStickLeft: [],
      rightStickRight: [],
      taunt1: ['1'],
      taunt2: ['2'],
      taunt3: ['3'],
      taunt4: ['4'],
    },
    controls: { ...DEFAULT_CONTROLS_MENU },
    analog: makeAnalogDefaults(100, 20),
    advanced: { ...DEFAULT_ADVANCED_CONTROLS },
  },
};

export function createDefaultControllerState(): ControllerSettingsState {
  return {
    activeController: 'gamecube',
    controllerSelected: false,
    changesOnly: false,
    locked: false,
    profiles: {},
  };
}

export function normalizeButtonTokenForController(type: ControllerType, raw: string): string {
  const clean = raw.trim().slice(0, 16);
  if (!clean || type === 'keyboard') return clean;
  const lower = clean.toLowerCase();
  if (type === 'playstation') {
    if (lower === 'l3' || lower === 'l-stick' || lower === 'l-click') return 'L3';
    if (
      lower === 'r3' ||
      lower === 'r-stick' ||
      lower === 'r-click' ||
      lower === 'c-stick' ||
      lower === 'c-click'
    ) {
      return 'R3';
    }
    return clean;
  }
  if (type === 'gamecube') {
    if (lower === 'l3' || lower === 'l-stick' || lower === 'l-click') return 'L-Click';
    if (
      lower === 'r3' ||
      lower === 'c-stick' ||
      lower === 'c-click' ||
      lower === 'r-stick' ||
      lower === 'r-click'
    ) {
      return 'C-Click';
    }
    return clean;
  }
  if (lower === 'l3' || lower === 'l-stick' || lower === 'l-click') return 'L-Click';
  if (
    lower === 'r3' ||
    lower === 'r-stick' ||
    lower === 'r-click' ||
    lower === 'c-stick' ||
    lower === 'c-click'
  ) {
    return 'R-Click';
  }
  return clean;
}

function normBtn(btn: string): string {
  return btn.trim().toLowerCase();
}

export function findActionForButton(
  bindings: Partial<Record<BindingActionKey, string[]>>,
  button: string,
  type: ControllerType
): BindingActionKey | null {
  const needle = normBtn(button);
  if (!needle) return null;
  for (const row of getBindingRowsForController(type)) {
    const list = bindings[row.key] || [];
    if (list.some((b) => normBtn(b) === needle)) {
      return row.key;
    }
  }
  return null;
}

/**
 * Enforces strict exclusivity: any physical button assigned to `targetAction`
 * is automatically removed from all other actions so one button can never
 * belong to multiple actions simultaneously.
 */
export function applyExclusiveBinding(
  currentBindings: Partial<Record<BindingActionKey, string[]>>,
  targetAction: BindingActionKey,
  nextButtons: string[],
  type: ControllerType
): Partial<Record<BindingActionKey, string[]>> {
  const deduped: string[] = [];
  const seen = new Set<string>();
  for (const raw of nextButtons) {
    const clean = raw.trim().slice(0, 16);
    if (!clean) continue;
    const key = normBtn(clean);
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(clean);
    if (deduped.length >= 4) break;
  }

  const nextBindings: Partial<Record<BindingActionKey, string[]>> = { ...currentBindings };
  for (const row of getBindingRowsForController(type)) {
    if (row.key === targetAction) continue;
    const existing = nextBindings[row.key] || [];
    if (existing.some((b) => seen.has(normBtn(b)))) {
      nextBindings[row.key] = existing.filter((b) => !seen.has(normBtn(b)));
    }
  }
  nextBindings[targetAction] = deduped;
  return nextBindings;
}

/**
 * Assigns a single physical button to `targetAction` (stripping it from any
 * previous action), or unbinds it completely when `targetAction` is null.
 */
export function assignSingleButtonExclusive(
  currentBindings: Partial<Record<BindingActionKey, string[]>>,
  button: string,
  targetAction: BindingActionKey | null,
  type: ControllerType
): Partial<Record<BindingActionKey, string[]>> {
  const cleanBtn = button.trim().slice(0, 16);
  const needle = normBtn(cleanBtn);
  if (!needle) return currentBindings;

  const nextBindings: Partial<Record<BindingActionKey, string[]>> = { ...currentBindings };
  for (const row of getBindingRowsForController(type)) {
    const existing = nextBindings[row.key] || [];
    if (existing.some((b) => normBtn(b) === needle)) {
      nextBindings[row.key] = existing.filter((b) => normBtn(b) !== needle);
    }
  }

  if (targetAction) {
    const targetList = nextBindings[targetAction] || [];
    if (targetList.length < 4) {
      nextBindings[targetAction] = [...targetList, cleanBtn];
    } else {
      nextBindings[targetAction] = [...targetList.slice(0, 3), cleanBtn];
    }
  }

  return nextBindings;
}

export function getBindingRowsForController(
  type: ControllerType
): Array<{ key: BindingActionKey; label: string }> {
  return type === 'keyboard' ? KEYBOARD_BINDING_ROWS : CORE_BINDING_ROWS;
}

export function getResolvedControllerProfile(
  state: ControllerSettingsState,
  type: ControllerType = state.activeController
): ControllerProfileConfig {
  const def = CONTROLLER_DEFAULTS[type];
  const saved = state.profiles[type];
  if (!saved) {
    return {
      bindings: { ...def.bindings },
      controls: { ...def.controls },
      analog: { ...def.analog },
      advanced: { ...def.advanced },
    };
  }
  return {
    bindings: { ...def.bindings, ...saved.bindings },
    controls: { ...def.controls, ...saved.controls },
    analog: { ...def.analog, ...saved.analog },
    advanced: { ...def.advanced, ...saved.advanced },
  };
}

export function areBindingsEqual(a: string[] | undefined, b: string[] | undefined): boolean {
  const cleanA = (a || []).map((v) => v.trim()).filter(Boolean);
  const cleanB = (b || []).map((v) => v.trim()).filter(Boolean);
  if (cleanA.length !== cleanB.length) return false;
  const setB = new Set(cleanB);
  return cleanA.every((item) => setB.has(item));
}

export function formatBindingsDisplay(buttons: string[] | undefined): string {
  const clean = (buttons || []).filter(Boolean);
  return clean.length ? clean.join(' + ') : 'Empty';
}

export function formatOnOff(val: boolean): string {
  return val ? 'ON' : 'OFF';
}

export function getControllerDiffs(
  state: ControllerSettingsState,
  type: ControllerType = state.activeController
): ControllerDiffEntry[] {
  const def = CONTROLLER_DEFAULTS[type];
  const cur = getResolvedControllerProfile(state, type);
  const diffs: ControllerDiffEntry[] = [];

  // 1A. Controls -> Customize Controls
  for (const row of getBindingRowsForController(type)) {
    const defBtns = def.bindings[row.key] || [];
    const curBtns = cur.bindings[row.key] || [];
    if (!areBindingsEqual(defBtns, curBtns)) {
      diffs.push({
        section: 'customize',
        key: row.key,
        label: row.label,
        defaultDisplay: formatBindingsDisplay(defBtns),
        currentDisplay: formatBindingsDisplay(curBtns),
      });
    }
  }

  // 1B. Controls (direct menu items)
  const controlBoolRows: Array<{ key: 'tapJump' | 'tapWalljump' | 'tapStrong' | 'rumble'; label: string }> = [
    { key: 'tapJump', label: 'Tap Jump' },
    { key: 'tapWalljump', label: 'Tap Walljump' },
    { key: 'tapStrong', label: 'Tap Strong' },
  ];
  for (const row of controlBoolRows) {
    if (cur.controls[row.key] !== def.controls[row.key]) {
      diffs.push({
        section: 'controls',
        key: row.key,
        label: row.label,
        defaultDisplay: formatOnOff(def.controls[row.key]),
        currentDisplay: formatOnOff(cur.controls[row.key]),
      });
    }
  }
  if (cur.controls.rightStick !== def.controls.rightStick) {
    diffs.push({
      section: 'controls',
      key: 'rightStick',
      label: 'Right Stick',
      defaultDisplay: def.controls.rightStick,
      currentDisplay: cur.controls.rightStick,
    });
  }
  if (cur.controls.rumble !== def.controls.rumble) {
    diffs.push({
      section: 'controls',
      key: 'rumble',
      label: 'Rumble',
      defaultDisplay: formatOnOff(def.controls.rumble),
      currentDisplay: formatOnOff(cur.controls.rumble),
    });
  }

  // 2A. Advanced Controls -> Analog Settings (skip for Keyboard)
  if (type !== 'keyboard') {
    for (const meta of ANALOG_SETTING_META) {
      if (cur.analog[meta.key] !== def.analog[meta.key]) {
        diffs.push({
          section: 'analog',
          key: meta.key,
          label: meta.label,
          defaultDisplay: `${def.analog[meta.key]}${meta.unit}`,
          currentDisplay: `${cur.analog[meta.key]}${meta.unit}`,
        });
      }
    }
  }

  // 2B. Advanced Controls (direct menu items in exact in-game order)
  const advEntries: Array<{
    key: keyof AdvancedControlsConfig;
    label: string;
    format: (v: never) => string;
  }> = [
      { key: 'dpadMovement', label: 'Dpad Movement', format: (v: boolean) => formatOnOff(v) },
      { key: 'autoWalk', label: 'Auto Walk', format: (v: boolean) => formatOnOff(v) },
      { key: 'doubleTapDash', label: 'Double Tap Dash', format: (v: boolean) => formatOnOff(v) },
      { key: 'airGrab', label: 'Air Grab', format: (v: string) => v },
      { key: 'airParry', label: 'Air Parry', format: (v: string) => v },
      { key: 'itemGrabToss', label: 'Item Grab/Toss', format: (v: string) => v },
      {
        key: 'disableAttackItemPickup',
        label: 'Disable Attack Item Pickup',
        format: (v: boolean) => formatOnOff(v),
      },
      {
        key: 'autoShorthopAerial',
        label: 'Auto Shorthop Aerial',
        format: (v: boolean) => formatOnOff(v),
      },
      {
        key: 'noAirdodgeInTumble',
        label: 'No Airdodge in Tumble',
        format: (v: boolean) => formatOnOff(v),
      },
      {
        key: 'suppressDashAttack',
        label: 'Suppress Dash Attack',
        format: (v: boolean) => formatOnOff(v),
      },
      { key: 'rollSetting', label: 'Roll Setting', format: (v: string) => v },
      { key: 'diAssist', label: 'DI Assist', format: (v: boolean) => formatOnOff(v) },
      { key: 'wavedashAssist', label: 'Wavedash Assist', format: (v: boolean) => formatOnOff(v) },
      {
        key: 'airdodgeRoundingAngle',
        label: 'Airdodge Rounding Angle',
        format: (v: number) => `${v}°`,
      },
      { key: 'holdToTaunt', label: 'Hold to Taunt', format: (v: boolean) => formatOnOff(v) },
    ];

  for (const entry of advEntries) {
    const defVal = def.advanced[entry.key];
    const curVal = cur.advanced[entry.key];
    if (curVal !== defVal) {
      diffs.push({
        section: 'advanced',
        key: entry.key,
        label: entry.label,
        defaultDisplay: entry.format(defVal as never),
        currentDisplay: entry.format(curVal as never),
      });
    }
  }

  return diffs;
}

export function formatControllerSummaryText(state: ControllerSettingsState): string {
  const controllerLabel =
    CONTROLLER_TYPES.find((c) => c.id === state.activeController)?.label ?? state.activeController;
  const diffs = getControllerDiffs(state);

  if (diffs.length === 0) {
    return `RoA2 Controls (${controllerLabel})\nAll settings match RoA2 defaults.`;
  }

  const sections: Array<{ id: ControllerDiffEntry['section']; title: string }> = [
    { id: 'customize', title: 'Controls > Customize Controls' },
    { id: 'controls', title: 'Controls' },
    { id: 'analog', title: 'Advanced Controls > Analog Settings' },
    { id: 'advanced', title: 'Advanced Controls' },
  ];

  const lines: string[] = [`RoA2 Controls (${controllerLabel}) — ${diffs.length} change(s) vs default`];
  for (const sec of sections) {
    const items = diffs.filter((d) => d.section === sec.id);
    if (!items.length) continue;
    lines.push(`\n[${sec.title}]`);
    for (const item of items) {
      lines.push(`- ${item.label}: ${item.currentDisplay} (default: ${item.defaultDisplay})`);
    }
  }
  return lines.join('\n');
}

export function sanitizeControllerState(raw: unknown): ControllerSettingsState {
  const base = createDefaultControllerState();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const obj = raw as Record<string, unknown>;

  const validTypes = new Set<ControllerType>([
    'gamecube',
    'xbox',
    'playstation',
    'switch_pro',
    'other',
    'keyboard',
  ]);
  const activeController: ControllerType =
    typeof obj.activeController === 'string' && validTypes.has(obj.activeController as ControllerType)
      ? (obj.activeController as ControllerType)
      : 'gamecube';

  const changesOnly = Boolean(obj.changesOnly);
  const locked = Boolean(obj.locked);

  const validRightStick = new Set<RightStickMode>(RIGHT_STICK_OPTIONS);
  const validAir = new Set<AirActionOption>(AIR_ACTION_OPTIONS);
  const validItem = new Set<ItemGrabOption>(ITEM_GRAB_OPTIONS);
  const validRoll = new Set<RollSettingOption>(ROLL_SETTING_OPTIONS);

  const profiles: Partial<Record<ControllerType, ControllerProfileConfig>> = {};

  if (obj.profiles && typeof obj.profiles === 'object' && !Array.isArray(obj.profiles)) {
    for (const [typeKey, rawProfile] of Object.entries(obj.profiles as Record<string, unknown>)) {
      if (!validTypes.has(typeKey as ControllerType)) continue;
      if (!rawProfile || typeof rawProfile !== 'object' || Array.isArray(rawProfile)) continue;
      const t = typeKey as ControllerType;
      const def = CONTROLLER_DEFAULTS[t];
      const pObj = rawProfile as Record<string, unknown>;

      const bindings: Partial<Record<BindingActionKey, string[]>> = { ...def.bindings };
      if (pObj.bindings && typeof pObj.bindings === 'object' && !Array.isArray(pObj.bindings)) {
        const allowedRows = new Set(getBindingRowsForController(t).map((r) => r.key));
        for (const [bKey, rawBtns] of Object.entries(pObj.bindings as Record<string, unknown>)) {
          if (!allowedRows.has(bKey as BindingActionKey)) continue;
          if (Array.isArray(rawBtns)) {
            const seenBtns = new Set<string>();
            const cleaned: string[] = [];
            for (const rawBtn of rawBtns) {
              if (typeof rawBtn !== 'string' || !rawBtn.trim()) continue;
              const normalized = normalizeButtonTokenForController(t, rawBtn);
              if (!normalized) continue;
              const key = normBtn(normalized);
              if (seenBtns.has(key)) continue;
              seenBtns.add(key);
              cleaned.push(normalized);
              if (cleaned.length >= 4) break;
            }
            bindings[bKey as BindingActionKey] = cleaned;
          }
        }
      }

      const rawControls =
        pObj.controls && typeof pObj.controls === 'object' && !Array.isArray(pObj.controls)
          ? (pObj.controls as Record<string, unknown>)
          : {};
      const controls: ControlsMenuConfig = {
        tapJump: typeof rawControls.tapJump === 'boolean' ? rawControls.tapJump : def.controls.tapJump,
        tapWalljump:
          typeof rawControls.tapWalljump === 'boolean'
            ? rawControls.tapWalljump
            : def.controls.tapWalljump,
        tapStrong:
          typeof rawControls.tapStrong === 'boolean' ? rawControls.tapStrong : def.controls.tapStrong,
        rightStick:
          typeof rawControls.rightStick === 'string' &&
            validRightStick.has(rawControls.rightStick as RightStickMode)
            ? (rawControls.rightStick as RightStickMode)
            : def.controls.rightStick,
        rumble: typeof rawControls.rumble === 'boolean' ? rawControls.rumble : def.controls.rumble,
      };

      const rawAnalog =
        pObj.analog && typeof pObj.analog === 'object' && !Array.isArray(pObj.analog)
          ? (pObj.analog as Record<string, unknown>)
          : {};
      const clampNum = (val: unknown, fallback: number, min: number, max: number) =>
        typeof val === 'number' && Number.isFinite(val)
          ? Math.max(min, Math.min(max, Math.round(val)))
          : fallback;
      const analog: AnalogSettingsConfig = {
        rightTriggerDeadzone: clampNum(
          rawAnalog.rightTriggerDeadzone,
          def.analog.rightTriggerDeadzone,
          0,
          95
        ),
        leftTriggerDeadzone: clampNum(
          rawAnalog.leftTriggerDeadzone,
          def.analog.leftTriggerDeadzone,
          0,
          95
        ),
        leftStickDeadzone: clampNum(rawAnalog.leftStickDeadzone, def.analog.leftStickDeadzone, 0, 95),
        leftStickSensitivity: clampNum(
          rawAnalog.leftStickSensitivity,
          def.analog.leftStickSensitivity,
          50,
          200
        ),
        hardPressThreshold: clampNum(
          rawAnalog.hardPressThreshold,
          def.analog.hardPressThreshold,
          50,
          95
        ),
        rightStickThreshold: clampNum(
          rawAnalog.rightStickThreshold,
          def.analog.rightStickThreshold,
          5,
          95
        ),
      };

      const rawAdv =
        pObj.advanced && typeof pObj.advanced === 'object' && !Array.isArray(pObj.advanced)
          ? (pObj.advanced as Record<string, unknown>)
          : {};
      const advBool = (k: keyof AdvancedControlsConfig) =>
        typeof rawAdv[k] === 'boolean' ? (rawAdv[k] as boolean) : (def.advanced[k] as boolean);

      const advanced: AdvancedControlsConfig = {
        dpadMovement: advBool('dpadMovement'),
        autoWalk: advBool('autoWalk'),
        doubleTapDash: advBool('doubleTapDash'),
        airGrab:
          typeof rawAdv.airGrab === 'string' && validAir.has(rawAdv.airGrab as AirActionOption)
            ? (rawAdv.airGrab as AirActionOption)
            : def.advanced.airGrab,
        airParry:
          typeof rawAdv.airParry === 'string' && validAir.has(rawAdv.airParry as AirActionOption)
            ? (rawAdv.airParry as AirActionOption)
            : def.advanced.airParry,
        itemGrabToss:
          typeof rawAdv.itemGrabToss === 'string' &&
            validItem.has(rawAdv.itemGrabToss as ItemGrabOption)
            ? (rawAdv.itemGrabToss as ItemGrabOption)
            : def.advanced.itemGrabToss,
        disableAttackItemPickup: advBool('disableAttackItemPickup'),
        autoShorthopAerial: advBool('autoShorthopAerial'),
        noAirdodgeInTumble: advBool('noAirdodgeInTumble'),
        suppressDashAttack: advBool('suppressDashAttack'),
        rollSetting:
          typeof rawAdv.rollSetting === 'string' &&
            validRoll.has(rawAdv.rollSetting as RollSettingOption)
            ? (rawAdv.rollSetting as RollSettingOption)
            : def.advanced.rollSetting,
        diAssist: advBool('diAssist'),
        wavedashAssist: advBool('wavedashAssist'),
        airdodgeRoundingAngle: clampNum(
          rawAdv.airdodgeRoundingAngle,
          def.advanced.airdodgeRoundingAngle,
          0,
          45
        ),
        holdToTaunt: advBool('holdToTaunt'),
      };

      profiles[t] = { bindings, controls, analog, advanced };
    }
  }

  const controllerSelected =
    typeof obj.controllerSelected === 'boolean'
      ? obj.controllerSelected
      : Object.keys(profiles).length > 0;

  return {
    activeController,
    controllerSelected,
    changesOnly,
    locked,
    profiles,
  };
}
