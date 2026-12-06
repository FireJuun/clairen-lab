import { describe, expect, it } from 'vitest';
import { STAGES_META } from '../data/stages';
import { UNIVERSAL_DRILLS } from './drillsLoader';
import {
  classifyLinkSource,
  extractMarkdownCitations,
  parseMarkdownLinks,
  stripMarkdownLinksForContext,
} from './markdownLinks';
import { getAllMatchupsSync } from './matchupLoader';

describe('Link source classifier & clean prose integrity', () => {
  it('parses standalone parenthetical citation links cleanly without dangling parens', () => {
    const input =
      'Full punish. ([Shield Explode Sheet](https://docs.google.com/spreadsheets/d/1VJJ0wLSw6bEcrLGiTsC2G6C0V_GL1cbMmrvvGERgFL0/edit?usp=sharing)).';
    const tokens = parseMarkdownLinks(input);

    expect(tokens).toEqual([
      { type: 'text', value: 'Full punish. ' },
      {
        type: 'link',
        label: 'Shield Explode Sheet',
        url: 'https://docs.google.com/spreadsheets/d/1VJJ0wLSw6bEcrLGiTsC2G6C0V_GL1cbMmrvvGERgFL0/edit?usp=sharing',
      },
    ]);
  });

  it('extracts citations and returns clean unbroken prose', () => {
    const input =
      'Wall out approach. ([Dragdown Counterplay](https://dragdown.wiki/wiki/RoA2/Zetterburn/Counterplay)).';
    expect(extractMarkdownCitations(input)).toEqual({
      cleanText: 'Wall out approach.',
      citations: [
        {
          label: 'Dragdown Counterplay',
          url: 'https://dragdown.wiki/wiki/RoA2/Zetterburn/Counterplay',
        },
      ],
    });
    expect(stripMarkdownLinksForContext(input)).toBe('Wall out approach.');
  });

  it('classifies Dragdown Wiki, Google Sheets, VODs, YouTube, and Medal.tv links', () => {
    expect(
      classifyLinkSource(
        'https://dragdown.wiki/wiki/RoA2/Zetterburn/Counterplay',
        'Dragdown Counterplay'
      )
    ).toEqual({
      provider: 'Dragdown Wiki',
      sourceType: 'Dragdown Wiki · Counterplay',
      domain: 'dragdown.wiki',
      kind: 'wiki',
    });

    expect(
      classifyLinkSource('https://dragdown.wiki/wiki/RoA2/Stages#Godai_Delta', 'Godai Delta')
    ).toEqual({
      provider: 'Dragdown Wiki',
      sourceType: 'Dragdown Wiki · Stages',
      domain: 'dragdown.wiki',
      kind: 'wiki',
    });

    expect(
      classifyLinkSource(
        'https://docs.google.com/spreadsheets/d/1VJJ0wLSw6bEcrLGiTsC2G6C0V_GL1cbMmrvvGERgFL0/edit?usp=sharing',
        'Shield Explode Sheet'
      )
    ).toEqual({
      provider: 'Google Sheets',
      sourceType: 'Shield Safety Sheet',
      domain: 'docs.google.com',
      kind: 'sheet',
    });

    expect(
      classifyLinkSource('https://youtube.com/clip/Ugkx4C9YdlXbDgd1YJxRofXqLQ4gtIzH8k8V', 'Clip')
    ).toEqual({
      provider: 'YouTube',
      sourceType: 'YouTube Clip',
      domain: 'youtube.com',
      kind: 'video',
    });

    expect(
      classifyLinkSource(
        'https://medal.tv/games/rivals-2/clips/lCufhIoyF1puyeD-x?v=9',
        'Medal Clip'
      )
    ).toEqual({
      provider: 'Medal.tv',
      sourceType: 'Medal.tv Clip',
      domain: 'medal.tv',
      kind: 'video',
    });
  });

  it('keeps prose fields free of inline markdown links across all dossiers, stages, and drills', () => {
    const rawLinkRe = /\[[^\]]+\]\(https?:\/\/[^)\s]+\)/;
    const all = getAllMatchupsSync();

    const checkClean = (val: string | undefined, label: string) => {
      if (!val) return;
      expect(val, `Inline markdown link should be structured SourceRef on ${label}`).not.toMatch(
        rawLinkRe
      );
    };

    for (const [id, rival] of Object.entries(all)) {
      rival.diChecks.forEach((c) =>
        c.windows.forEach((w, idx) => checkClean(w.rule, `${id}.diChecks.${c.id}[${idx}]`))
      );
      rival.combos.forEach((c) => checkClean(c.notes, `${id}.combos.${c.id}`));
      rival.drills.forEach((d) => {
        checkClean(d.setup, `${id}.drills.${d.id}.setup`);
        checkClean(d.goal, `${id}.drills.${d.id}.goal`);
        checkClean(d.notes, `${id}.drills.${d.id}.notes`);
      });
      rival.oos.forEach((o, i) => checkClean(o.note, `${id}.oos[${i}]`));
      rival.stageBans.forEach((b) => checkClean(b.reason, `${id}.stageBans.${b.id}`));
    }

    for (const stage of STAGES_META) {
      checkClean(stage.clairenNote, `stages.${stage.id}`);
    }

    for (const d of UNIVERSAL_DRILLS.movementWarmup) {
      checkClean(d.description, `drills.movement.${d.id}`);
    }
    for (const c of UNIVERSAL_DRILLS.universalCombos) {
      checkClean(c.notes, `drills.combo.${c.id}`);
    }
  });
});
