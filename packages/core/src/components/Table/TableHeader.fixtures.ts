// Copyright (c) Meta Platforms, Inc. and affiliates.
// TableHeader 的 parity fixtures。

/** @file TableHeader.fixtures.ts — `<thead>` 独立渲染（无 Table 上下文）。 */

const row = {
  tag: 'tr',
  attrs: {},
  slots: {
    default: [{tag: 'th', attrs: {scope: 'col'}, slots: {default: 'Name'}}],
  },
};

export const fixtures = [
  {name: 'default', props: {}, slots: {default: row}},
  {name: 'empty', props: {}},
  {name: 'consumer-attrs', props: {id: 'head-1', 'data-testid': 'head'}, slots: {default: row}},
  {name: 'consumer-class', props: {className: 'my-head'}, slots: {default: row}},
] as const;
