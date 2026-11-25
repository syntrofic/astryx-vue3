// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file List.fixtures.ts
 * @output parity:dom 输入（React 官方 List vs Vue List，同一份 props）
 * @position 覆盖 density / hasDividers / edge / edgeCompensation / header /
 *   listStyle / start / data-testid 分支。子元素用元素 schema（parity harness
 *   只支持原生标签），因此这里用 `<li>` 作为行（List 接受任意 children）。
 */

export interface ListFixture {
  name: string;
  props: Record<string, unknown>;
  slots?: Record<string, unknown>;
}

const rows = [
  {tag: 'li', slots: {default: 'One'}},
  {tag: 'li', slots: {default: 'Two'}},
];

export const fixtures: readonly ListFixture[] = [
  {name: 'default', props: {}, slots: {default: rows}},
  {name: 'density-compact', props: {density: 'compact'}, slots: {default: rows}},
  {name: 'density-balanced', props: {density: 'balanced'}, slots: {default: rows}},
  {name: 'density-spacious', props: {density: 'spacious'}, slots: {default: rows}},
  {name: 'has-dividers', props: {hasDividers: true}, slots: {default: rows}},
  {name: 'edge-flush', props: {edge: 'flush'}, slots: {default: rows}},
  {name: 'edge-outset', props: {edge: 'outset'}, slots: {default: rows}},
  {name: 'edge-bleed', props: {edge: 'bleed'}, slots: {default: rows}},
  {name: 'edge-padded', props: {edge: 'padded'}, slots: {default: rows}},
  {
    name: 'edge-compensation-inline',
    props: {edgeCompensation: 'inline'},
    slots: {default: rows},
  },
  {name: 'edge-wins-over-compensation', props: {edge: 'padded', edgeCompensation: 'inline'}, slots: {default: rows}},
  {name: 'header', props: {header: 'Header'}, slots: {default: rows}},
  {name: 'header-bleed', props: {header: 'Header', edge: 'bleed'}, slots: {default: rows}},
  {name: 'list-style-disc', props: {listStyle: 'disc'}, slots: {default: rows}},
  {name: 'list-style-circle', props: {listStyle: 'circle'}, slots: {default: rows}},
  {name: 'list-style-decimal', props: {listStyle: 'decimal'}, slots: {default: rows}},
  {
    name: 'list-style-decimal-start-3',
    props: {listStyle: 'decimal', start: 3},
    slots: {default: rows},
  },
  {
    name: 'list-style-decimal-start-1',
    props: {listStyle: 'decimal', start: 1},
    slots: {default: rows},
  },
  {name: 'list-style-none-start', props: {listStyle: 'none', start: 4}, slots: {default: rows}},
  {name: 'data-testid', props: {'data-testid': 'list-fixture'}, slots: {default: rows}},
  {name: 'caller-class', props: {className: 'caller-class'}, slots: {default: rows}},
  {name: 'all-flags', props: {density: 'compact', hasDividers: true, edge: 'bleed'}, slots: {default: rows}},
];
