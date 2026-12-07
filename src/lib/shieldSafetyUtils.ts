import type { MoveHitboxRef, RivalMatchupDossier, SortDir } from '../types/matchup';
import {
  parseDragdownHitboxUrl,
  type DragdownHitRow,
  type DragdownMoveHitboxData,
} from './dragdownHitboxes';

export type ShieldSafetySortKey = 'move' | 'hit' | 'damage' | 'knockdown' | 'shieldSafety';

export type ShieldSafetyTone =
  | 'heavy_punish'
  | 'punish'
  | 'mild_minus'
  | 'plus'
  | 'stun'
  | 'neutral';

export interface ShieldSafetyMetric {
  /** 0 = frame advantage (-X/+X), 1 = stun only ("Stun: X"), 2 = missing / non-numeric */
  kind: 0 | 1 | 2;
  min: number | null;
  max: number | null;
  tone: ShieldSafetyTone;
}

export interface NumericRangeMetric {
  /** 0 = numeric (or Forced = -1), 1 = Never (infinity), 2 = missing */
  kind: 0 | 1 | 2;
  min: number | null;
  max: number | null;
}

export interface ShieldSafetyMoveGroup {
  move: MoveHitboxRef;
  hits: DragdownHitRow[];
}

const textCollator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

const EMPTY_HIT_ROW: DragdownHitRow = {
  hit: '—',
  damage: '—',
  knockdown: '—',
  shieldSafety: '—',
};

/**
 * Parses Dragdown Shield Safety strings such as:
 * - "-27 to -25"
 * - "-13 to -12 [-2 to -1]" (uses primary frame advantage before bracketed cancel window)
 * - "-16 to +46"
 * - "+170"
 * - "Stun: 6"
 * - "—"
 */
export function parseShieldSafetyMetric(raw: string): ShieldSafetyMetric {
  const clean = raw.trim();
  if (!clean || clean === '—' || clean === '-') {
    return { kind: 2, min: null, max: null, tone: 'neutral' };
  }

  // Handle "Stun: 6" (projectiles / throws that report shield stun rather than frame advantage)
  const stunMatch = clean.match(/stun\s*:\s*([+-]?\d+(?:\.\d+)?)/i);
  if (stunMatch) {
    const val = Number(stunMatch[1]);
    return {
      kind: 1,
      min: Number.isFinite(val) ? val : null,
      max: Number.isFinite(val) ? val : null,
      tone: 'stun',
    };
  }

  // Strip secondary bracketed notation like "[-2 to -1]" when reading primary shield safety
  const primary = clean.replace(/\[[^\]]*\]/g, '').trim();
  const nums = Array.from(primary.matchAll(/[+-]?\d+(?:\.\d+)?/g))
    .map((m) => Number(m[0]))
    .filter((n) => Number.isFinite(n));

  if (nums.length === 0) {
    return { kind: 2, min: null, max: null, tone: 'neutral' };
  }

  const min = Math.min(...nums);
  const max = Math.max(...nums);

  let tone: ShieldSafetyTone = 'mild_minus';
  if (min <= -20) tone = 'heavy_punish';
  else if (min <= -8) tone = 'punish';
  else if (min < 0) tone = 'mild_minus';
  else tone = 'plus';

  return { kind: 0, min, max, tone };
}

export function parseDamageMetric(raw: string): NumericRangeMetric {
  const clean = raw.trim();
  if (!clean || clean === '—' || clean === '-') {
    return { kind: 2, min: null, max: null };
  }
  const nums = Array.from(clean.matchAll(/\d+(?:\.\d+)?/g))
    .map((m) => Number(m[0]))
    .filter((n) => Number.isFinite(n));
  if (nums.length === 0) {
    return { kind: 2, min: null, max: null };
  }
  return { kind: 0, min: Math.min(...nums), max: Math.max(...nums) };
}

export function parseKnockdownMetric(raw: string): NumericRangeMetric {
  const clean = raw.trim();
  if (!clean || clean === '—' || clean === '-') {
    return { kind: 2, min: null, max: null };
  }
  const lower = clean.toLowerCase();
  if (lower.includes('forced')) {
    return { kind: 0, min: -1, max: -1 };
  }
  if (lower.includes('never')) {
    return { kind: 1, min: Number.POSITIVE_INFINITY, max: Number.POSITIVE_INFINITY };
  }
  const nums = Array.from(clean.matchAll(/\d+(?:\.\d+)?/g))
    .map((m) => Number(m[0]))
    .filter((n) => Number.isFinite(n));
  if (nums.length === 0) {
    return { kind: 2, min: null, max: null };
  }
  return { kind: 0, min: Math.min(...nums), max: Math.max(...nums) };
}

export function buildShieldSafetyGroups(
  rival: RivalMatchupDossier,
  pageData: Record<string, DragdownMoveHitboxData>,
  isBigGouie: boolean
): ShieldSafetyMoveGroup[] {
  return rival.moves.map((move) => {
    const targetUrl = isBigGouie && move.bigHitboxUrl ? move.bigHitboxUrl : move.hitboxUrl;
    const parsed = parseDragdownHitboxUrl(targetUrl);
    const moveData = parsed ? pageData[parsed.anchor] : undefined;
    const hits = moveData && moveData.hits.length > 0 ? moveData.hits : [EMPTY_HIT_ROW];
    return { move, hits };
  });
}

function getMoveShieldSortKey(
  group: ShieldSafetyMoveGroup,
  dir: SortDir
): { kind: 0 | 1 | 2; value: number } {
  const parsed = group.hits.map((h) => parseShieldSafetyMetric(h.shieldSafety));
  const advantages = parsed.filter((p) => p.kind === 0 && p.min !== null && p.max !== null);
  if (advantages.length > 0) {
    return {
      kind: 0,
      // asc = laggiest (most negative) first -> use min across hits; desc = safest first -> use max across hits
      value:
        dir === 'asc'
          ? Math.min(...advantages.map((a) => a.min as number))
          : Math.max(...advantages.map((a) => a.max as number)),
    };
  }
  const stuns = parsed.filter((p) => p.kind === 1 && p.min !== null);
  if (stuns.length > 0) {
    return {
      kind: 1,
      value:
        dir === 'asc'
          ? Math.max(...stuns.map((s) => s.min as number))
          : Math.min(...stuns.map((s) => s.min as number)),
    };
  }
  return { kind: 2, value: 0 };
}

function getMoveDamageSortKey(
  group: ShieldSafetyMoveGroup,
  dir: SortDir
): { kind: 0 | 2; value: number } {
  const parsed = group.hits
    .map((h) => parseDamageMetric(h.damage))
    .filter((p) => p.kind === 0 && p.min !== null && p.max !== null);
  if (parsed.length === 0) return { kind: 2, value: 0 };
  return {
    kind: 0,
    value:
      dir === 'desc'
        ? Math.max(...parsed.map((p) => p.max as number))
        : Math.min(...parsed.map((p) => p.min as number)),
  };
}

function getMoveKnockdownSortKey(
  group: ShieldSafetyMoveGroup,
  dir: SortDir
): { kind: 0 | 1 | 2; value: number } {
  const parsed = group.hits.map((h) => parseKnockdownMetric(h.knockdown));
  const numeric = parsed.filter((p) => p.kind === 0 && p.min !== null && p.max !== null);
  const hasNever = parsed.some((p) => p.kind === 1);

  if (numeric.length > 0) {
    return {
      kind: 0,
      value:
        dir === 'asc'
          ? Math.min(...numeric.map((p) => p.min as number))
          : Math.max(...numeric.map((p) => p.max as number)),
    };
  }
  if (hasNever) {
    return { kind: 1, value: Number.POSITIVE_INFINITY };
  }
  return { kind: 2, value: 0 };
}

/**
 * Sorts whole move groups so multi-hit moves (e.g., Early / Mid / Late on Fleet F-Strong)
 * always remain intact together. Missing / non-applicable values always sink to the bottom.
 */
export function sortShieldSafetyGroups(
  groups: ShieldSafetyMoveGroup[],
  sortBy: ShieldSafetySortKey,
  sortDir: SortDir
): ShieldSafetyMoveGroup[] {
  const mul = sortDir === 'asc' ? 1 : -1;
  const copy = groups.slice();

  copy.sort((a, b) => {
    if (sortBy === 'move') {
      return textCollator.compare(a.move.code, b.move.code) * mul;
    }

    if (sortBy === 'hit') {
      const aHit = a.hits[0]?.hit || '—';
      const bHit = b.hits[0]?.hit || '—';
      const aMissing = aHit === '—';
      const bMissing = bHit === '—';
      if (aMissing !== bMissing) return aMissing ? 1 : -1;
      return (
        textCollator.compare(aHit, bHit) * mul || textCollator.compare(a.move.code, b.move.code)
      );
    }

    if (sortBy === 'damage') {
      const ka = getMoveDamageSortKey(a, sortDir);
      const kb = getMoveDamageSortKey(b, sortDir);
      if (ka.kind !== kb.kind) return ka.kind - kb.kind;
      if (ka.value !== kb.value) return (ka.value - kb.value) * mul;
      return textCollator.compare(a.move.code, b.move.code);
    }

    if (sortBy === 'knockdown') {
      const ka = getMoveKnockdownSortKey(a, sortDir);
      const kb = getMoveKnockdownSortKey(b, sortDir);
      if (ka.kind !== kb.kind) {
        // Missing (2) always sinks to bottom; between numeric (0) and Never (1), direction flips them
        if (ka.kind === 2 || kb.kind === 2) return ka.kind === 2 ? 1 : -1;
        return (ka.kind - kb.kind) * mul;
      }
      if (ka.value !== kb.value) return (ka.value - kb.value) * mul;
      return textCollator.compare(a.move.code, b.move.code);
    }

    // Default: shieldSafety (asc = laggiest / largest negative numbers first)
    const ka = getMoveShieldSortKey(a, sortDir);
    const kb = getMoveShieldSortKey(b, sortDir);
    if (ka.kind !== kb.kind) return ka.kind - kb.kind;
    if (ka.value !== kb.value) {
      if (ka.kind === 1) {
        // For stun-only moves, higher stun first in asc, lower in desc
        return (kb.value - ka.value) * mul;
      }
      return (ka.value - kb.value) * mul;
    }
    return textCollator.compare(a.move.code, b.move.code);
  });

  return copy;
}
