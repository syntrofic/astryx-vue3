import assert from 'node:assert/strict';
import test from 'node:test';
import {paletteGenerationFailure, planEditorPalette} from '../theme-editor-palette-config.mjs';

const file = 'themes/probe/palette.config.json';
const red = '#ff0000';
const blue = '#0000ff';

function hex(rgb) {
  return `#${rgb.map(x => Math.round(x).toString(16).padStart(2, '0')).join('')}`;
}
function normalizeHex(value) {
  const text = String(value ?? '').trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(text)) return text;
  const named = {red: '#ff0000', blue: '#0000ff', white: '#ffffff', black: '#000000'}[text];
  return named ?? text;
}
function seedStop(seed) {
  return normalizeHex(seed) === '#777777' ? 50 : 55;
}
function anchor(mode, stop, color) {
  return {mode, stop, color, policy: 'exact'};
}
function makeTools() {
  const tools = {
    PALETTE_RECIPE: 'astryx-oklch-v1',
    PALETTE_RECIPE_V2: 'astryx-oklch-v2',
    PALETTE_RECIPES: ['astryx-oklch-v1', 'astryx-oklch-v2'],
    GENERATION_INPUT_KEYS: ['recipe', 'vibrancy', 'neutralProfile', 'modeStrategy', 'stops', 'families'],
    FAMILY_INPUT_KEYS: ['id', 'name', 'seed', 'kind', 'anchors'],
    ANCHOR_INPUT_KEYS: ['mode', 'stop', 'color', 'policy'],
    PALETTE_DIALS: ['accent', 'neutral', 'success', 'warning', 'danger', 'info'],
    sameColor: (a, b) => normalizeHex(a) === normalizeHex(b),
    shade: stop => String(Math.round(stop * 100) / 100),
    isGray: seed => {
      const value = normalizeHex(seed);
      return /^#[0-9a-f]{6}$/.test(value) && value[1] === value[3] && value[3] === value[5] && value[2] === value[4] && value[4] === value[6];
    },
    hex,
    dialFamily(dial, config, modes) {
      const neutral = dial.id === 'neutral' || tools.isGray(dial.seed);
      const stop = seedStop(dial.seed);
      const anchors = (dial.id === 'neutral' ? modes : modes.filter(mode => mode === 'light'))
        .map(mode => anchor(mode, stop, dial.seed));
      return {family: {id: dial.id, name: dial.id[0].toUpperCase() + dial.id.slice(1), seed: dial.seed,
        ...(neutral ? {kind: 'neutral'} : {}), anchors}, stop};
    },
    fillAt: stop => ({stop, dark: false, why: '', ratio: 0}),
    anchorDarkFills(config, dials, fills, context, replaced = () => {}) {
      return config.families.map(family => {
        if (!fills[family.id]) return family;
        const exact = anchor('dark', fills[family.id].stop, family.seed);
        const anchors = family.anchors ?? [];
        const rest = anchors.filter(item => !(item.mode === 'dark' && item.stop === exact.stop));
        if (rest.length < anchors.length) replaced(family.id, exact.stop);
        fills[family.id].dark = true;
        return {...family, anchors: [...rest, exact].sort((a, b) => a.mode === b.mode ? a.stop - b.stop : a.mode === 'light' ? -1 : 1)};
      });
    },
    generateTonalPalette(config) {
      const ids = new Set();
      for (const family of config.families ?? []) {
        if (ids.has(family.id)) throw new Error(`Duplicate family id: ${family.id}.`);
        ids.add(family.id);
      }
      return {palette: {}, request: config};
    },
  };
  return tools;
}
function plan(options) {
  return planEditorPalette({
    dials: [{id: 'accent', seed: red}],
    context: {},
    tools: makeTools(),
    fail: message => new Error(message),
    file,
    ...options,
  });
}
function problem(options) {
  try {
    plan(options);
  } catch (error) {
    return error;
  }
  throw new Error('expected palette planning to fail');
}
function family(config, id = 'accent') {
  return config.families.find(item => item.id === id);
}

test('palette config keeps oracle vibrancy conflicts and hand-written vibrancy guidance', () => {
  const existing = {recipe: 'astryx-oklch-v2', modeStrategy: 'light-and-dark', vibrancy: 80,
    families: [{id: 'accent', name: 'Accent', seed: blue, anchors: [anchor('light', 55, blue)]}]};
  const kept = plan({existing, vibrancyCommand: 'syntrofic theme editor set probe vibrancy 80'});
  assert.deepEqual(kept.warnings, [
    'themes/probe/palette.config.json keeps the vibrancy 80 written there by hand; syntrofic theme editor set probe vibrancy 80 makes it a setting',
  ]);
  assert.equal(kept.config.vibrancy, 80);

  const replaced = plan({existing, vibrancy: 30});
  assert.deepEqual(replaced.warnings, [
    'themes/probe/palette.config.json: your vibrancy 80 there is replaced by the vibrancy setting, 30',
  ]);
  assert.equal(replaced.config.vibrancy, 30);
});

test('palette config explains seed replacement and keeps still-valid hand anchors', () => {
  const existing = {recipe: 'astryx-oklch-v2', modeStrategy: 'light-and-dark', families: [{
    id: 'accent', name: 'Accent', seed: '#00aa66',
    anchors: [anchor('light', 55, blue), anchor('light', 70, '#ff7777'), anchor('dark', 40, '#880000')],
  }]};
  const result = plan({existing, previousSeeds: {accent: blue}});
  assert.deepEqual(result.warnings, [
    'themes/probe/palette.config.json: the accent seed #00aa66 there is replaced by your accent setting, #ff0000',
    'themes/probe/palette.config.json keeps your own accent anchors (light 70 #ff7777, dark 40 #880000): they were set for your earlier accent, #0000ff, and still pull its shades toward them',
  ]);
  assert.deepEqual(family(result.config).anchors, [
    anchor('light', 55, red), anchor('light', 70, '#ff7777'), anchor('dark', 40, '#880000'), anchor('dark', 55, red),
  ]);
});

test('palette config replaces same-stop hand anchors and drops invalid modes', () => {
  const replaced = plan({existing: {recipe: 'astryx-oklch-v2', modeStrategy: 'light-and-dark', families: [{
    id: 'accent', name: 'Accent', seed: blue,
    anchors: [anchor('light', 55, blue), anchor('light', 55, '#123456')],
  }]}});
  assert.deepEqual(replaced.warnings, [
    'themes/probe/palette.config.json: your light anchor at shade 55 of accent is replaced by your exact accent color',
  ]);

  const invalid = plan({existing: {recipe: 'astryx-oklch-v2', modeStrategy: 'light-and-dark', families: [{
    id: 'accent', name: 'Accent', seed: blue,
    anchors: [anchor('light', 55, blue), anchor('sepia', 70, '#123456')],
  }]}});
  assert.deepEqual(invalid.warnings, [
    'themes/probe/palette.config.json: the accent sepia anchor at shade 70 is dropped: the theme has no sepia mode',
  ]);
});

test('palette config explains neutral-kind, recipe, dead-key, mode and neutralProfile conflicts', () => {
  const baseFamily = {id: 'accent', name: 'Accent', seed: blue, anchors: [anchor('light', 55, blue)]};
  const kind = plan({existing: {recipe: 'astryx-oklch-v2', modeStrategy: 'light-and-dark', families: [{...baseFamily, kind: 'neutral'}]}});
  assert.deepEqual(kind.warnings, [
    'themes/probe/palette.config.json: the accent kind "neutral" is dropped: your accent is not a gray, and a neutral kind turns its shades gray where no exact color holds them',
  ]);

  const recipe = plan({existing: {recipe: 'astryx-oklch-v1', modeStrategy: 'light-and-dark', families: [baseFamily]}});
  assert.deepEqual(recipe.warnings, [
    'themes/probe/palette.config.json makes its colors with the astryx-oklch-v1 recipe it was made with, whose pale shades stay at the edge of what a screen shows whatever the vibrancy; "recipe": "astryx-oklch-v2" there makes them follow the vibrancy and each color\'s own strength (its colors change once)',
  ]);

  const dead = plan({existing: {recipe: 'astryx-oklch-v2', modeStrategy: 'light-only', extraTop: 1, families: [{...baseFamily, extraFamily: 2}]}});
  assert(dead.warnings.includes('themes/probe/palette.config.json: modeStrategy light-only is now light-and-dark, the modes the theme has'));
  assert(dead.warnings.includes('themes/probe/palette.config.json: the color generator does not read extraTop, families[0].extraFamily, so they change nothing'));

  const neutralResult = planEditorPalette({
    dials: [{id: 'neutral', seed: '#777777'}, {id: 'accent', seed: red}],
    existing: {recipe: 'astryx-oklch-v2', modeStrategy: 'light-and-dark', neutralProfile: 'warm-v1', families: [
      {id: 'neutral', name: 'Neutral', seed: '#777777', kind: 'neutral', anchors: [anchor('light', 50, '#777777'), anchor('dark', 50, '#777777')]},
      baseFamily,
    ]},
    context: {}, tools: makeTools(), fail: message => new Error(message), file,
  });
  assert(neutralResult.warnings.includes('themes/probe/palette.config.json: neutralProfile warm-v1 changes nothing here: each gray color holds its exact color in every mode, and that sets its grays'));
});

test('palette stop diagnostics use the oracle repair wording', () => {
  const cases = [
    ['0,10', 'its stops ("0,10") are not a list of numbers'],
    [[5, 10, 20, 30, 40, 50, 100], 'need 0 (black) and 100 (white) at the ends'],
    [[0, 20, 40, 60, 100], 'leave 3 shades between black and white, and the color tokens need at least 5'],
    [[0, 10, 20, 30, 40, 70, 80, 90, 100], 'leave a gap of 30 between two shades, and the color tokens need one at least every 25'],
    [[0, 10, 'x', 50, 60, 70, 100], 'hold "x", which is not a number'],
  ];
  for (const [stops, detail] of cases) {
    const error = problem({existing: {recipe: 'astryx-oklch-v2', stops, families: []}});
    assert.match(error.message, new RegExp(detail.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.match(error.message, /Remove "stops" from it to use the default 21 shades, or give 0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100\. Nothing was changed\./);
  }
});

test('palette generator failures keep the hand-repair instruction and failure marker', () => {
  const error = problem({existing: {recipe: 'astryx-oklch-v2', modeStrategy: 'light-and-dark', families: [
    {id: 'accent', name: 'Accent', seed: blue},
    {id: 'accent', name: 'Accent', seed: '#00ff00'},
  ]}});
  assert.equal(error.message, 'the colors could not be generated: Duplicate family id: accent. Fix that part of the file by hand, or remove it. Nothing was changed.');
  assert.equal(error[paletteGenerationFailure], true);
});

test('palette families preserve custom entries while dial families follow settings order', () => {
  const result = planEditorPalette({
    dials: [{id: 'neutral', seed: '#777777'}, {id: 'accent', seed: red}],
    existing: {recipe: 'astryx-oklch-v2', families: [
      {id: 'brand', name: 'Brand', seed: '#123123'},
      {id: 'accent', name: 'Accent', seed: blue},
      {id: 'neutral', name: 'Neutral', seed: '#777777', kind: 'neutral'},
    ]},
    context: {}, tools: makeTools(), fail: message => new Error(message), file,
  });
  assert.deepEqual(result.config.families.map(item => item.id), ['brand', 'neutral', 'accent']);
  assert.equal(result.config.families[0].seed, '#123123');
});
