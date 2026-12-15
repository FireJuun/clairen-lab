import { create } from 'zustand';
import {
  applyExclusiveBinding,
  assignSingleButtonExclusive,
  createDefaultControllerState,
  getResolvedControllerProfile,
  sanitizeControllerState,
} from '../data/controllerDefaults';
import { getAllMatchupsSync } from '../lib/matchupLoader';
import {
  goBackToMobileRoster,
  isMobileViewport,
  pushMobileDetailHistory,
} from '../lib/mobileHistory';
import type {
  AdvancedControlsConfig,
  AnalogSettingsConfig,
  BindingActionKey,
  ControllerSettingsState,
  ControllerType,
  ControlsMenuConfig,
} from '../types/controller';
import type {
  ActiveTab,
  InfoModalTab,
  LinkPreviewPayload,
  MatrixSortKey,
  MoveDisplayMode,
  PersonalCombo,
  PersonalDiCheck,
  PersonalDiChecksByRival,
  PersonalStagePref,
  PersonalStagePrefsByRival,
  PersonalStageTag,
  RivalMatchupDossier,
  SortDir,
  SortKey,
  StageId,
  StickDirection,
  ThrowDiKey,
  ThrowKey,
  ToastItem,
  ToastTone,
} from '../types/matchup';

export const STORAGE_KEYS = {
  MOVE_MODE: 'clairen_lab_move_mode_v1',
  SHOW_HEADER_MOVE_MODE: 'clairen_lab_show_header_move_mode_v1',
  SHOW_MOVES_DI_ANGLES: 'clairen_lab_show_moves_di_angles_v1',
  NOTES: 'clairen_lab_notes_v1',
  STAGE_PREFS: 'clairen_lab_stage_prefs_v1',
  PERSONAL_DI: 'clairen_lab_personal_di_v1',
  PERSONAL_COMBOS: 'clairen_lab_personal_combos_v1',
  CONTROLLER: 'clairen_lab_controller_v1',
  LAST_RIVAL: 'clairen_lab_last_rival_v1',
  DIRECT_LINKS: 'clairen_lab_direct_links_v1',
} as const;

const VALID_TABS: ActiveTab[] = ['oos', 'combos', 'di'];
const LEGACY_TAB_MAP: Record<string, ActiveTab> = {
  disadvantage: 'di',
  neutral: 'oos',
  reference: 'oos',
  advantage: 'combos',
};
const VALID_MOVE_MODES: MoveDisplayMode[] = ['icon', 'both', 'text'];

function normalizeTab(raw: string | null): ActiveTab | null {
  if (!raw) return null;
  const lower = raw.trim().toLowerCase();
  if ((VALID_TABS as string[]).includes(lower)) return lower as ActiveTab;
  if (LEGACY_TAB_MAP[lower]) return LEGACY_TAB_MAP[lower];
  return null;
}

function readInitialQueryParams(): { rival: string | null; tab: ActiveTab | null } {
  if (typeof window === 'undefined') return { rival: null, tab: null };
  try {
    const params = new URLSearchParams(window.location.search);
    const rival = params.get('rival')?.trim().toLowerCase() || null;
    const tab = normalizeTab(params.get('tab'));
    return { rival, tab };
  } catch {
    return { rival: null, tab: null };
  }
}

function syncUrlParams(rivalId: string, tab: ActiveTab) {
  if (typeof window === 'undefined') return;
  try {
    const url = new URL(window.location.href);
    url.searchParams.set('rival', rivalId);
    url.searchParams.set('tab', tab);
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
  } catch {
    // Ignore history errors in restricted contexts
  }
}

function loadInitialMoveMode(): MoveDisplayMode {
  if (typeof window === 'undefined') return 'both';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEYS.MOVE_MODE) as MoveDisplayMode | null;
    if (saved && VALID_MOVE_MODES.includes(saved)) return saved;
  } catch {
    // ignore
  }
  return 'both';
}

function loadInitialShowHeaderMoveMode(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(STORAGE_KEYS.SHOW_HEADER_MOVE_MODE) === 'true';
  } catch {
    return false;
  }
}

function loadInitialShowMovesDiAngles(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEYS.SHOW_MOVES_DI_ANGLES);
    if (saved === 'false') return false;
    return true;
  } catch {
    return true;
  }
}

function loadInitialDirectLinks(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(STORAGE_KEYS.DIRECT_LINKS) === 'true';
  } catch {
    return false;
  }
}

function loadInitialNotes(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.NOTES);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, string>;
      }
    }
  } catch {
    // ignore
  }
  return {};
}

function loadInitialStagePrefs(): PersonalStagePrefsByRival {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.STAGE_PREFS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as PersonalStagePrefsByRival;
      }
    }
  } catch {
    // ignore
  }
  return {};
}

function persistStagePrefs(
  nextPrefs: PersonalStagePrefsByRival,
  onError: (msg: string, tone?: ToastTone) => void
) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEYS.STAGE_PREFS, JSON.stringify(nextPrefs));
  } catch {
    onError('Could not save stage preferences to local storage.', 'error');
  }
}

function loadInitialPersonalDiChecks(): PersonalDiChecksByRival {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.PERSONAL_DI);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const clean: PersonalDiChecksByRival = {};
        for (const [rivalId, list] of Object.entries(parsed as Record<string, unknown>)) {
          if (Array.isArray(list)) {
            const validItems = list.filter(
              (item): item is PersonalDiCheck =>
                Boolean(item) &&
                typeof item === 'object' &&
                typeof (item as PersonalDiCheck).id === 'string' &&
                typeof (item as PersonalDiCheck).threat === 'string'
            );
            if (validItems.length > 0) {
              clean[rivalId] = validItems;
            }
          }
        }
        return clean;
      }
    }
  } catch {
    // ignore
  }
  return {};
}

function persistPersonalDiChecks(
  nextChecks: PersonalDiChecksByRival,
  onError: (msg: string, tone?: ToastTone) => void
) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEYS.PERSONAL_DI, JSON.stringify(nextChecks));
  } catch {
    onError('Could not save local DI checks to local storage.', 'error');
  }
}

const VALID_STICK_DIRS = new Set<StickDirection>([
  'neutral',
  'out',
  'in',
  'up',
  'down',
  'up-out',
  'down-out',
  'up-in',
  'down-in',
]);

export function sanitizePersonalCombos(raw: unknown): PersonalCombo[] {
  if (!Array.isArray(raw)) return [];
  const clean: PersonalCombo[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
    const item = entry as Record<string, unknown>;
    const seq = Array.isArray(item.seq)
      ? item.seq
          .filter((c): c is string => typeof c === 'string' && Boolean(c.trim()))
          .map((c) => c.trim())
      : [];
    const title =
      typeof item.title === 'string' && item.title.trim()
        ? item.title.trim()
        : seq.length > 0
          ? seq.join(' → ')
          : '';
    if (!title) continue;

    const targetRivals = Array.isArray(item.targetRivals)
      ? Array.from(
          new Set(
            item.targetRivals
              .filter((r): r is string => typeof r === 'string' && Boolean(r.trim()))
              .map((r) => r.trim().toLowerCase())
          )
        )
      : [];
    if (targetRivals.length === 0) continue;

    const l: StickDirection | null =
      typeof item.l === 'string' && VALID_STICK_DIRS.has(item.l as StickDirection)
        ? (item.l as StickDirection)
        : null;
    const r: StickDirection | null =
      typeof item.r === 'string' && VALID_STICK_DIRS.has(item.r as StickDirection)
        ? (item.r as StickDirection)
        : null;
    const notes = typeof item.notes === 'string' && item.notes.trim() ? item.notes.trim() : undefined;
    const sourceUrl =
      typeof item.sourceUrl === 'string' && /^https?:\/\/\S+/i.test(item.sourceUrl.trim())
        ? item.sourceUrl.trim()
        : undefined;

    clean.push({
      id:
        typeof item.id === 'string' && item.id.trim()
          ? item.id.trim()
          : `local-combo-${Date.now()}-${clean.length}`,
      title,
      seq,
      pct: typeof item.pct === 'string' && item.pct.trim() ? item.pct.trim() : '',
      l,
      r,
      isTrueCombo: Boolean(item.isTrueCombo),
      ...(item.isKillConfirm ? { isKillConfirm: true } : {}),
      targetRivals,
      ...(notes ? { notes } : {}),
      ...(sourceUrl ? { sourceUrl } : {}),
      createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
    });
  }
  return clean;
}

function loadInitialPersonalCombos(): PersonalCombo[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.PERSONAL_COMBOS);
    if (raw) {
      return sanitizePersonalCombos(JSON.parse(raw));
    }
  } catch {
    // ignore
  }
  return [];
}

function persistPersonalCombos(
  nextCombos: PersonalCombo[],
  onError: (msg: string, tone?: ToastTone) => void
) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEYS.PERSONAL_COMBOS, JSON.stringify(nextCombos));
  } catch {
    onError('Could not save local combos to local storage.', 'error');
  }
}

function loadInitialControllerSettings(): ControllerSettingsState {
  if (typeof window === 'undefined') return createDefaultControllerState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.CONTROLLER);
    if (raw) {
      return sanitizeControllerState(JSON.parse(raw));
    }
  } catch {
    // ignore
  }
  return createDefaultControllerState();
}

function persistControllerSettings(
  nextState: ControllerSettingsState,
  onError: (msg: string, tone?: ToastTone) => void
) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEYS.CONTROLLER, JSON.stringify(nextState));
  } catch {
    onError('Could not save controller settings to local storage.', 'error');
  }
}

function loadInitialRivalId(rosterMap: Record<string, RivalMatchupDossier>): string {
  const { rival: queryRival } = readInitialQueryParams();
  if (queryRival && rosterMap[queryRival]) return queryRival;

  if (typeof window !== 'undefined') {
    try {
      const last = window.localStorage.getItem(STORAGE_KEYS.LAST_RIVAL);
      if (last && rosterMap[last]) return last;
    } catch {
      // ignore
    }
  }
  return rosterMap.loxodont ? 'loxodont' : Object.keys(rosterMap)[0] || 'absa';
}

function loadInitialTab(): ActiveTab {
  const { tab } = readInitialQueryParams();
  return tab ?? 'oos';
}

function getInitialMobileView(): 'roster' | 'detail' {
  if (typeof window === 'undefined') return 'detail';
  const { rival } = readInitialQueryParams();
  if (rival) return 'detail';
  return window.innerWidth < 1024 ? 'roster' : 'detail';
}

let toastCounter = 0;

const initialRosterMap = getAllMatchupsSync();
const initialRivalId = loadInitialRivalId(initialRosterMap);
const initialTab = loadInitialTab();

interface LabState {
  rosterMap: Record<string, RivalMatchupDossier>;

  activeRivalId: string;
  activeTab: ActiveTab;
  mobileView: 'roster' | 'detail';
  search: string;
  sortBy: SortKey;
  sortDir: SortDir;
  moveMode: MoveDisplayMode;
  showHeaderMoveMode: boolean;
  showMovesDiAngles: boolean;

  selectedStageId: StageId | null;
  stagesOpen: boolean;
  movesOpen: boolean;
  activeMoveCode: string | null;
  notesOpen: boolean;
  notesModalOpen: boolean;
  matrixOpen: boolean;
  matrixSortBy: MatrixSortKey;
  matrixSortDir: SortDir;
  gouieBig: boolean;

  throwKey: ThrowKey;
  throwDi: ThrowDiKey;
  diWindowIdx: Record<string, number>;

  infoModalOpen: boolean;
  infoModalTab: InfoModalTab;
  controllerModalOpen: boolean;
  clearConfirmStep: boolean;

  directLinks: boolean;
  activeLinkPreview: LinkPreviewPayload | null;

  notes: Record<string, string>;
  stagePrefs: PersonalStagePrefsByRival;
  personalDiChecks: PersonalDiChecksByRival;
  personalCombos: PersonalCombo[];
  controllerSettings: ControllerSettingsState;
  toasts: ToastItem[];

  // Actions
  selectRival: (rivalId: string, fromMobile?: boolean) => void;
  selectRivalOnly: (rivalId: string) => void;
  restoreFromHistory: (view: 'roster' | 'detail', rivalId?: string) => void;
  setActiveTab: (tab: ActiveTab) => void;
  toggleMobileView: () => void;
  setMobileView: (view: 'roster' | 'detail') => void;
  setSearch: (val: string) => void;
  toggleSort: (id: SortKey) => void;
  setMoveMode: (mode: MoveDisplayMode) => void;
  setShowHeaderMoveMode: (visible: boolean) => void;
  setShowMovesDiAngles: (visible: boolean) => void;
  toggleStage: (stageId: StageId | null) => void;
  setStagesOpen: (open: boolean) => void;
  setMovesOpen: (open: boolean) => void;
  openMoveHitbox: (code: string) => void;
  closeMoveHitbox: () => void;
  setStageTag: (rivalId: string, stageId: StageId, tag: PersonalStageTag) => void;
  setStageNote: (rivalId: string, stageId: StageId, note: string) => void;
  importStagePrefs: (parsed: PersonalStagePrefsByRival) => void;
  addPersonalDiCheck: (
    rivalId: string,
    check: Omit<PersonalDiCheck, 'id' | 'createdAt'>
  ) => void;
  updatePersonalDiCheck: (
    rivalId: string,
    id: string,
    updates: Omit<PersonalDiCheck, 'id' | 'createdAt'>
  ) => void;
  deletePersonalDiCheck: (rivalId: string, id: string) => void;
  importPersonalDiChecks: (parsed: PersonalDiChecksByRival) => void;
  addPersonalCombo: (combo: Omit<PersonalCombo, 'id' | 'createdAt'>) => void;
  updatePersonalCombo: (id: string, updates: Omit<PersonalCombo, 'id' | 'createdAt'>) => void;
  deletePersonalCombo: (id: string) => void;
  importPersonalCombos: (parsed: PersonalCombo[]) => void;
  setNotesOpen: (open: boolean) => void;
  setNotesModalOpen: (open: boolean) => void;
  setMatrixOpen: (open: boolean) => void;
  toggleMatrixSort: (col: MatrixSortKey) => void;
  setGouieBig: (big: boolean) => void;
  setThrowKey: (key: ThrowKey) => void;
  setThrowDi: (di: ThrowDiKey) => void;
  setDiWindowIdx: (rivalId: string, cardId: string, winIdx: number) => void;
  openInfoModal: (tab?: InfoModalTab) => void;
  closeInfoModal: () => void;
  setInfoModalTab: (tab: InfoModalTab) => void;
  setControllerModalOpen: (open: boolean) => void;
  setActiveController: (type: ControllerType) => void;
  setControllerSelected: (selected: boolean) => void;
  setControllerChangesOnly: (changesOnly: boolean) => void;
  setControllerLocked: (locked: boolean) => void;
  setControllerBinding: (action: BindingActionKey, buttons: string[]) => void;
  assignControllerButton: (button: string, action: BindingActionKey | null) => void;
  setControllerControlValue: <K extends keyof ControlsMenuConfig>(
    key: K,
    value: ControlsMenuConfig[K]
  ) => void;
  setControllerAnalogValue: <K extends keyof AnalogSettingsConfig>(
    key: K,
    value: AnalogSettingsConfig[K]
  ) => void;
  setControllerAdvancedValue: <K extends keyof AdvancedControlsConfig>(
    key: K,
    value: AdvancedControlsConfig[K]
  ) => void;
  resetActiveControllerProfile: () => void;
  importControllerSettings: (parsed: ControllerSettingsState) => void;
  setClearConfirmStep: (step: boolean) => void;
  setDirectLinks: (enabled: boolean) => void;
  openLinkPreview: (payload: LinkPreviewPayload) => void;
  closeLinkPreview: () => void;
  updateActiveNote: (val: string) => void;
  importNotes: (parsed: Record<string, string>) => void;
  clearAllNotes: () => void;
  showToast: (message: string, tone?: ToastTone) => void;
  dismissToast: (id: number) => void;
}

export const useLabStore = create<LabState>((set, get) => ({
  rosterMap: initialRosterMap,

  activeRivalId: initialRivalId,
  activeTab: initialTab,
  mobileView: getInitialMobileView(),
  search: '',
  sortBy: 'name',
  sortDir: 'asc',
  moveMode: loadInitialMoveMode(),
  showHeaderMoveMode: loadInitialShowHeaderMoveMode(),
  showMovesDiAngles: loadInitialShowMovesDiAngles(),

  selectedStageId: null,
  stagesOpen: false,
  movesOpen: false,
  activeMoveCode: null,
  notesOpen: true,
  notesModalOpen: false,
  matrixOpen: false,
  matrixSortBy: 'name',
  matrixSortDir: 'asc',
  gouieBig: false,

  throwKey: 'uthrow',
  throwDi: 'noDi',
  diWindowIdx: {},

  infoModalOpen: false,
  infoModalTab: 'warmup',
  controllerModalOpen: false,
  clearConfirmStep: false,

  directLinks: loadInitialDirectLinks(),
  activeLinkPreview: null,

  notes: loadInitialNotes(),
  stagePrefs: loadInitialStagePrefs(),
  personalDiChecks: loadInitialPersonalDiChecks(),
  personalCombos: loadInitialPersonalCombos(),
  controllerSettings: loadInitialControllerSettings(),
  toasts: [],

  selectRival: (rivalId, fromMobile = false) => {
    const { rosterMap } = get();
    if (!rosterMap[rivalId]) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.LAST_RIVAL, rivalId);
    } catch {
      // ignore
    }
    const isNarrow = isMobileViewport();
    if (fromMobile || isNarrow) {
      pushMobileDetailHistory(rivalId, 'oos');
    } else {
      syncUrlParams(rivalId, 'oos');
    }
    set({
      activeRivalId: rivalId,
      selectedStageId: null,
      activeMoveCode: null,
      activeTab: 'oos',
      mobileView: fromMobile || isNarrow ? 'detail' : get().mobileView,
    });
  },

  selectRivalOnly: (rivalId) => {
    const { rosterMap } = get();
    if (!rosterMap[rivalId]) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.LAST_RIVAL, rivalId);
    } catch {
      // ignore
    }
    set({
      activeRivalId: rivalId,
      selectedStageId: null,
      activeMoveCode: null,
    });
  },

  restoreFromHistory: (view, rivalId) => {
    const { rosterMap } = get();
    if (rivalId && rosterMap[rivalId]) {
      set({
        activeRivalId: rivalId,
        selectedStageId: null,
        activeMoveCode: null,
        mobileView: view,
      });
    } else {
      set({
        selectedStageId: null,
        activeMoveCode: null,
        mobileView: view,
      });
    }
  },

  setActiveTab: (tab) => {
    syncUrlParams(get().activeRivalId, tab);
    set({ activeTab: tab });
  },

  toggleMobileView: () => {
    const { mobileView, activeRivalId, activeTab } = get();
    if (mobileView === 'detail') {
      goBackToMobileRoster(() => set({ mobileView: 'roster' }));
    } else {
      if (isMobileViewport()) {
        pushMobileDetailHistory(activeRivalId, activeTab);
      }
      set({ mobileView: 'detail' });
    }
  },

  setMobileView: (view) => set({ mobileView: view }),

  setSearch: (val) => set({ search: val }),

  toggleSort: (id) =>
    set((s) => {
      if (s.sortBy === id) {
        return { sortDir: s.sortDir === 'asc' ? 'desc' : 'asc' };
      }
      return {
        sortBy: id,
        sortDir: id === 'wt' || id === 'fall' ? 'desc' : 'asc',
      };
    }),

  setMoveMode: (mode) => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.MOVE_MODE, mode);
    } catch {
      // ignore
    }
    set({ moveMode: mode });
  },

  setShowHeaderMoveMode: (visible) => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.SHOW_HEADER_MOVE_MODE, String(visible));
    } catch {
      // ignore
    }
    set({ showHeaderMoveMode: visible });
  },

  setShowMovesDiAngles: (visible) => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.SHOW_MOVES_DI_ANGLES, String(visible));
    } catch {
      // ignore
    }
    set({ showMovesDiAngles: visible });
  },

  toggleStage: (stageId) =>
    set((s) => ({
      selectedStageId: stageId === null || s.selectedStageId === stageId ? null : stageId,
    })),

  setStagesOpen: (open) => set({ stagesOpen: open }),
  setMovesOpen: (open) => set({ movesOpen: open }),
  openMoveHitbox: (code) => set({ activeMoveCode: code }),
  closeMoveHitbox: () => set({ activeMoveCode: null }),

  setStageTag: (rivalId, stageId, tag) => {
    const prev = get().stagePrefs;
    const rivalMap = { ...(prev[rivalId] || {}) };
    const current: PersonalStagePref = rivalMap[stageId] || {};
    const nextNote = current.note?.trim() ? current.note : undefined;

    if (!tag && !nextNote) {
      delete rivalMap[stageId];
    } else {
      rivalMap[stageId] = {
        ...(tag ? { tag } : {}),
        ...(nextNote ? { note: current.note } : {}),
      };
    }

    const nextPrefs: PersonalStagePrefsByRival = { ...prev };
    if (Object.keys(rivalMap).length === 0) {
      delete nextPrefs[rivalId];
    } else {
      nextPrefs[rivalId] = rivalMap;
    }

    persistStagePrefs(nextPrefs, get().showToast);
    set({ stagePrefs: nextPrefs });
  },

  setStageNote: (rivalId, stageId, note) => {
    const prev = get().stagePrefs;
    const rivalMap = { ...(prev[rivalId] || {}) };
    const current: PersonalStagePref = rivalMap[stageId] || {};
    const nextTag = current.tag ?? null;

    if (!nextTag && !note.trim()) {
      delete rivalMap[stageId];
    } else {
      rivalMap[stageId] = {
        ...(nextTag ? { tag: nextTag } : {}),
        ...(note ? { note } : {}),
      };
    }

    const nextPrefs: PersonalStagePrefsByRival = { ...prev };
    if (Object.keys(rivalMap).length === 0) {
      delete nextPrefs[rivalId];
    } else {
      nextPrefs[rivalId] = rivalMap;
    }

    persistStagePrefs(nextPrefs, get().showToast);
    set({ stagePrefs: nextPrefs });
  },

  importStagePrefs: (parsed) => {
    persistStagePrefs(parsed, get().showToast);
    set({ stagePrefs: parsed });
  },

  addPersonalDiCheck: (rivalId, check) => {
    const prev = get().personalDiChecks;
    const existing = prev[rivalId] || [];
    const entry: PersonalDiCheck = {
      ...check,
      id: `local-di-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: Date.now(),
    };
    const next: PersonalDiChecksByRival = {
      ...prev,
      [rivalId]: [entry, ...existing],
    };
    persistPersonalDiChecks(next, get().showToast);
    set({ personalDiChecks: next });
  },

  updatePersonalDiCheck: (rivalId, id, updates) => {
    const prev = get().personalDiChecks;
    const existing = prev[rivalId] || [];
    const nextList = existing.map((item) =>
      item.id === id ? { ...item, ...updates } : item
    );
    const next: PersonalDiChecksByRival = {
      ...prev,
      [rivalId]: nextList,
    };
    persistPersonalDiChecks(next, get().showToast);
    set({ personalDiChecks: next });
  },

  deletePersonalDiCheck: (rivalId, id) => {
    const prev = get().personalDiChecks;
    const existing = prev[rivalId] || [];
    const nextList = existing.filter((item) => item.id !== id);
    const next: PersonalDiChecksByRival = { ...prev };
    if (nextList.length === 0) {
      delete next[rivalId];
    } else {
      next[rivalId] = nextList;
    }
    persistPersonalDiChecks(next, get().showToast);
    set({ personalDiChecks: next });
  },

  importPersonalDiChecks: (parsed) => {
    persistPersonalDiChecks(parsed, get().showToast);
    set({ personalDiChecks: parsed });
  },

  addPersonalCombo: (combo) => {
    const prev = get().personalCombos;
    const entry: PersonalCombo = {
      ...combo,
      id: `local-combo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: Date.now(),
    };
    const next = [entry, ...prev];
    persistPersonalCombos(next, get().showToast);
    set({ personalCombos: next });
  },

  updatePersonalCombo: (id, updates) => {
    const prev = get().personalCombos;
    const next = prev.map((item) => (item.id === id ? { ...item, ...updates } : item));
    persistPersonalCombos(next, get().showToast);
    set({ personalCombos: next });
  },

  deletePersonalCombo: (id) => {
    const prev = get().personalCombos;
    const next = prev.filter((item) => item.id !== id);
    persistPersonalCombos(next, get().showToast);
    set({ personalCombos: next });
  },

  importPersonalCombos: (parsed) => {
    const clean = sanitizePersonalCombos(parsed);
    persistPersonalCombos(clean, get().showToast);
    set({ personalCombos: clean });
  },

  setNotesOpen: (open) => set({ notesOpen: open }),
  setNotesModalOpen: (open) => set({ notesModalOpen: open }),
  setMatrixOpen: (open) => set({ matrixOpen: open }),

  toggleMatrixSort: (col) =>
    set((s) => {
      if (s.matrixSortBy === col) {
        return { matrixSortDir: s.matrixSortDir === 'asc' ? 'desc' : 'asc' };
      }
      return {
        matrixSortBy: col,
        matrixSortDir: col === 'name' || col === 'elem' ? 'asc' : 'desc',
      };
    }),

  setGouieBig: (big) => set({ gouieBig: big }),
  setThrowKey: (key) => set({ throwKey: key }),
  setThrowDi: (di) => set({ throwDi: di }),

  setDiWindowIdx: (rivalId, cardId, winIdx) =>
    set((s) => ({
      diWindowIdx: {
        ...s.diWindowIdx,
        [`${rivalId}:${cardId}`]: winIdx,
      },
    })),

  openInfoModal: (tab) =>
    set((s) => ({
      infoModalOpen: true,
      infoModalTab: tab ?? s.infoModalTab,
      clearConfirmStep: false,
    })),

  closeInfoModal: () => set({ infoModalOpen: false, clearConfirmStep: false }),

  setInfoModalTab: (tab) => set({ infoModalTab: tab, clearConfirmStep: false }),

  setControllerModalOpen: (open) => set({ controllerModalOpen: open }),

  setActiveController: (type) => {
    const next: ControllerSettingsState = {
      ...get().controllerSettings,
      activeController: type,
      controllerSelected: true,
    };
    persistControllerSettings(next, get().showToast);
    set({ controllerSettings: next });
  },

  setControllerSelected: (selected) => {
    const next: ControllerSettingsState = {
      ...get().controllerSettings,
      controllerSelected: selected,
    };
    persistControllerSettings(next, get().showToast);
    set({ controllerSettings: next });
  },

  setControllerChangesOnly: (changesOnly) => {
    const next: ControllerSettingsState = {
      ...get().controllerSettings,
      changesOnly,
    };
    persistControllerSettings(next, get().showToast);
    set({ controllerSettings: next });
  },

  setControllerLocked: (locked) => {
    const next: ControllerSettingsState = {
      ...get().controllerSettings,
      locked,
    };
    persistControllerSettings(next, get().showToast);
    set({ controllerSettings: next });
  },

  setControllerBinding: (action, buttons) => {
    const prev = get().controllerSettings;
    if (prev.locked) return;
    const type = prev.activeController;
    const resolved = getResolvedControllerProfile(prev, type);
    const nextBindings = applyExclusiveBinding(resolved.bindings, action, buttons, type);
    const next: ControllerSettingsState = {
      ...prev,
      profiles: {
        ...prev.profiles,
        [type]: {
          ...resolved,
          bindings: nextBindings,
        },
      },
    };
    persistControllerSettings(next, get().showToast);
    set({ controllerSettings: next });
  },

  assignControllerButton: (button, action) => {
    const prev = get().controllerSettings;
    if (prev.locked) return;
    const type = prev.activeController;
    const resolved = getResolvedControllerProfile(prev, type);
    const nextBindings = assignSingleButtonExclusive(resolved.bindings, button, action, type);
    const next: ControllerSettingsState = {
      ...prev,
      profiles: {
        ...prev.profiles,
        [type]: {
          ...resolved,
          bindings: nextBindings,
        },
      },
    };
    persistControllerSettings(next, get().showToast);
    set({ controllerSettings: next });
  },

  setControllerControlValue: (key, value) => {
    const prev = get().controllerSettings;
    if (prev.locked) return;
    const type = prev.activeController;
    const resolved = getResolvedControllerProfile(prev, type);
    const next: ControllerSettingsState = {
      ...prev,
      profiles: {
        ...prev.profiles,
        [type]: {
          ...resolved,
          controls: {
            ...resolved.controls,
            [key]: value,
          },
        },
      },
    };
    persistControllerSettings(next, get().showToast);
    set({ controllerSettings: next });
  },

  setControllerAnalogValue: (key, value) => {
    const prev = get().controllerSettings;
    if (prev.locked) return;
    const type = prev.activeController;
    const resolved = getResolvedControllerProfile(prev, type);
    const next: ControllerSettingsState = {
      ...prev,
      profiles: {
        ...prev.profiles,
        [type]: {
          ...resolved,
          analog: {
            ...resolved.analog,
            [key]: value,
          },
        },
      },
    };
    persistControllerSettings(next, get().showToast);
    set({ controllerSettings: next });
  },

  setControllerAdvancedValue: (key, value) => {
    const prev = get().controllerSettings;
    if (prev.locked) return;
    const type = prev.activeController;
    const resolved = getResolvedControllerProfile(prev, type);
    const next: ControllerSettingsState = {
      ...prev,
      profiles: {
        ...prev.profiles,
        [type]: {
          ...resolved,
          advanced: {
            ...resolved.advanced,
            [key]: value,
          },
        },
      },
    };
    persistControllerSettings(next, get().showToast);
    set({ controllerSettings: next });
  },

  resetActiveControllerProfile: () => {
    const prev = get().controllerSettings;
    if (prev.locked) return;
    const nextProfiles = { ...prev.profiles };
    delete nextProfiles[prev.activeController];
    const next: ControllerSettingsState = {
      ...prev,
      profiles: nextProfiles,
    };
    persistControllerSettings(next, get().showToast);
    set({ controllerSettings: next });
  },

  importControllerSettings: (parsed) => {
    const clean = sanitizeControllerState(parsed);
    persistControllerSettings(clean, get().showToast);
    set({ controllerSettings: clean });
  },

  setClearConfirmStep: (step) => set({ clearConfirmStep: step }),

  setDirectLinks: (enabled) => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.DIRECT_LINKS, String(enabled));
    } catch {
      // ignore
    }
    set({ directLinks: enabled });
  },

  openLinkPreview: (payload) => set({ activeLinkPreview: payload }),

  closeLinkPreview: () => set({ activeLinkPreview: null }),

  updateActiveNote: (val) => {
    const rivalId = get().activeRivalId;
    const nextNotes = { ...get().notes, [rivalId]: val };
    try {
      window.localStorage.setItem(STORAGE_KEYS.NOTES, JSON.stringify(nextNotes));
    } catch {
      get().showToast('Could not write to local storage.', 'error');
    }
    set({ notes: nextNotes });
  },

  importNotes: (parsed) => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.NOTES, JSON.stringify(parsed));
    } catch {
      get().showToast('Could not write to local storage.', 'error');
    }
    set({ notes: parsed });
  },

  clearAllNotes: () => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.NOTES, JSON.stringify({}));
      window.localStorage.setItem(STORAGE_KEYS.STAGE_PREFS, JSON.stringify({}));
      window.localStorage.setItem(STORAGE_KEYS.PERSONAL_DI, JSON.stringify({}));
      window.localStorage.setItem(STORAGE_KEYS.PERSONAL_COMBOS, JSON.stringify([]));
    } catch {
      // ignore
    }
    set({
      notes: {},
      stagePrefs: {},
      personalDiChecks: {},
      personalCombos: [],
      clearConfirmStep: false,
    });
  },

  showToast: (message, tone = 'info') => {
    const id = ++toastCounter;
    set((s) => ({ toasts: [...s.toasts, { id, message, tone }] }));
    globalThis.setTimeout(() => {
      get().dismissToast(id);
    }, 2400);
  },

  dismissToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));
