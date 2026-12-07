import { describe, expect, it } from 'vitest';
import {
  CAST_CATEGORIES,
  getRivalsForCategory,
  getSortedRosterList,
  summarizeTargetRivals,
} from './castCategories';
import { getAllMatchupsSync } from './matchupLoader';

describe('castCategories', () => {
  const rosterMap = getAllMatchupsSync();
  const allRivals = getSortedRosterList(rosterMap);

  it('partitions the full cast cleanly across fall-speed and weight categories', () => {
    const fallCats = CAST_CATEGORIES.filter((c) => c.group === 'fall');
    const weightCats = CAST_CATEGORIES.filter((c) => c.group === 'weight');

    for (const rival of allRivals) {
      const matchedFall = fallCats.filter((c) => c.test(rival));
      const matchedWeight = weightCats.filter((c) => c.test(rival));
      expect(matchedFall, `${rival.name} fall category`).toHaveLength(1);
      expect(matchedWeight, `${rival.name} weight category`).toHaveLength(1);
    }

    const fastfallers = getRivalsForCategory(allRivals, 'fastfaller').map((r) => r.id);
    const floaties = getRivalsForCategory(allRivals, 'floaty').map((r) => r.id);
    const heavies = getRivalsForCategory(allRivals, 'heavy').map((r) => r.id);

    expect(fastfallers).toContain('olympia');
    expect(fastfallers).toContain('clairen');
    expect(fastfallers).toContain('kragg');
    expect(floaties).toContain('wrastor');
    expect(floaties).toContain('loxodont');
    expect(floaties).toContain('fleet');
    expect(floaties).toContain('absa');
    expect(floaties).toContain('gouie');
    expect(heavies).toContain('loxodont');
    expect(heavies).toContain('kragg');
    expect(heavies).toContain('etalus');
  });

  it('summarizes all-cast, exact category, union of two categories, and custom selections', () => {
    const allIds = allRivals.map((r) => r.id);
    expect(summarizeTargetRivals(allIds, rosterMap).label).toBe(`All Cast (${allRivals.length})`);

    const fastfallerIds = getRivalsForCategory(allRivals, 'fastfaller').map((r) => r.id);
    const ffSummary = summarizeTargetRivals(fastfallerIds, rosterMap);
    expect(ffSummary.label).toBe(`Fastfallers (${fastfallerIds.length})`);
    expect(ffSummary.matchedCategories.map((c) => c.id)).toEqual(['fastfaller']);

    const heavyIds = getRivalsForCategory(allRivals, 'heavy').map((r) => r.id);
    const unionIds = Array.from(new Set([...fastfallerIds, ...heavyIds]));
    const unionSummary = summarizeTargetRivals(unionIds, rosterMap);
    expect(unionSummary.label).toBe(`Fastfallers + Heavies (${unionIds.length})`);

    expect(summarizeTargetRivals(['clairen'], rosterMap).label).toBe('Clairen');
    expect(summarizeTargetRivals(['clairen', 'zetterburn'], rosterMap).label).toBe(
      'Clairen, Zetterburn'
    );
  });
});
