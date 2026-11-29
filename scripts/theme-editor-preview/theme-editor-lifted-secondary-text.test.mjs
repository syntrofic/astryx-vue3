import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import {compileEditorSettings} from '../theme-editor-settings.mjs';

// Fixed Astryx 0.7.17 compileTheme oracle for LIFT_PARTS. An exact
// whole-theme secondary text color reaches nested tinted controls only where
// it reads on their ground; otherwise the base lift survives in that mode.

const light = {
  '--color-text-secondary': '#777777',
  '--color-accent-muted': '#e6f0ff',
  '--color-neutral': '#eeeeee',
  '--color-background-surface': '#ffffff',
  '--color-background-blue': '#e6f0ff',
};
const dark = {
  '--color-text-secondary': '#aaaaaa',
  '--color-accent-muted': '#102030',
  '--color-neutral': '#222222',
  '--color-background-surface': '#111111',
  '--color-background-blue': '#102030',
};
const baseLift = 'light-dark(#474747, #c6c6c6)';
const baseComponents = {
  item: {selected: {'--color-text-secondary': baseLift}},
  'tree-list-item': {selected: {'--color-text-secondary': baseLift}},
  'file-input': {'mode:dropzone': {'--color-text-secondary': baseLift}},
  citation: {'variant:number': {'--color-text-secondary': baseLift}},
  'segmented-control-item': {base: {'--color-text-secondary': baseLift}},
  card: {'variant:blue': {'--color-text-secondary': 'light-dark(#474747, #b9b9b9)'}},
};

function compileRows(rows) {
  return compileEditorSettings({
    slug: 'liftedtext',
    binding: 'liftedtextTheme',
    folder: '/tmp/liftedtext',
    settings: {like: 'none', mode: 'both', settings: rows},
    needsSource: false,
    tokenDefaults: {'--color-text-secondary': ''},
    baseTokens: {light, dark, components: baseComponents},
    baseRawTokens: {},
    paletteInput: {},
    analyzeDeclarationValue: () => ({}),
    fail: message => new Error(message),
  });
}

function compiledComponents(rows) {
  const source = [...compileRows(rows).files.values()][0];
  const body = source.slice(
    source.indexOf('defineTheme(') + 'defineTheme('.length,
    source.indexOf(');\nexport const colorModes'),
  );
  return JSON.parse(JSON.stringify(vm.runInNewContext(`(${body})`).components ?? {}));
}

const secondary = value => ({source: 'token', thing: '--color-text-secondary', value});

test('exact secondary text is contrast-adjusted per mode on nested lifted controls', () => {
  const faint = compiledComponents([secondary('#eeeeee')]);
  assert.equal(faint.item.selected['--color-text-secondary'], 'light-dark(#474747, #eeeeee)');
  assert.equal(faint.citation['variant:number']['--color-text-secondary'], 'light-dark(#474747, #eeeeee)');
  assert.equal(faint['segmented-control-item'].base['--color-text-secondary'], 'light-dark(#474747, #eeeeee)');
  assert.equal(faint.card['variant:blue']['--color-text-secondary'], 'light-dark(#474747, #eeeeee)');

  const darkText = compiledComponents([secondary('#111111')]);
  assert.equal(darkText.item.selected['--color-text-secondary'], 'light-dark(#111111, #c6c6c6)');
  assert.equal(darkText.card['variant:blue']['--color-text-secondary'], 'light-dark(#111111, #b9b9b9)');
});

test('part-specific secondary text wins inside the lifted variant exactly as upstream', () => {
  const rows = [secondary('#eeeeee'), {...secondary('#123456'), on: 'citation'}];
  assert.deepEqual(compiledComponents(rows).citation, {
    base: {'--color-text-secondary': '#123456'},
    'variant:number': {'--color-text-secondary': 'light-dark(#123456, #123456)'},
  });

  const lightOnly = compiledComponents([secondary('#eeeeee'), {...secondary('#123456'), on: 'citation', mode: 'light'}]);
  assert.deepEqual(lightOnly.citation, {
    base: {'@light': {'--color-text-secondary': '#123456'}},
    'variant:number': {'--color-text-secondary': 'light-dark(#123456, #eeeeee)'},
  });
});

test('no lifted blocks are materialized without a palette lift or exact secondary text', () => {
  assert.equal(compiledComponents([]).card, undefined);
  assert.equal(compiledComponents([]).item, undefined);
});
