// Copyright (c) Meta Platforms, Inc. and affiliates.
// TableHeaderCell 的 parity fixtures。

/** @file TableHeaderCell.fixtures.ts — `<th>` 独立渲染（无 Table 上下文时无 data-density）。 */

export const fixtures = [
  {name: 'default', props: {}, slots: {default: 'Name'}},
  {name: 'empty', props: {}},
  {name: 'scope-col', props: {scope: 'col'}, slots: {default: 'Name'}},
  {name: 'scope-row', props: {scope: 'row'}, slots: {default: 'Name'}},
  {
    name: 'consumer-attrs',
    props: {id: 'hcell-1', abbr: 'N', 'data-testid': 'hcell'},
    slots: {default: 'Name'},
  },
  {name: 'consumer-class', props: {className: 'my-hcell'}, slots: {default: 'Name'}},
] as const;
