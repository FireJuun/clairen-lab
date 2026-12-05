import { describe, it, expect } from 'vitest';
import { DRAGDOWN_STAGES_URL, STAGES_META } from '../data/stages';
import { rollWarmupRoutine, UNIVERSAL_DRILLS } from './drillsLoader';
import {
  getAllMatchupsSync,
  getRosterSummary,
  loadAllMatchups,
  loadMatchup,
} from './matchupLoader';

const stageWebpAssets = import.meta.glob('../../public/stages/*.webp');

const EXPECTED_ROSTER = [
  'absa',
  'fleet',
  'wrastor',
  'burnette',
  'clairen',
  'forsburn',
  'loxodont',
  'zetterburn',
  'etalus',
  'gouie',
  'orcane',
  'ranno',
  'slade',
  'galvan',
  'kragg',
  'la-reina',
  'maypul',
  'olympia',
];

describe('Clairen Lab Roster & Matchup Integrity Tests', () => {
  it('loads all 18 characters without missing files', async () => {
    const all = await loadAllMatchups();
    const loadedIds = Object.keys(all).sort();

    expect(loadedIds.length).toBe(18);
    expect(loadedIds).toEqual([...EXPECTED_ROSTER].sort());
  });

  it('returns summary metadata for all 18 characters and matches sync roster map', async () => {
    const summary = await getRosterSummary();
    const syncRoster = getAllMatchupsSync();

    expect(summary.length).toBe(18);
    expect(Object.keys(syncRoster).sort()).toEqual([...EXPECTED_ROSTER].sort());
  });

  it('ships all 10 WebP stage screenshots and Dragdown Wiki stage links', () => {
    expect(STAGES_META.length).toBe(10);
    expect(DRAGDOWN_STAGES_URL).toBe('https://dragdown.wiki/wiki/RoA2/Stages');

    for (const stage of STAGES_META) {
      const assetKey = `../../public/stages/${stage.id}.webp`;
      expect(stageWebpAssets[assetKey], `Missing WebP screenshot: ${assetKey}`).toBeDefined();
      expect(stage.dims.len).toBeGreaterThan(0);
      expect(stage.dims.top).toBeGreaterThan(0);
      expect(stage.dims.side).toBeGreaterThan(0);
      expect(stage.wikiUrl).toContain(DRAGDOWN_STAGES_URL);
    }
  });

  it('keeps Clairen mirror stages neutral (score === null, ban === false)', async () => {
    const clairen = await loadMatchup('clairen');
    expect(clairen.stages.length).toBe(10);
    clairen.stages.forEach((stg) => {
      expect(stg.score).toBeNull();
      expect(stg.ban).toBe(false);
    });
  });

  it('marks Loxodont Godai Delta as a 3/10 BAN citing low-platform U-Strong tech-chase coverage', async () => {
    const lox = await loadMatchup('loxodont');
    const gd = lox.stages.find((s) => s.id === 'gd');
    expect(gd).toBeDefined();
    expect(gd?.score).toBe(3);
    expect(gd?.ban).toBe(true);
    expect(gd?.opp.toLowerCase()).toContain('u-strong');
    expect(gd?.opp.toLowerCase()).toContain('tech');
  });

  it('ingests universal drills.json and generates a 3-slot 10-min warmup routine', () => {
    expect(UNIVERSAL_DRILLS.movementWarmup.length).toBeGreaterThan(0);
    expect(UNIVERSAL_DRILLS.universalCombos.length).toBeGreaterThan(0);

    const routine = rollWarmupRoutine(getAllMatchupsSync());
    expect(routine).toHaveLength(3);
    expect(routine.map((r) => r.slot)).toEqual(['movement', 'defense', 'combo']);
    routine.forEach((item) => {
      expect(item.name.length).toBeGreaterThan(0);
      expect(item.goal.length).toBeGreaterThan(0);
      expect(item.estTimeMin).toBeGreaterThan(0);
    });
  });

  EXPECTED_ROSTER.forEach((slug) => {
    describe(`Matchup Dossier: ${slug}`, () => {
      it('has valid metadata and physics telemetry', async () => {
        const rival = await loadMatchup(slug);

        expect(rival.id).toBe(slug);
        expect(rival.code).toMatch(/^[A-Z]{2}$/);
        expect(['Air', 'Fire', 'Water', 'Earth']).toContain(rival.elem);
        expect(rival.wt).toBeGreaterThan(0);
        expect(rival.fall).toBeGreaterThan(0);
        expect(rival.ff).toBeGreaterThan(0);
        expect(rival.run).toBeGreaterThan(0);
      });

      it('contains the 10-second glanceable pre-set card', async () => {
        const rival = await loadMatchup(slug);
        const { phoneCard } = rival;

        expect(phoneCard).toBeDefined();
        expect(phoneCard.n.length).toBeGreaterThan(10);
        expect(phoneCard.k.length).toBeGreaterThan(10);
        expect(phoneCard.s.length).toBeGreaterThan(10);
      });

      it('includes a valid v3.0 links registry', async () => {
        const rival = await loadMatchup(slug);

        expect(rival.links).toBeDefined();
        expect(rival.links?.dragdownCounterplay).toMatch(/^https?:\/\//);
        expect(rival.links?.vods).toMatch(/^https?:\/\//);
        expect(rival.links?.throwRoutesSheet).toMatch(/^https?:\/\//);
        expect(rival.links?.shieldExplodeSheet).toMatch(/^https?:\/\//);
      });

      it('evaluates all 10 Season 2 tournament stages', async () => {
        const rival = await loadMatchup(slug);

        expect(rival.stages.length).toBe(10);
        rival.stages.forEach((stg) => {
          if (slug === 'clairen') {
            expect(stg.score).toBeNull();
          } else {
            expect(stg.score).toBeGreaterThanOrEqual(1);
            expect(stg.score).toBeLessThanOrEqual(10);
          }
          expect(typeof stg.ban).toBe('boolean');
          expect(stg.cl.length).toBeGreaterThan(0);
          expect(stg.opp.length).toBeGreaterThan(0);
        });
      });

      it('has non-empty Out-of-Shield punishes, DI threat cards, and valid drills', async () => {
        const rival = await loadMatchup(slug);

        expect(rival.neutral.oos.length).toBeGreaterThan(0);
        rival.neutral.oos.forEach((punish) => {
          expect(punish.move).toBeTruthy();
          expect(punish.safety).toBeTruthy();
          expect(punish.punishes.length).toBeGreaterThan(0);
        });

        expect(rival.disadvantage.length).toBeGreaterThan(0);
        rival.disadvantage.forEach((threat) => {
          expect(threat.threat).toBeTruthy();
          expect(threat.windows.length).toBeGreaterThan(0);
          threat.windows.forEach((win) => {
            expect(win.pct).toBeTruthy();
            expect(win.rule).toBeTruthy();
            expect([
              'neutral',
              'out',
              'in',
              'up',
              'down',
              'up-out',
              'down-out',
              'up-in',
              'down-in',
            ]).toContain(win.l);
          });
        });

        if (rival.drills) {
          rival.drills.forEach((drill) => {
            expect(drill.name).toBeTruthy();
            expect(drill.type).toBeTruthy();
            expect(drill.difficulty).toBeTruthy();
          });
        }
      });
    });
  });
});
