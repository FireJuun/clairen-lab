import type {
  ElementType,
  MatchupRating,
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

export const MU_ORDER: Record<MatchupRating, number> = {
  '+2': 5,
  '+1': 4,
  '0': 3,
  '-1': 2,
  '-2': 1,
  TBD: 0,
};

export const SORT_PILLS: Array<{ id: SortKey; label: string }> = [
  { id: 'name', label: 'Name' },
  { id: 'elem', label: 'Element' },
  { id: 'mu', label: 'MU' },
  { id: 'wt', label: 'Weight' },
  { id: 'fall', label: 'Fall' },
];

export function muBadgeClass(mu: MatchupRating): string {
  if (mu === '+2') return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50';
  if (mu === '+1') return 'bg-teal-500/20 text-teal-300 border-teal-500/45';
  if (mu === '0') return 'bg-slate-700/60 text-slate-200 border-slate-600/80';
  if (mu === '-1' || mu === '-2') return 'bg-rose-500/20 text-rose-300 border-rose-500/50';
  return 'bg-amber-500/15 text-amber-300 border-amber-500/40';
}

export function scoreBadgeClass(score: number | null, ban: boolean): string {
  if (score === null) return 'bg-slate-800/80 text-slate-300 border-slate-600/80';
  if (ban) return 'bg-rose-500/20 text-rose-300 border-rose-500/50';
  if (score >= 8) return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/45';
  if (score >= 6) return 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40';
  if (score >= 5) return 'bg-slate-700/70 text-slate-200 border-slate-600';
  return 'bg-amber-500/20 text-amber-300 border-amber-500/45';
}

export function getSortedRivals(
  list: RivalMatchupDossier[],
  sortBy: MatrixSortKey,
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
    } else if (sortBy === 'mu') {
      cmp = MU_ORDER[a.mu] - MU_ORDER[b.mu] || a.name.localeCompare(b.name);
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

export function getRosterSubtitle(r: RivalMatchupDossier, sortBy: SortKey): string {
  if (sortBy === 'wt') return `Wt ${r.wt}`;
  if (sortBy === 'fall') return `Fall ${r.fall}`;
  if (sortBy === 'mu') return `MU ${r.mu}`;
  if (sortBy === 'elem') return r.elem;
  return `${r.elem} · Wt ${r.wt}`;
}
