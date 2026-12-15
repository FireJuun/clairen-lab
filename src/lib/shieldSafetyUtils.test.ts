import { describe, expect, it } from 'vitest';
import { parseDragdownPageTitle } from './dragdownHitboxes';
import { loadMatchup } from './matchupLoader';
import {
  buildShieldSafetyGroups,
  computeRoA2AngleDiagram,
  extractMoveDiAngles,
  parseAngleMetric,
  parseDamageMetric,
  parseFrameRangeMetric,
  parseKnockdownMetric,
  parseShieldSafetyMetric,
  sortShieldSafetyGroups,
  type ShieldSafetyMoveGroup,
} from './shieldSafetyUtils';

describe('shieldSafetyUtils', () => {
  it('extracts the single main Dragdown wiki page title from both base and anchored URLs', () => {
    expect(parseDragdownPageTitle('https://dragdown.wiki/wiki/RoA2/Fleet')).toBe('RoA2/Fleet');
    expect(parseDragdownPageTitle('https://dragdown.wiki/wiki/RoA2/Fleet#tabber-Hitboxes_6')).toBe(
      'RoA2/Fleet'
    );
    expect(parseDragdownPageTitle('https://dragdown.wiki/wiki/RoA2/La_Reina')).toBe(
      'RoA2/La_Reina'
    );
  });

  it('parses shield safety frame advantage, bracketed cancel windows, stun-only values, and missing cells', () => {
    expect(parseShieldSafetyMetric('-27 to -25')).toEqual({
      kind: 0,
      min: -27,
      max: -25,
      tone: 'heavy_punish',
    });
    expect(parseShieldSafetyMetric('-13 to -12 [-2 to -1]')).toEqual({
      kind: 0,
      min: -13,
      max: -12,
      tone: 'punish',
    });
    expect(parseShieldSafetyMetric('-16 to +46')).toEqual({
      kind: 0,
      min: -16,
      max: 46,
      tone: 'punish',
    });
    expect(parseShieldSafetyMetric('-4')).toEqual({
      kind: 0,
      min: -4,
      max: -4,
      tone: 'mild_minus',
    });
    expect(parseShieldSafetyMetric('+170')).toEqual({
      kind: 0,
      min: 170,
      max: 170,
      tone: 'plus',
    });
    expect(parseShieldSafetyMetric('Stun: 6')).toEqual({
      kind: 1,
      min: 6,
      max: 6,
      tone: 'stun',
    });
    expect(parseShieldSafetyMetric('—')).toEqual({
      kind: 2,
      min: null,
      max: null,
      tone: 'neutral',
    });
  });

  it('parses damage and knockdown percents including Forced, Never, and grounded/air ranges', () => {
    expect(parseDamageMetric('11%')).toEqual({ kind: 0, min: 11, max: 11 });
    expect(parseDamageMetric('—')).toEqual({ kind: 2, min: null, max: null });

    expect(parseKnockdownMetric('Forced')).toEqual({ kind: 0, min: -1, max: -1 });
    expect(parseKnockdownMetric('0%')).toEqual({ kind: 0, min: 0, max: 0 });
    expect(parseKnockdownMetric('⛰ 11 - 15% ☁️ 2 - 5%')).toEqual({ kind: 0, min: 2, max: 15 });
    expect(parseKnockdownMetric('Never')).toEqual({
      kind: 1,
      min: Number.POSITIVE_INFINITY,
      max: Number.POSITIVE_INFINITY,
    });
    expect(parseKnockdownMetric('—')).toEqual({ kind: 2, min: null, max: null });
  });

  it('parses startup/active ranges and computes RoA2 octagonal gate DI angles matching Dragdown layers', () => {
    expect(parseFrameRangeMetric('11 [8+2]')).toEqual({ kind: 0, min: 11, max: 11 });
    expect(parseFrameRangeMetric('9-11, 12-14')).toEqual({ kind: 0, min: 9, max: 14 });
    expect(parseFrameRangeMetric('31+')).toEqual({ kind: 0, min: 31, max: 31 });
    expect(parseFrameRangeMetric('—')).toEqual({ kind: 2, min: null, max: null });

    expect(parseAngleMetric('45')).toEqual({ kind: 0, value: 45 });
    expect(parseAngleMetric('*')).toEqual({ kind: 2, value: null });

    // Matches Dragdown RoA2 Layer 4 snapping: 45° -> 45°, 70° -> 90°, 270° -> 270°
    const ang45 = computeRoA2AngleDiagram(45);
    expect(ang45.snappedDeg).toBe(45);
    expect(ang45.diInNotchDeg).toBe(135);
    expect(ang45.diOutNotchDeg).toBe(315);
    expect(ang45.diInNotchLabel).toBe('Up-Left');
    expect(ang45.diOutNotchLabel).toBe('Down-Right');
    expect(ang45.diInLaunchDeg).toBe(63);
    expect(ang45.diOutLaunchDeg).toBe(27);
    expect(ang45.tone).toBe('horizontal');

    const ang70 = computeRoA2AngleDiagram(70);
    expect(ang70.snappedDeg).toBe(90);
    expect(ang70.diInNotchDeg).toBe(180);
    expect(ang70.diOutNotchDeg).toBe(0);
    expect(ang70.tone).toBe('vertical');

    const ang270 = computeRoA2AngleDiagram(270);
    expect(ang270.snappedDeg).toBe(270);
    expect(ang270.diInNotchDeg).toBe(0);
    expect(ang270.diOutNotchDeg).toBe(180);
    expect(ang270.tone).toBe('spike');
  });

  it('extracts distinct launch angles per move in order while merging duplicate angle hit labels', () => {
    const angles = extractMoveDiAngles([
      { hit: 'Jab 1', angle: '45', damage: '3%', knockdown: 'Never', shieldSafety: '-8' },
      { hit: 'Jab 1 Tip', angle: '45', damage: '4%', knockdown: 'Never', shieldSafety: '-8' },
      { hit: 'Jab 2', angle: '65', damage: '3%', knockdown: 'Never', shieldSafety: '-9' },
      {
        hit: 'Jab 3',
        angle: '*',
        angleNote: 'Sends away from center',
        damage: '6%',
        knockdown: '20%',
        shieldSafety: '-14',
      },
      { hit: 'Windbox', angle: '—', damage: '0%', knockdown: 'Never', shieldSafety: '—' },
    ]);

    expect(angles).toEqual([
      {
        key: 'deg:45',
        angle: '45',
        displayAngle: '45°',
        hitSummary: 'Jab 1 · Jab 1 Tip',
        tone: 'horizontal',
      },
      {
        key: 'deg:65',
        angle: '65',
        displayAngle: '65°',
        hitSummary: 'Jab 2',
        tone: 'vertical',
      },
      {
        key: 'unique:sends away from center',
        angle: '*',
        displayAngle: '*',
        hitSummary: 'Jab 3',
        angleNote: 'Sends away from center',
        tone: 'unique',
      },
    ]);
  });

  it('sorts by laggiest shield safety by default and keeps multi-hit moves like Fleet F-Strong grouped together', async () => {
    const fleet = await loadMatchup('fleet');
    const mockPageData = {
      'tabber-Hitboxes_5': {
        anchor: 'tabber-Hitboxes_5',
        hitboxes: [],
        visuals: [],
        frameStats: [],
        hits: [
          { hit: 'Multihit', damage: '2%', knockdown: '53%', shieldSafety: '-27 to -25' },
          { hit: 'Final Hit', damage: '4%', knockdown: '44 - 53%', shieldSafety: '-22 to -20' },
        ],
      },
      'tabber-Hitboxes_6': {
        anchor: 'tabber-Hitboxes_6',
        hitboxes: [],
        visuals: [],
        frameStats: [],
        hits: [
          { hit: 'Early', damage: '11%', knockdown: '0%', shieldSafety: '-20 to -18' },
          { hit: 'Mid', damage: '8%', knockdown: '18 - 23%', shieldSafety: '-20 to -16' },
          { hit: 'Late', damage: '5%', knockdown: '61 - 73%', shieldSafety: 'Stun: 6' },
        ],
      },
      'tabber-Hitboxes_9': {
        anchor: 'tabber-Hitboxes_9',
        hitboxes: [],
        visuals: [],
        frameStats: [],
        hits: [
          { hit: 'Early (Strong)', damage: '7%', knockdown: '31 - 38%', shieldSafety: '-4' },
          { hit: 'Late (Weak)', damage: '5%', knockdown: '57 - 69%', shieldSafety: '-5' },
        ],
      },
      'tabber-Hitboxes_14': {
        anchor: 'tabber-Hitboxes_14',
        hitboxes: [],
        visuals: [],
        frameStats: [],
        hits: [{ hit: 'Wind Chime', damage: '3%', knockdown: '16 - 20%', shieldSafety: '+170' }],
      },
      'tabber-Hitboxes_16': {
        anchor: 'tabber-Hitboxes_16',
        hitboxes: [],
        visuals: [],
        frameStats: [],
        hits: [{ hit: 'Launch', damage: '12%', knockdown: '6 - 9%', shieldSafety: 'Stun: 9' }],
      },
    };

    const subsetFleet = {
      ...fleet,
      moves: fleet.moves.filter((m) =>
        ['D-Atk', 'F-Strong', 'N-Air', 'N-Spec', 'U-Spec', 'Grab'].includes(m.code)
      ),
    };

    const groups: ShieldSafetyMoveGroup[] = buildShieldSafetyGroups(
      subsetFleet,
      mockPageData,
      false
    );

    // Default: Shield Safety asc (laggiest negative first -> plus -> stun-only -> missing Grab)
    const laggiestFirst = sortShieldSafetyGroups(groups, 'shieldSafety', 'asc');
    expect(laggiestFirst.map((g) => g.move.code)).toEqual([
      'D-Atk',
      'F-Strong',
      'N-Air',
      'N-Spec',
      'U-Spec',
      'Grab',
    ]);

    // Fleet F-Strong Early / Mid / Late stay together in original order
    const fStrongGroup = laggiestFirst.find((g) => g.move.code === 'F-Strong');
    expect(fStrongGroup?.hits.map((h) => h.hit)).toEqual(['Early', 'Mid', 'Late']);

    // Reverse: Shield Safety desc (safest / most plus first, stun & missing stay at bottom)
    const safestFirst = sortShieldSafetyGroups(groups, 'shieldSafety', 'desc');
    expect(safestFirst.map((g) => g.move.code)).toEqual([
      'N-Spec',
      'N-Air',
      'F-Strong',
      'D-Atk',
      'U-Spec',
      'Grab',
    ]);

    // Damage desc (highest max damage first, missing Grab at bottom)
    const highDmgFirst = sortShieldSafetyGroups(groups, 'damage', 'desc');
    expect(highDmgFirst.map((g) => g.move.code)).toEqual([
      'U-Spec',
      'F-Strong',
      'N-Air',
      'D-Atk',
      'N-Spec',
      'Grab',
    ]);

    // Knockdown asc (0% first -> 6% -> 16% -> 31% -> 44% -> missing Grab)
    const earlyKdFirst = sortShieldSafetyGroups(groups, 'knockdown', 'asc');
    expect(earlyKdFirst.map((g) => g.move.code)).toEqual([
      'F-Strong',
      'U-Spec',
      'N-Spec',
      'N-Air',
      'D-Atk',
      'Grab',
    ]);

    // Move asc (alphabetical)
    const byMoveAsc = sortShieldSafetyGroups(groups, 'move', 'asc');
    expect(byMoveAsc.map((g) => g.move.code)).toEqual([
      'D-Atk',
      'F-Strong',
      'Grab',
      'N-Air',
      'N-Spec',
      'U-Spec',
    ]);

    // Hit / Hitbox asc (missing Grab at bottom)
    const byHitAsc = sortShieldSafetyGroups(groups, 'hit', 'asc');
    expect(byHitAsc.map((g) => g.move.code)).toEqual([
      'F-Strong',
      'N-Air',
      'U-Spec',
      'D-Atk',
      'N-Spec',
      'Grab',
    ]);
  });
});
