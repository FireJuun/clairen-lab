import type { SourceRef, StageMeta } from '../types/matchup';

export const DRAGDOWN_STAGES_URL = 'https://dragdown.wiki/wiki/RoA2/Stages';
export const DRAGDOWN_CLAIREN_STAGES_URL = 'https://dragdown.wiki/wiki/RoA2/Clairen/Strategy#Stages';

const CLAIREN_STAGE_STRATEGY_SOURCE: SourceRef = {
  category: 'dragdown',
  label: 'Dragdown · Clairen Strategy (Stages)',
  url: DRAGDOWN_CLAIREN_STAGES_URL,
};

const DRAGDOWN_STAGES_SOURCE: SourceRef = {
  category: 'dragdown',
  label: 'Dragdown · RoA2 Stages',
  url: DRAGDOWN_STAGES_URL,
};

/**
 * Stage Length (len), Top Blastzone Distance (top), and Side Blastzone Distance (side)
 * are verified directly from https://dragdown.wiki/wiki/RoA2/Stages.
 */
export const STAGES_META: StageMeta[] = [
  {
    id: 'af',
    name: 'Aetherian Forest',
    short: 'Aetherian Forest',
    type: 'Starter',
    dims: { len: 1280, top: 2180, side: 1380 },
    clairenNote:
      'Compact stage (Len 1280, Side BZ 1380). Suffocates neutral; early offstage pushes and ledge Grab -> F-Strong kills.',
    source: CLAIREN_STAGE_STRATEGY_SOURCE,
    wikiUrl: `${DRAGDOWN_STAGES_URL}#Aetherian_Forest`,
  },
  {
    id: 'gd',
    name: 'Godai Delta',
    short: 'Godai Delta',
    type: 'Starter',
    dims: { len: 1600, top: 2030, side: 1570 },
    clairenNote:
      'Lowest platforms in the game (height 240); lowest starter ceiling (2030); wide side blastzones (1570). U-Tilt covers all platform tech options; F-Strong tippers on platforms.',
    source: CLAIREN_STAGE_STRATEGY_SOURCE,
    wikiUrl: `${DRAGDOWN_STAGES_URL}#Godai_Delta`,
  },
  {
    id: 'hd',
    name: 'Hodojo',
    short: 'Hodojo',
    type: 'Starter',
    dims: { len: 1460, top: 2195, side: 1385 },
    clairenNote:
      'Standard tri-plat (heights 260/520, Side BZ 1385). Platform movement enables extended juggle strings.',
    source: CLAIREN_STAGE_STRATEGY_SOURCE,
    wikiUrl: `${DRAGDOWN_STAGES_URL}#Hodojo`,
  },
  {
    id: 'jv',
    name: 'Julesvale',
    short: 'Julesvale',
    type: 'Starter',
    dims: { len: 1400, top: 2170, side: 1500 },
    clairenNote:
      'Shifting side platforms (heights 270/540). Flat center aids ground footsies; waveland tech-chasing is required as ground U-Tilt has poor platform reach.',
    source: CLAIREN_STAGE_STRATEGY_SOURCE,
    wikiUrl: `${DRAGDOWN_STAGES_URL}#Julesvale`,
  },
  {
    id: 'mr',
    name: 'Metal Refinery',
    short: 'Metal Refinery',
    type: 'Starter',
    dims: { len: 1680, top: 2070, side: 1460 },
    clairenNote:
      'Wide starter runway (Len 1680) with full vertical walls that assist wall-jump recovery. Moving side platforms at height 300.',
    source: DRAGDOWN_STAGES_SOURCE,
    wikiUrl: `${DRAGDOWN_STAGES_URL}#Metal_Refinery`,
  },
  {
    id: 'mp',
    name: 'Merchant Port',
    short: 'Merchant Port',
    type: 'Counterpick',
    dims: { len: 1630, top: 2140, side: 1475 },
    clairenNote:
      'Platform heights 280 and 480. U-Tilt covers all tech options on side platforms; U-Strong always tippers on side plats; DI to top platform can disrupt extensions.',
    source: CLAIREN_STAGE_STRATEGY_SOURCE,
    wikiUrl: `${DRAGDOWN_STAGES_URL}#Merchant_Port`,
  },
  {
    id: 'fc',
    name: 'Fire Capital',
    short: 'Fire Capital',
    type: 'Counterpick',
    dims: { len: 2020, top: 2254, side: 1450 },
    clairenNote:
      'Longest stage (Len 2020) and very high ceiling (2254). Dragdown Strategy notes this as Clairen’s most difficult stage; high platforms give opponents escape routes while wide space prolongs stocks.',
    source: CLAIREN_STAGE_STRATEGY_SOURCE,
    wikiUrl: `${DRAGDOWN_STAGES_URL}#Fire_Capital`,
  },
  {
    id: 'hh',
    name: 'Hyperborean Harbor',
    short: 'Hyperborean Harbor',
    type: 'Counterpick',
    dims: { len: 1560, top: 1940, side: 1640 },
    clairenNote:
      'Lowest ceiling (1940) and widest side blastzones (1640). U-Strong always tippers on side platforms (height 320). Strong edgeguards, but Clairen’s own recovery is more vulnerable.',
    source: CLAIREN_STAGE_STRATEGY_SOURCE,
    wikiUrl: `${DRAGDOWN_STAGES_URL}#Hyperborean_Harbor`,
  },
  {
    id: 'rw',
    name: 'Rock Wall',
    short: 'Rock Wall',
    type: 'Counterpick',
    dims: { len: 1860, top: 2130, side: 1320 },
    clairenNote:
      'Wide stage floor (Len 1860) with tightest side blastzones (1320) for early horizontal kills.',
    source: CLAIREN_STAGE_STRATEGY_SOURCE,
    wikiUrl: `${DRAGDOWN_STAGES_URL}#Rock_Wall`,
  },
  {
    id: 'tp',
    name: 'Tempest Peak',
    short: 'Tempest Peak',
    type: 'Counterpick',
    dims: { len: 1250, top: 2260, side: 1545 },
    clairenNote:
      'Shortest main floor (Len 1250), highest ceiling (2260), and highest bottom blastzone (1250) allowing D-Air spikes to kill very early offstage. F-Strong tippers on low-platform transformation.',
    source: CLAIREN_STAGE_STRATEGY_SOURCE,
    wikiUrl: `${DRAGDOWN_STAGES_URL}#Tempest_Peak`,
  },
];
