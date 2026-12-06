import rawDrills from '../data/drills.json';
import type {
  CharacterDrill,
  RivalMatchupDossier,
  SourceRef,
  UniversalDrillsDataset,
} from '../types/matchup';

export const UNIVERSAL_DRILLS: UniversalDrillsDataset = rawDrills as UniversalDrillsDataset;

export type WarmupSlotKind = 'movement' | 'defense' | 'combo';

export interface WarmupRoutineItem {
  id: string;
  slot: WarmupSlotKind;
  slotLabel: string;
  name: string;
  difficulty: string;
  estTimeMin: number;
  subtitle?: string;
  rivalId?: string;
  rivalName?: string;
  rivalCode?: string;
  setup?: string;
  goal: string;
  notes?: string;
  reps?: string;
  startPct?: string;
  di?: string;
  source: SourceRef;
}

export interface CharacterDrillEntry {
  rivalId: string;
  rivalName: string;
  rivalCode: string;
  drill: CharacterDrill;
}

const DEFENSIVE_TYPE_RE = /(defens|reaction|shield|di\b|parry)/i;
const ADVANTAGE_TYPE_RE = /(advantage|combo|edgeguard|confirm|execution|tech)/i;

function pickRandom<T>(items: T[], excludeId?: string, getId?: (item: T) => string): T | null {
  if (items.length === 0) return null;
  if (items.length === 1) return items[0];
  const pool =
    excludeId && getId ? items.filter((item) => getId(item) !== excludeId) : items;
  const source = pool.length > 0 ? pool : items;
  return source[Math.floor(Math.random() * source.length)];
}

export function getAllCharacterDrills(
  rosterMap: Record<string, RivalMatchupDossier>
): CharacterDrillEntry[] {
  const list: CharacterDrillEntry[] = [];
  for (const rival of Object.values(rosterMap)) {
    if (!rival.drills?.length) continue;
    for (const drill of rival.drills) {
      list.push({
        rivalId: rival.id,
        rivalName: rival.name,
        rivalCode: rival.code,
        drill,
      });
    }
  }
  return list;
}

/**
 * Generates a randomized 3-drill (~10 min) video-backed handwarmer routine:
 *  1. 1 Core Universal Movement drill (clipped from src/data/drills.json)
 *  2. 1 Defensive Reaction / DI drill (clipped from character drills)
 *  3. 1 Combo / Kill Confirm sequence (clipped from universalCombos or character advantage drills)
 */
export function rollWarmupRoutine(
  rosterMap: Record<string, RivalMatchupDossier>,
  previousIds?: Partial<Record<WarmupSlotKind, string>>
): WarmupRoutineItem[] {
  const allCharDrills = getAllCharacterDrills(rosterMap);

  const movementPool: WarmupRoutineItem[] = UNIVERSAL_DRILLS.movementWarmup.map((d) => ({
    id: `move-${d.id}`,
    slot: 'movement',
    slotLabel: 'Universal Movement',
    name: d.name,
    difficulty: d.difficulty,
    estTimeMin: d.estTimeMin || 4,
    subtitle: d.category,
    reps: d.reps,
    goal: d.description,
    source: d.source,
  }));

  const defensiveCharDrills = allCharDrills.filter((entry) =>
    DEFENSIVE_TYPE_RE.test(`${entry.drill.type} ${entry.drill.name}`)
  );
  const defensiveSource = defensiveCharDrills.length > 0 ? defensiveCharDrills : allCharDrills;
  const defensePool: WarmupRoutineItem[] = defensiveSource.map((entry) => ({
    id: `def-${entry.rivalId}-${entry.drill.id}`,
    slot: 'defense',
    slotLabel: 'Defensive Reaction / DI',
    name: entry.drill.name,
    difficulty: entry.drill.difficulty,
    estTimeMin: entry.drill.estTimeMin || 4,
    subtitle: `${entry.rivalName} · ${entry.drill.type}`,
    rivalId: entry.rivalId,
    rivalName: entry.rivalName,
    rivalCode: entry.rivalCode,
    setup: entry.drill.setup,
    goal: entry.drill.goal || entry.drill.notes || 'Drill reaction until consistent.',
    notes: entry.drill.notes,
    startPct: entry.drill.startPct,
    di: entry.drill.di,
    source: entry.drill.source,
  }));

  const universalComboPool: WarmupRoutineItem[] = UNIVERSAL_DRILLS.universalCombos.map((c) => ({
    id: `ucombo-${c.id}`,
    slot: 'combo',
    slotLabel: 'Combo / Confirm',
    name: c.name,
    difficulty: c.difficulty,
    estTimeMin: 3,
    subtitle: `${c.targetType} · ${c.startPct} · DI ${c.di}`,
    startPct: c.startPct,
    di: c.di,
    goal: c.notes,
    source: c.source,
  }));

  const advantageCharPool: WarmupRoutineItem[] = allCharDrills
    .filter((entry) => ADVANTAGE_TYPE_RE.test(entry.drill.type))
    .map((entry) => ({
      id: `cadv-${entry.rivalId}-${entry.drill.id}`,
      slot: 'combo',
      slotLabel: 'Combo / Confirm',
      name: entry.drill.name,
      difficulty: entry.drill.difficulty,
      estTimeMin: entry.drill.estTimeMin || 4,
      subtitle: `${entry.rivalName} · ${entry.drill.type}`,
      rivalId: entry.rivalId,
      rivalName: entry.rivalName,
      rivalCode: entry.rivalCode,
      setup: entry.drill.setup,
      goal: entry.drill.goal || entry.drill.notes || 'Practice confirm consistency.',
      notes: entry.drill.notes,
      source: entry.drill.source,
    }));

  const comboPool = [...universalComboPool, ...advantageCharPool];

  const picked = [
    pickRandom(movementPool, previousIds?.movement, (i) => i.id),
    pickRandom(defensePool, previousIds?.defense, (i) => i.id),
    pickRandom(comboPool, previousIds?.combo, (i) => i.id),
  ];

  return picked.filter((item): item is WarmupRoutineItem => item !== null);
}
