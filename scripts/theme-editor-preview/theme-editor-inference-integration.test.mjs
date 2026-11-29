import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import {compileEditorSettings} from '../theme-editor-settings.mjs';

// Focused fixed-oracle 0.7.17 integration probes. They pin three inference
// boundaries the static part table cannot express by itself:
// - inherited/contained token reads accept --spacing-2 on containers with
//   elevation:high, and the accepted explicit group row is written to every
//   container family member (including non-readers, which the oracle notes);
// - a token read only by a base theme's component rule (neutral progress-bar
//   reads --color-border-emphasized) is a valid direct component token;
// - a whole-theme corners dial rewrites hard-coded base component radii to
//   the public radius token each part reads, while a non-dial radius token
//   such as badge's --radius-full is left alone.

const builtins = JSON.parse(fs.readFileSync(new URL('../theme-editor-builtins.generated.json', import.meta.url), 'utf8')).themes;

function modeSides(tokens) {
  const light = {};
  const dark = {};
  for (const [token, value] of Object.entries(tokens ?? {})) {
    if (Array.isArray(value)) {
      light[token] = value[0];
      dark[token] = value[1];
    } else {
      light[token] = value;
      dark[token] = value;
    }
  }
  return {light, dark};
}

function compileRows(rows, {theme = null, tokenDefaults = {}} = {}) {
  const baseTheme = theme ? builtins[theme] : null;
  const sides = modeSides(baseTheme?.tokens);
  return compileEditorSettings({
    slug: 'inferintegration',
    binding: 'inferintegrationTheme',
    folder: '/tmp/inferintegration',
    settings: {like: theme ?? 'none', mode: 'both', settings: rows},
    needsSource: false,
    tokenDefaults: {...(baseTheme?.tokens ?? {}), ...tokenDefaults},
    baseTokens: {
      light: sides.light,
      dark: sides.dark,
      components: baseTheme?.components ?? {},
    },
    baseRawTokens: baseTheme?.tokens ?? {},
    paletteInput: {},
    analyzeDeclarationValue: () => ({}),
    fail: message => new Error(message),
  });
}

function compileProblem(row, options) {
  try {
    compileRows([row], options);
  } catch (error) {
    return error.message;
  }
  return null;
}

function compiledDefineTheme(rows, options) {
  const source = [...compileRows(rows, options).files.values()][0];
  const body = source.slice(
    source.indexOf('defineTheme(') + 'defineTheme('.length,
    source.indexOf(');\nexport const colorModes'),
  );
  return JSON.parse(JSON.stringify(vm.runInNewContext(`(${body})`)));
}

function compiledComponents(row, options) {
  return compiledDefineTheme([row], options).components;
}

test('containers accepts inherited spacing reads under elevation:high and writes the whole family', () => {
  const row = {source: 'token', thing: '--spacing-2', value: '5px', on: 'containers', when: 'elevation:high'};
  assert.equal(compileProblem(row, {tokenDefaults: {'--spacing-2': ''}}), null);
  const components = compiledComponents(row, {tokenDefaults: {'--spacing-2': ''}});
  assert.deepEqual(Object.keys(components), [
    'card', 'dialog', 'drawer', 'popover', 'hover-card', 'bottom-sheet', 'selectable-card', 'clickable-card',
  ]);
  for (const part of Object.keys(components)) {
    assert.deepEqual(components[part], {'elevation:high': {'--spacing-2': '5px'}});
  }
});

test('containers still rejects a token no family member or base component rule reads', () => {
  assert.match(
    compileProblem(
      {source: 'token', thing: '--color-syntax-keyword', value: '#123456', on: 'containers'},
      {tokenDefaults: {'--color-syntax-keyword': ''}},
    ),
    /containers has no supported part reading --color-syntax-keyword/,
  );
});

test('menus accepts a token read through contained items and writes every menu family member', () => {
  const row = {source: 'token', thing: '--spacing-2', value: '6px', on: 'menus'};
  assert.equal(compileProblem(row, {tokenDefaults: {'--spacing-2': ''}}), null);
  assert.deepEqual(compiledComponents(row, {tokenDefaults: {'--spacing-2': ''}}), {
    'dropdown-menu': {base: {'--spacing-2': '6px'}},
    'selector-popup': {base: {'--spacing-2': '6px'}},
    'multi-selector-popup': {base: {'--spacing-2': '6px'}},
    'typeahead-dropdown': {base: {'--spacing-2': '6px'}},
    'context-menu': {base: {'--spacing-2': '6px'}},
  });
});

test('a direct container token can be read by contained controls rather than the surface itself', () => {
  const row = {source: 'token', thing: '--spacing-1', value: '7px', on: 'card'};
  assert.equal(compileProblem(row, {tokenDefaults: {'--spacing-1': ''}}), null);
  assert.deepEqual(compiledComponents(row, {tokenDefaults: {'--spacing-1': ''}}), {
    card: {base: {'--spacing-1': '7px'}},
  });
});

test('a token read by a base theme component rule is accepted on that part', () => {
  const row = {source: 'token', thing: '--color-border-emphasized', value: '#123456', on: 'progress-bar'};
  const options = {theme: 'neutral', tokenDefaults: {'--color-border-emphasized': ''}};
  assert.equal(compileProblem(row, options), null);
  assert.deepEqual(compiledComponents(row, options), {
    'progress-bar': {base: {'--color-border-emphasized': '#123456'}},
  });
});

test('whole-theme corners rewrite hard-coded y2k base component radii to the radius tokens the parts read', () => {
  const theme = compiledDefineTheme([
    {source: 'dial', thing: 'corners', value: 'round'},
  ], {theme: 'y2k'});
  assert.deepEqual(theme.tokens, {
    '--radius-element': '16px',
    '--radius-inner': '10px',
    '--radius-container': '20px',
    '--radius-page': '40px',
    '--radius-chat': 'var(--radius-container)',
  });
  assert.deepEqual(theme.components, {
    button: {base: {borderRadius: 'var(--radius-element)'}},
    banner: {base: {borderRadius: 'var(--radius-container)'}},
    field: {base: {borderRadius: 'var(--radius-element)'}},
    card: {base: {borderRadius: 'var(--radius-container)'}},
  });
});

test('whole-theme corners do not rewrite badge because its base radius uses non-dial --radius-full', () => {
  const theme = compiledDefineTheme([
    {source: 'dial', thing: 'corners', value: 'round'},
  ], {theme: 'y2k'});
  assert.equal(theme.components.badge, undefined);
});

test('whole-theme corners replace base radii fed by the wrong radius token', () => {
  const theme = compiledDefineTheme([
    {source: 'dial', thing: 'corners', value: 'round'},
  ], {theme: 'matcha'});
  assert.deepEqual(theme.components, {
    button: {base: {borderRadius: 'var(--radius-element)'}},
    card: {base: {borderRadius: 'var(--radius-container)'}},
  });
});
