import type {
  AdvantageThrows,
  ElementType,
  MatrixSortKey,
  RivalMatchupDossier,
  SortDir,
  SortKey,
} from '../types/matchup';

export const ELEM_STYLES: Record<
  ElementType,
  { mono: string; pill: string; dot: string; order: number }
> = {
  Air: {
    mono: 'bg-purple-500/20 text-purple-300 border-purple-500/45',
    pill: 'bg-purple-500/15 text-purple-300 border-purple-500/35',
    dot: 'bg-purple-400',
    order: 1,
  },
  Fire: {
    mono: 'bg-red-500/20 text-red-300 border-red-500/45',
    pill: 'bg-red-500/15 text-red-300 border-red-500/35',
    dot: 'bg-red-400',
    order: 2,
  },
  Water: {
    mono: 'bg-blue-500/20 text-blue-300 border-blue-500/45',
    pill: 'bg-blue-500/15 text-blue-300 border-blue-500/35',
    dot: 'bg-blue-400',
    order: 3,
  },
  Earth: {
    mono: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/45',
    pill: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
    dot: 'bg-emerald-400',
    order: 4,
  },
};

export const SORT_PILLS: Array<{ id: SortKey; label: string }> = [
  { id: 'name', label: 'Name' },
  { id: 'elem', label: 'Element' },
  { id: 'wt', label: 'Weight' },
  { id: 'fall', label: 'Fall' },
];

export function countThrowEntries(throws: AdvantageThrows | undefined): number {
  if (!throws) return 0;
  let total = 0;
  for (const key of ['uthrow', 'bthrow', 'fthrow', 'spummel'] as const) {
    const map = throws[key];
    if (!map) continue;
    total += (map.noDi?.length ?? 0) + (map.in?.length ?? 0) + (map.out?.length ?? 0);
  }
  return total;
}

export interface VerifiedCoverage {
  diChecks: number;
  combos: number;
  drills: number;
  throws: number;
  oos: number;
  stageBans: number;
  clipEntries: number;
  totalEntries: number;
}

export function getVerifiedCoverage(rival: RivalMatchupDossier): VerifiedCoverage {
  const diChecks = rival.diChecks.length;
  const combos = rival.combos.length;
  const drills = rival.drills.length;
  const throws = countThrowEntries(rival.throws);
  const oos = rival.oos.length;
  const stageBans = rival.stageBans.length;
  const clipEntries = diChecks + combos + drills;
  const totalEntries = clipEntries + (throws > 0 ? 1 : 0) + (oos > 0 ? 1 : 0) + stageBans;

  return {
    diChecks,
    combos,
    drills,
    throws,
    oos,
    stageBans,
    clipEntries,
    totalEntries,
  };
}

export function getSortedRivals(
  list: RivalMatchupDossier[],
  sortBy: SortKey | MatrixSortKey,
  sortDir: SortDir,
  search = ''
): RivalMatchupDossier[] {
  const q = search.trim().toLowerCase();
  const filtered = q
    ? list.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.code.toLowerCase().includes(q) ||
          r.elem.toLowerCase().includes(q)
      )
    : list.slice();

  const mul = sortDir === 'asc' ? 1 : -1;
  filtered.sort((a, b) => {
    let cmp = 0;
    if (sortBy === 'name') {
      cmp = a.name.localeCompare(b.name);
    } else if (sortBy === 'elem') {
      cmp = ELEM_STYLES[a.elem].order - ELEM_STYLES[b.elem].order || a.name.localeCompare(b.name);
    } else if (sortBy === 'wt') {
      cmp = a.wt - b.wt || a.name.localeCompare(b.name);
    } else if (sortBy === 'fall') {
      cmp = a.fall - b.fall || a.name.localeCompare(b.name);
    } else if (sortBy === 'ff') {
      cmp = a.ff - b.ff || a.name.localeCompare(b.name);
    } else if (sortBy === 'run') {
      cmp = a.run - b.run || a.name.localeCompare(b.name);
    }
    return cmp * mul;
  });

  return filtered;
}

export function getMatchupTabCounts(
  rival: RivalMatchupDossier,
  personalDiCount = 0,
  personalComboCount = 0
): { di: number; oos: number; cd: number } {
  const cov = getVerifiedCoverage(rival);
  return {
    di: cov.diChecks + personalDiCount,
    oos: cov.oos,
    cd: cov.combos + personalComboCount + cov.drills + (cov.throws > 0 ? 1 : 0),
  };
}

export function getRosterSubtitle(
  r: RivalMatchupDossier,
  sortBy: SortKey,
  personalDiCount = 0,
  personalComboCount = 0
): string {
  if (sortBy === 'wt') return `Wt ${r.wt}`;
  if (sortBy === 'fall') return `Fall ${r.fall}`;
  if (sortBy === 'elem') return r.elem;

  const counts = getMatchupTabCounts(r, personalDiCount, personalComboCount);

  const parts: string[] = [];
  if (counts.oos > 0) parts.push(`${counts.oos} OOS`);
  if (counts.cd > 0) parts.push(`${counts.cd} C&D`);
  if (counts.di > 0) parts.push(`${counts.di} DI`);

  return parts.join(' · ');
}
