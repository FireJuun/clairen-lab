import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it } from 'vitest';
import App from './App';
import { DiChecksTab } from './components/DiChecksTab';
import { StageBar } from './components/StageBar';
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
      notesModalOpen: false,
      stagePrefs: {},
      personalDiChecks: {},
      notes: {},
    });
  });

  it('renders App cleanly with full stage names, L/T/S dims, and no Verified sort pill', () => {
    const html = renderToStaticMarkup(React.createElement(App));

    expect(html).toContain('Fire Capital');
    expect(html).toContain('Merchant Port');
    expect(html).toContain('Aetherian Forest');
    expect(html).toContain('L:2020 · T:2254 · S:1450');
    expect(html).toContain('Add Local DI Check');
    expect(html).not.toContain('>Verified<');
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
