import { describe, expect, it } from 'vitest';
import {
  classifyLinkSource,
  parseMarkdownLinks,
  stripMarkdownLinksForContext,
} from './markdownLinks';
import { getAllMatchupsSync } from './matchupLoader';

describe('Markdown link parser & source classifier', () => {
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

  it('parses bare inline markdown links and preserves surrounding prose', () => {
    const input =
      'Check [Throw Routes v1.6.0](https://docs.google.com/spreadsheets/d/16mqBhhr--UNbGjxXEF6pOXjm6mRuz_L5vPuXNRYCuE8/edit?usp=sharing) for exact percents.';
    const tokens = parseMarkdownLinks(input);

    expect(tokens).toEqual([
      { type: 'text', value: 'Check ' },
      {
        type: 'link',
        label: 'Throw Routes v1.6.0',
        url: 'https://docs.google.com/spreadsheets/d/16mqBhhr--UNbGjxXEF6pOXjm6mRuz_L5vPuXNRYCuE8/edit?usp=sharing',
      },
      { type: 'text', value: ' for exact percents.' },
    ]);
  });

  it('parses multiple links in a single string and leaves plain text intact', () => {
    const input =
      'See [Dragdown Counterplay](https://dragdown.wiki/wiki/RoA2/Zetterburn/Counterplay) and [Match VODs](https://www.rivals2vods.com/?c1=clairen&c2=zetterburn).';
    const tokens = parseMarkdownLinks(input);

    expect(tokens.filter((t) => t.type === 'link')).toHaveLength(2);
    expect(tokens[0]).toEqual({ type: 'text', value: 'See ' });
    expect(tokens[4]).toEqual({ type: 'text', value: '.' });
  });

  it('strips markdown syntax cleanly for Anchor Context excerpts', () => {
    const input =
      'Wall out his zero-disjoint approach. ([Dragdown Counterplay](https://dragdown.wiki/wiki/RoA2/Zetterburn/Counterplay)).';
    expect(stripMarkdownLinksForContext(input)).toBe('Wall out his zero-disjoint approach.');
  });

  it('classifies Dragdown Wiki, Shield Safety Sheet, Throw Routes Sheet, and VODs links', () => {
    expect(
      classifyLinkSource(
        'https://dragdown.wiki/wiki/RoA2/Zetterburn/Counterplay',
        'Dragdown Counterplay'
      )
    ).toEqual({
      sourceType: 'Dragdown Wiki · Counterplay',
      domain: 'dragdown.wiki',
      kind: 'wiki',
    });

    expect(
      classifyLinkSource(
        'https://docs.google.com/spreadsheets/d/1VJJ0wLSw6bEcrLGiTsC2G6C0V_GL1cbMmrvvGERgFL0/edit?usp=sharing',
        'Shield Explode Sheet'
      )
    ).toEqual({
      sourceType: 'Shield Safety Sheet',
      domain: 'docs.google.com',
      kind: 'sheet',
    });

    expect(
      classifyLinkSource(
        'https://docs.google.com/spreadsheets/d/16mqBhhr--UNbGjxXEF6pOXjm6mRuz_L5vPuXNRYCuE8/edit?usp=sharing',
        'Throw Routes'
      )
    ).toEqual({
      sourceType: 'Community Throw Routes Sheet',
      domain: 'docs.google.com',
      kind: 'sheet',
    });

    expect(
      classifyLinkSource('https://www.rivals2vods.com/?c1=clairen&c2=zetterburn', 'Match VODs')
    ).toEqual({
      sourceType: 'Match VODs Archive',
      domain: 'rivals2vods.com',
      kind: 'vods',
    });
  });

  it('leaves zero unparsed markdown link tokens across all 18 matchup dossiers', () => {
    const all = getAllMatchupsSync();
    const rawLinkRe = /\[[^\]]+\]\(https?:\/\/[^)\s]+\)/;

    const checkString = (value: string, label: string) => {
      const tokens = parseMarkdownLinks(value);
      for (const t of tokens) {
        if (t.type === 'text') {
          expect(t.value, `Raw markdown syntax leaked in ${label}`).not.toMatch(rawLinkRe);
        }
      }
    };

    for (const [id, rival] of Object.entries(all)) {
      checkString(rival.phoneCard.n, `${id}.phoneCard.n`);
      checkString(rival.phoneCard.k, `${id}.phoneCard.k`);
      checkString(rival.phoneCard.s, `${id}.phoneCard.s`);
      checkString(rival.specials.ns, `${id}.specials.ns`);
      checkString(rival.specials.fs, `${id}.specials.fs`);
      checkString(rival.specials.us, `${id}.specials.us`);
      checkString(rival.specials.ds, `${id}.specials.ds`);
      checkString(rival.neutral.plan, `${id}.neutral.plan`);
      checkString(rival.neutral.nfz, `${id}.neutral.nfz`);
      rival.neutral.oos.forEach((o, i) => checkString(o.note, `${id}.neutral.oos[${i}].note`));
      checkString(rival.advantage.plan, `${id}.advantage.plan`);
      checkString(rival.advantage.edgeguard, `${id}.advantage.edgeguard`);
      rival.disadvantage.forEach((d, i) =>
        d.windows.forEach((w, j) =>
          checkString(w.rule, `${id}.disadvantage[${i}].windows[${j}].rule`)
        )
      );
    }
  });
});
