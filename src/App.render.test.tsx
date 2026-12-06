import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it } from 'vitest';
import App from './App';
import { ControllerModal } from './components/ControllerModal';
import { DiChecksTab } from './components/DiChecksTab';
import { InfoModal } from './components/InfoModal';
import { StageBar } from './components/StageBar';
import {
  CONTROLLER_DEFAULTS,
  createDefaultControllerState,
  formatControllerSummaryText,
  getControllerDiffs,
  sanitizeControllerState,
} from './data/controllerDefaults';
import { loadMatchup } from './lib/matchupLoader';
import { useLabStore } from './store/useLabStore';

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
      notesOpen: true,
      selectedStageId: null,
      activeMoveCode: null,
      infoModalOpen: false,
      controllerModalOpen: false,
      notesModalOpen: false,
      stagePrefs: {},
      personalDiChecks: {},
      controllerSettings: createDefaultControllerState(),
      notes: {},
    });
  });

  it('defaults Notes open, Moves/Stages collapsed, and OOS as first tab', () => {
    const initial = useLabStore.getInitialState();
    expect(initial.notesOpen).toBe(true);
    expect(initial.movesOpen).toBe(false);
    expect(initial.stagesOpen).toBe(false);
    expect(initial.activeTab).toBe('oos');
  });

  it('renders App with OOS -> Combos & Drills -> DI Checks tab order, clean Notes/Moves headers, bottom-right FAB, and no page-bottom Cast Matrix', () => {
    const html = renderToStaticMarkup(React.createElement(App));

    expect(html).toContain('Fire Capital');
    expect(html).toContain('Merchant Port');
    expect(html).toContain('Aetherian Forest');
    expect(html).toContain('L:2020 · T:2254 · S:1450');
    expect(html).toContain('id="mobileGridFab"');
    expect(html).not.toContain('>Verified<');
    expect(html).not.toContain('Live Hitboxes');
    expect(html).not.toContain('Notes – ');
    expect(html).not.toContain('Cast Physics Matrix');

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
  });

  it('renders DiChecksTab and StageBar cleanly for rivals with 0 verified DI checks (Galvan)', async () => {
    const galvan = await loadMatchup('galvan');
    const diHtml = renderToStaticMarkup(React.createElement(DiChecksTab, { rival: galvan }));
    const stageHtml = renderToStaticMarkup(React.createElement(StageBar, { rival: galvan }));

    expect(diHtml).toContain('No verified DI checks yet for Galvan');
    expect(diHtml).toContain('Add Local DI Check');
    expect(stageHtml).toContain('Fire Capital');
    expect(stageHtml).toContain('L:1280 · T:2180 · S:1380');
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
    store.assignControllerButton('C-Stick', 'strong');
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
    expect(gcProfile?.bindings.strong).toEqual(['C-Stick']);

    const state = useLabStore.getState().controllerSettings;
    const diffs = getControllerDiffs(state, 'gamecube');
    expect(diffs).toHaveLength(11);

    const summary = formatControllerSummaryText(state);
    expect(summary).toContain('Controls > Customize Controls');
    expect(summary).toContain('Advanced Controls > Analog Settings');
    expect(summary).not.toContain('Tag:');

    const sanitized = sanitizeControllerState(JSON.parse(JSON.stringify(state)));
    expect(sanitized.controllerSelected).toBe(true);
    expect(getControllerDiffs(sanitized, 'gamecube')).toHaveLength(11);

    store.resetActiveControllerProfile();
    expect(getControllerDiffs(useLabStore.getState().controllerSettings, 'gamecube')).toHaveLength(0);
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
