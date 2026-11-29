// Focused oracle tests for the css-tree-backed full CSS property grammar.
// The fixed Astryx 0.7.17 CLI strings quoted here were probed through
// `experimental theme editor set` on a temporary theme; helper suggestions
// are the editor helper's `Use "…"` form of the CLI's do-this-instead fix.
import assert from 'node:assert/strict';
import test from 'node:test';
import {editorPropertyRule, editorValueProblem} from '../theme-editor-value-validation.mjs';

const accepts = (property, value) => editorPropertyRule(property)?.[1](value) === true;

test('properties outside the bounded handwritten table use the full CSS grammar', () => {
  for (const [property, value] of [
    ['display', 'grid'],
    ['position', 'sticky'],
    ['transform', 'translateX(2px) rotate(3deg)'],
    ['z-index', '10'],
    ['animation', 'fade 1s ease-in both'],
    ['filter', 'blur(2px) opacity(50%)'],
  ]) {
    assert.equal(accepts(property, value), true, `${property}: ${value}`);
    assert.equal(editorValueProblem('property', property, value), null);
  }

  assert.equal(
    editorValueProblem('property', 'display', 'banana'),
    'display takes a value its CSS grammar takes ([ <display-outside> || <display-inside> ] | <display-listitem> | <display-internal> | <display-box> | <display-legacy> | …); "banana" is not one.',
  );
  assert.equal(
    editorValueProblem('property', 'transform', 'banana'),
    'transform takes a value its CSS grammar takes (none | <transform-list>); "banana" is not one.',
  );
  assert.equal(
    editorValueProblem('property', 'z-index', '1.5'),
    'z-index takes a value its CSS grammar takes (auto | <integer>); "1.5" is not one.',
  );
});

test('background shorthand reads multi-layer gradients and refuses malformed layers', () => {
  for (const value of [
    'linear-gradient(red, blue), radial-gradient(circle at top, #fff, #000), url(x.png)',
    'conic-gradient(from 45deg, red 0%, blue 100%), linear-gradient(red, blue)',
    'url(x.png), linear-gradient(red, blue)',
  ]) {
    assert.equal(accepts('background', value), true, value);
    assert.equal(editorValueProblem('property', 'background', value), null);
  }
  for (const value of ['linear-gradient(red blue)', 'linear-gradient()', 'linear-gradient(red,, blue)']) {
    assert.equal(
      editorValueProblem('property', 'background', value),
      `background takes a value its CSS grammar takes (<bg-layer>#? , <final-bg-layer>); "${value}" is not one.`,
    );
  }
});

test('current-spec range refusals follow the oracle wording', () => {
  for (const [property, value] of [
    ['line-height', '-1'],
    ['box-shadow', '0 1px -2px red'],
    ['transition-duration', '-2ms'],
  ]) {
    assert.equal(
      editorValueProblem('property', property, value),
      `${property} takes a value of 0 or more; "${value}" is not one.`,
    );
  }
  // width's grammar itself already carries the range, so this stays the
  // grammar refusal rather than the separate below-range verdict.
  assert.equal(
    editorValueProblem('property', 'width', '-4px'),
    'width takes a value its CSS grammar takes (auto | <length-percentage [0,∞]> | min-content | max-content | fit-content | fit-content( <length-percentage [0,∞]> ) | …); "-4px" is not one.',
  );
});

test('css math is typed before the property grammar reads it', () => {
  for (const [property, value, expected] of [
    ['width', 'calc(1px + 2px)', true],
    ['width', 'calc(1px + 2)', false],
    ['width', 'pow(2, 3)', false],
    ['z-index', 'pow(2, 3)', true],
    ['width', 'calc(pow(2, 3) * 1px)', true],
    ['width', 'min(1px, 2px)', true],
    ['width', 'calc(var(--x) + 1px)', true],
  ]) {
    assert.equal(accepts(property, value), expected, `${property}: ${value}`);
  }
});

test('numeric range checks read the written value, not each var() stand-in', () => {
  // Upstream keeps matchValue and belowRange separate. A negative literal
  // inside calc() therefore does not make a var()-containing value fail the
  // grammar/range pass when the written var() prevents belowRange from
  // reading it. The unresolved-var and fallback-expanded checks remain
  // separate compile layers.
  for (const [property, value] of [
    ['transition-duration', 'calc(var(--x, 1ms) * -1)'],
    ['transition-duration', 'min(var(--x, 1ms), -1ms)'],
    ['transition-duration', 'var(--x, -1ms)'],
    ['line-height', 'calc(var(--x, 1) * -1)'],
    ['padding-top', 'calc(var(--x, 1px) * -1)'],
  ]) {
    assert.equal(accepts(property, value), true, `${property}: ${value}`);
    assert.equal(editorValueProblem('property', property, value), null);
  }
  assert.equal(
    editorValueProblem('property', 'padding-top', 'var(--x, -1px)'),
    'padding-top takes a value its CSS grammar takes in each var() fallback too (<length-percentage [0,∞]>); "var(--x, -1px)" is not one.',
  );
  assert.equal(
    editorValueProblem('property', 'transition-duration', 'calc(-2ms)'),
    'transition-duration takes a value of 0 or more; "calc(-2ms)" is not one.',
  );
});

test('repairable grammar input carries the oracle repair as its suggestion', () => {
  assert.equal(
    editorValueProblem('property', 'aspect-ratio', '16,9'),
    'aspect-ratio takes a value its CSS grammar takes (auto || <ratio>); "16,9" is not one. Use "16 / 9".',
  );
  assert.equal(
    editorValueProblem('property', 'grid-row', '2,4'),
    'grid-row takes a value its CSS grammar takes (<grid-line> [ / <grid-line> ]?); "2,4" is not one. Use "2 / 4".',
  );
  assert.equal(
    editorValueProblem('property', 'aspect-ratio', '1,5'),
    'aspect-ratio takes a value its CSS grammar takes (auto || <ratio>); "1,5" is not one. Use "1.5".',
  );
  assert.match(editorValueProblem('property', 'width', '4'), /Use "4px"\.$/);
  assert.match(editorValueProblem('property', 'transition-duration', '200 ms'), /Use "200ms"\.$/);
  assert.match(editorValueProblem('property', 'padding-top', '4px 6px'), /Use "4px"\.$/);
});
