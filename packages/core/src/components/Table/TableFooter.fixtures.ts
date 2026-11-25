// Copyright (c) Meta Platforms, Inc. and affiliates.
// TableFooter 的 parity fixtures。

/** @file TableFooter.fixtures.ts — `<tfoot>` 独立渲染（无 Table 上下文）。 */

const row = {
  tag: 'tr',
  attrs: {},
  slots: {
    default: [{tag: 'td', attrs: {}, slots: {default: 'Total'}}],
  },
};

export const fixtures = [
  {name: 'default', props: {}, slots: {default: row}},
  {name: 'empty', props: {}},
  {name: 'consumer-attrs', props: {id: 'foot-1', 'data-testid': 'foot'}, slots: {default: row}},
  {name: 'consumer-class', props: {className: 'my-foot'}, slots: {default: row}},
] as const;
