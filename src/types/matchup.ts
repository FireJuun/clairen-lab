export type ElementType = 'Air' | 'Fire' | 'Water' | 'Earth';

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

/**
 * 3 focused tabs matching strict priority order:
 *  1. di     — DI Knowledge Checks (default)
 *  2. oos    — Out of Shield (Shield Explode) & Stages
 *  3. combos — Combos, Kill Confirms, Throw Routes & Drills
 */
export type ActiveTab = 'di' | 'oos' | 'combos';

export type PersonalStageTag = 'pick' | 'prefer' | 'avoid' | 'ban' | null;

export interface PersonalStagePref {
  tag?: PersonalStageTag;
  note?: string;
}

export type PersonalStagePrefsByRival = Record<string, Partial<Record<StageId, PersonalStagePref>>>;

export type MoveDisplayMode = 'icon' | 'both' | 'text';

export type SortKey = 'name' | 'elem' | 'wt' | 'fall';

export type MatrixSortKey = 'name' | 'elem' | 'wt' | 'fall' | 'ff' | 'run';

export type SortDir = 'asc' | 'desc';

export type ThrowKey = 'uthrow' | 'bthrow' | 'fthrow' | 'spummel';

export type ThrowDiKey = 'noDi' | 'in' | 'out';

export type InfoModalTab = 'warmup' | 'key' | 'physics' | 'backup';

export type ToastTone = 'info' | 'error';

export interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

export type SourceCategory =
  | 'dragdown'
  | 'discord'
  | 'top_player'
  | 'vod_review'
  | 'sheet'
  | 'community_approved';

export interface SourceRef {
  category: SourceCategory;
  label: string;
  url: string;
  author?: string;
  authorRank?: string;
  patch?: string;
  verifiedAt?: string;
}

export interface PhysicsProfile {
  wt: number;
  fall: number;
  ff: number;
  run: number;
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
  dims: StageDimensions;
  clairenNote: string;
  source: SourceRef;
  wikiUrl: string;
}

export interface StageBanNote {
  id: StageId;
  reason: string;
  source: SourceRef;
}

export interface OoSPunish {
  move: string;
  safety: string;
  punishes: string[];
  note?: string;
  source: SourceRef;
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
  source?: SourceRef;
  uthrow?: ThrowDiMap;
  bthrow?: ThrowDiMap;
  fthrow?: ThrowDiMap;
  spummel?: ThrowDiMap;
}

export interface ComboRoute {
  id: string;
  title: string;
  seq: string[];
  isKillConfirm?: boolean;
  startPct?: string;
  di?: string;
  difficulty?: string;
  notes?: string;
  source: SourceRef;
}

export type DiSeverity = 'kill_check' | 'combo_escape' | 'tech_check';

export interface DiWindow {
  pct: string;
  l: StickDirection;
  r: StickDirection;
  rule: string;
}

export interface DiKnowledgeCheck {
  id: string;
  threat: string;
  severity: DiSeverity;
  chain: string[];
  windows: DiWindow[];
  source: SourceRef;
}

export interface PersonalDiCheck {
  id: string;
  threat: string;
  severity: DiSeverity;
  chain: string[];
  pct: string;
  l: StickDirection;
  r: StickDirection;
  rule: string;
  sourceUrl?: string;
  createdAt: number;
}

export type PersonalDiChecksByRival = Record<string, PersonalDiCheck[]>;

export type CastCategoryId =
  | 'fastfaller'
  | 'mid_faller'
  | 'floaty'
  | 'heavy'
  | 'midweight'
  | 'lightweight';

export interface PersonalCombo {
  id: string;
  title: string;
  seq: string[];
  pct: string;
  l: StickDirection | null;
  r: StickDirection | null;
  isTrueCombo: boolean;
  isKillConfirm?: boolean;
  targetRivals: string[];
  notes?: string;
  sourceUrl?: string;
  createdAt: number;
}

export type MoveSectionKey = 'attacks' | 'specials' | 'grabs' | 'strongs';

export interface MoveHitboxRef {
  code: string;
  label?: string;
  section: MoveSectionKey;
  hitboxUrl: string;
  bigHitboxUrl?: string;
}

export interface MatchupLinks {
  dragdownCharacter: string;
  dragdownCounterplay?: string;
  dragdownClairen: string;
  dragdownClairenStrategy: string;
  throwRoutesSheet: string;
  shieldExplodeSheet: string;
  vods: string;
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
  category?: SourceCategory;
  author?: string;
  authorRank?: string;
  patch?: string;
  contextTitle?: string;
  contextExcerpt?: string;
  anchorRect?: LinkAnchorRect;
}

export interface CharacterDrill {
  id: string;
  name: string;
  type: string;
  difficulty: string;
  estTimeMin?: number;
  startPct?: string;
  di?: string;
  setup?: string;
  goal?: string;
  notes?: string;
  source: SourceRef;
}

export interface UniversalMovementDrill {
  id: string;
  name: string;
  category: string;
  difficulty: string;
  estTimeMin: number;
  reps?: string;
  description: string;
  source: SourceRef;
}

export interface UniversalComboDrill {
  id: string;
  name: string;
  targetType: string;
  startPct: string;
  di: string;
  difficulty: string;
  isKillConfirm?: boolean;
  notes: string;
  source: SourceRef;
}

export interface UniversalDrillsDataset {
  metadata: {
    sourceLabel: string;
    patch: string;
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
  wt: number;
  fall: number;
  ff: number;
  run: number;
  bigPhysics?: PhysicsProfile;
  physicsSource: SourceRef;
  links: MatchupLinks;
  moves: MoveHitboxRef[];
  diChecks: DiKnowledgeCheck[];
  throws: AdvantageThrows;
  combos: ComboRoute[];
  drills: CharacterDrill[];
  oos: OoSPunish[];
  stageBans: StageBanNote[];
}
