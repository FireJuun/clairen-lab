import { create } from 'zustand';
import { getAllMatchupsSync } from '../lib/matchupLoader';
import type {
  ActiveTab,
  InfoModalTab,
  LinkPreviewPayload,
  MatrixSortKey,
  MoveDisplayMode,
  RivalMatchupDossier,
  SortDir,
  SortKey,
  StageId,
  ThrowDiKey,
  ThrowKey,
  ToastItem,
  ToastTone,
} from '../types/matchup';

export const STORAGE_KEYS = {
  MOVE_MODE: 'clairen_lab_move_mode_v1',
  NOTES: 'clairen_lab_notes_v1',
  LAST_RIVAL: 'clairen_lab_last_rival_v1',
  DIRECT_LINKS: 'clairen_lab_direct_links_v1',
} as const;

const VALID_TABS: ActiveTab[] = ['neutral', 'advantage', 'disadvantage'];
const VALID_MOVE_MODES: MoveDisplayMode[] = ['icon', 'both', 'text'];

function readInitialQueryParams(): { rival: string | null; tab: ActiveTab | null } {
  if (typeof window === 'undefined') return { rival: null, tab: null };
  try {
    const params = new URLSearchParams(window.location.search);
    const rival = params.get('rival')?.trim().toLowerCase() || null;
    const rawTab = params.get('tab')?.trim().toLowerCase() as ActiveTab | null;
    const tab = rawTab && VALID_TABS.includes(rawTab) ? rawTab : null;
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
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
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
  return rosterMap.absa ? 'absa' : Object.keys(rosterMap)[0] || 'absa';
}

function loadInitialTab(): ActiveTab {
  const { tab } = readInitialQueryParams();
  return tab ?? 'neutral';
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

  selectedStageId: StageId | null;
  movesOpen: boolean;
  stagesOpen: boolean;
  phoneCardOpen: boolean;
  oosOpen: boolean;
  drillsOpen: boolean;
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
  clearConfirmStep: boolean;

  directLinks: boolean;
  activeLinkPreview: LinkPreviewPayload | null;

  notes: Record<string, string>;
  toasts: ToastItem[];

  // Actions
  selectRival: (rivalId: string, fromMobile?: boolean) => void;
  setActiveTab: (tab: ActiveTab) => void;
  toggleMobileView: () => void;
  setMobileView: (view: 'roster' | 'detail') => void;
  setSearch: (val: string) => void;
  toggleSort: (id: SortKey) => void;
  setMoveMode: (mode: MoveDisplayMode) => void;
  toggleStage: (stageId: StageId | null) => void;
  setMovesOpen: (open: boolean) => void;
  setStagesOpen: (open: boolean) => void;
  setPhoneCardOpen: (open: boolean) => void;
  setOosOpen: (open: boolean) => void;
  setDrillsOpen: (open: boolean) => void;
  setNotesOpen: (open: boolean) => void;
  setNotesModalOpen: (open: boolean) => void;
  setMatrixOpen: (open: boolean) => void;
  toggleMatrixSort: (col: MatrixSortKey) => void;
  setGouieBig: (big: boolean) => void;
  setThrowKey: (key: ThrowKey) => void;
  setThrowDi: (di: ThrowDiKey) => void;
  setDiWindowIdx: (rivalId: string, cardIdx: number, winIdx: number) => void;
  openInfoModal: (tab?: InfoModalTab) => void;
  closeInfoModal: () => void;
  setInfoModalTab: (tab: InfoModalTab) => void;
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

  selectedStageId: null,
  movesOpen: false,
  stagesOpen: true,
  phoneCardOpen: true,
  oosOpen: false,
  drillsOpen: false,
  notesOpen: false,
  notesModalOpen: false,
  matrixOpen: false,
  matrixSortBy: 'name',
  matrixSortDir: 'asc',
  gouieBig: false,

  throwKey: 'uthrow',
  throwDi: 'noDi',
  diWindowIdx: {},

  infoModalOpen: false,
  infoModalTab: 'key',
  clearConfirmStep: false,

  directLinks: loadInitialDirectLinks(),
  activeLinkPreview: null,

  notes: loadInitialNotes(),
  toasts: [],

  selectRival: (rivalId, fromMobile = false) => {
    const { rosterMap } = get();
    if (!rosterMap[rivalId]) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.LAST_RIVAL, rivalId);
    } catch {
      // ignore
    }
    syncUrlParams(rivalId, 'neutral');
    const isNarrow = typeof window !== 'undefined' && window.innerWidth < 1024;
    set({
      activeRivalId: rivalId,
      selectedStageId: null,
      oosOpen: false,
      activeTab: 'neutral',
      mobileView: fromMobile || isNarrow ? 'detail' : get().mobileView,
    });
  },

  setActiveTab: (tab) => {
    syncUrlParams(get().activeRivalId, tab);
    set({ activeTab: tab });
  },

  toggleMobileView: () =>
    set((s) => ({ mobileView: s.mobileView === 'roster' ? 'detail' : 'roster' })),

  setMobileView: (view) => set({ mobileView: view }),

  setSearch: (val) => set({ search: val }),

  toggleSort: (id) =>
    set((s) => {
      if (s.sortBy === id) {
        return { sortDir: s.sortDir === 'asc' ? 'desc' : 'asc' };
      }
      return {
        sortBy: id,
        sortDir: id === 'mu' || id === 'wt' || id === 'fall' ? 'desc' : 'asc',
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

  toggleStage: (stageId) =>
    set((s) => ({
      selectedStageId: stageId === null || s.selectedStageId === stageId ? null : stageId,
    })),

  setMovesOpen: (open) => set({ movesOpen: open }),
  setStagesOpen: (open) => set({ stagesOpen: open }),
  setPhoneCardOpen: (open) => set({ phoneCardOpen: open }),
  setOosOpen: (open) => set({ oosOpen: open }),
  setDrillsOpen: (open) => set({ drillsOpen: open }),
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

  setDiWindowIdx: (rivalId, cardIdx, winIdx) =>
    set((s) => ({
      diWindowIdx: {
        ...s.diWindowIdx,
        [`${rivalId}:${cardIdx}`]: winIdx,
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
    } catch {
      // ignore
    }
    set({ notes: {}, clearConfirmStep: false });
  },

  showToast: (message, tone = 'info') => {
    const id = ++toastCounter;
    set((s) => ({ toasts: [...s.toasts, { id, message, tone }] }));
    window.setTimeout(() => {
      get().dismissToast(id);
    }, 2400);
  },

  dismissToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));
