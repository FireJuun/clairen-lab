import type { CastCategoryId, RivalMatchupDossier } from '../types/matchup';

export type CastCategoryGroup = 'fall' | 'weight';

export interface CastCategoryDef {
  id: CastCategoryId;
  label: string;
  shortLabel: string;
  group: CastCategoryGroup;
  ruleLabel: string;
  test: (rival: RivalMatchupDossier) => boolean;
}

export const CAST_CATEGORIES: CastCategoryDef[] = [
  {
    id: 'fastfaller',
    label: 'Fastfallers',
    shortLabel: 'Fastfaller',
    group: 'fall',
    ruleLabel: 'Fall ≥ 27',
    test: (r) => r.fall >= 27,
  },
  {
    id: 'mid_faller',
    label: 'Mid-Fallers',
    shortLabel: 'Mid-Fall',
    group: 'fall',
    ruleLabel: 'Fall 22.7–26',
    test: (r) => r.fall > 22.6 && r.fall < 27,
  },
  {
    id: 'floaty',
    label: 'Floaties',
    shortLabel: 'Floaty',
    group: 'fall',
    ruleLabel: 'Fall ≤ 22.6',
    test: (r) => r.fall <= 22.6,
  },
  {
    id: 'heavy',
    label: 'Heavies',
    shortLabel: 'Heavy',
    group: 'weight',
    ruleLabel: 'Wt ≥ 100',
    test: (r) => r.wt >= 100,
  },
  {
    id: 'midweight',
    label: 'Midweights',
    shortLabel: 'Midweight',
    group: 'weight',
    ruleLabel: 'Wt 85–99',
    test: (r) => r.wt >= 85 && r.wt < 100,
  },
  {
    id: 'lightweight',
    label: 'Lightweights',
    shortLabel: 'Light',
    group: 'weight',
    ruleLabel: 'Wt < 85',
    test: (r) => r.wt < 85,
  },
];

export function getSortedRosterList(
  rosterMap: Record<string, RivalMatchupDossier>
): RivalMatchupDossier[] {
  return Object.values(rosterMap).sort((a, b) => a.name.localeCompare(b.name));
}

export function getRivalsForCategory(
  rivals: RivalMatchupDossier[],
  categoryId: CastCategoryId
): RivalMatchupDossier[] {
  const def = CAST_CATEGORIES.find((c) => c.id === categoryId);
  if (!def) return [];
  return rivals.filter(def.test).sort((a, b) => a.name.localeCompare(b.name));
}

export interface TargetRivalsSummary {
  label: string;
  isAllCast: boolean;
  matchedCategories: CastCategoryDef[];
  rivals: RivalMatchupDossier[];
}

function setsEqual(a: Set<string>, b: Set<string>): boolean {
  if (a.size !== b.size) return false;
  for (const item of a) {
    if (!b.has(item)) return false;
  }
  return true;
}

/**
 * Produces a concise human-readable label for a set of selected rival IDs
 * (e.g., "All Cast (18)", "Fastfallers (8)", "Fastfallers + Heavies (11)", or rival names).
 */
export function summarizeTargetRivals(
  targetIds: string[],
  rosterMap: Record<string, RivalMatchupDossier>
): TargetRivalsSummary {
  const allRivals = getSortedRosterList(rosterMap);
  const selectedSet = new Set(targetIds.filter((id) => Boolean(rosterMap[id])));
  const selectedRivals = allRivals.filter((r) => selectedSet.has(r.id));

  if (selectedRivals.length === 0) {
    return {
      label: 'No characters selected',
      isAllCast: false,
      matchedCategories: [],
      rivals: [],
    };
  }

  if (allRivals.length > 0 && selectedRivals.length === allRivals.length) {
    return {
      label: `All Cast (${allRivals.length})`,
      isAllCast: true,
      matchedCategories: [],
      rivals: selectedRivals,
    };
  }

  // Exact single-category match
  const catSets = CAST_CATEGORIES.map((def) => ({
    def,
    ids: new Set(allRivals.filter(def.test).map((r) => r.id)),
  }));

  const exactSingle = catSets.find((c) => c.ids.size > 0 && setsEqual(c.ids, selectedSet));
  if (exactSingle) {
    return {
      label: `${exactSingle.def.label} (${selectedRivals.length})`,
      isAllCast: false,
      matchedCategories: [exactSingle.def],
      rivals: selectedRivals,
    };
  }

  // Exact union of two categories (e.g., Fastfallers + Heavies or Midweights + Heavies)
  for (let i = 0; i < catSets.length; i++) {
    for (let j = i + 1; j < catSets.length; j++) {
      const union = new Set<string>([...catSets[i].ids, ...catSets[j].ids]);
      if (setsEqual(union, selectedSet)) {
        return {
          label: `${catSets[i].def.label} + ${catSets[j].def.label} (${selectedRivals.length})`,
          isAllCast: false,
          matchedCategories: [catSets[i].def, catSets[j].def],
          rivals: selectedRivals,
        };
      }
    }
  }

  if (selectedRivals.length === 1) {
    return {
      label: selectedRivals[0].name,
      isAllCast: false,
      matchedCategories: [],
      rivals: selectedRivals,
    };
  }

  if (selectedRivals.length <= 3) {
    return {
      label: selectedRivals.map((r) => r.name).join(', '),
      isAllCast: false,
      matchedCategories: [],
      rivals: selectedRivals,
    };
  }

  return {
    label: `${selectedRivals.length} Rivals`,
    isAllCast: false,
    matchedCategories: [],
    rivals: selectedRivals,
  };
}
