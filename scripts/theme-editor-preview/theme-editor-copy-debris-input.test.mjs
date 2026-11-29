// Copy-debris input normalization is a set-path behavior only. Authored
// compile-path values opt out, preserving the compile-vs-set distinction.
import assert from 'node:assert/strict';
import test from 'node:test';
import {normalizeEditorCssValue, editorValueProblem} from '../theme-editor-value-validation.mjs';

test('copy debris normalization follows the fixed input reader', () => {
  const cases = new Map([
    ['4px,', '4px'],
    ['=4px', '4px'],
    [': 4px', '4px'],
    ['4px; margin: 2px', '4px'],
    ['light: red; dark: blue', 'light: red; dark: blue'],
    ['"Inter', 'Inter'],
    ['rgb(1 2 3))', 'rgb(1 2 3)'],
  ]);
  for (const [input, expected] of cases) {
    assert.equal(normalizeEditorCssValue(input), expected, input);
  }
  // A plain trailing semicolon is declaration debris the validator still
  // refuses; only a second pasted declaration is cut.
  assert.equal(normalizeEditorCssValue('4px;'), '4px;');
});

test('set-path validation reads cleaned trailing commas while compile values stay authored', () => {
  assert.equal(editorValueProblem('property', 'padding', '4px,'), null);
  assert.equal(editorValueProblem('property', 'width', '=10px,'), null);
  assert.equal(editorValueProblem('property', 'padding', '4px; margin: 2px'), null);

  assert.equal(
    editorValueProblem('property', 'padding', '4px,', {normalizeInput: false}),
    'padding takes a value its CSS grammar takes (<\'padding-top\'>{1,4}); "4px," is not one. Use "4px".',
  );
  assert.match(
    editorValueProblem('property', 'padding', '4px;', {normalizeInput: false}),
    /^padding takes a value its CSS grammar takes \(<\'padding-top\'>\{1,4\}\); "4px;" is not one\./,
  );
});
