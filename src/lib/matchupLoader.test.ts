import { describe, it, expect } from 'vitest';
import {
  getAllMatchupsSync,
  getRosterSummary,
  loadAllMatchups,
  loadMatchup,
} from './matchupLoader';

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
          expect(stg.score).toBeGreaterThanOrEqual(1);
          expect(stg.score).toBeLessThanOrEqual(10);
          expect(typeof stg.ban).toBe('boolean');
          expect(stg.cl.length).toBeGreaterThan(0);
          expect(stg.opp.length).toBeGreaterThan(0);
        });
      });

      it('has non-empty Out-of-Shield punishes and DI threat cards', async () => {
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
      });
    });
  });
});
