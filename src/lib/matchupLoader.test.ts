import { describe, expect, it } from 'vitest';
import { DRAGDOWN_STAGES_URL, STAGES_META } from '../data/stages';
import type { MoveSectionKey, SourceCategory, SourceRef, StickDirection } from '../types/matchup';
import { parseDragdownHitboxUrl } from './dragdownHitboxes';
import { rollWarmupRoutine, UNIVERSAL_DRILLS } from './drillsLoader';
import {
  getAllMatchupsSync,
  getRosterSummary,
  loadAllMatchups,
  loadMatchup,
} from './matchupLoader';
import { SORT_PILLS, countThrowEntries, getMatchupTabCounts, getRosterSubtitle } from './rosterUtils';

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

const VALID_SOURCE_CATEGORIES: SourceCategory[] = [
  'dragdown',
  'discord',
  'top_player',
  'vod_review',
  'sheet',
  'community_approved',
];

const VALID_STICK_DIRS: StickDirection[] = [
  'neutral',
  'out',
  'in',
  'up',
  'down',
  'up-out',
  'down-out',
  'up-in',
  'down-in',
];

const VALID_MOVE_SECTIONS: MoveSectionKey[] = ['attacks', 'specials', 'grabs', 'strongs'];

const FORBIDDEN_LEGACY_KEYS = [
  'mu',
  'phoneCard',
  'specials',
  'neutral',
  'advantage',
  'disadvantage',
  'stages',
];

const BROKEN_TEXT_RE = /(Grav\s*\)|buffed\s*\(\)|New in\s*[—–]|normalized\s*\(->)/i;

function assertValidSourceRef(src: SourceRef | undefined, label: string) {
  expect(src, `Missing SourceRef on ${label}`).toBeDefined();
  if (!src) return;
  expect(VALID_SOURCE_CATEGORIES, `Invalid source category on ${label}`).toContain(src.category);
  expect(src.label.trim().length, `Empty source label on ${label}`).toBeGreaterThan(0);
  expect(src.url, `Source URL must be direct HTTPS on ${label}`).toMatch(/^https:\/\//);
}

describe('Clairen Lab Sourced-Only Trust & Integrity Tests', () => {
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

  it('ships all 10 WebP stage screenshots with full titles, L/T/S dims, and Dragdown citations', () => {
    expect(STAGES_META.length).toBe(10);
    expect(DRAGDOWN_STAGES_URL).toBe('https://dragdown.wiki/wiki/RoA2/Stages');

    for (const stage of STAGES_META) {
      const assetKey = `../../public/stages/${stage.id}.webp`;
      expect(stageWebpAssets[assetKey], `Missing WebP screenshot: ${assetKey}`).toBeDefined();
      expect(stage.short).toBe(stage.name);
      expect(stage.dims.len).toBeGreaterThan(1000);
      expect(stage.dims.top).toBeGreaterThan(1500);
      expect(stage.dims.side).toBeGreaterThan(1000);
      expect(stage.clairenNote.length).toBeGreaterThan(10);
      expect(stage.wikiUrl).toContain(DRAGDOWN_STAGES_URL);
      assertValidSourceRef(stage.source, `stages.${stage.id}`);
    }

    const counterpicks = STAGES_META.filter((s) => s.type === 'Counterpick');
    const mpIdx = counterpicks.findIndex((s) => s.id === 'mp');
    const fcIdx = counterpicks.findIndex((s) => s.id === 'fc');
    expect(counterpicks[mpIdx]?.name).toBe('Merchant Port');
    expect(counterpicks[fcIdx]?.name).toBe('Fire Capital');
    expect(mpIdx).toBeGreaterThanOrEqual(0);
    expect(mpIdx).toBeLessThan(fcIdx);
  });

  it('removes Verified sort pill and aligns opponent subtitles with exact DI / OOS / C&D tab counts', async () => {
    expect(SORT_PILLS.map((p) => p.id)).toEqual(['name', 'elem', 'wt', 'fall']);

    const lox = await loadMatchup('loxodont');
    const slade = await loadMatchup('slade');
    const fleet = await loadMatchup('fleet');
    const galvan = await loadMatchup('galvan');

    expect(getMatchupTabCounts(lox)).toEqual({ di: 1, oos: 4, cd: 5 });
    expect(getRosterSubtitle(lox, 'name')).toBe('4 OOS · 5 C&D · 1 DI');

    expect(getMatchupTabCounts(slade)).toEqual({ di: 0, oos: 0, cd: 1 });
    expect(getRosterSubtitle(slade, 'name')).toBe('1 C&D');

    expect(getMatchupTabCounts(fleet).cd).toBe(2);
    expect(getRosterSubtitle(fleet, 'name')).toContain('2 C&D');
    expect(getRosterSubtitle(fleet, 'name')).not.toContain('0 DI');

    const galvanCounts = getMatchupTabCounts(galvan, 1);
    expect(galvanCounts.di).toBe(1);
    expect(getRosterSubtitle(galvan, 'name', 1)).toContain('1 DI');

    const emptyRival = {
      ...slade,
      diChecks: [],
      oos: [],
      combos: [],
      drills: [],
      throws: {},
    };
    expect(getRosterSubtitle(emptyRival, 'name')).toBe('');
    expect(getRosterSubtitle(slade, 'wt')).toBe(`Wt ${slade.wt}`);
  });

  it('preserves all 6 video-backed universal drills & combos and rolls a valid 3-slot routine', () => {
    expect(UNIVERSAL_DRILLS.movementWarmup).toHaveLength(3);
    expect(UNIVERSAL_DRILLS.universalCombos).toHaveLength(3);

    for (const drill of UNIVERSAL_DRILLS.movementWarmup) {
      assertValidSourceRef(drill.source, `drills.movementWarmup.${drill.id}`);
    }
    for (const combo of UNIVERSAL_DRILLS.universalCombos) {
      assertValidSourceRef(combo.source, `drills.universalCombos.${combo.id}`);
    }

    const routine = rollWarmupRoutine(getAllMatchupsSync());
    expect(routine).toHaveLength(3);
    expect(routine.map((r) => r.slot)).toEqual(['movement', 'defense', 'combo']);
    routine.forEach((item) => {
      expect(item.name.length).toBeGreaterThan(0);
      expect(item.goal.length).toBeGreaterThan(0);
      expect(item.estTimeMin).toBeGreaterThan(0);
      assertValidSourceRef(item.source, `warmup.${item.id}`);
    });
  });

  it('preserves all recovered direct video clips on Fleet, Loxodont, and Wrastor', async () => {
    const fleet = await loadMatchup('fleet');
    const lox = await loadMatchup('loxodont');
    const wrastor = await loadMatchup('wrastor');

    expect(fleet.combos).toHaveLength(2);
    expect(lox.combos).toHaveLength(3);
    expect(lox.diChecks).toHaveLength(1);
    expect(lox.drills).toHaveLength(1);
    expect(wrastor.combos).toHaveLength(3);
  });

  it('retains only strictly cited Dragdown Strategy stage bans (Kragg & Maypul on HH)', async () => {
    const all = await loadAllMatchups();
    const bannedPairs: Array<[string, string]> = [];

    for (const rival of Object.values(all)) {
      for (const ban of rival.stageBans) {
        bannedPairs.push([rival.id, ban.id]);
        assertValidSourceRef(ban.source, `${rival.id}.stageBans.${ban.id}`);
      }
    }

    expect(bannedPairs.sort()).toEqual([
      ['kragg', 'hh'],
      ['maypul', 'hh'],
    ]);
  });

  it('maps Clairen F-Tilt directly to Dragdown #tabber-Hitboxes_2 and parses hitbox URLs cleanly', async () => {
    const clairen = await loadMatchup('clairen');
    const ftilt = clairen.moves.find((m) => m.code === 'F-Tilt');
    expect(ftilt).toBeDefined();
    expect(ftilt?.section).toBe('attacks');
    expect(ftilt?.hitboxUrl).toBe('https://dragdown.wiki/wiki/RoA2/Clairen#tabber-Hitboxes_2');
    expect(parseDragdownHitboxUrl(ftilt!.hitboxUrl)).toEqual({
      page: 'RoA2/Clairen',
      anchor: 'tabber-Hitboxes_2',
    });

    const gouie = await loadMatchup('gouie');
    const gouieFtilt = gouie.moves.find((m) => m.code === 'F-Tilt');
    expect(gouieFtilt?.hitboxUrl).toMatch(/#tabber-Hitboxes_\d+$/);
    expect(gouieFtilt?.bigHitboxUrl).toMatch(/#tabber-Hitboxes_\d+$/);

    const burnette = await loadMatchup('burnette');
    expect(burnette.moves).toHaveLength(24);
    expect(
      burnette.moves
        .filter((m) => m.section === 'specials')
        .map((m) => ({ code: m.code, label: m.label, anchor: parseDragdownHitboxUrl(m.hitboxUrl)?.anchor }))
    ).toEqual([
      { code: 'N-Spec', label: 'Time Warp', anchor: 'tabber-Hitboxes_15' },
      { code: 'F-Spec', label: 'Plasma Wave', anchor: 'tabber-Hitboxes_16' },
      { code: 'U-Spec', label: 'Plasma Flash', anchor: 'tabber-Hitboxes_17' },
      { code: 'D-Spec', label: 'Shield Pull/Field', anchor: 'tabber-Hitboxes_18' },
    ]);
    expect(parseDragdownHitboxUrl(burnette.moves.find((m) => m.code === 'Grab')!.hitboxUrl)?.anchor).toBe(
      'tabber-Hitboxes_19'
    );
    expect(parseDragdownHitboxUrl(burnette.moves.find((m) => m.code === 'D-Throw')!.hitboxUrl)?.anchor).toBe(
      'tabber-Hitboxes_25'
    );
  });

  EXPECTED_ROSTER.forEach((slug) => {
    describe(`Matchup Dossier: ${slug}`, () => {
      it('has valid physics telemetry, Dragdown source, and zero legacy uncited fields', async () => {
        const rival = await loadMatchup(slug);
        const raw = rival as unknown as Record<string, unknown>;

        for (const forbidden of FORBIDDEN_LEGACY_KEYS) {
          expect(raw[forbidden], `Forbidden uncited legacy field "${forbidden}" on ${slug}`).toBeUndefined();
        }

        expect(rival.id).toBe(slug);
        expect(rival.code).toMatch(/^[A-Z]{2}$/);
        expect(['Air', 'Fire', 'Water', 'Earth']).toContain(rival.elem);
        expect(rival.wt).toBeGreaterThan(0);
        expect(rival.fall).toBeGreaterThan(0);
        expect(rival.ff).toBeGreaterThan(0);
        expect(rival.run).toBeGreaterThan(0);
        assertValidSourceRef(rival.physicsSource, `${slug}.physicsSource`);
      });

      it('includes direct primary external links', async () => {
        const rival = await loadMatchup(slug);

        expect(rival.links.dragdownCharacter).toMatch(/^https:\/\/dragdown\.wiki\/wiki\/RoA2\//);
        expect(rival.links.dragdownClairen).toMatch(/^https:\/\/dragdown\.wiki\/wiki\/RoA2\/Clairen/);
        expect(rival.links.vods).toMatch(/^https:\/\//);
        expect(rival.links.throwRoutesSheet).toMatch(/^https:\/\//);
        expect(rival.links.shieldExplodeSheet).toMatch(/^https:\/\//);
        if (rival.links.dragdownCounterplay) {
          expect(rival.links.dragdownCounterplay).toMatch(/^https:\/\/dragdown\.wiki\/wiki\/RoA2\//);
        }

        // Verified Dragdown Move Hitbox Anchor Registry
        expect(rival.moves.length).toBeGreaterThanOrEqual(20);
        const seenCodes = new Set<string>();
        rival.moves.forEach((mv) => {
          expect(mv.code.trim().length).toBeGreaterThan(0);
          expect(seenCodes.has(mv.code), `Duplicate move code "${mv.code}" on ${slug}`).toBe(false);
          seenCodes.add(mv.code);
          expect(VALID_MOVE_SECTIONS).toContain(mv.section);
          expect(mv.hitboxUrl).toMatch(/^https:\/\/dragdown\.wiki\/wiki\/RoA2\/.+#tabber-Hitboxes/);
          expect(parseDragdownHitboxUrl(mv.hitboxUrl)).not.toBeNull();
          if (mv.bigHitboxUrl) {
            expect(mv.bigHitboxUrl).toMatch(
              /^https:\/\/dragdown\.wiki\/wiki\/RoA2\/.+#tabber-Hitboxes/
            );
          }
        });
      });

      it('enforces direct SourceRef on every DI check, combo, drill, OoS row, and throw sheet block', async () => {
        const rival = await loadMatchup(slug);

        // DI Checks
        rival.diChecks.forEach((check) => {
          expect(check.id).toBeTruthy();
          expect(check.threat).toBeTruthy();
          expect(['kill_check', 'combo_escape', 'tech_check']).toContain(check.severity);
          expect(check.chain.length).toBeGreaterThan(0);
          expect(check.windows.length).toBeGreaterThan(0);
          assertValidSourceRef(check.source, `${slug}.diChecks.${check.id}`);

          check.windows.forEach((win) => {
            expect(win.pct).toBeTruthy();
            expect(win.rule).toBeTruthy();
            expect(win.rule).not.toMatch(BROKEN_TEXT_RE);
            expect(VALID_STICK_DIRS).toContain(win.l);
            expect(VALID_STICK_DIRS).toContain(win.r);
          });
        });

        // Combos
        rival.combos.forEach((combo) => {
          expect(combo.id).toBeTruthy();
          expect(combo.title).toBeTruthy();
          expect(combo.seq.length).toBeGreaterThan(0);
          assertValidSourceRef(combo.source, `${slug}.combos.${combo.id}`);
          if (combo.notes) {
            expect(combo.notes).not.toMatch(BROKEN_TEXT_RE);
          }
        });

        // Character Drills
        rival.drills.forEach((drill) => {
          expect(drill.id).toBeTruthy();
          expect(drill.name).toBeTruthy();
          expect(drill.type).toBeTruthy();
          expect(drill.difficulty).toBeTruthy();
          assertValidSourceRef(drill.source, `${slug}.drills.${drill.id}`);
        });

        // Throw Routes (no TBD / ~ placeholders; source required whenever rows exist)
        const throwCount = countThrowEntries(rival.throws);
        if (throwCount > 0) {
          assertValidSourceRef(rival.throws.source, `${slug}.throws.source`);
          expect(rival.throws.source?.patch).toBeUndefined();
        }
        for (const tk of ['uthrow', 'bthrow', 'fthrow', 'spummel'] as const) {
          const dimap = rival.throws[tk];
          if (!dimap) continue;
          for (const dk of ['noDi', 'in', 'out'] as const) {
            for (const row of dimap[dk] ?? []) {
              expect(row.move.toUpperCase()).not.toContain('TBD');
              expect(row.pct.toUpperCase()).not.toContain('TBD');
              expect(row.pct).not.toContain('~');
            }
          }
        }

        // Shield Explode OoS (no TBD placeholders; source required on every row)
        rival.oos.forEach((punish, idx) => {
          expect(punish.move.toUpperCase()).not.toContain('TBD');
          expect(punish.safety.toUpperCase()).not.toContain('TBD');
          expect(punish.punishes.length).toBeGreaterThan(0);
          assertValidSourceRef(punish.source, `${slug}.oos[${idx}]`);
          if (punish.note) {
            expect(punish.note).not.toMatch(BROKEN_TEXT_RE);
          }
        });
      });
    });
  });
});
