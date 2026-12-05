export type ElementType = 'Air' | 'Fire' | 'Water' | 'Earth';

export type MatchupRating = '+2' | '+1' | '0' | '-1' | '-2' | 'TBD';

export type StageId =
  | 'af'
  | 'gd'
  | 'hd'
  | 'jv'
  | 'mr'
  | 'fc'
  | 'hh'
  | 'mp'
  | 'rw'
  | 'tp';

export type StickDirection =
  | 'neutral'
  | 'out'
  | 'in'
  | 'up'
  | 'down'
  | 'up-out'
  | 'down-out'
  | 'up-in'
  | 'down-in';

export type ActiveTab = 'neutral' | 'advantage' | 'disadvantage';

export type MoveDisplayMode = 'icon' | 'both' | 'text';

export type SortKey = 'name' | 'elem' | 'mu' | 'wt' | 'fall';

export type MatrixSortKey = SortKey | 'ff' | 'run';

export type SortDir = 'asc' | 'desc';

export type ThrowKey = 'uthrow' | 'bthrow' | 'fthrow' | 'spummel';

export type ThrowDiKey = 'noDi' | 'in' | 'out';

export type InfoModalTab = 'key' | 'patch' | 'backup';

export type ToastTone = 'info' | 'error';

export interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

export interface PhysicsProfile {
  wt: number;
  fall: number;
  ff: number;
  run: number;
}

export interface PhoneCardData {
  n: string;
  k: string;
  s: string;
}

export interface SpecialsData {
  ns: string;
  fs: string;
  us: string;
  ds: string;
}

export interface StageEvaluation {
  id: StageId;
  score: number;
  ban: boolean;
  cl: string;
  opp: string;
}

export interface StageMeta {
  id: StageId;
  name: string;
  short: string;
  type: 'Starter' | 'Counterpick';
  bz: string;
  skin: string;
  layout: string;
}

export interface OoSPunish {
  move: string;
  safety: string;
  punishes: string[];
  note: string;
}

export interface NeutralData {
  plan: string;
  nfz: string;
  avoidApp: string[];
  avoidDef: string[];
  tools: string[];
  oos: OoSPunish[];
}

export interface ThrowFollowup {
  move: string;
  pct: string;
  note?: string;
}

export interface ThrowDiMap {
  noDi?: ThrowFollowup[];
  in?: ThrowFollowup[];
  out?: ThrowFollowup[];
}

export interface AdvantageThrows {
  uthrow?: ThrowDiMap;
  bthrow?: ThrowDiMap;
  fthrow?: ThrowDiMap;
  spummel?: ThrowDiMap;
}

export interface ComboBranch {
  cond: string;
  follow: string[];
}

export interface ComboRoute {
  title: string;
  seq: string[];
  branches: ComboBranch[];
}

export interface AdvantageData {
  plan: string;
  edgeguard: string;
  throws: AdvantageThrows;
  routes: ComboRoute[];
}

export interface DiWindow {
  pct: string;
  l: StickDirection;
  r: StickDirection;
  rule: string;
}

export interface DisadvantageThreat {
  threat: string;
  chain: string[];
  windows: DiWindow[];
}

export interface MatchupLinks {
  dragdownCounterplay?: string;
  dragdownClairen?: string;
  dragdownClairenFrameData?: string;
  throwRoutesSheet?: string;
  shieldExplodeSheet?: string;
  vods?: string;
}

export interface LinkPreviewPayload {
  label: string;
  url: string;
  contextTitle?: string;
  contextExcerpt?: string;
}

export interface RivalMatchupDossier {
  id: string;
  code: string;
  name: string;
  elem: ElementType;
  mu: MatchupRating;
  wt: number;
  fall: number;
  ff: number;
  run: number;
  bigPhysics?: PhysicsProfile;
  links?: MatchupLinks;
  phoneCard: PhoneCardData;
  specials: SpecialsData;
  stages: StageEvaluation[];
  neutral: NeutralData;
  advantage: AdvantageData;
  disadvantage: DisadvantageThreat[];
}
