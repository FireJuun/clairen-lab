import type { RivalMatchupDossier } from '../types/matchup';

// Eagerly bundle all 18 individual matchup JSON files as a single source of truth
const matchupModules = import.meta.glob<RivalMatchupDossier>(
  '../data/matchups/*.json',
  { eager: true, import: 'default' }
);

const slugToPath = (slug: string) => `../data/matchups/${slug.toLowerCase()}.json`;

const rosterById: Record<string, RivalMatchupDossier> = Object.fromEntries(
  Object.values(matchupModules).map((data) => [data.id, data])
);

/**
 * Synchronous access to all 18 bundled matchup dossiers for zero-flash startup and sub-1ms switching.
 */
export function getAllMatchupsSync(): Record<string, RivalMatchupDossier> {
  return rosterById;
}

/**
 * Loads a specific character matchup dossier by slug (e.g. 'zetterburn', 'galvan').
 */
export async function loadMatchup(slug: string): Promise<RivalMatchupDossier> {
  const path = slugToPath(slug);
  const data = matchupModules[path];

  if (!data) {
    throw new Error(
      `Matchup for '${slug}' not found. Available keys: ${Object.keys(matchupModules).join(', ')}`
    );
  }

  return data;
}

/**
 * Loads all 18 matchups simultaneously from individual JSON files.
 */
export async function loadAllMatchups(): Promise<Record<string, RivalMatchupDossier>> {
  return rosterById;
}

/**
 * Returns metadata list of all available characters for switchers.
 */
export async function getRosterSummary(): Promise<
  Array<{ id: string; name: string; code: string; elem: string }>
> {
  return Object.values(rosterById).map(({ id, name, code, elem }) => ({
    id,
    name,
    code,
    elem,
  }));
}
