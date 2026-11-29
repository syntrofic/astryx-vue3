// Oracle-focused color/gradient edges: gradients are not colors, but the
// property diagnostic says where they go; trailing comma debris is cleaned
// only on the set path.
import assert from 'node:assert/strict';
import test from 'node:test';
import {editorColorValueProblem} from '../theme-editor-css-color.mjs';

test('a gradient in a color property names background as its destination', () => {
  assert.equal(
    editorColorValueProblem('background-color', 'linear-gradient(red, blue)', {token: false}),
    'background-color takes a color; "linear-gradient(red, blue)" is not one. Gradients go in background.',
  );
  assert.equal(
    editorColorValueProblem('background-color', 'linear-gradient(red, blue), radial-gradient(white, black)', {token: false}),
    'background-color takes a color; "linear-gradient(red, blue), radial-gradient(white, black)" is not one. Gradients go in background.',
  );
});

test('trailing comma debris is normalized before the same gradient verdict', () => {
  assert.equal(
    editorColorValueProblem('background-color', 'linear-gradient(red, blue),', {token: false}),
    'background-color takes a color; "linear-gradient(red, blue)" is not one. Gradients go in background.',
  );
  assert.equal(editorColorValueProblem('background-color', '#ff0000,', {token: false}), null);
});

test('a color token names the kind without the property-specific gradient guidance', () => {
  assert.equal(
    editorColorValueProblem('--color-text-primary', 'linear-gradient(red, blue)', {token: true}),
    '--color-text-primary is a color; "linear-gradient(red, blue)" is not one.',
  );
});

test('compile-path color diagnostics do not normalize authored debris away', () => {
  assert.equal(
    editorColorValueProblem('background-color', '#ff0000,', {token: false, normalizeInput: false}),
    'background-color takes a color; "#ff0000," is not one.',
  );
  assert.equal(editorColorValueProblem('color', 'red; text-size: 18', {token: false}), null);
  assert.equal(
    editorColorValueProblem('color', 'red; text-size: 18', {token: false, normalizeInput: false}),
    'color takes a color; "red; text-size: 18" is not one.',
  );
});

// Astryx 0.7.17 probes: the gradient verdict follows the reference CLI's
// case-sensitive /gradient/ substring test wherever in the value the layer
// sits, and the nearest-color repair follows what its repair vetting offers
// end to end.
test('the gradient destination is named wherever the layer sits in the value', () => {
  for (const value of [
    'url(x.png), linear-gradient(red, blue)',
    'red linear-gradient(red, blue)',
    'var(--color-accent, linear-gradient(red, blue))',
    'light-dark(linear-gradient(red, blue), red)',
    'color-mix(in srgb, linear-gradient(red, blue), red)',
    '-webkit-linear-gradient(red, blue)',
    'xgradienty',
  ]) {
    assert.match(
      editorColorValueProblem('color', value, {token: false}) ?? '',
      / is not one\. Gradients go in background\.$/,
      value,
    );
  }
  assert.equal(
    editorColorValueProblem('color', 'Gradient(red, blue)', {token: false}),
    'color takes a color; "Gradient(red, blue)" is not one.',
  );
  assert.equal(
    editorColorValueProblem('color', 'light-dark(red, blue)', {token: false}),
    null,
  );
});

test('a comma color CSS does not take as written carries its modern reading as the repair', () => {
  assert.equal(
    editorColorValueProblem('color', 'hsl(0, 100, 50)', {token: false}),
    'color takes a color; "hsl(0, 100, 50)" is not one. Use "hsl(0 100 50)".',
  );
  assert.equal(
    editorColorValueProblem('color', 'rgb(255, 0, 0,)', {token: false}),
    'color takes a color; "rgb(255, 0, 0,)" is not one. Use "rgb(255 0 0)".',
  );
  assert.equal(
    editorColorValueProblem('--color-accent', 'hsl(0, 100, 50)', {token: true}),
    '--color-accent is a color; "hsl(0, 100, 50)" is not one. Use "hsl(0 100 50)".',
  );
  // The conversion renames rgba()/hsla() to rgb()/hsl(), a token the
  // vetting cannot read back to the typed one: no repair is offered.
  assert.equal(
    editorColorValueProblem('color', 'hsla(0, 100, 50, 0.5)', {token: false}),
    'color takes a color; "hsla(0, 100, 50, 0.5)" is not one.',
  );
  // A valid legacy comma color is no refusal at all.
  assert.equal(editorColorValueProblem('color', 'rgb(255, 0, 0)', {token: false}), null);
});

test('a mistyped color word carries the nearest color name as the repair', () => {
  assert.equal(
    editorColorValueProblem('color', 'gren', {token: false}),
    'color takes a color; "gren" is not one. Use "green".',
  );
  assert.equal(
    editorColorValueProblem('color', 'grsy', {token: false}),
    'color takes a color; "grsy" is not one. Use "gray".',
  );
  assert.equal(
    editorColorValueProblem('color', 'yelow', {token: false}),
    'color takes a color; "yelow" is not one. Use "yellow".',
  );
  // The vetting reads a typo back only when both words are four letters or
  // more: `red` is never offered, and a word too far from any color has no
  // repair either.
  assert.equal(
    editorColorValueProblem('color', 'reed', {token: false}),
    'color takes a color; "reed" is not one.',
  );
  assert.equal(
    editorColorValueProblem('color', 'notacolor', {token: false}),
    'color takes a color; "notacolor" is not one.',
  );
  // The token path never guesses a word: its corrections are syntax only.
  assert.equal(
    editorColorValueProblem('--color-accent', 'gren', {token: true}),
    '--color-accent is a color; "gren" is not one.',
  );
});
