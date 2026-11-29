// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file Gate: the Vue theme census equals the fixed oracle PartData.
 * @input the Vue census (scripts/theme-editor-census-render.mjs, cached by content
 *   digest) and scripts/theme-editor-preview/oracle-census.generated.json (fixed
 *   @astryxdesign/cli 0.7.17 partData over .reference core)
 * @output fails on any text-pair or part-record difference that the allowlist
 *   below does not name line for line, and on any allowlist line that no
 *   longer differs
 * @position theme editor census fidelity. Each allowlist entry carries its
 *   status (`intentional`, `census-environment`, `pending`) and the reason the
 *   census differs there. Vue CSS writes the property names StyleX compiles to
 *   (`padding-top`, not `padding-block-start`), so names compare one to one.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {renderVueThemeCensus} from '../theme-editor-census-render.mjs';
import {compareCensus, flattenCensusDiff, loadOracleCensus} from '../theme-editor-census-oracle.mjs';

const REASONS = {
  PRESS_RELEASE: {status: 'pending', reason: 'the fixed part composes interactionOverlayStyles, whose touch press carries the release animation (animation-* under [data-astryx-press="fading"]) and, on rows and nav items, the ::before press cell; the Vue part paints its press arms without them'},
  FOCUS_RING: {status: 'pending', reason: 'the focus ring (focusOutlineProps / an outline shorthand) sits on a different element, or is missing or extra, compared with the fixed part'},
  POPOVER_SURFACE: {status: 'pending', reason: 'the fixed popover surface is the layer root itself (entrance animation, viewport caps, focus ring, the menu/listbox parts inside it); the Vue layer root wraps a separate .astryx-popover surface, and the dropdown/more menus and the search inputs keep their own surfaces and clear buttons'},
  MOBILE_NAV_MOTION: {status: 'intentional', reason: 'docs/parity/MobileNav.md P1-M4: the drawer slide plays on the shared motion animator, so the drawer declares no CSS transition-property/duration'},
  INDICATOR_SCOPE: {status: 'pending', reason: 'the fixed indicator reads --color-tint-hover under its own control\'s hover marker (stylex.when.ancestor); the Vue hover tint keys off [data-astryx-indicator-scope], which only menu/listbox rows carry'},
  ROW_TRAVEL: {status: 'pending', reason: 'the fixed row draws its travelling surface (box-shadow under [data-astryx-travelling]) and the press cell\'s divider overlap (top/bottom on ::before); the Vue row has neither rule'},
  BOTTOM_SHEET_SWITCHER_SSR: {status: 'pending', reason: 'the fixed BottomSheetSwitcher server-renders every sheet dialog (hidden), so its text enters the census; the Vue switcher renders an empty host until a sheet opens'},
};

const ALLOWLIST = [
  {...REASONS.FOCUS_RING, lines: [
  ]},
  {...REASONS.FOCUS_RING, lines: [
  ]},
  {...REASONS.INDICATOR_SCOPE, lines: [
  ]},
  {status: 'pending', reason: "Vue writes the control width as a rule over a private CSS variable (`width: var(--astryx-checkbox-input-width, auto)`); the fixed compiled stylesheet carries no width declaration on the checkbox input root", lines: [
  ]},
  {...REASONS.FOCUS_RING, lines: [
  ]},
  {status: 'pending', reason: "Vue renders the card's content tree inside the themed root where the fixed catalog sample holds no heading/stack/text parts", lines: [
  ]},
  {status: 'pending', reason: "Vue aligns a markdown code block through an ancestor rule (`.astryx-markdown-codeblock .astryx-code-block { margin-inline }`) that the fixed stylesheet does not have on the code block", lines: [
  ]},
  {status: 'pending', reason: "the fixed item paints the mouse press as background-color --color-overlay-pressed (interactionOverlayStyles.backgroundColor) and draws no hover image; the Vue item paints its hover as a background-image and has no :active background-color", lines: [
  ]},
  {...REASONS.POPOVER_SURFACE, lines: [
  ]},
  {...REASONS.INDICATOR_SCOPE, lines: [
  ]},
  {status: 'pending', reason: "the Vue layer root of a hover card carries `scrolls-on-overflow` (`overflow-y: auto`); the fixed hover card surface declares none", lines: [
  ]},
  {status: 'pending', reason: "the fixed Link draws its hit area as a `::after` (content/inset/clip-path from the hit-inset variables); the Vue link has no such pseudo-element", lines: [
  ]},
  {status: 'pending', reason: "Vue markdown heading/paragraph rules declare `margin-inline` that the fixed compiled stylesheet does not", lines: [
  ]},
  {status: 'pending', reason: "the fixed Markdown replaces the first block's top spacing with noMarginBlockStart (isFirst, one margin-top atom); Vue keeps the spacing rule and zeroes it under `:first-child`, so the first heading still reads --spacing-6", lines: [
  ]},
  {status: 'pending', reason: "Vue markdown heading/paragraph rules declare `margin-inline` that the fixed compiled stylesheet does not", lines: [
  ]},
  {...REASONS.MOBILE_NAV_MOTION, lines: [
    "mobile-nav-drawer own-missing transition-duration",
    "mobile-nav-drawer own-missing transition-property",
  ]},
  {...REASONS.POPOVER_SURFACE, lines: [
  ]},
  {status: 'pending', reason: "the fixed stepper composes numberStepperButtonDisabled (--color-icon-disabled) only on a disabled render, which the catalog never draws; Vue writes it as an always-present `:is(:disabled,[aria-disabled=true])` rule", lines: [
  ]},
  {...REASONS.FOCUS_RING, lines: [
  ]},
  {...REASONS.POPOVER_SURFACE, lines: [
  ]},
  {...REASONS.BOTTOM_SHEET_SWITCHER_SSR, lines: [
  ]},
  {...REASONS.POPOVER_SURFACE, lines: [
  ]},
  {...REASONS.INDICATOR_SCOPE, lines: [
  ]},
  {status: 'pending', reason: "Vue radio list rows keep their own hover/press paint and block padding where the fixed row composes them differently", lines: [
  ]},
  {status: 'census-environment', reason: "the fixed compiled stylesheet DOES carry the viewport's max-width (source `maxInlineSize: '100%'` compiles to the specificity-hacked `.x193iq5w:not(#\\#)...{max-width:100%}`; `max-inline-size` appears 0 times in dist/astryx.css) and the Vue rule matches it byte-for-byte; the oracle's own census extraction reads the sibling max-height hack class but never the max-width one for this part (it reads max-width fine for 37 other parts), an oracle-side extraction asymmetry the Vue port cannot and should not reproduce", lines: [
    "scrollable-area own-extra max-width",
  ]},
  {status: 'pending', reason: "Vue renders the card's content tree inside the themed root where the fixed catalog sample holds no heading/stack/text parts", lines: [
  ]},
  {status: 'pending', reason: "a Vue checkbox/radio card sample draws its stack under the card's invisible input; the fixed census records no input over that stack", lines: [
  ]},
  {status: 'pending', reason: "the fixed tooltip's block-end margin carries the layer viewport gutter (--spacing-4 calc) beside its clearance variable; the Vue tooltip margin-bottom reads only the clearance variable", lines: [
  ]},
  {status: 'pending', reason: "the fixed top nav holds two top-nav items side by side under one element; the Vue markup separates them", lines: [
  ]},
  {...REASONS.FOCUS_RING, lines: [
  ]},
  {status: 'pending', reason: "Vue declares a disabled top nav item paint (`:is(:disabled,[aria-disabled=true])` color/pointer-events) that the fixed compiled item does not carry", lines: [
  ]},
  {...REASONS.FOCUS_RING, lines: [
  ]},
  {...REASONS.FOCUS_RING, lines: [
  ]},

];

const STATUSES = new Set(['intentional', 'census-environment', 'pending']);

test('every allowlist entry names a status and a reason', () => {
  for (const entry of ALLOWLIST) {
    assert.ok(STATUSES.has(entry.status), `unknown status ${entry.status}`);
    assert.ok(typeof entry.reason === 'string' && entry.reason.length > 20, 'a reason sentence');
  }
  const lines = ALLOWLIST.flatMap(entry => entry.lines);
  assert.equal(new Set(lines).size, lines.length, 'each allowlist line appears once');
});

test('the Vue theme census matches the fixed oracle PartData except the documented allowlist', async () => {
  const {census, provenance} = await renderVueThemeCensus({cache: true});
  assert.equal(provenance.failures?.length ?? 0, 0, 'every catalog item renders');
  assert.equal(provenance.layerFailures?.length ?? 0, 0, 'every open layer draws');
  const oracle = loadOracleCensus();
  const report = compareCensus(oracle, census);
  assert.equal(report.counts.missingParts, 0, 'every oracle part is in the Vue census');
  assert.equal(report.counts.extraParts, 0, 'the Vue census names no part the oracle lacks');
  const lines = flattenCensusDiff(report);
  const allowed = new Set(ALLOWLIST.flatMap(entry => entry.lines));
  const unexplained = lines.filter(line => !allowed.has(line));
  const stale = [...allowed].filter(line => !lines.includes(line)).sort();
  assert.deepEqual(unexplained, [], 'census differences the allowlist does not name');
  assert.deepEqual(stale, [], 'allowlist lines that no longer differ (remove them)');
});
