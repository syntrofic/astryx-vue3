// Oracle-locking probes for the CSS/color boundary in Astryx 0.7.17.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {editorColorValueProblem} from '../theme-editor-css-color.mjs';
import {editorValueProblem} from '../theme-editor-value-validation.mjs';

test('property var() fallback grammar refusal is the oracle sentence', () => {
  assert.equal(
    editorValueProblem('property', 'width', 'var(--x, red)'),
    'width takes a value its CSS grammar takes in each var() fallback too (auto | <length-percentage [0,∞]> | min-content | max-content | fit-content | fit-content( <length-percentage [0,∞]> ) | …); "var(--x, red)" is not one.',
  );
  assert.equal(editorValueProblem('property', 'width', 'var(--x, 1rem)'), null);
});

test('interactive color validation uses strict fixed-color and inner-fallback rules', () => {
  // A whole var() with a fallback is the color its fallback is, as
  // isColorValue unfolds it: a fallback that is no color is refused with
  // the whole var() quoted (probed against the pinned CLI: `set probe
  // color 'var(--x, 12px)' --on card` refuses exactly this); a color
  // fallback passes, as the variable cannot be disproved.
  assert.equal(
    editorColorValueProblem('color', 'var(--x, 12px)', {token: false, normalizeInput: true}),
    'color takes a color; "var(--x, 12px)" is not one.',
  );
  assert.equal(
    editorColorValueProblem('color', 'var(--x, red)', {token: false, normalizeInput: true}),
    null,
  );
  assert.equal(
    editorColorValueProblem('color', 'color-mix(in srgb, var(--x, 12px), red)', {token: false, normalizeInput: true}),
    'color takes a color; "12px", a var() fallback in "color-mix(in srgb, var(--x, 12px), red)", is not one, so the color is lost when the variable is unset.',
  );
  assert.equal(
    editorColorValueProblem('color', 'light-dark(var(--x, 12px), blue)', {token: false, normalizeInput: true}),
    'color takes a color; "12px", a var() fallback in "light-dark(var(--x, 12px), blue)", is not one, so the color is lost when the variable is unset.',
  );
  // Color-channel vars are exempt: css-tree cannot disprove them.
  assert.equal(
    editorColorValueProblem('color', 'rgb(var(--x, 6px) 0 0)', {token: false, normalizeInput: true}),
    null,
  );
});

test('css Values math typing reaches color channels exactly', () => {
  assert.equal(editorColorValueProblem('--color-accent', 'rgb(calc(255) 0 0)', {token: true}), null);
  assert.equal(
    editorColorValueProblem('--color-accent', 'rgb(calc(255px) 0 0)', {token: true}),
    '--color-accent is a color; "rgb(calc(255px) 0 0)" is not one.',
  );
  assert.equal(editorColorValueProblem('--color-accent', 'rgb(var(--x, 6px) 0 0)', {token: true}), null);
});

test('compile-path color property validation is the oracle loose outer-color check', () => {
  // propertyValueProblem judges only whether the outer value is a color;
  // strict fixed-color shape validation is the interactive/settings path.
  for (const value of [
    'light-dark(notacolor, blue)',
    'color-mix(in srgb, red 0%, blue 0%)',
    'rgb(calc(255px) 0 0)',
  ]) {
    assert.equal(editorColorValueProblem('color', value, {token: false, normalizeInput: false}), null);
  }
  assert.equal(
    editorColorValueProblem('color', 'notacolor', {token: false, normalizeInput: false}),
    'color takes a color; "notacolor" is not one.',
  );
});

test('css-tree and its patches resolve from this repository, never the oracle install', () => {
  // The pinned versions the fixed CLI uses are this repository's own
  // dependencies; the reference install is only the oracle generators'.
  const root = fileURLToPath(new URL('../../', import.meta.url));
  const require = createRequire(new URL('../theme-editor-value-validation.mjs', import.meta.url));
  for (const name of ['css-tree', '@csstools/css-syntax-patches-for-csstree']) {
    assert.ok(fs.realpathSync(require.resolve(name)).startsWith(fs.realpathSync(`${root}node_modules`)), name);
  }
  for (const file of ['../theme-editor-css-color.mjs', '../theme-editor-value-validation.mjs', '../theme-editor-calc-validation.mjs']) {
    assert.doesNotMatch(fs.readFileSync(new URL(file, import.meta.url), 'utf8'), /\.reference\b/, file);
  }
  // The <color> verdict the color reader asks css-tree for is the ported
  // matchType: CSS Values 4 math typing inside a color's channels.
  assert.equal(editorColorValueProblem('--color-accent', 'rgb(calc(255) 0 0)', {token: true}), null);
  assert.equal(editorColorValueProblem('--color-accent', 'rgb(calc(255px) 0 0)', {token: true}),
    '--color-accent is a color; "rgb(calc(255px) 0 0)" is not one.');
});
