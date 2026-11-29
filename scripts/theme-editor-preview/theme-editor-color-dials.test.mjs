import assert from 'node:assert/strict';
import test from 'node:test';
import {mapEditorColors, paletteCheckKey, parsePaletteSeed} from '../theme-editor-color-dials.mjs';

function makeTools(mapping) {
  return {
    PALETTE_RECIPE_V2: 'astryx-oklch-v2',
    PALETTE_RECIPES: ['astryx-oklch-v1', 'astryx-oklch-v2'],
    GENERATION_INPUT_KEYS: ['recipe', 'vibrancy', 'modeStrategy', 'families'],
    FAMILY_INPUT_KEYS: ['id', 'name', 'seed', 'kind', 'anchors'],
    ANCHOR_INPUT_KEYS: ['mode', 'stop', 'color', 'policy'],
    PALETTE_DIALS: ['accent', 'neutral'],
    paletteToken: id => `--color-${id}`,
    LIFT_PARTS: [],
    hex: rgb => `#${rgb.map(x => x.toString(16).padStart(2, '0')).join('')}`,
    sameColor: (a, b) => String(a).toLowerCase() === String(b).toLowerCase(),
    shade: stop => String(stop),
    isGray: () => false,
    dialFamily: (dial, config, modes) => ({family: {id: dial.id, name: 'Accent', seed: dial.seed,
      anchors: [{mode: 'light', stop: 55, color: dial.seed, policy: 'exact'}]}, stop: 55}),
    fillAt: stop => ({stop, dark: false, why: '', ratio: 0}),
    anchorDarkFills: config => config.families,
    generateTonalPalette: config => ({palette: {}, request: config}),
    mapPalette: () => mapping,
  };
}
function colors(mapping, options = {}) {
  return mapEditorColors({
    seeds: new Map([['accent', '#ff0000']]),
    exact: new Map(),
    base: {light: {}, dark: {}},
    tokenDefaults: {'--color-accent': '#000000', '--color-text-accent': '#000000'},
    tools: makeTools(mapping),
    paletteInput: {},
    fail: message => new Error(message),
    ...options,
  });
}
const emptyMapping = {tokens: {}, contrast: [], exact: {}, unread: {}, lift: null};

test('color dial contrast failures keep oracle notes, keys and repair fixes', () => {
  const failure = {
    token: '--color-accent', mode: 'light', stop: 95, preferred: 95,
    against: 'the light page', ratio: 1.05, needs: 3, pass: false,
    note: 'in light, your exact accent stands out from the page at only 1.05:1, and a fill needs 3:1, so --color-accent buttons and badges may not show: pick a darker accent',
    fix: {thing: 'accent', value: '#8f8f56'},
  };
  const moved = {
    token: '--color-text-accent', mode: 'light', stop: 40, preferred: 95,
    against: '--color-background-surface', ratio: 4.59, needs: 4.5, pass: true,
  };
  const mapping = {
    ...emptyMapping,
    tokens: {
      '--color-accent': {family: 'accent', light: {stop: 95, color: '#ffff99'}, dark: {stop: 70, color: '#aaaa00'}},
      '--color-text-accent': {family: 'accent', light: {stop: 40, color: '#646200'}, dark: {stop: 65, color: '#aaaa00'}},
    },
    contrast: [failure, moved],
  };
  const result = colors(mapping);
  assert(result.warnings.includes(failure.note));
  assert(result.warnings.includes('--color-text-accent uses shade 40 in light, not 95, so it reads at 4.59:1 on --color-background-surface'));
  assert.deepEqual(result.failures, [{key: 'palette|--color-accent|light|the light page', text: failure.note, fix: {thing: 'accent', value: '#8f8f56'}}]);
  assert.equal(paletteCheckKey(failure), 'palette|--color-accent|light|the light page');
});

test('color dial exact and unread fill-token notes follow the fixed oracle wording', () => {
  const exactResult = colors({
    ...emptyMapping,
    exact: {'--color-accent': {light: '#ffff99', dark: '#ffff99'}},
  });
  assert(exactResult.warnings.includes('--color-accent uses your exact setting (#ffff99 in light and #ffff99 in dark), not the generated accent shade: an exact setting wins; the text on it is picked to read on your color, and the focus ring keeps following it'));

  const unreadResult = colors({
    ...emptyMapping,
    unread: {'--color-accent': 'var(--brand-accent)'},
  });
  assert(unreadResult.warnings.includes('--color-accent keeps your exact setting (var(--brand-accent)), which the editor cannot read as one color: an exact setting wins, so the generated accent shade does not show there, and the text on it is not checked against your color: set a fixed color, or set the text color on it exactly'));
});

test('color dial mode filtering and authored seeds are preserved', () => {
  const darkFailure = {
    token: '--color-accent', mode: 'dark', stop: 95, preferred: 95,
    against: 'the dark page', ratio: 1, needs: 3, pass: false,
  };
  const result = colors({...emptyMapping, tokens: {'--color-accent': {family: 'accent', light: {stop: 1, color: '#fff'}, dark: {stop: 1, color: '#000'}}}, contrast: [darkFailure]}, {rootMode: 'light'});
  assert.equal(result.warnings.some(note => note.includes('the dark page')), false);
  assert.equal(result.failures.length, 0);

  const authored = colors(emptyMapping, {paletteInput: {authoredTokens: {'--color-accent': '#0000ff'}}});
  assert.equal(authored.config.families[0].seed, '#0000ff');
  assert(authored.warnings.includes('The theme source sets --color-accent; accent shades use #0000ff as their seed.'));
});

test('palette seeds accept opaque CSS colors and reject translucent or unreadable seeds', () => {
  const hex = rgb => `#${rgb.map(x => x.toString(16).padStart(2, '0')).join('')}`;
  assert.equal(parsePaletteSeed('hsl(0 100% 50%)', hex), '#ff0000');
  assert.equal(parsePaletteSeed('rgb(0 0 255 / 50%)', hex), null);
  assert.equal(parsePaletteSeed('var(--brand)', hex), null);
});

test('palette seeds keep the oracle object-vs-string coercion', () => {
  // Upstream seedOf is value-shaped: parseColor(value) coerces with String()
  // before reading. These are the exact non-string probes where a strict
  // string-only port diverged from the fixed oracle.
  const hex = rgb => `#${rgb.map(x => x.toString(16).padStart(2, '0')).join('')}`;
  assert.equal(parsePaletteSeed(['red'], hex), '#ff0000');
  assert.equal(parsePaletteSeed({toString: () => 'red'}, hex), '#ff0000');
  assert.equal(parsePaletteSeed({toString: () => '#ff0000'}, hex), '#ff0000');
  assert.equal(parsePaletteSeed({}, hex), null);
  assert.equal(parsePaletteSeed(null, hex), null);
});
