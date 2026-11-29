// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file rtl-audit-d6.test.mjs
 * @output Regression cases for the D6 contextual directional-decoration scan:
 *   svg-decoration collection in `collectDirectionalDecorations` and the
 *   evidence-based pair classification in `classifyDirectionalDecorationPair` /
 *   `evaluateDirectionalDecorations` (vitest:
 *   `node_modules/.bin/vitest run scripts/parity/rtl/rtl-audit-d6.test.mjs`).
 * @position The scan is the audit's only guard for mirrored row/separator
 *   artwork. Mis-collection either false-flags non-directional row icons or
 *   misses the mirror mechanism (`scaleX(-1)` under `[dir=rtl]`, however its
 *   class is named), so both directions of the contract are pinned here.
 */

import {describe, expect, it} from 'vitest';
import {JSDOM} from 'jsdom';

import {
  classifyDirectionalDecorationPair,
  collectDirectionalDecorations,
  evaluateDirectionalDecorations,
} from './rtl-audit-coverage.mjs';

// The collector is written for page.evaluate serialization, so run it exactly
// that way: serialized into a fresh function, never through a closure.
function collect(html) {
  const dom = new JSDOM(html);
  const fn = new Function(
    'document',
    `return (${collectDirectionalDecorations.toString()})({root: document, requireVisible: false})`,
  );
  return fn(dom.window.document);
}

function svgPair(ltr, rtl) {
  return classifyDirectionalDecorationPair(
    {kind: 'svg', glyph: '', ...ltr},
    {kind: 'svg', glyph: '', ...rtl},
  );
}

const CHEVRON_RIGHT = 'm9 6l6 6-6 6';
const CHEVRON_LEFT = 'm15 6l-6 6 6 6';
const IDENTITY = [1, 0, 0, 1];
const FLIP = [-1, 0, 0, 1];
const ROTATE90 = [0, 1, -1, 0];
const FLIP_ROTATE90 = [0, 1, 1, 0];

describe('collectDirectionalDecorations svg recognition', () => {
  it('collects a repeated-item row-end svg chevron with its shape direction', () => {
    const found = collect(`<ul>
      <li><span>alpha</span><span aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></span></li>
      <li><span>beta</span><span aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></span></li>
    </ul>`);
    expect(found).toHaveLength(2);
    expect(found[0]).toMatchObject({
      kind: 'svg',
      dir: 'right',
      pathSig: CHEVRON_RIGHT,
      context: {kind: 'repeated-item', itemIndex: 0, itemCount: 2},
    });
  });

  it('collects a bare aria-hidden svg, not only wrapped ones', () => {
    const found = collect(`<ul>
      <li><svg aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></li>
      <li><svg aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></li>
    </ul>`);
    expect(found).toHaveLength(2);
    expect(found[0].dir).toBe('left');
  });

  it('collects nested aria-hidden wrappers around one svg exactly once', () => {
    const found = collect(`<ul>
      <li><span aria-hidden="true"><span aria-hidden="true"><svg><path d="M9 6l6 6-6 6"/></svg></span></span></li>
      <li><span aria-hidden="true"><span aria-hidden="true"><svg><path d="M9 6l6 6-6 6"/></svg></span></span></li>
    </ul>`);
    expect(found).toHaveLength(2);
  });

  it('skips composite artwork (more than one svg) and text-bearing elements', () => {
    const found = collect(`<ul>
      <li><span aria-hidden="true"><svg><path d="M9 6l6 6-6 6"/></svg><svg><path d="M15 6l-6 6 6 6"/></svg></span></li>
      <li><span aria-hidden="true">next<svg><path d="M9 6l6 6-6 6"/></svg></span></li>
    </ul>`);
    expect(found).toHaveLength(0);
  });

  it('skips svg artwork outside a directional context', () => {
    const found = collect(`<div>
      <span aria-hidden="true"><svg><path d="M9 6l6 6-6 6"/></svg></span>
    </div>`);
    expect(found).toHaveLength(0);
  });

  it('keeps the text-glyph behavior unchanged alongside svg collection', () => {
    const found = collect(`<nav><a>one</a><span aria-hidden="true">/</span><a>two</a><span aria-hidden="true">/</span><a>three</a></nav>`);
    expect(found).toHaveLength(2);
    expect(found[0]).toMatchObject({kind: 'glyph', glyph: '/', policy: 'explicit'});
  });

  it('records an unknown direction for shapes outside the directional registry', () => {
    const found = collect(`<ul>
      <li><span aria-hidden="true"><svg><path d="M6 6l12 12M6 18L18 6"/></svg></span></li>
      <li><span aria-hidden="true"><svg><path d="M6 6l12 12M6 18L18 6"/></svg></span></li>
    </ul>`);
    expect(found).toHaveLength(2);
    expect(found[0].dir).toBeNull();
  });
});

describe('classifyDirectionalDecorationPair svg evidence', () => {
  it('passes a collapsed chevron mirrored through its transform', () => {
    const result = svgPair(
      {dir: 'right', pathSig: CHEVRON_RIGHT, matrix: IDENTITY},
      {dir: 'right', pathSig: CHEVRON_RIGHT, matrix: FLIP},
    );
    expect(result).toEqual({verdict: 'pass', reason: 'decoration mirrors through its transform'});
  });

  it('passes an expanded chevron whose mirror is folded into the rotation', () => {
    // scaleX(-1) . rotate(90deg) is exactly the mirror of the LTR rotate(90deg):
    // a down-pointing disclosure chevron renders unchanged, which is correct.
    const result = svgPair(
      {dir: 'right', pathSig: CHEVRON_RIGHT, matrix: ROTATE90},
      {dir: 'right', pathSig: CHEVRON_RIGHT, matrix: FLIP_ROTATE90},
    );
    expect(result.verdict).toBe('pass');
  });

  it('passes mirror-mechanism artwork whose shape is unknown (themed icons)', () => {
    const result = svgPair(
      {dir: null, pathSig: 'm12 4l8 8-8 8', matrix: IDENTITY},
      {dir: null, pathSig: 'm12 4l8 8-8 8', matrix: FLIP},
    );
    expect(result.verdict).toBe('pass');
  });

  it('fails a recognized directional chevron that neither mirrors nor swaps', () => {
    const result = svgPair(
      {dir: 'right', pathSig: CHEVRON_RIGHT, matrix: IDENTITY},
      {dir: 'right', pathSig: CHEVRON_RIGHT, matrix: IDENTITY},
    );
    expect(result).toEqual({
      verdict: 'fail',
      reason: 'contextual directional decoration neither mirrors nor swaps',
    });
  });

  it('passes a correct name-swap to the opposite chevron shape', () => {
    const result = svgPair(
      {dir: 'right', pathSig: CHEVRON_RIGHT, matrix: IDENTITY},
      {dir: 'left', pathSig: CHEVRON_LEFT, matrix: IDENTITY},
    );
    expect(result).toEqual({verdict: 'pass', reason: 'decoration swaps to its opposite glyph'});
  });

  it('fails double handling (swap plus transform)', () => {
    const result = svgPair(
      {dir: 'right', pathSig: CHEVRON_RIGHT, matrix: IDENTITY},
      {dir: 'left', pathSig: CHEVRON_LEFT, matrix: FLIP},
    );
    expect(result.verdict).toBe('fail');
    expect(result.reason).toMatch(/double handling/);
  });

  it('does not judge a glyph pointing along the block axis in both directions', () => {
    const result = svgPair(
      {dir: 'right', pathSig: CHEVRON_RIGHT, matrix: ROTATE90},
      {dir: 'right', pathSig: CHEVRON_RIGHT, matrix: ROTATE90},
    );
    expect(result.verdict).toBe('N-A');
    expect(result.reason).toMatch(/block axis/);
  });

  it('does not judge non-directional artwork (no evidence either way)', () => {
    const result = svgPair(
      {dir: null, pathSig: 'm6 6l12 12m6 18l18 6', matrix: IDENTITY},
      {dir: null, pathSig: 'm6 6l12 12m6 18l18 6', matrix: IDENTITY},
    );
    expect(result.verdict).toBe('N-A');
  });

  it('cannot judge unknown-shape artwork that never mirrors (accepted blind spot)', () => {
    // Without shape knowledge an unmirrored themed chevron is indistinguishable
    // from a non-directional icon; flagging it would false-positive every row
    // of checkmarks. The blind spot is deliberate, matching D1's registry.
    const result = svgPair(
      {dir: null, pathSig: 'm12 4l8 8-8 8', matrix: IDENTITY},
      {dir: null, pathSig: 'm12 4l8 8-8 8', matrix: IDENTITY},
    );
    expect(result.verdict).toBe('N-A');
  });

  it('reports unverifiable direction-dependent artwork changes separately', () => {
    const result = svgPair(
      {dir: null, pathSig: 'm12 4l8 8-8 8', matrix: IDENTITY},
      {dir: null, pathSig: 'm20 4l-8 8 8 8', matrix: IDENTITY},
    );
    expect(result.verdict).toBe('N-A');
    expect(result.reason).toMatch(/not a recognized directional pair/);
  });

  it('keeps the text-glyph classification unchanged', () => {
    const mirrored = classifyDirectionalDecorationPair(
      {kind: 'glyph', glyph: '/', policy: 'explicit', matrix: IDENTITY},
      {kind: 'glyph', glyph: '/', policy: 'explicit', matrix: FLIP},
    );
    expect(mirrored.verdict).toBe('pass');
    const unmirrored = classifyDirectionalDecorationPair(
      {kind: 'glyph', glyph: '/', policy: 'explicit', matrix: IDENTITY},
      {kind: 'glyph', glyph: '/', policy: 'explicit', matrix: IDENTITY},
    );
    expect(unmirrored.verdict).toBe('fail');
    const autoBidi = classifyDirectionalDecorationPair(
      {kind: 'glyph', glyph: '›', policy: 'auto-bidi', matrix: IDENTITY},
      {kind: 'glyph', glyph: '›', policy: 'auto-bidi', matrix: IDENTITY},
    );
    expect(autoBidi.verdict).toBe('pass');
  });
});

describe('evaluateDirectionalDecorations rollup', () => {
  it('is N-A when nothing is collected', () => {
    expect(evaluateDirectionalDecorations([], [])).toEqual({
      verdict: 'N-A',
      results: [],
      notes: ['no contextual directional decorations'],
    });
  });

  it('is N-A when candidates carry no directional evidence', () => {
    const result = evaluateDirectionalDecorations(
      [{kind: 'svg', glyph: '', dir: null, pathSig: 'x', matrix: IDENTITY}],
      [{kind: 'svg', glyph: '', dir: null, pathSig: 'x', matrix: IDENTITY}],
    );
    expect(result.verdict).toBe('N-A');
  });

  it('passes when judged decorations pass even alongside unjudged artwork', () => {
    const result = evaluateDirectionalDecorations(
      [
        {kind: 'svg', glyph: '', dir: 'right', pathSig: CHEVRON_RIGHT, matrix: IDENTITY},
        {kind: 'svg', glyph: '', dir: null, pathSig: 'x', matrix: IDENTITY},
      ],
      [
        {kind: 'svg', glyph: '', dir: 'right', pathSig: CHEVRON_RIGHT, matrix: FLIP},
        {kind: 'svg', glyph: '', dir: null, pathSig: 'x', matrix: IDENTITY},
      ],
    );
    expect(result.verdict).toBe('pass');
  });

  it('fails when any judged decoration fails', () => {
    const result = evaluateDirectionalDecorations(
      [
        {kind: 'svg', glyph: '', dir: 'right', pathSig: CHEVRON_RIGHT, matrix: IDENTITY},
        {kind: 'svg', glyph: '', dir: 'right', pathSig: CHEVRON_RIGHT, matrix: IDENTITY},
      ],
      [
        {kind: 'svg', glyph: '', dir: 'right', pathSig: CHEVRON_RIGHT, matrix: FLIP},
        {kind: 'svg', glyph: '', dir: 'right', pathSig: CHEVRON_RIGHT, matrix: IDENTITY},
      ],
    );
    expect(result.verdict).toBe('fail');
    expect(result.results[0].verdict).toBe('pass');
    expect(result.results[1].verdict).toBe('fail');
  });
});
