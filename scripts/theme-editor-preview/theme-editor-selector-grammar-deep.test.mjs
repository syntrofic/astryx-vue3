// Additional css-tree selector-list verdicts around forgiving lists,
// nth of-clauses and selector-list commas. Reasons are css-tree 3.2.1's
// exact parse reasons for `.p${key}` in selectorList context.
import assert from 'node:assert/strict';
import test from 'node:test';
import {editorSelectorParseProblem} from '../theme-editor-source-diagnostics.mjs';

test('selector-list commas in :not(), :is(), :has() and of-clauses match css-tree exactly', () => {
  const oracle = new Map([
    [':not(.x, .y,)', 'Selector is expected'],
    [':is(.x,, .y)', 'Selector is expected'],
    [':where(.x,)', 'Selector is expected'],
    [':has(> .x, + .y)', null],
    [':nth-child(2n+1 of li, ul)', null],
    [':nth-child(2n+1 of li,)', 'Selector is expected'],
    [':nth-child(2n+1 of li,, ul)', 'Selector is expected'],
    [':nth-child(even of .a, .b)', null],
    [':nth-last-of-type(2n+1 OF li)', null],
  ]);
  for (const [key, expected] of oracle) {
    assert.equal(editorSelectorParseProblem(key), expected, key);
  }
});

test('single-selector pseudo argument bounds match css-tree exactly', () => {
  const oracle = new Map([
    ['::slotted(*)', null],
    ['::slotted(.x .y)', null],
    ['::slotted(.x, .y)', '")" is expected'],
    [':host(.x)', null],
    [':host-context(div)', null],
    [':host(.x, .y)', '")" is expected'],
    [':lang(en, fr,)', null],
  ]);
  for (const [key, expected] of oracle) {
    assert.equal(editorSelectorParseProblem(key), expected, key);
  }
});

test('selector-list edges after the part prefix match css-tree exactly', () => {
  const oracle = new Map([
    [',.x', null],
    ['.x,', null],
    ['>.x', null],
    ['x || y', 'Identifier or asterisk is expected'],
    ['x||y', 'Identifier or asterisk is expected'],
    [':is(.x):hover', null],
    [':not(::before)', null],
  ]);
  for (const [key, expected] of oracle) {
    assert.equal(editorSelectorParseProblem(key), expected, key);
  }
});
