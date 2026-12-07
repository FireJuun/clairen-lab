export type ControllerType =
  | 'gamecube'
  | 'xbox'
  | 'playstation'
  | 'switch_pro'
  | 'other'
  | 'keyboard';

export type CoreBindingKey =
  | 'jump'
  | 'attack'
  | 'strong'
  | 'special'
  | 'grab'
  | 'shield'
  | 'parry'
  | 'shortHop'
  | 'fullHop'
  | 'walkMod'
  | 'allTaunt'
  | 'modX'
  | 'modY';

export type KeyboardExtraBindingKey =
  | 'moveUp'
  | 'moveDown'
  | 'moveLeft'
  | 'moveRight'
  | 'rightStickUp'
  | 'rightStickDown'
  | 'rightStickLeft'
  | 'rightStickRight'
  | 'taunt1'
  | 'taunt2'
  | 'taunt3'
  | 'taunt4';

export type BindingActionKey = CoreBindingKey | KeyboardExtraBindingKey;

export type RightStickMode = 'STRONG' | 'ATTACK' | 'SPECIAL' | 'ADAPTIVE' | 'REVERSE';

export type AirActionOption =
  | 'NAIR'
  | 'NSPECIAL'
  | 'AIRDODGE'
  | 'ATTACK'
  | 'STRONG'
  | 'SPECIAL'
  | 'NONE';

export type ItemGrabOption = 'GRAB' | 'PARRY' | 'ATTACK' | 'STRONG' | 'SPECIAL' | 'NONE';

export type RollSettingOption =
  | 'DEFAULT'
  | 'LEFT STICK ONLY'
  | 'RIGHT STICK ONLY'
  | 'DOUBLE SHIELD LOCK';

export interface AnalogSettingsConfig {
  rightTriggerDeadzone: number;
  leftTriggerDeadzone: number;
  leftStickDeadzone: number;
  leftStickSensitivity: number;
  hardPressThreshold: number;
  rightStickThreshold: number;
}

export interface ControlsMenuConfig {
  tapJump: boolean;
  tapWalljump: boolean;
  tapStrong: boolean;
  rightStick: RightStickMode;
  rumble: boolean;
}

export interface AdvancedControlsConfig {
  dpadMovement: boolean;
  autoWalk: boolean;
  doubleTapDash: boolean;
  airGrab: AirActionOption;
  airParry: AirActionOption;
  itemGrabToss: ItemGrabOption;
  disableAttackItemPickup: boolean;
  autoShorthopAerial: boolean;
  noAirdodgeInTumble: boolean;
  suppressDashAttack: boolean;
  rollSetting: RollSettingOption;
  diAssist: boolean;
  wavedashAssist: boolean;
  airdodgeRoundingAngle: number;
  holdToTaunt: boolean;
}

export interface ControllerProfileConfig {
  bindings: Partial<Record<BindingActionKey, string[]>>;
  controls: ControlsMenuConfig;
  analog: AnalogSettingsConfig;
  advanced: AdvancedControlsConfig;
}

export interface ControllerSettingsState {
  activeController: ControllerType;
  controllerSelected: boolean;
  changesOnly: boolean;
  locked: boolean;
  profiles: Partial<Record<ControllerType, ControllerProfileConfig>>;
}

export interface ControllerDiffEntry {
  section: 'customize' | 'controls' | 'analog' | 'advanced';
  key: string;
  label: string;
  defaultDisplay: string;
  currentDisplay: string;
}
