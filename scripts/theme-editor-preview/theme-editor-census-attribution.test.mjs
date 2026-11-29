// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file Regression coverage for census pair-attribution fidelity against the
 * fixed oracle extraction. Each test is the minimal shape of a divergence the
 * oracle-vs-Vue census comparison surfaced, with the extraction semantics the
 * fixed editor's own walkMarkup implies.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {conditionFromCompound, extractVueCensus} from '../theme-editor-contrast-census.mjs';

const tokens = ['--color-text-primary', '--color-text-secondary', '--color-text-disabled', '--color-info-muted', '--color-on-info-muted', '--color-background-card', '--color-background-surface'];

function pairOf(census, text) {
  return census.pairs.find(pair => pair.text === text);
}

test('a `:not(:where(...))` color fallback never overrides an explicit data-color rule', () => {
  // The Text component's fallback chain: an element carrying any listed
  // data-color is outside the fallback, so `secondary` keeps its own paint
  // instead of reading the fallback's primary.
  const css = '.astryx-card{background-color:var(--color-background-card)}' +
    ".astryx-text[data-color='primary']{color:var(--color-text-primary)}" +
    ".astryx-text[data-color='secondary']{color:var(--color-text-secondary)}" +
    ".astryx-text:not(\n      :where(\n        [data-color='primary'],\n        [data-color='secondary'],\n        [data-color='disabled']\n      )\n    ){color:var(--color-text-primary)}";
  const html = '<div class="astryx-card"><span class="astryx-text astryx-text--display-inline" data-type="supporting" data-color="secondary">Supporting</span></div>';
  const census = extractVueCensus({html, css, targetNames: ['card', 'text'], tokenNames: tokens});
  assert.deepEqual(pairOf(census, 'text')?.fg.tokens, ['--color-text-secondary']);
});

test('the fallback still paints text whose data-color is not in the exclusion list', () => {
  const css = '.astryx-card{background-color:var(--color-background-card)}' +
    ".astryx-text[data-color='primary']{color:var(--color-text-primary)}" +
    ".astryx-text[data-color='secondary']{color:var(--color-text-secondary)}" +
    ".astryx-text:not(:where([data-color='primary'],[data-color='secondary'])){color:var(--color-text-primary)}";
  const html = '<div class="astryx-card"><span class="astryx-text" data-color="custom">Custom</span></div>';
  const census = extractVueCensus({html, css, targetNames: ['card', 'text'], tokenNames: tokens});
  assert.deepEqual(pairOf(census, 'text')?.fg.tokens, ['--color-text-primary']);
});

test('a later `color: inherit` in stylesheet order defeats an earlier token paint', () => {
  // The banner's status foreground: the title rule carries a token color, but
  // the later status-foreground rule wins the cascade with `inherit`, so the
  // title reads the banner's own status color exactly as the oracle reports.
  const css = ".astryx-banner[data-status='info']{background-color:var(--color-info-muted);color:var(--color-on-info-muted)}" +
    '.astryx-banner-title{color:var(--color-text-primary)}' +
    '.astryx-banner-status-foreground{color:inherit}';
  const html = '<div class="astryx-banner" data-status="info"><div class="astryx-banner-title astryx-banner-status-foreground">Weekly sync moved</div></div>';
  const census = extractVueCensus({html, css, targetNames: ['banner', 'banner-title'], tokenNames: tokens});
  const pair = pairOf(census, 'banner-title');
  assert.equal(pair?.fg.target, 'banner');
  assert.deepEqual(pair?.fg.tokens, ['--color-on-info-muted']);
  assert.deepEqual(pair?.bg.tokens, ['--color-info-muted']);
});

test('cascade order is stylesheet order, never the order classes sit on the element', () => {
  // The same banner shape with the classes reversed on the node: the result
  // must not change, because the cascade does not read class attribute order.
  const css = ".astryx-banner[data-status='info']{background-color:var(--color-info-muted);color:var(--color-on-info-muted)}" +
    '.astryx-banner-title{color:var(--color-text-primary)}' +
    '.astryx-banner-status-foreground{color:inherit}';
  const html = '<div class="astryx-banner" data-status="info"><div class="astryx-banner-status-foreground astryx-banner-title">Weekly sync moved</div></div>';
  const census = extractVueCensus({html, css, targetNames: ['banner', 'banner-title'], tokenNames: tokens});
  assert.deepEqual(pairOf(census, 'banner-title')?.fg.tokens, ['--color-on-info-muted']);
});

test('a bare attribute reads as the empty string, so `<input value>` invents no text', () => {
  // Vue SSR emits a bare `value` attribute for an empty input value. HTML
  // parses it as the empty string: no "value" text pair may appear.
  const css = '.astryx-text-input{color:var(--color-text-primary);background-color:var(--color-background-surface)}';
  const html = '<div class="astryx-text-input"><input type="text" class="astryx-text-input" value placeholder="Select a date"></div>';
  const census = extractVueCensus({html, css, targetNames: ['text-input'], tokenNames: tokens});
  assert.equal(census.pairs.some(pair => pair.sample === 'value'), false, 'no phantom "value" pair');
  assert.equal(census.pairs.some(pair => pair.sample === 'Select a date'), true, 'the placeholder is still read');
});

test('a state pseudo inside `:is()` keeps the rule out of resting paint', () => {
  // `.base:is(:disabled, [aria-disabled='true'])` is a disabled-state rule:
  // at rest it never paints, so an enabled item keeps its base color rather
  // than reading the disabled token.
  const css = '.astryx-top-nav-item{background-color:var(--color-background-surface)}' +
    '.astryx-top-nav-item__base{color:var(--color-text-secondary)}' +
    ".astryx-top-nav-item__base:is(:disabled, [aria-disabled='true']){color:var(--color-text-disabled)}";
  const html = '<div class="astryx-top-nav-item"><a class="astryx-top-nav-item__base">Reports</a></div>';
  const census = extractVueCensus({html, css, targetNames: ['top-nav-item'], tokenNames: tokens});
  assert.deepEqual(pairOf(census, 'top-nav-item')?.fg.tokens, ['--color-text-secondary']);
});

test('conditionFromCompound spells state fragments as the fixed census does, verbatim', () => {
  // The fixed extraction keeps the selector's condition text whole: an
  // `:is()` disjunction is one condition piece, not the pseudos inside it.
  assert.equal(
    conditionFromCompound(".astryx-nav__base:is(:disabled, [aria-disabled='true'])"),
    ":is(:disabled, [aria-disabled='true'])",
    'the disjunction is one verbatim condition piece, as the oracle spells it',
  );
  assert.equal(
    conditionFromCompound(".astryx-text:not(:where([data-color='primary'],[data-color='secondary']))"),
    'always',
    'negated attribute alternatives are never positive conditions',
  );
  assert.equal(
    conditionFromCompound('.astryx-field:hover:not(:focus-within)'),
    ':hover :not(:focus-within)',
    'a negated state is a condition piece of its own, as the oracle records it',
  );
});

test('an enabled guard `:where(:not(:disabled))` keeps hover and press rules on the part', async () => {
  // A negation's argument is read in the opposite mode: `:disabled` inside it
  // is indeterminate, so the guard excludes nothing it cannot prove.
  const css = ".astryx-button:where(:not(:disabled, [aria-disabled='true'])):hover{background-image:linear-gradient(var(--color-overlay-hover),var(--color-overlay-hover))}";
  const html = '<button class="astryx-button">Go</button>';
  const census = extractVueCensus({html, css, targetNames: ['button'], tokenNames: ['--color-overlay-hover']});
  assert.deepEqual(census.map.button.own['background-image'].tokens, {'--color-overlay-hover': [':hover']});
  assert.equal(conditionFromCompound(".astryx-a:where(\n :not(:disabled, [aria-disabled='true'])\n ):active"), ':active');
});

test('a runtime press attribute is a state of the rule, never structure the element lacks', () => {
  const css = ".astryx-token[data-astryx-press='fading']{animation-duration:var(--duration-exit);background-color:var(--color-overlay-pressed)}";
  const html = '<span class="astryx-token" data-variant="default">Tag</span>';
  const census = extractVueCensus({html, css, targetNames: ['token'], tokenNames: ['--duration-exit', '--color-overlay-pressed']});
  // The fixed walkMarkup keys every reading by the rendered instance's
  // declared attribute combination, so the press state sits beside the
  // variant the catalog drew it on.
  assert.deepEqual(census.map.token.own['animation-duration'].tokens, {'--duration-exit': ['variant=default [data-astryx-press="fading"]']});
  assert.equal(census.pairs.length, 0, 'a press paint is no resting background');
});

test('a rule is indexed under the element\'s own class, never one inside `:not()`', () => {
  const css = '.astryx-dialog:not(.astryx-dialog__inline){font-family:var(--font-family-body)}';
  const html = '<div class="astryx-dialog">x</div>';
  const census = extractVueCensus({html, css, targetNames: ['dialog'], tokenNames: ['--font-family-body']});
  assert.deepEqual(census.map.dialog.own['font-family'].tokens, {'--font-family-body': ['always']});
});

test('only the cascade winner per property and state is the part\'s own declaration', async () => {
  // StyleX keeps one atomic class per property; a Vue base rule an override
  // always beats (here a more specific icon-only padding) is no declaration.
  const {cascadeWinners} = await import('../theme-editor-contrast-census.mjs');
  const css = '.astryx-button{padding-block:var(--spacing-2)}.astryx-button.astryx-button--icon-only{padding-block:0}' +
    '.astryx-button:hover{padding-block:var(--spacing-3)}@media (hover:hover){.astryx-button{padding-block:var(--spacing-4)}}';
  const html = '<button class="astryx-button astryx-button--icon-only">x</button>';
  const census = extractVueCensus({html, css, targetNames: ['button'], tokenNames: ['--spacing-2', '--spacing-3', '--spacing-4']});
  assert.deepEqual(Object.keys(census.map.button.own['padding-block'].tokens).sort(), ['--spacing-3']);
  assert.equal(typeof cascadeWinners, 'function');
});

test('a relational `:has()` condition is a state, distinct from the resting value', () => {
  assert.equal(conditionFromCompound('.astryx-side-nav-heading__root:has(.astryx-nav-icon)'), ':has(.astryx-nav-icon)');
  const css = '.astryx-side-nav-heading{padding-inline-start:var(--spacing-2)}.astryx-side-nav-heading:has(.astryx-nav-icon){padding-inline-start:0}';
  const census = extractVueCensus({html: '<div class="astryx-side-nav-heading">Main</div>', css, targetNames: ['side-nav-heading'], tokenNames: ['--spacing-2']});
  assert.deepEqual(census.map['side-nav-heading'].own['padding-inline-start'].tokens, {'--spacing-2': ['always']});
});

test('a repeated class token is one class, and declared names match attributes as spelled', () => {
  const css = '.astryx-side-nav-item{color:var(--color-text-primary)}';
  const html = '<nav class="astryx-side-nav"><a class="astryx-side-nav-item astryx-side-nav-item" data-chevron-position="end" data-size="md">One</a></nav>';
  const census = extractVueCensus({
    html, css, targetNames: ['side-nav', 'side-nav-item'], tokenNames: ['--color-text-primary'],
    targetRows: [{key: 'side-nav', props: [], states: []}, {key: 'side-nav-item', props: ['size', 'chevronPosition'], states: []}],
  });
  assert.equal(census.map['side-nav'].repeats, undefined, 'one item is not two side by side');
  assert.deepEqual(census.map['side-nav-item'].attrs, {size: ['md']}, 'camelCase declarations never match a kebab attribute (fixed walkMarkup)');
  assert.deepEqual(census.map['side-nav'].attrs, {}, 'a target that declares nothing records no attribute');
});

test('an input value of spaces is no text', () => {
  const css = '.astryx-tokenizer{color:var(--color-text-secondary);background-color:var(--color-background-surface)}';
  const html = '<div class="astryx-tokenizer"><input type="text" value=" "></div>';
  const census = extractVueCensus({html, css, targetNames: ['tokenizer'], tokenNames: tokens});
  assert.equal(census.pairs.length, 0);
});

test('the census stylesheet drops exactly the rules Core injects at run time', async () => {
  const {withoutRuntimeInjectedStyles, readHighlightTokenTypes, serverMarkupWaitsForMount} = await import('../theme-editor-census-render.mjs');
  const types = await readHighlightTokenTypes();
  assert.equal(types.includes('keyword') && types.includes('variable'), true);
  const css = '@layer astryx-base {\n  /* span colors; braces { } in a comment */\n  .astryx-token-keyword { color: var(--color-syntax-keyword); }\n  :root { --color-syntax-keyword: var(--color-text-accent); }\n  .astryx-token-keyword-x { color: red; }\n  .astryx-code-block { color: var(--color-syntax-variable); }\n}\n';
  const out = withoutRuntimeInjectedStyles(css, types);
  assert.equal(out.includes('.astryx-token-keyword {'), false);
  assert.equal(out.includes('--color-syntax-keyword: var(--color-text-accent)'), false);
  assert.equal(out.includes('.astryx-token-keyword-x'), true);
  assert.equal(out.includes('.astryx-code-block {'), true);
  assert.equal(serverMarkupWaitsForMount('<div inert><table></table></div>'), true);
  assert.equal(serverMarkupWaitsForMount('<div inert=""></div>'), true);
  assert.equal(serverMarkupWaitsForMount('<!-- page inert --><div class="inert"></div>'), false);
});
