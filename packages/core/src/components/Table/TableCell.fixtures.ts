// Copyright (c) Meta Platforms, Inc. and affiliates.
// TableCell 的 parity fixtures。

/** @file TableCell.fixtures.ts — `<td>` 独立渲染（无 Table 上下文时无 data-density）。 */

export const fixtures = [
  {name: 'default', props: {}, slots: {default: 'Alice'}},
  {name: 'empty', props: {}},
  {name: 'scope-row', props: {scope: 'row'}, slots: {default: 'Alice'}},
  {name: 'headers', props: {headers: 'h1 h2'}, slots: {default: 'Alice'}},
  {name: 'colspan-rowspan', props: {colSpan: 2, rowSpan: 3}, slots: {default: 'Alice'}},
  {
    name: 'consumer-attrs',
    props: {id: 'cell-1', 'data-testid': 'cell'},
    slots: {default: 'Alice'},
  },
  {name: 'consumer-class', props: {className: 'my-cell'}, slots: {default: 'Alice'}},
] as const;
