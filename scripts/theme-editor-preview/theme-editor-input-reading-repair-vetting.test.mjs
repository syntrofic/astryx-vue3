// Oracle-backed typed input readings: exact light/dark pairs, palette-seed
// wording, and the repair-vetting readings that decide whether a suggested
// value is allowed to stand for what was typed.
import assert from 'node:assert/strict';
import test from 'node:test';
import {compileEditorSettings, readEditorSettingsAsMeant} from '../theme-editor-settings.mjs';
import {coversEditorRepairTyped, editorRepairReads, editorTypedReading, editorValueProblem} from '../theme-editor-value-validation.mjs';
import {editorTypedInputReading} from '../theme-editor-set.mjs';

function compileRows(rows, mode = 'both') {
  return compileEditorSettings({
    slug: 'reading', binding: 'readingTheme', folder: '/tmp/reading',
    settings: {like: 'none', mode, settings: rows},
    needsSource: false,
    tokenDefaults: {'--color-accent': '#000000'},
    baseTokens: {light: {}, dark: {}, components: {}},
    baseRawTokens: {}, paletteInput: {},
    paletteTools: {
      PALETTE_DIALS: ['accent'],
      hex: rgb => `#${rgb.map(x => x.toString(16).padStart(2, '0')).join('')}`,
      paletteToken: () => '--color-accent',
      mapPalette: () => ({tokens: {}, contrast: []}),
      LIFT_PARTS: [],
    },
    analyzeDeclarationValue: () => ({}),
    fail: message => new Error(message),
  });
}

function compileProblem(rows, mode) {
  try {
    compileRows(rows, mode);
  } catch (error) {
    return error.message;
  }
  return null;
}

test('exactly two bare color words read as a light-dark pair on a part color property', () => {
  // Astryx 0.7.17 reads the pair in typed input only (checkSetting), never
  // in the compile of a saved row: the typed reading is the real set
  // path's editorTypedInputReading.
  const pair = (value, extra = {}) => editorTypedInputReading('background-color', value, {themeMode: 'both', on: 'card', ...extra});
  assert.equal(pair('red, blue').value, 'light-dark(red, blue)');
  assert.equal(pair('#fff / #000').value, 'light-dark(#fff, #000)');
  assert.equal(pair('light: red; dark: blue').value, 'light-dark(red, blue)');
  assert.equal(pair('dark: blue; light: red').value, 'light-dark(red, blue)');
  assert.equal(pair('rgb(1 2 3), blue').value, 'rgb(1 2 3), blue', 'functions are not the bare-word pair form');
  assert.equal(pair('red, blue, green').value, 'red, blue, green', 'extra comma layers are not the pair form');
  assert.equal(pair('red, blue', {mode: 'light'}).value, 'red, blue', 'a mode-scoped setting takes one side, not the pair rewrite');
  const only = editorTypedInputReading('background-color', 'red, blue', {themeMode: 'light-only', on: 'card'});
  assert.equal(only.refusal.line, '"red, blue" is a light and a dark color; this theme is light only, so it shows the light one.');
  assert.equal(only.refusal.repair, 'red');
  // A saved row keeps its text: the compile reads it as written, never as
  // the pair typed input becomes.
  const read = readEditorSettingsAsMeant({mode: 'both', settings: [
    {thing: 'background-color', value: 'red, blue', on: 'card', source: 'property'},
  ]});
  assert.equal(read.settings.settings[0].value, 'red, blue');
  assert.ok(!read.notes.some(note => note.includes('read as light-dark')));
});

test('color-token pair input is refused with the oracle pair reading and repair', () => {
  // Typed input (the real set path's reading).
  const both = editorTypedInputReading('--color-accent', 'red, blue', {themeMode: 'both'});
  assert.equal(both.refusal.line, '"red, blue" is a light and a dark color; --color-accent takes them as light-dark(), or one --mode at a time.');
  assert.equal(both.refusal.repair, 'light-dark(red, blue)');
  const light = editorTypedInputReading('--color-accent', 'red, blue', {themeMode: 'light-only'});
  assert.equal(light.refusal.line, '"red, blue" is a light and a dark color; this theme is light only, so it shows the light one.');
  assert.equal(light.refusal.repair, 'red');
  assert.equal(editorTypedInputReading('--color-accent', 'red, notacolor', {themeMode: 'both'}).refusal, undefined,
    'an invalid half is no pair: the value verdict answers it');
  // A saved row is read as written: the compile refuses the text itself,
  // with no pair reading.
  assert.match(
    compileProblem([{source: 'token', thing: '--color-accent', value: 'red, blue'}]),
    /--color-accent is a color; "red, blue" is not one\./,
  );
  assert.doesNotMatch(
    compileProblem([{source: 'token', thing: '--color-accent', value: 'red, blue'}]),
    /light-dark\(/,
    'the compile of a saved row never reads the typed pair',
  );
});

test('palette seed pair and fixed-color repairs use oracle wording and exact offered colors', () => {
  // The pair reading is typed input's; a saved dial row is read as
  // written, so the seed reading refuses the text itself.
  const typed = editorTypedInputReading('accent', 'red, blue', {themeMode: 'both'});
  assert.equal(typed.refusal.line, '"red, blue" is a light and a dark color; accent takes one color and makes both modes from it.');
  assert.equal(typed.refusal.repair, 'red');
  assert.match(
    compileProblem([{source: 'dial', thing: 'accent', value: 'red, blue'}]),
    /"red, blue" is not a CSS color\. Give a hex, a color name, or an rgb\(\), hsl\(\), hwb\(\), lab\(\), lch\(\), oklab\(\), oklch\(\) or color\(\) color\. Use "red"\./,
  );
  assert.match(
    compileProblem([{source: 'dial', thing: 'accent', value: 'rgb(255 0 0 / 50%)'}]),
    /"rgb\(255 0 0 \/ 50%\)" is see-through \(opacity 0\.5\), and a color needs to be opaque to generate shades from\. Use "#ff0000"\./,
  );
  assert.match(
    compileProblem([{source: 'dial', thing: 'accent', value: '7c3aed'}]),
    /"7c3aed" is not a CSS color\. Give a hex, a color name, or an rgb\(\), hsl\(\), hwb\(\), lab\(\), lch\(\), oklab\(\), oklch\(\) or color\(\) color\. Use "#7c3aed"\./,
  );
});

test('typed repair vetting covers number, documented, pair and light-dark-half readings', () => {
  for (const line of [
    {offered: '4px', typed: '4', thing: 'width'},
    {offered: '16px', typed: '1rem', thing: 'width'},
    {offered: '0.5', typed: '50%', thing: 'opacity'},
    {offered: '32', typed: '2rem', thing: 'text-size'},
    {offered: 'bold', typed: '700', thing: 'font-weight'},
    {offered: '700', typed: 'bold', thing: 'font-weight'},
    {offered: 'heavy', typed: '800', thing: 'headings'},
    {offered: 'light-dark(red, blue)', typed: 'red, blue', thing: '--color-accent'},
    {offered: 'light-dark(red, blue)', typed: 'red / blue', thing: '--color-accent'},
    // Exact-token vetting is intentionally orthogonal to color validity;
    // validation rejects the invalid half before any such offer can be made.
    {offered: 'light-dark(red, notacolor)', typed: 'red, notacolor', thing: '--color-accent'},
    {offered: 'red', typed: 'light-dark(red, blue)', thing: '--color-accent', mode: 'light'},
    {offered: 'blue', typed: 'light-dark(red, blue)', thing: '--color-accent', mode: 'dark'},
    // A number past either end of a setting's documented range reads as
    // that end: the text size runs 10 to 32, so 49 clamps to 32 (oracle
    // RANGES, verified against Astryx 0.7.17 with full registrations).
    {offered: '32', typed: '49', thing: 'text-size'},
    {offered: '10', typed: '5', thing: 'text-size'},
  ]) assert.equal(editorRepairReads(line), true, JSON.stringify(line));

  for (const line of [
    {offered: '100%', typed: '1', thing: 'opacity'},
    // A number inside the range is no clamp: 20 is in 10..32, and 16 is
    // not an end either.
    {offered: '16', typed: '20', thing: 'text-size'},
  ]) assert.equal(editorRepairReads(line), false, JSON.stringify(line));

  assert.equal(editorTypedReading('rounded-[12px]'), '12px');
  assert.equal(editorTypedReading('width: 1,5rem;'), '1.5rem');
});

test('multi-line repair coverage consumes lines piecewise without broad acceptance', () => {
  assert.equal(coversEditorRepairTyped(['2px', '15px'], '2px\n15px', 'font'), true);
  assert.equal(coversEditorRepairTyped('2px', '2px\n15px', 'font'), false);
});

test('the vetted suggestions appear in property repair text', () => {
  assert.match(
    editorValueProblem('property', 'width', '1,5rem'),
    /Use "1\.5rem"\./,
  );
  assert.match(
    editorValueProblem('property', 'width', '4 px'),
    /Use "4px"\./,
  );
  assert.match(
    editorValueProblem('property', 'aspect-ratio', '16,9'),
    /Use "16 \/ 9"\./,
  );
});
