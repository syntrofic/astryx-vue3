// Copyright (c) Meta Platforms, Inc. and affiliates.
// TableRow 的 parity fixtures。

/** @file TableRow.fixtures.ts — `<tr>` 独立渲染（无 Table 上下文时无 data-*）。 */

const cells = {
  default: [
    {tag: 'td', attrs: {}, slots: {default: 'Alice'}},
    {tag: 'td', attrs: {}, slots: {default: '30'}},
  ],
};

export const fixtures = [
  {name: 'default', props: {}, slots: cells},
  {name: 'empty', props: {}},
  {name: 'is-header-row', props: {isHeaderRow: true}, slots: cells},
  {name: 'consumer-attrs', props: {id: 'row-1', 'data-testid': 'row'}, slots: cells},
  {name: 'consumer-class', props: {className: 'my-row'}, slots: cells},
] as const;
