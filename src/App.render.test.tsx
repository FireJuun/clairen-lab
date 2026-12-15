import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it } from 'vitest';
import App from './App';
import { CombosDrillsTab, PersonalComboCard } from './components/CombosDrillsTab';
import { ControllerDiagram } from './components/ControllerDiagram';
import { ControllerModal } from './components/ControllerModal';
import { DiChecksTab, PersonalDiCheckCard } from './components/DiChecksTab';
import { DualStickVisualizer, formatCompactDiBadge } from './components/DualStickVisualizer';
import { InfoModal } from './components/InfoModal';
import { MoveHitboxDataTable } from './components/MoveHitboxSheet';
import { MovesCard } from './components/MovesCard';
import { OosTab } from './components/OosTab';
import { RoA2AngleSheet } from './components/RoA2AngleSvg';
import { ShieldSafetyTable } from './components/ShieldSafetyCard';
import { StageBar } from './components/StageBar';
import {
  BUTTON_PALETTES,
  CONTROLLER_DEFAULTS,
  createDefaultControllerState,
  formatControllerSummaryText,
  getControllerDiffs,
  sanitizeControllerState,
} from './data/controllerDefaults';
import { loadMatchup } from './lib/matchupLoader';
import { sanitizePersonalCombos, useLabStore } from './store/useLabStore';

const sourceFiles = import.meta.glob<string>(['./**/*.ts', './**/*.tsx', '!./**/*.test.*'], {
  query: '?raw',
  import: 'default',
  eager: true,
});

describe('Clairen Lab UI Render & Store Smoke Tests', () => {
  beforeEach(() => {
    useLabStore.setState({
      activeRivalId: 'loxodont',
      activeTab: 'di',
      sortBy: 'name',
      sortDir: 'asc',
      stagesOpen: true,
      movesOpen: true,
      showMovesDiAngles: true,
      notesOpen: true,
      selectedStageId: null,
      activeMoveCode: null,
      infoModalOpen: false,
      controllerModalOpen: false,
      notesModalOpen: false,
      stagePrefs: {},
      personalDiChecks: {},
      personalCombos: [],
      controllerSettings: createDefaultControllerState(),
      notes: {},
    });
  });

  it('defaults Notes open, Moves/Stages collapsed, OOS first, and hides header move-mode toggle', () => {
    const initial = useLabStore.getInitialState();
    expect(initial.notesOpen).toBe(true);
    expect(initial.movesOpen).toBe(false);
    expect(initial.stagesOpen).toBe(false);
    expect(initial.activeTab).toBe('oos');
    expect(initial.showHeaderMoveMode).toBe(false);
  });

  it('renders App with OOS -> Combos & Drills -> DI Checks tab order, clean Notes/Moves headers, bottom-right FAB, and no page-bottom Cast Matrix', () => {
    const html = renderToStaticMarkup(React.createElement(App));

    expect(html).toContain('Fire Capital');
    expect(html).toContain('Merchant Port');
    expect(html).toContain('Aetherian Forest');
    expect(html).toContain('2020-L • 2254-T • 1450-S');
    expect(html).toContain('id="mobileGridFab"');
    expect(html).not.toContain('>Verified<');
    expect(html).not.toContain('Live Hitboxes');
    expect(html).not.toContain('Notes – ');
    expect(html).not.toContain('Cast Physics Matrix');
    expect(html).not.toContain('Sourced Only');
    expect(html).not.toContain('id="moveModeToggle"');
    expect(html).not.toContain('v1.6.0');
    // Character card renders all 5 wrapping sources directly (no collapsing dropdown)
    expect(html).toContain('Dragdown · Loxodont');
    expect(html).toContain('>Counterplay<');
    expect(html).toContain('>VODs<');
    expect(html).toContain('>Throws<');
    expect(html).toContain('>OoS<');

    // Permanent top [ Notes | Moves | Stages ] bar is always visible (not aria-hidden) above content,
    // each of the 6 tabs carries its own distinct theme color (sky/emerald/violet/amber/cyan/rose),
    // and subTabBar docks at top: 100px (HEADER_HEIGHT + QUICK_BAR_HEIGHT) below it
    expect(html).toContain('id="topQuickNav"');
    expect(html).not.toContain('aria-label="Jump to Overview Sections" aria-hidden="true"');
    expect(html).toContain('id="subTabBar" style="top:100px"');
    expect(html).toContain('border-sky-400/75');
    expect(html).toContain('border-emerald-400/75');
    expect(html).toContain('border-violet-400/75');
    expect(html).toContain('--tab-accent:#fbbf24');
    expect(html).toContain('--tab-accent:#22d3ee');
    expect(html).toContain('--tab-accent:#fb7185');

    const oosIdx = html.indexOf('id="tab-oos"');
    const combosIdx = html.indexOf('id="tab-combos"');
    const diIdx = html.indexOf('id="tab-di"');
    expect(oosIdx).toBeGreaterThan(-1);
    expect(oosIdx).toBeLessThan(combosIdx);
    expect(combosIdx).toBeLessThan(diIdx);
  });

  it('orders ? InfoModal tabs Warmup Lab -> Icon & DI Key -> Cast Physics -> Notes Backup without Trust & Sources', () => {
    expect(useLabStore.getInitialState().infoModalTab).toBe('warmup');
    const html = renderToStaticMarkup(React.createElement(InfoModal));

    expect(html).not.toContain('Trust &amp; Sources');
    expect(html).not.toContain('Trust & Sources');

    const warmupIdx = html.indexOf('Warmup Lab');
    const keyIdx = html.indexOf('Icon &amp; DI Key');
    const physicsIdx = html.indexOf('Cast Physics');
    const backupIdx = html.indexOf('Notes Backup');
    expect(warmupIdx).toBeGreaterThan(-1);
    expect(warmupIdx).toBeLessThan(keyIdx);
    expect(keyIdx).toBeLessThan(physicsIdx);
    expect(physicsIdx).toBeLessThan(backupIdx);

    // Icon & DI Key includes Icon/Icon+T/Text switcher + compact "show on main page" checkbox
    const infoSource = sourceFiles['./components/InfoModal.tsx'];
    expect(infoSource).toContain('Move Chip Display');
    expect(infoSource).toContain('show on main page');
    expect(infoSource).toContain('setShowHeaderMoveMode');
  });

  it('renders DiChecksTab and StageBar cleanly for rivals with 0 verified DI checks (Galvan)', async () => {
    const galvan = await loadMatchup('galvan');
    const diHtml = renderToStaticMarkup(React.createElement(DiChecksTab, { rival: galvan }));
    const stageHtml = renderToStaticMarkup(React.createElement(StageBar, { rival: galvan }));

    expect(diHtml).toContain('Galvan - No DI checks yet');
    expect(diHtml).toContain('Add DI Check');
    // Local DI Check modal renders full-color MoveChips and % Window range examples
    expect(diHtml).toContain('bg-purple-500/15');
    expect(diHtml).toContain('bg-emerald-500/15');
    expect(diHtml).toContain('bg-orange-500/15');
    expect(diHtml).toContain('bg-red-500/15');
    expect(diHtml).toContain('0–40%');
    expect(diHtml).toContain('40–80%');
    expect(diHtml).toContain('80%+');
    // Uses SSDI / Floorhug (not ASDI / Floorhug), octagonal gate pickers, and no rule auto-fill
    expect(diHtml).toContain('R · SSDI / Floorhug');
    expect(diHtml).not.toContain('ASDI');
    expect(diHtml).not.toContain('Leave blank to auto-fill');
    expect(diHtml).toContain('<polygon points="');

    // Blank personal DI check rule omits the rule row instead of auto-filling
    const blankRuleHtml = renderToStaticMarkup(
      React.createElement(PersonalDiCheckCard, {
        card: {
          id: 'local-di-test',
          threat: 'Galvan F-Tilt',
          severity: 'combo_escape',
          chain: ['F-Tilt'],
          pct: '',
          l: 'out',
          r: 'neutral',
          rule: '',
          createdAt: 0,
        },
        confirmingDelete: false,
        onEdit: () => {},
        onDelete: () => {},
      })
    );
    expect(blankRuleHtml).toContain('Galvan F-Tilt');
    expect(blankRuleHtml).not.toContain('Hold DI');
    expect(blankRuleHtml).not.toContain('All %');
    expect(blankRuleHtml).not.toContain('border-l-4 border-rose-400');

    expect(stageHtml).toContain('Fire Capital');
    expect(stageHtml).toContain('1280-L • 2180-T • 1380-S');
  });

  it('keeps Cited Ban visible alongside local stage plan badges on stage cards', async () => {
    const kragg = await loadMatchup('kragg');
    useLabStore.getState().setStageTag('kragg', 'hh', 'avoid');
    const stageHtml = renderToStaticMarkup(React.createElement(StageBar, { rival: kragg }));
    expect(stageHtml).toContain('CITED BAN');
  });

  it('supports 5-tier personal stage plans and local personal DI check CRUD', () => {
    const store = useLabStore.getState();

    // 5-option stage plan
    store.setStageTag('galvan', 'af', 'pick');
    store.setStageTag('galvan', 'gd', 'prefer');
    store.setStageTag('galvan', 'fc', 'avoid');
    store.setStageTag('galvan', 'hh', 'ban');
    expect(useLabStore.getState().stagePrefs.galvan?.af?.tag).toBe('pick');
    expect(useLabStore.getState().stagePrefs.galvan?.gd?.tag).toBe('prefer');
    expect(useLabStore.getState().stagePrefs.galvan?.fc?.tag).toBe('avoid');
    expect(useLabStore.getState().stagePrefs.galvan?.hh?.tag).toBe('ban');

    store.setStageTag('galvan', 'gd', null);
    expect(useLabStore.getState().stagePrefs.galvan?.gd).toBeUndefined();

    // Local personal DI checks
    store.addPersonalDiCheck('galvan', {
      threat: 'Galvan Up-Throw',
      severity: 'kill_check',
      chain: ['U-Throw'],
      pct: 'All %',
      l: 'in',
      r: 'neutral',
      rule: 'DI In',
    });

    const checks = useLabStore.getState().personalDiChecks.galvan;
    expect(checks).toHaveLength(1);
    expect(checks[0].threat).toBe('Galvan Up-Throw');
    expect(checks[0].l).toBe('in');

    store.updatePersonalDiCheck('galvan', checks[0].id, {
      threat: 'Galvan Up-Throw',
      severity: 'kill_check',
      chain: ['U-Throw'],
      pct: '60%+',
      l: 'in',
      r: 'down',
      rule: 'DI In + Floorhug',
    });
    expect(useLabStore.getState().personalDiChecks.galvan[0].pct).toBe('60%+');

    store.deletePersonalDiCheck('galvan', checks[0].id);
    expect(useLabStore.getState().personalDiChecks.galvan).toBeUndefined();
  });

  it('renders CombosDrillsTab with DI-check-style empty card, bottom sheet editor, optional DI, true combo toggle, and cast/category targeting', async () => {
    const clairen = await loadMatchup('clairen');
    const emptyHtml = renderToStaticMarkup(React.createElement(CombosDrillsTab, { rival: clairen }));

    // Empty state matches Add DI Check layout without Universal Clipped Combos / Match VODs links
    expect(emptyHtml).toContain('Clairen - No combos yet');
    expect(emptyHtml).toContain('Add your own here, saves locally');
    expect(emptyHtml).toContain('Add Combo');
    expect(emptyHtml).not.toContain('No verified character-specific combo clips yet');
    expect(emptyHtml).not.toContain('Universal Clipped Combos');
    expect(emptyHtml).not.toContain('Match VODs');

    // Bottom sheet editor renders move chips, True Combo switch, optional DI (unset by default), % window examples, and cast categories with character codes
    expect(emptyHtml).toContain('class="lab-sheet lab-sheet-wide w-full"');
    expect(emptyHtml).toContain('True Combo');
    expect(emptyHtml).toContain('role="switch"');
    expect(emptyHtml).toContain('No DI selected');
    expect(emptyHtml).toContain('Fastfallers');
    expect(emptyHtml).toContain('Floaties');
    expect(emptyHtml).toContain('Heavies');
    expect(emptyHtml).toContain('BU · CL · ET · FO · KR · MA · OL · ZE');
    expect(emptyHtml).toContain('AB · FL · GO · LO · WR');

    // DualStickVisualizer returns empty when neither stick is selected, renders single stick cleanly, and uses SSDI labels
    expect(renderToStaticMarkup(React.createElement(DualStickVisualizer, { lDir: null, rDir: null }))).toBe('');
    expect(formatCompactDiBadge(null, null)).toBeNull();
    expect(formatCompactDiBadge('in', null)).toBe('DI In');
    expect(formatCompactDiBadge('out', 'down')).toBe('DI Out + FH');
    expect(formatCompactDiBadge('in', 'out')).toBe('DI In + SSDI Out');
    expect(emptyHtml).toContain('R · SSDI / Floorhug');
    expect(emptyHtml).not.toContain('ASDI');

    // Store CRUD: add a multi-rival Fastfaller true combo with NO DI selected
    const store = useLabStore.getState();
    store.addPersonalCombo({
      title: 'Up-Throw Juggle',
      seq: ['U-Throw', 'Tipper U-Air', 'Tipper U-Strong'],
      pct: '40–80%',
      l: null,
      r: null,
      isTrueCombo: true,
      isKillConfirm: true,
      targetRivals: ['clairen', 'olympia', 'kragg'],
      notes: 'Catch double jump with Tipper U-Air.',
    });

    const combos = useLabStore.getState().personalCombos;
    expect(combos).toHaveLength(1);
    expect(combos[0].l).toBeNull();
    expect(combos[0].isTrueCombo).toBe(true);
    expect(combos[0].targetRivals).toEqual(['clairen', 'olympia', 'kragg']);

    const rosterMap = useLabStore.getState().rosterMap;

    // PersonalComboCard renders True Combo, Kill Confirm, cast summary, and omits DualStickVisualizer when DI is unselected
    const cardNoDiHtml = renderToStaticMarkup(
      React.createElement(PersonalComboCard, {
        card: combos[0],
        rival: clairen,
        rosterMap,
        confirmingDelete: false,
        onEdit: () => {},
        onDelete: () => {},
      })
    );
    expect(cardNoDiHtml).toContain('Up-Throw Juggle');
    expect(cardNoDiHtml).toContain('True Combo');
    expect(cardNoDiHtml).toContain('Kill Confirm');
    expect(cardNoDiHtml).toContain('40–80%');
    expect(cardNoDiHtml).toContain('Applies to:');
    expect(cardNoDiHtml).toContain('Clairen, Kragg, Olympia');
    expect(cardNoDiHtml).not.toContain('L · Opponent DI');
    expect(cardNoDiHtml).not.toContain('R · Opponent SSDI');

    // Update combo to add Opponent DI In (L-only) and verify stick visualizer renders only L-stick
    store.updatePersonalCombo(combos[0].id, {
      ...combos[0],
      l: 'in',
    });
    const updatedCombo = useLabStore.getState().personalCombos[0];
    const cardWithDiHtml = renderToStaticMarkup(
      React.createElement(PersonalComboCard, {
        card: updatedCombo,
        rival: clairen,
        rosterMap,
        confirmingDelete: false,
        onEdit: () => {},
        onDelete: () => {},
      })
    );
    expect(cardWithDiHtml).toContain('L · Opponent DI');
    expect(cardWithDiHtml).toContain('DI In');
    expect(cardWithDiHtml).not.toContain('R · Opponent SSDI');

    // Single-rival combo omits the multi-rival "Applies to:" row
    const singleRivalCardHtml = renderToStaticMarkup(
      React.createElement(PersonalComboCard, {
        card: { ...updatedCombo, targetRivals: ['clairen'] },
        rival: clairen,
        rosterMap,
        confirmingDelete: false,
        onEdit: () => {},
        onDelete: () => {},
      })
    );
    expect(singleRivalCardHtml).not.toContain('Applies to:');

    // Backup sanitization preserves optional DI (null), empty pct (does NOT default to All %), true combo flag, and target rivals
    const sanitized = sanitizePersonalCombos([
      {
        id: 'c1',
        title: '',
        seq: ['U-Throw', 'U-Air'],
        pct: '',
        l: null,
        r: null,
        isTrueCombo: true,
        targetRivals: ['clairen', 'olympia', 'clairen'],
      },
      {
        id: 'invalid-empty',
        title: '',
        seq: [],
        targetRivals: ['clairen'],
      },
    ]);
    expect(sanitized).toHaveLength(1);
    expect(sanitized[0].title).toBe('U-Throw → U-Air');
    expect(sanitized[0].pct).toBe('');
    expect(sanitized[0].l).toBeNull();
    expect(sanitized[0].r).toBeNull();
    expect(sanitized[0].isTrueCombo).toBe(true);
    expect(sanitized[0].targetRivals).toEqual(['clairen', 'olympia']);

    // Delete removes across all targeted matchups
    store.deletePersonalCombo(combos[0].id);
    expect(useLabStore.getState().personalCombos).toHaveLength(0);
  });

  it('renders collapsed Shield Safety card above Shield Punish (OoS) with Startup, Active, Angle °, Angle SVG columns and move category toggles', async () => {
    const fleet = await loadMatchup('fleet');
    const oosHtml = renderToStaticMarkup(React.createElement(OosTab, { rival: fleet }));

    // Shield Safety card appears above Shield Punish (OoS), starting collapsed while OoS starts open
    const safetyIdx = oosHtml.indexOf('Shield Safety');
    const punishIdx = oosHtml.indexOf('Shield Punish (OoS)');
    expect(safetyIdx).toBeGreaterThan(-1);
    expect(punishIdx).toBeGreaterThan(safetyIdx);

    const detailsTags = [...oosHtml.matchAll(/<details[^>]*class="lab-accordion[^"]*"[^>]*>/g)].map(
      (m) => m[0]
    );
    expect(detailsTags).toHaveLength(2);
    expect(detailsTags[0]).not.toContain(' open');
    expect(detailsTags[1]).toContain(' open');

    // Shield Punish (OoS) renders clickable MoveChip for Their Attack and matching Shield Safety pill for On Shield
    expect(oosHtml).toContain('bg-rose-500/15 text-rose-200 border-rose-500/45">-22 to -20</span>');

    // Category toggle pills above the table match Moves card categories (+ None & right-aligned refresh/Dragdown links)
    expect(oosHtml).toContain('All (24)');
    expect(oosHtml).toContain('>None<');
    expect(oosHtml).toContain('Attacks');
    expect(oosHtml).toContain('Strongs');
    expect(oosHtml).toContain('Specials');
    expect(oosHtml).toContain('Grabs');
    expect(oosHtml).toContain('justify-end gap-1.5 shrink-0 ml-auto');

    // ShieldSafetyTable orders columns Move -> Hit / Hitbox -> Shield Safety -> Startup -> Active -> Angle ° -> Angle SVG -> Knockdown % -> Damage,
    // groups multi-hit moves (e.g., Fleet F-Strong Early/Mid/Late) via rowSpan, and marks only active column with aria-sort
    const fStrong = fleet.moves.find((m) => m.code === 'F-Strong')!;
    const tableHtml = renderToStaticMarkup(
      React.createElement(ShieldSafetyTable, {
        groups: [
          {
            move: fStrong,
            hits: [
              {
                hit: 'Early',
                startup: '23 [18+4]',
                active: '23-25',
                angle: '45',
                damage: '11%',
                knockdown: '0%',
                shieldSafety: '-20 to -18',
              },
              {
                hit: 'Mid',
                startup: '23 [18+4]',
                active: '26-30',
                angle: '70',
                damage: '8%',
                knockdown: '18 - 23%',
                shieldSafety: '-20 to -16',
              },
              {
                hit: 'Late',
                startup: '23 [18+4]',
                active: '31+',
                angle: '*',
                angleNote: 'Unique angle mode',
                damage: '5%',
                knockdown: '61 - 73%',
                shieldSafety: 'Stun: 6',
              },
            ],
          },
        ],
        rivalName: fleet.name,
        captionId: 'fleet-shield-safety-caption',
        sortBy: 'shieldSafety',
        sortDir: 'asc',
        sortAnnouncement: '',
        activeMoveCode: null,
        onSort: () => {},
        onSelectMove: () => {},
        onSelectAngle: () => {},
      })
    );

    expect(tableHtml).toContain('aria-sort="ascending"');
    expect(tableHtml.match(/aria-sort=/g)).toHaveLength(1);
    expect(tableHtml).toContain('aria-description="Sortable"');
    expect(tableHtml).toContain('scope="rowgroup" rowSpan="3"');
    expect(tableHtml).toContain('shield-sticky-col-2');
    expect(tableHtml).toContain('Enlarge angle diagram for F-Strong Early (45°)');

    const hitHeaderIdx = tableHtml.indexOf('<span>Hit / Hitbox</span>');
    const shieldHeaderIdx = tableHtml.indexOf('<span>Shield Safety</span>');
    const startupHeaderIdx = tableHtml.indexOf('<span>Startup</span>');
    const activeHeaderIdx = tableHtml.indexOf('<span>Active</span>');
    const angleHeaderIdx = tableHtml.indexOf('<span>Angle °</span>');
    const angleSvgHeaderIdx = tableHtml.indexOf('<span>Angle SVG</span>');
    const dmgHeaderIdx = tableHtml.indexOf('<span>Damage</span>');
    const kdHeaderIdx = tableHtml.indexOf('<span>Knockdown %</span>');
    expect(hitHeaderIdx).toBeLessThan(shieldHeaderIdx);
    expect(shieldHeaderIdx).toBeLessThan(startupHeaderIdx);
    expect(startupHeaderIdx).toBeLessThan(activeHeaderIdx);
    expect(activeHeaderIdx).toBeLessThan(angleHeaderIdx);
    expect(angleHeaderIdx).toBeLessThan(angleSvgHeaderIdx);
    expect(angleSvgHeaderIdx).toBeLessThan(dmgHeaderIdx);
    expect(dmgHeaderIdx).toBeLessThan(kdHeaderIdx);

    const earlyHitIdx = tableHtml.indexOf('>Early<');
    const earlyShieldIdx = tableHtml.indexOf('>-20 to -18<');
    const earlyStartupIdx = tableHtml.indexOf('>23 [18+4]<');
    const earlyActiveIdx = tableHtml.indexOf('>23-25<');
    const earlyAngleIdx = tableHtml.indexOf('>45°<');
    const earlySvgIdx = tableHtml.indexOf('Base 45°');
    const earlyDmgIdx = tableHtml.indexOf('>11%<');
    const earlyKdIdx = tableHtml.indexOf('>0%<');
    expect(earlyHitIdx).toBeLessThan(earlyShieldIdx);
    expect(earlyShieldIdx).toBeLessThan(earlyStartupIdx);
    expect(earlyStartupIdx).toBeLessThan(earlyActiveIdx);
    expect(earlyActiveIdx).toBeLessThan(earlyAngleIdx);
    expect(earlyAngleIdx).toBeLessThan(earlySvgIdx);
    expect(earlySvgIdx).toBeLessThan(earlyDmgIdx);
    expect(earlyDmgIdx).toBeLessThan(earlyKdIdx);

    expect(tableHtml).toContain('F-Strong');
    expect(tableHtml).toContain('Mid');
    expect(tableHtml).toContain('Late');
    expect(tableHtml).toContain('Stun: 6');
    expect(tableHtml).toContain('Max DI In (pink): Up-Left notch (63°)');
    expect(tableHtml).toContain('Max DI Out (blue): Down-Right notch (27°)');
    expect(tableHtml).toContain('Max DI In (pink): Left notch (88°)');

    // Active column wraps multi-hit frame lists cleanly without whitespace-nowrap horizontal bloat
    const multiHitTableHtml = renderToStaticMarkup(
      React.createElement(ShieldSafetyTable, {
        groups: [
          {
            move: fStrong,
            hits: [
              {
                hit: 'Multihit',
                startup: '10',
                active: '10-11,14-15,18-19,22-23,26-27,30-31',
                angle: '55',
                damage: '2%',
                knockdown: 'Never',
                shieldSafety: '-18',
              },
            ],
          },
        ],
        rivalName: fleet.name,
        captionId: 'fleet-multihit-caption',
        sortBy: 'shieldSafety',
        sortDir: 'asc',
        sortAnnouncement: '',
        activeMoveCode: null,
        onSort: () => {},
        onSelectMove: () => {},
        onSelectAngle: () => {},
      })
    );
    expect(multiHitTableHtml).toContain('10-11, 14-15, 18-19, 22-23, 26-27, 30-31');
    expect(multiHitTableHtml).toContain('max-w-[5.5rem] sm:max-w-[7.5rem] leading-tight break-words');

    // Enlarged Angle SVG sheet renders full-size octagonal gate, DI notch breakdown, and swipe/button navigation across targets
    const angleSheetTargets = [
      {
        moveCode: 'F-Strong',
        hit: 'Early',
        angle: '45',
        angleNote: 'This hit can reverse.',
      },
      {
        moveCode: 'F-Strong',
        hit: 'Mid',
        angle: '70',
      },
      {
        moveCode: 'U-Air',
        hit: 'Tipper',
        angle: '85',
      },
    ];
    const angleSheetHtml = renderToStaticMarkup(
      React.createElement(RoA2AngleSheet, {
        target: angleSheetTargets[0],
        targets: angleSheetTargets,
        rivalName: fleet.name,
        onSelectTarget: () => {},
        onClose: () => {},
        onOpenMoveHitbox: () => {},
      })
    );
    expect(angleSheetHtml).toContain('class="lab-sheet w-full sm:max-w-md"');
    expect(angleSheetHtml).toContain('data-no-swipe=""');
    expect(angleSheetHtml).toContain('45° Launch');
    expect(angleSheetHtml).not.toContain('45° Launch Angle');
    expect(angleSheetHtml).toContain(`>${fleet.name}<`);
    expect(angleSheetHtml.indexOf('>Early<')).toBeLessThan(
      angleSheetHtml.indexOf('id="anglePreviewSheetTitle"')
    );
    expect(angleSheetHtml).toContain('Up-Left');
    expect(angleSheetHtml).toContain('Down-Right');
    expect(angleSheetHtml).toContain('135° notch → 63°');
    expect(angleSheetHtml).toContain('315° notch → 27°');
    expect(angleSheetHtml).toContain('This hit can reverse.');
    expect(angleSheetHtml).toContain('Open F-Strong Hitboxes');
    expect(angleSheetHtml).toContain('1 / 3');
    expect(angleSheetHtml).not.toContain('Swipe ← / →');
    expect(angleSheetHtml).toContain('Previous angle: U-Air Tipper');
    expect(angleSheetHtml).toContain('Next angle: F-Strong Mid');
    expect(angleSheetHtml).toContain('U-Air · 85°');
    expect(angleSheetHtml).toContain('>Mid<');

    const angleSvgSource = sourceFiles['./components/RoA2AngleSvg.tsx'];
    expect(angleSvgSource).toContain("gestureLockRef.current = 'horizontal'");
    expect(angleSvgSource).toContain('stepTarget(1)');
    expect(angleSvgSource).toContain('stepTarget(-1)');

    // MoveHitboxDataTable renders compact Shield Safety, Angle °, clickable Angle SVG, Damage, and Knockdown % below hitbox images
    const hitboxDataHtml = renderToStaticMarkup(
      React.createElement(MoveHitboxDataTable, {
        moveCode: 'F-Strong',
        hits: [
          {
            hit: 'Early',
            active: '23-25',
            angle: '45',
            damage: '11%',
            knockdown: '0%',
            shieldSafety: '-20 to -18',
          },
          {
            hit: 'Late',
            active: '31+',
            angle: '*',
            angleNote: 'Unique angle mode',
            damage: '5%',
            knockdown: '61 - 73%',
            shieldSafety: 'Stun: 6',
          },
        ],
        onSelectAngle: () => {},
      })
    );
    expect(hitboxDataHtml).toContain('Hitbox Data');
    expect(hitboxDataHtml).toContain('f23-25');
    expect(hitboxDataHtml).toContain('-20 to -18');
    expect(hitboxDataHtml).toContain('45°');
    expect(hitboxDataHtml).toContain('Enlarge angle diagram for F-Strong Early (45°)');
    expect(hitboxDataHtml).toContain('Enlarge angle diagram for F-Strong Late (unique angle)');
    expect(hitboxDataHtml).toContain('11%');
    expect(hitboxDataHtml).toContain('0%');
    expect(hitboxDataHtml).toContain('61 - 73%');
    const hitboxSheetSource = sourceFiles['./components/MoveHitboxSheet.tsx'];
    expect(hitboxSheetSource).toContain('<MoveHitboxDataTable');
    expect(hitboxSheetSource).toContain('<RoA2AngleSheet');
  });

  it('renders right-justified DI Angles switch on MovesCard and displays all move angles in a row underneath each move', async () => {
    const burnette = await loadMatchup('burnette');
    const mockPageData = {
      'tabber-Hitboxes_2': {
        anchor: 'tabber-Hitboxes_2',
        hitboxes: [],
        visuals: [],
        frameStats: [],
        hits: [
          { hit: 'Jab 1', angle: '45', damage: '3%', knockdown: 'Never', shieldSafety: '-8' },
          { hit: 'Jab 2', angle: '50', damage: '3%', knockdown: 'Never', shieldSafety: '-9' },
          { hit: 'Jab 3', angle: '32', damage: '6%', knockdown: '18%', shieldSafety: '-15' },
        ],
      },
      'tabber-Hitboxes_17': {
        anchor: 'tabber-Hitboxes_17',
        hitboxes: [],
        visuals: [],
        frameStats: [],
        hits: [
          { hit: 'Regular', angle: '70', damage: '7%', knockdown: '9 - 12%', shieldSafety: 'Stun: 5' },
          { hit: 'Rewind 1', angle: '70', damage: '9%', knockdown: '0 - 1%', shieldSafety: 'Stun: 7' },
        ],
      },
    };

    // Toggle ON: right-justified switch + all distinct Jab angles in a row beneath Jab
    useLabStore.setState({ movesOpen: true, showMovesDiAngles: true });
    const onHtml = renderToStaticMarkup(
      React.createElement(MovesCard, { rival: burnette, initialPageData: mockPageData })
    );
    expect(onHtml).toContain('DI Angles');
    expect(onHtml).toContain('role="switch"');
    expect(onHtml).toContain('ml-auto');
    expect(onHtml).toContain('aria-label="Jab DI angles"');
    expect(onHtml).toContain('Enlarge angle diagram for Jab Jab 1 (45°)');
    expect(onHtml).toContain('Enlarge angle diagram for Jab Jab 2 (50°)');
    expect(onHtml).toContain('Enlarge angle diagram for Jab Jab 3 (32°)');
    expect(onHtml).toContain('aria-label="U-Spec DI angles"');
    expect(onHtml).toContain('Enlarge angle diagram for U-Spec Regular · Rewind 1 (70°)');

    // Toggle OFF: updates store state and hides angle SVG rows while keeping the toggle switch and move chips
    useLabStore.getState().setShowMovesDiAngles(false);
    expect(useLabStore.getState().showMovesDiAngles).toBe(false);
    const offHtml = renderToStaticMarkup(
      React.createElement(MovesCard, {
        rival: burnette,
        initialPageData: mockPageData,
        diAnglesOverride: false,
      })
    );
    expect(offHtml).toContain('DI Angles');
    expect(offHtml).not.toContain('aria-label="Jab DI angles"');
    expect(offHtml).not.toContain('Enlarge angle diagram for Jab');
    useLabStore.getState().setShowMovesDiAngles(true);
    expect(useLabStore.getState().showMovesDiAngles).toBe(true);
  });

  it('enforces controller picker first, strict single-button exclusivity, visual diagram, and diffs', () => {
    // Verify per-controller verified RoA2 defaults
    expect(CONTROLLER_DEFAULTS.gamecube.analog.leftStickSensitivity).toBe(130);
    expect(CONTROLLER_DEFAULTS.xbox.analog.leftStickSensitivity).toBe(100);
    expect(CONTROLLER_DEFAULTS.switch_pro.analog.leftStickSensitivity).toBe(120);
    expect(CONTROLLER_DEFAULTS.switch_pro.analog.leftStickDeadzone).toBe(10);
    expect(CONTROLLER_DEFAULTS.gamecube.advanced.suppressDashAttack).toBe(true);
    expect(CONTROLLER_DEFAULTS.gamecube.advanced.diAssist).toBe(true);
    expect(CONTROLLER_DEFAULTS.gamecube.advanced.airdodgeRoundingAngle).toBe(20);

    // Picker renders first before a controller is chosen (and has no Tag field)
    const pickerHtml = renderToStaticMarkup(React.createElement(ControllerModal));
    expect(pickerHtml).toContain('Choose your controller');
    expect(pickerHtml).not.toContain('controllerProfileTag');

    const store = useLabStore.getState();
    store.setActiveController('gamecube');
    expect(useLabStore.getState().controllerSettings.controllerSelected).toBe(true);

    // ControllerDiagram uses native <dialog class="lab-sheet"> bottom-sheet/popup for button rebinding
    // and includes On Click sub-items under L-Stick and C-Stick (or L3/R3 on PlayStation)
    const diagramHtml = renderToStaticMarkup(
      React.createElement(ControllerDiagram, {
        controller: 'gamecube',
        profile: CONTROLLER_DEFAULTS.gamecube,
        onAssignButton: () => {},
        onChangeRightStick: () => {},
        onOpenCustomizeAction: () => {},
      })
    );
    expect(diagramHtml).toContain('class="lab-sheet"');
    expect(diagramHtml).toContain('Z / RB');
    expect(diagramHtml).toContain('C-Stick');
    expect(diagramHtml).toContain('L-Stick');
    expect(diagramHtml).toContain('On Click');

    const psDiagramHtml = renderToStaticMarkup(
      React.createElement(ControllerDiagram, {
        controller: 'playstation',
        profile: CONTROLLER_DEFAULTS.playstation,
        onAssignButton: () => {},
        onChangeRightStick: () => {},
        onOpenCustomizeAction: () => {},
      })
    );
    expect(psDiagramHtml).toContain('L3');
    expect(psDiagramHtml).toContain('R3');

    // Every gamepad palette includes Left & Right Stick Click without duplicative R-Stick/C-Stick entries
    expect(BUTTON_PALETTES.gamecube).toContain('L-Click');
    expect(BUTTON_PALETTES.gamecube).toContain('C-Click');
    expect(BUTTON_PALETTES.gamecube).not.toContain('C-Stick');
    expect(BUTTON_PALETTES.playstation).toContain('L3');
    expect(BUTTON_PALETTES.playstation).toContain('R3');
    expect(BUTTON_PALETTES.playstation).not.toContain('R-Stick');
    for (const type of ['xbox', 'switch_pro', 'other'] as const) {
      expect(BUTTON_PALETTES[type]).toContain('L-Click');
      expect(BUTTON_PALETTES[type]).toContain('R-Click');
      expect(BUTTON_PALETTES[type]).not.toContain('R-Stick');
    }

    // ControllerModal header keeps "My Controller Settings" above the inline Changes Only + Lock + controller switcher bar,
    // supports swipe tab switching, defers Changes Only slider filtering during drag, and renders Buttons tab as 2-col grid + confirmed-reset sheet
    const modalSource = sourceFiles['./components/ControllerModal.tsx'];
    const titleIdx = modalSource.indexOf('My Controller Settings');
    const changesIdx = modalSource.indexOf('<span>Changes Only</span>');
    const lockIdx = modalSource.indexOf('id="controllerLockBtn"');
    const switchIdx = modalSource.indexOf('title="Switch controller type"');
    expect(titleIdx).toBeGreaterThan(-1);
    expect(changesIdx).toBeGreaterThan(titleIdx);
    expect(lockIdx).toBeGreaterThan(changesIdx);
    expect(switchIdx).toBeGreaterThan(lockIdx);
    expect(modalSource).toContain('handleBodyTouchStart');
    expect(modalSource).toContain('handleBodyTouchEnd');
    expect(modalSource).toContain('className="lab-slider flex-1"');
    expect(modalSource).toContain('activeSliderKey');
    expect(modalSource).toContain('id="actionBindSheetTitle"');
    expect(modalSource).toContain('Confirm Reset ${actionLabel}?');

    // Strict exclusivity: binding L to Jump automatically removes L from Shield (L+R -> R)
    store.setControllerBinding('jump', ['L']);
    let gcProfile = useLabStore.getState().controllerSettings.profiles.gamecube;
    expect(gcProfile?.bindings.jump).toEqual(['L']);
    expect(gcProfile?.bindings.shield).toEqual(['R']);

    // Reset and apply Juun's GameCube layout using exclusive diagram assignment + analog edits
    store.resetActiveControllerProfile();
    store.assignControllerButton('Z / RB', 'jump');
    store.assignControllerButton('Y', 'special');
    store.assignControllerButton('B', 'grab');
    store.assignControllerButton('X', 'shortHop');
    store.assignControllerButton('L', 'modY');
    store.assignControllerButton('LB', 'parry');
    store.assignControllerButton('C-Click', 'strong');
    store.setControllerControlValue('rightStick', 'ADAPTIVE');
    store.setControllerAnalogValue('leftStickSensitivity', 128);
    store.setControllerAnalogValue('leftStickDeadzone', 22);

    gcProfile = useLabStore.getState().controllerSettings.profiles.gamecube;
    expect(gcProfile?.bindings.jump).toEqual(['Z / RB']);
    expect(gcProfile?.bindings.special).toEqual(['Y']);
    expect(gcProfile?.bindings.grab).toEqual(['B']);
    expect(gcProfile?.bindings.shield).toEqual(['R']);
    expect(gcProfile?.bindings.shortHop).toEqual(['X']);
    expect(gcProfile?.bindings.modY).toEqual(['L']);
    expect(gcProfile?.bindings.parry).toEqual(['LB']);
    expect(gcProfile?.bindings.strong).toEqual(['C-Click']);

    const state = useLabStore.getState().controllerSettings;
    const diffs = getControllerDiffs(state, 'gamecube');
    expect(diffs).toHaveLength(11);

    // Lock mode blocks all controller mutations while allowing read-only viewing (Changes Only / switching views)
    store.setControllerLocked(true);
    expect(useLabStore.getState().controllerSettings.locked).toBe(true);
    store.setControllerAnalogValue('leftStickSensitivity', 150);
    store.setControllerControlValue('tapJump', true);
    store.assignControllerButton('A', 'parry');
    store.resetActiveControllerProfile();
    expect(useLabStore.getState().controllerSettings.profiles.gamecube?.analog.leftStickSensitivity).toBe(128);
    expect(useLabStore.getState().controllerSettings.profiles.gamecube?.controls.tapJump).toBe(false);
    expect(getControllerDiffs(useLabStore.getState().controllerSettings, 'gamecube')).toHaveLength(11);

    const lockedDiagramHtml = renderToStaticMarkup(
      React.createElement(ControllerDiagram, {
        controller: 'gamecube',
        profile: CONTROLLER_DEFAULTS.gamecube,
        locked: true,
        onAssignButton: () => {},
        onChangeRightStick: () => {},
        onOpenCustomizeAction: () => {},
      })
    );
    expect(lockedDiagramHtml).toContain('Locked · Read-only view');

    store.setControllerLocked(false);

    const summary = formatControllerSummaryText(state);
    expect(summary).toContain('Controls > Customize Controls');
    expect(summary).toContain('Advanced Controls > Analog Settings');
    expect(summary).not.toContain('Tag:');

    const sanitized = sanitizeControllerState(JSON.parse(JSON.stringify(state)));
    expect(sanitized.controllerSelected).toBe(true);
    expect(getControllerDiffs(sanitized, 'gamecube')).toHaveLength(11);

    // Legacy C-Stick / R-Stick bindings migrate cleanly and deduplicate against R3
    const migrated = sanitizeControllerState({
      activeController: 'playstation',
      controllerSelected: true,
      locked: true,
      profiles: {
        playstation: { bindings: { parry: ['R3', 'R-Stick'], walkMod: ['L-Stick'] } },
        gamecube: { bindings: { strong: ['C-Stick'], parry: ['L3'] } },
        xbox: { bindings: { parry: ['R-Stick'], walkMod: ['L3'] } },
      },
    });
    expect(migrated.locked).toBe(true);
    expect(migrated.profiles.playstation?.bindings.parry).toEqual(['R3']);
    expect(migrated.profiles.playstation?.bindings.walkMod).toEqual(['L3']);
    expect(migrated.profiles.gamecube?.bindings.strong).toEqual(['C-Click']);
    expect(migrated.profiles.gamecube?.bindings.parry).toEqual(['L-Click']);
    expect(migrated.profiles.xbox?.bindings.parry).toEqual(['R-Click']);
    expect(migrated.profiles.xbox?.bindings.walkMod).toEqual(['L-Click']);

    store.resetActiveControllerProfile();
    expect(getControllerDiffs(useLabStore.getState().controllerSettings, 'gamecube')).toHaveLength(0);
  });

  it('supports long-press rival selection without leaving roster and renders mobile exit confirmation dialog', () => {
    useLabStore.setState({ mobileView: 'roster', activeRivalId: 'loxodont' });
    useLabStore.getState().selectRivalOnly('zetterburn');
    expect(useLabStore.getState().activeRivalId).toBe('zetterburn');
    expect(useLabStore.getState().mobileView).toBe('roster');

    const html = renderToStaticMarkup(React.createElement(App));
    expect(html).toContain('id="exitConfirmDialog"');
    expect(html).toContain('Exit Clairen Lab?');
    expect(html).toContain('Long-press to select for notes');
  });

  it('guards every Zustand selector against unstable inline object/array fallbacks', () => {
    const entries = Object.entries(sourceFiles);
    expect(entries.length).toBeGreaterThan(10);

    const unstableSelectorRe =
      /useLabStore\(\s*\([^)]*\)\s*=>[^\n)]*(?:\|\||\?\?)\s*(?:\[\]|\{\})/g;

    for (const [filePath, content] of entries) {
      const matches = content.match(unstableSelectorRe);
      expect(
        matches,
        `Unstable Zustand selector fallback found in ${filePath}: ${matches?.join(', ')}`
      ).toBeNull();
    }
  });
});
