#!/usr/bin/env node
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Generator: property census / no-effect matrix, probed through the pinned
// Astryx 0.7.17 editor. For every one of the 292 theming targets it sets
// each property the part's census records (own properties, properties drawn
// inside it, its line), plus a fixed list of common properties every part is
// asked about (fills, edges, corners and their longhands, outline and its
// longhands, spacing, size, type, motion), with one valid value per
// property, at rest (no state, condition or mode). It records the verdict
// and first line (checkSetting), and for an accepted row the compileTheme
// write shape (built on no theme): the parts written (fan-out) and a digest.
//
// Usage: node scripts/theme-editor-oracle-property-census.mjs
// Output: scripts/theme-editor-preview/oracle-property-census.generated.json
import fs from 'node:fs';
import path from 'node:path';
import {loadOracle, normalizeShape, oracleCheck, oracleCommit, oracleVersion, repositoryRoot, shapeDigest} from './theme-editor-oracle-harness.mjs';

const out = path.join(repositoryRoot, 'scripts/theme-editor-preview/oracle-property-census.generated.json');
const oracle = await loadOracle({base: 'none'});
const {ctx, settings: S} = oracle;
const data = {name: 'probe', mode: 'both', settings: []};

const commonProperties = [
  'color', 'background-color', 'background', 'background-image', 'border-color', 'border-width', 'border-style',
  'border', 'border-radius', 'border-top-left-radius', 'border-start-start-radius', 'padding', 'padding-inline',
  'padding-block', 'margin', 'gap', 'width', 'height', 'min-height', 'opacity', 'box-shadow', 'outline',
  'outline-style', 'outline-color', 'outline-width', 'outline-offset', 'font-size', 'font-weight', 'font-family',
  'line-height', 'letter-spacing', 'text-transform', 'text-decoration', 'cursor', 'transform',
  'transition-duration', 'z-index', 'display', 'backdrop-filter', 'fill', 'stroke',
];

const exact = {
  color: 'rgb(1 2 3)', background: 'rgb(1 2 3)', 'background-image': 'linear-gradient(rgb(1 2 3), rgb(4 5 6))',
  'background-size': 'cover', 'background-position': 'center', 'background-repeat': 'no-repeat',
  'background-clip': 'padding-box', 'background-origin': 'border-box', border: '2px solid rgb(1 2 3)',
  outline: '2px solid rgb(1 2 3)', 'outline-offset': '2px', 'box-shadow': '0 1px 2px rgb(1 2 3)',
  'text-shadow': '0 1px 2px rgb(1 2 3)', opacity: '0.5', 'font-size': '15px', 'font-weight': '600',
  'font-family': 'Georgia, serif', 'font-style': 'italic', 'font-variant-numeric': 'tabular-nums',
  'line-height': '1.5', 'letter-spacing': '0.05em', 'word-spacing': '0.05em', 'text-indent': '3px',
  'text-transform': 'uppercase', 'text-decoration': 'underline', 'text-align': 'center', 'text-align-last': 'center',
  'text-overflow': 'ellipsis', 'white-space': 'nowrap', 'word-break': 'break-all', 'overflow-wrap': 'anywhere',
  hyphens: 'auto', 'vertical-align': 'middle', cursor: 'pointer', transform: 'scale(1.1)', translate: '1px 2px',
  'transform-origin': 'center', 'z-index': '2', display: 'block', position: 'relative', visibility: 'hidden',
  overflow: 'hidden', 'overflow-x': 'hidden', 'overflow-y': 'hidden', 'overscroll-behavior': 'contain',
  'overscroll-behavior-x': 'contain', 'pointer-events': 'none', 'user-select': 'none', '-webkit-user-select': 'none',
  'backdrop-filter': 'blur(4px)', '-webkit-backdrop-filter': 'blur(4px)', filter: 'blur(4px)',
  'aspect-ratio': '16 / 9', 'box-sizing': 'content-box', flex: '1', 'flex-basis': '10px', 'flex-direction': 'column',
  'flex-grow': '1', 'flex-shrink': '0', 'flex-wrap': 'wrap', 'align-items': 'center', 'align-self': 'center',
  'justify-content': 'center', 'justify-items': 'center', 'place-items': 'center', order: '1',
  'grid-template-columns': '1fr 1fr', 'grid-auto-columns': '1fr', 'grid-auto-flow': 'row', 'grid-column': '1',
  'transition-duration': '200ms', 'transition-delay': '50ms', 'transition-timing-function': 'ease-in',
  'transition-property': 'opacity', transition: 'opacity 200ms', 'transition-behavior': 'allow-discrete',
  'animation-duration': '200ms', 'animation-delay': '50ms', 'animation-timing-function': 'ease-in',
  'animation-iteration-count': '2', 'animation-direction': 'reverse', 'animation-fill-mode': 'both',
  'animation-name': 'none', 'list-style-type': 'square', resize: 'none', 'table-layout': 'fixed',
  'border-collapse': 'separate', 'border-spacing': '2px', 'scroll-behavior': 'smooth', 'scrollbar-width': 'thin',
  'scrollbar-color': 'rgb(1 2 3) rgb(4 5 6)', 'touch-action': 'none', 'will-change': 'opacity', isolation: 'isolate',
  'content-visibility': 'auto', 'container-type': 'inline-size', 'forced-color-adjust': 'none', 'mask-image': 'none',
  'clip-path': 'none', clip: 'auto', content: 'none', 'counter-reset': 'none', 'counter-increment': 'none',
  appearance: 'none', 'text-box-trim': 'none', 'text-box-edge': 'auto', '-webkit-box-orient': 'vertical',
  '-webkit-overflow-scrolling': 'touch', '-webkit-touch-callout': 'none', 'anchor-name': 'none',
  'position-anchor': 'auto', 'overflow-clip-margin': '2px', 'font': '600 15px Georgia, serif', stroke: 'rgb(1 2 3)',
  fill: 'rgb(1 2 3)', 'scroll-padding-inline': '2px',
};

/** One valid value for a property, by its name where no exact one is listed. */
function valueFor(property) {
  if (Object.hasOwn(exact, property)) return exact[property];
  if (/-color$/.test(property)) return 'rgb(1 2 3)';
  if (/radius$/.test(property)) return '5px';
  if (/^(?:border|outline)(?:-[a-z]+)*-width$/.test(property)) return '3px';
  if (/^(?:border|outline)(?:-[a-z]+)*-style$/.test(property)) return 'dashed';
  if (/^(?:padding|margin|inset|gap|row-gap|column-gap|top|right|bottom|left)(?:-|$)/.test(property)) return '7px';
  if (/^(?:min-|max-)?(?:width|height)$/.test(property)) return '40px';
  return null;
}

const partIndex = [];
const partId = part => {
  if (!partIndex.includes(part)) partIndex.push(part);
  return partIndex.indexOf(part);
};
const codes = [];
const messageIndex = new Map();
const skipped = new Set();

const records = [];
const started = Date.now();
for (const on of [...ctx.project.target.keys()].sort()) {
  const census = ctx.C.MAP[on] ?? {};
  const properties = [...new Set([
    ...Object.keys(census.own ?? {}),
    ...Object.values(census.inside ?? {}).flat(),
    ...(census.line ?? []),
    ...commonProperties,
  ])].sort();
  const cases = {};
  for (const thing of properties) {
    const value = valueFor(thing);
    if (value == null) {
      skipped.add(thing);
      continue;
    }
    const result = oracleCheck(oracle, {thing, value, on}, data);
    if (!result.accepted) {
      const line = result.message.split(on).join('§');
      if (result.message.includes('§')) throw new Error(`refusal line holds the part marker: ${result.message}`);
      if (!messageIndex.has(line)) messageIndex.set(line, messageIndex.size);
      if (!codes.includes(result.code)) codes.push(result.code);
      cases[thing] = {a: 0, m: messageIndex.get(line), c: codes.indexOf(result.code)};
      continue;
    }
    const theme = S.compileTheme(ctx, {...data, settings: [result.setting]}, oracle.base);
    cases[thing] = {a: 1, h: shapeDigest(theme.components), t: Object.keys(normalizeShape(theme.components)).map(partId)};
  }
  records.push({on, sources: {
    own: Object.keys(census.own ?? {}).length, inside: [...new Set(Object.values(census.inside ?? {}).flat())].length, line: (census.line ?? []).length,
  }, cases});
}

const all = records.reduce((total, record) => total + Object.keys(record.cases).length, 0);
const accepted = records.reduce((total, record) => total + Object.values(record.cases).filter(entry => entry.a).length, 0);
const artifact = {
  meta: {
    schema: 'oracle-property-census-v1',
    oracle: oracleVersion,
    commit: oracleCommit,
    generator: 'scripts/theme-editor-oracle-property-census.mjs',
    base: 'none (Core defaults), as the Vue harness compiles',
    parts: records.length,
    cases: all,
    accepted,
    refused: all - accepted,
    skippedProperties: [...skipped].sort(),
    codes,
    semantics: {
      cases: 'record.cases maps each property to {a: 0, m an index into messages ("§" for the part), c an index into meta.codes} or {a: 1, h shapeDigest of the compileTheme components, t the parts written, as indexes into parts}. The value set is valueFor() in the generator.',
      properties: 'Census own + inside + line properties of the part, and meta.commonProperties for every part; skippedProperties have no valid sample value in the generator and are not probed.',
    },
    commonProperties,
    values: Object.fromEntries([...new Set(records.flatMap(record => Object.keys(record.cases)))].sort().map(property => [property, valueFor(property)])),
  },
  parts: partIndex,
  messages: [...messageIndex.keys()],
  records,
};
fs.writeFileSync(out, `${JSON.stringify(artifact)}\n`);
console.log(`wrote ${path.relative(repositoryRoot, out)}: ${all} cases over ${records.length} parts (${accepted} accepted) in ${Date.now() - started}ms; skipped ${[...skipped].join(', ') || 'none'}`);
