// Astryx 0.7.17 probes: the reference CLI's repair vetting offers a trimmed
// layer list only when it reads back as exactly the value typed, token for
// token with the gradient function names out — the empty layer of
// `linear-gradient(red, blue), linear-gradient()` drops away to a valid
// offer, while a real layer left out is no reading of the whole and is
// never offered.
import assert from 'node:assert/strict';
import test from 'node:test';
import {editorValueProblem} from '../theme-editor-value-validation.mjs';
import {editorColorValueRepair} from '../theme-editor-css-color.mjs';

const problem = value => editorValueProblem('property', 'background', value);

test('an empty trailing layer drops to the layers before it as the repair', () => {
  assert.equal(
    problem('linear-gradient(red, blue), linear-gradient()'),
    'background takes a value its CSS grammar takes (<bg-layer>#? , <final-bg-layer>); "linear-gradient(red, blue), linear-gradient()" is not one. Use "linear-gradient(red, blue)".',
  );
});

test('a real layer left out of the list is no reading of it and is never offered', () => {
  assert.equal(
    problem('red, linear-gradient(red, blue)'),
    'background takes a value its CSS grammar takes (<bg-layer>#? , <final-bg-layer>); "red, linear-gradient(red, blue)" is not one.',
  );
  assert.equal(
    problem('red,, linear-gradient(red, blue)'),
    'background takes a value its CSS grammar takes (<bg-layer>#? , <final-bg-layer>); "red,, linear-gradient(red, blue)" is not one.',
  );
  assert.equal(
    problem('url(a.png), red, blue'),
    'background takes a value its CSS grammar takes (<bg-layer>#? , <final-bg-layer>); "url(a.png), red, blue" is not one.',
  );
});

test('multi-layer gradient grammar edges follow the shared CSS grammar', () => {
  assert.equal(problem('-webkit-linear-gradient(red, blue)'), null);
  assert.equal(problem('linear-gradient(red, blue), radial-gradient(white, black)'), null);
  assert.equal(problem('linear-gradient(red, blue), red'), null);
  assert.equal(problem('linear-gradient(light-dark(red, blue), white)'), null);
  assert.match(problem('image(x.png)') ?? '', / is not one\.$/);
  assert.match(problem('cross-fade(red, blue, 50%)') ?? '', / is not one\.$/);
});

test('the do-this-instead command lines follow the reference CLI shape', () => {
  assert.equal(
    editorColorValueRepair('color', 'radial-gradient(white, black)', {slug: 'probe', on: 'card'}),
    "set probe background 'radial-gradient(white, black)' --on card",
  );
  assert.equal(
    editorColorValueRepair('color', 'gren', {slug: 'probe', on: 'card', when: 'hover', mode: 'dark'}),
    'set probe color green --on card --when hover --mode dark',
  );
  assert.equal(
    editorColorValueRepair('color', 'hsl(0, 100, 50)', {slug: 'probe', on: 'card'}),
    "set probe color 'hsl(0 100 50)' --on card",
  );
  assert.equal(editorColorValueRepair('color', 'reed', {slug: 'probe', on: 'card'}), null);
  assert.equal(editorColorValueRepair('color', 'notacolor', {slug: 'probe', on: 'card'}), null);
});
