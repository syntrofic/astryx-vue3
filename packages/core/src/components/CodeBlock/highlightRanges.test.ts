// Copyright (c) Meta Platforms, Inc. and affiliates.
// Highlight-range application must survive Vue's `<!---->` placeholder nodes.

import {afterEach, beforeEach, describe, expect, it} from 'vitest';
import {applyHighlightRangesChunked} from './highlightRanges';

class FakeHighlight {
  readonly ranges = new Set<unknown>();
  add(range: unknown) { this.ranges.add(range); }
  delete(range: unknown) { return this.ranges.delete(range); }
}
class FakeRange {
  start?: [Node, number];
  end?: [Node, number];
  setStart(node: Node, offset: number) { this.start = [node, offset]; }
  setEnd(node: Node, offset: number) { this.end = [node, offset]; }
}

describe('applyHighlightRangesChunked', () => {
  const registry = new Map<string, FakeHighlight>();
  const globals = globalThis as unknown as Record<string, unknown>;
  let originalCss: unknown;
  let originalHighlight: unknown;
  let originalRange: unknown;

  beforeEach(() => {
    registry.clear();
    originalCss = globals.CSS;
    originalHighlight = globals.Highlight;
    originalRange = globals.Range;
    globals.CSS = {highlights: registry, escape: (value: string) => value};
    globals.Highlight = FakeHighlight;
    globals.Range = FakeRange;
  });
  afterEach(() => {
    globals.CSS = originalCss;
    globals.Highlight = originalHighlight;
    globals.Range = originalRange;
  });

  function codeWith(lineMarkup: string): HTMLElement {
    const code = document.createElement('code');
    code.innerHTML = lineMarkup;
    return code;
  }

  it('highlights a line whose text node follows a Vue comment placeholder', () => {
    const code = codeWith('<div data-line=""><!----><span dir="auto"><!---->import x</span></div>');
    const cleanup = applyHighlightRangesChunked(code, [[{type: 'keyword', start: 0, end: 6}]]);
    const highlight = registry.get('astryx-keyword');
    expect(highlight?.ranges.size).toBe(1);
    cleanup();
    expect(highlight?.ranges.size).toBe(0);
  });

  it('still highlights a plain line with no placeholders', () => {
    const code = codeWith('<div data-line="">import x</div>');
    applyHighlightRangesChunked(code, [[{type: 'keyword', start: 0, end: 6}]]);
    expect(registry.get('astryx-keyword')?.ranges.size).toBe(1);
  });
});
