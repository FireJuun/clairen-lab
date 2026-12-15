import type { MoveHitboxRef, RivalMatchupDossier, SortDir } from '../types/matchup';
import {
  parseDragdownHitboxUrl,
  type DragdownHitRow,
  type DragdownMoveHitboxData,
} from './dragdownHitboxes';

export type ShieldSafetySortKey =
  | 'move'
  | 'hit'
  | 'shieldSafety'
  | 'startup'
  | 'active'
  | 'angle'
  | 'knockdown'
  | 'damage';

export type RoA2AngleTone = 'horizontal' | 'vertical' | 'reverse' | 'spike';

export interface RoA2AngleDiagramData {
  /** Normalized base launch angle in [0, 360) */
  baseDeg: number;
  /** Snapped nearest 45° octagonal gate direction (Dragdown Layer 4 rotation) */
  snappedDeg: number;
  /** Center of Max DI In (CCW) stick zone = baseDeg + 90° */
  diInCenterDeg: number;
  /** Center of Max DI Out (CW) stick zone = baseDeg - 90° */
  diOutCenterDeg: number;
  /** Nearest octagonal gate notch for Max DI In = snappedDeg + 90° */
  diInNotchDeg: number;
  /** Nearest octagonal gate notch for Max DI Out = snappedDeg - 90° */
  diOutNotchDeg: number;
  /** Max DI In launch trajectory (RoA2 max DI = +18° CCW) */
  diInLaunchDeg: number;
  /** Max DI Out launch trajectory (RoA2 max DI = -18° CW) */
  diOutLaunchDeg: number;
  diInNotchLabel: string;
  diOutNotchLabel: string;
  tone: RoA2AngleTone;
}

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

export interface MoveDiAngleItem {
  key: string;
  angle: string;
  displayAngle: string;
  hitSummary: string;
  angleNote?: string;
  tone: RoA2AngleTone | 'unique';
}

const textCollator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

const EMPTY_HIT_ROW: DragdownHitRow = {
  hit: '—',
  startup: '—',
  active: '—',
  angle: '—',
  damage: '—',
  knockdown: '—',
  shieldSafety: '—',
};

const OCTAGON_NOTCH_LABELS: Record<number, string> = {
  0: 'Right',
  45: 'Up-Right',
  90: 'Up',
  135: 'Up-Left',
  180: 'Left',
  225: 'Down-Left',
  270: 'Down',
  315: 'Down-Right',
};

export function normalizeAngleDeg(deg: number): number {
  const mod = deg % 360;
  return mod < 0 ? mod + 360 : mod;
}

/**
 * Parses numeric launch angle strings from Dragdown ("45", "70", "270", "45°").
 * Non-numeric special angle modes ("*", "—") return kind = 2.
 */
export function parseAngleMetric(raw: string | undefined): {
  kind: 0 | 2;
  value: number | null;
} {
  const clean = (raw || '').trim();
  if (!clean || clean === '—' || clean === '-' || clean === '*') {
    return { kind: 2, value: null };
  }
  const match = clean.match(/^[+-]?\d+(?:\.\d+)?/);
  if (!match) {
    return { kind: 2, value: null };
  }
  const num = Number(match[0]);
  if (!Number.isFinite(num)) {
    return { kind: 2, value: null };
  }
  return { kind: 0, value: num };
}

/**
 * Computes RoA2 launch & octagonal-gate DI geometry matching Dragdown's
 * `div.standard-angle-display.RoA2` 4-layer calculation:
 * - Layer 1 & 3 rotate by `-baseDeg` (base launch arrow + ±22.5° perpendicular DI zones)
 * - Layer 4 rotates by `-snappedDeg` where `snappedDeg = Math.round(baseDeg / 45) * 45`
 *   to highlight the exact octagonal gate notches for Max DI In (+90°) and Max DI Out (-90°).
 * - RoA2 max DI deflects trajectory by ±18° from base angle.
 */
export function computeRoA2AngleDiagram(rawDeg: number): RoA2AngleDiagramData {
  const baseDeg = normalizeAngleDeg(rawDeg);
  const snappedDeg = normalizeAngleDeg(Math.round(baseDeg / 45) * 45);
  const diInCenterDeg = normalizeAngleDeg(baseDeg + 90);
  const diOutCenterDeg = normalizeAngleDeg(baseDeg - 90);
  const diInNotchDeg = normalizeAngleDeg(snappedDeg + 90);
  const diOutNotchDeg = normalizeAngleDeg(snappedDeg - 90);
  const diInLaunchDeg = normalizeAngleDeg(baseDeg + 18);
  const diOutLaunchDeg = normalizeAngleDeg(baseDeg - 18);

  let tone: RoA2AngleTone = 'horizontal';
  if (baseDeg > 45 && baseDeg <= 135) tone = 'vertical';
  else if (baseDeg > 135 && baseDeg <= 225) tone = 'reverse';
  else if (baseDeg > 225 && baseDeg < 315) tone = 'spike';

  return {
    baseDeg,
    snappedDeg,
    diInCenterDeg,
    diOutCenterDeg,
    diInNotchDeg,
    diOutNotchDeg,
    diInLaunchDeg,
    diOutLaunchDeg,
    diInNotchLabel: OCTAGON_NOTCH_LABELS[diInNotchDeg] ?? `${diInNotchDeg}°`,
    diOutNotchLabel: OCTAGON_NOTCH_LABELS[diOutNotchDeg] ?? `${diOutNotchDeg}°`,
    tone,
  };
}

/**
 * Extracts all distinct launch angles available for a move (preserving Dragdown hit order),
 * combining matching hit labels into a concise summary so multi-hit moves render one compact
 * angle SVG per unique launch angle.
 */
export function extractMoveDiAngles(hits: DragdownHitRow[] | undefined): MoveDiAngleItem[] {
  if (!hits?.length) return [];

  const grouped = new Map<
    string,
    {
      angle: string;
      displayAngle: string;
      hitNames: string[];
      angleNote?: string;
      tone: RoA2AngleTone | 'unique';
    }
  >();

  for (const row of hits) {
    const raw = (row.angle || '').trim();
    const parsed = parseAngleMetric(raw);
    let key: string | null = null;
    let angle = '';
    let displayAngle = '';
    let tone: RoA2AngleTone | 'unique' = 'unique';

    if (parsed.kind === 0 && parsed.value !== null) {
      const info = computeRoA2AngleDiagram(parsed.value);
      key = `deg:${info.baseDeg}`;
      angle = String(info.baseDeg);
      displayAngle = `${info.baseDeg}°`;
      tone = info.tone;
    } else if (raw === '*') {
      const noteKey = (row.angleNote || '').trim().toLowerCase();
      key = `unique:${noteKey}`;
      angle = '*';
      displayAngle = '*';
      tone = 'unique';
    } else {
      continue;
    }

    const hitLabel = (row.hit || '').trim();
    const existing = grouped.get(key);
    if (existing) {
      if (hitLabel && hitLabel !== '—' && !existing.hitNames.includes(hitLabel)) {
        existing.hitNames.push(hitLabel);
      }
      if (!existing.angleNote && row.angleNote) {
        existing.angleNote = row.angleNote;
      }
    } else {
      grouped.set(key, {
        angle,
        displayAngle,
        hitNames: hitLabel && hitLabel !== '—' ? [hitLabel] : [],
        ...(row.angleNote ? { angleNote: row.angleNote } : {}),
        tone,
      });
    }
  }

  return Array.from(grouped.entries()).map(([key, item]) => ({
    key,
    angle: item.angle,
    displayAngle: item.displayAngle,
    hitSummary: item.hitNames.length > 0 ? item.hitNames.join(' · ') : 'Hit',
    ...(item.angleNote ? { angleNote: item.angleNote } : {}),
    tone: item.tone,
  }));
}

/**
 * Parses Startup or Active frame strings such as "6", "11 [8+2]", "9-11", "23-25", "11-13, 15-16", "31+".
 * Ignores bracketed sub-breakdowns like "[8+2]" so startup sorts by the primary frame number.
 */
export function parseFrameRangeMetric(raw: string | undefined): NumericRangeMetric {
  const clean = (raw || '').replace(/\[[^\]]*\]/g, '').trim();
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
    if (moveData && moveData.hits.length > 0) {
      return { move, hits: moveData.hits };
    }
    const startupStat = moveData?.frameStats
      .find((s) => s.label.toLowerCase().includes('startup'))
      ?.value.replace(/\s*ⓘ\s*/g, ' ')
      .trim();
    const activeStat = moveData?.frameStats
      .find((s) => s.label.toLowerCase().includes('active'))
      ?.value.replace(/\s*ⓘ\s*/g, ' ')
      .trim();
    if (startupStat || activeStat) {
      return {
        move,
        hits: [
          {
            ...EMPTY_HIT_ROW,
            startup: startupStat || '—',
            active: activeStat || '—',
          },
        ],
      };
    }
    return { move, hits: [EMPTY_HIT_ROW] };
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

function getMoveFrameRangeSortKey(
  group: ShieldSafetyMoveGroup,
  field: 'startup' | 'active',
  dir: SortDir
): { kind: 0 | 2; value: number } {
  const parsed = group.hits
    .map((h) => parseFrameRangeMetric(h[field]))
    .filter((p) => p.kind === 0 && p.min !== null && p.max !== null);
  if (parsed.length === 0) return { kind: 2, value: 0 };
  return {
    kind: 0,
    value:
      dir === 'asc'
        ? Math.min(...parsed.map((p) => p.min as number))
        : Math.max(...parsed.map((p) => p.max as number)),
  };
}

function getMoveAngleSortKey(
  group: ShieldSafetyMoveGroup,
  dir: SortDir
): { kind: 0 | 2; value: number } {
  const parsed = group.hits
    .map((h) => parseAngleMetric(h.angle))
    .filter((p) => p.kind === 0 && p.value !== null);
  if (parsed.length === 0) return { kind: 2, value: 0 };
  return {
    kind: 0,
    value:
      dir === 'asc'
        ? Math.min(...parsed.map((p) => p.value as number))
        : Math.max(...parsed.map((p) => p.value as number)),
  };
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

    if (sortBy === 'startup' || sortBy === 'active') {
      const ka = getMoveFrameRangeSortKey(a, sortBy, sortDir);
      const kb = getMoveFrameRangeSortKey(b, sortBy, sortDir);
      if (ka.kind !== kb.kind) return ka.kind - kb.kind;
      if (ka.value !== kb.value) return (ka.value - kb.value) * mul;
      return textCollator.compare(a.move.code, b.move.code);
    }

    if (sortBy === 'angle') {
      const ka = getMoveAngleSortKey(a, sortDir);
      const kb = getMoveAngleSortKey(b, sortDir);
      if (ka.kind !== kb.kind) return ka.kind - kb.kind;
      if (ka.value !== kb.value) return (ka.value - kb.value) * mul;
      return textCollator.compare(a.move.code, b.move.code);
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
