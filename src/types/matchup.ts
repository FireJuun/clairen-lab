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

export type InfoModalTab = 'key' | 'warmup' | 'patch' | 'backup';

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
  score: number | null;
  ban: boolean;
  cl: string;
  opp: string;
}

export interface StageDimensions {
  len: number;
  top: number;
  side: number;
}

export interface StageMeta {
  id: StageId;
  name: string;
  short: string;
  type: 'Starter' | 'Counterpick';
  bz: string;
  skin: string;
  layout: string;
  dims: StageDimensions;
  wikiUrl: string;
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
  branches?: ComboBranch[];
  startPct?: string;
  di?: string;
  difficulty?: string;
  video?: string;
  notes?: string;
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

export interface LinkAnchorRect {
  top: number;
  right: number;
  bottom: number;
  left: number;
  width: number;
  height: number;
}

export interface LinkPreviewPayload {
  label: string;
  url: string;
  contextTitle?: string;
  contextExcerpt?: string;
  anchorRect?: LinkAnchorRect;
}

export interface CharacterDrill {
  name: string;
  type: string;
  difficulty: string;
  estTimeMin?: number;
  startPct?: string;
  di?: string;
  setup?: string;
  goal?: string;
  notes?: string;
  video?: string;
}

export interface UniversalMovementDrill {
  name: string;
  category: string;
  difficulty: string;
  estTimeMin: number;
  reps?: string;
  video?: string;
  description: string;
}

export interface UniversalComboDrill {
  name: string;
  targetType: string;
  startPct: string;
  di: string;
  difficulty: string;
  video?: string;
  notes: string;
}

export interface UniversalDrillsDataset {
  metadata: {
    source: string;
    version: string;
    description: string;
  };
  movementWarmup: UniversalMovementDrill[];
  universalCombos: UniversalComboDrill[];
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
  drills?: CharacterDrill[];
}
