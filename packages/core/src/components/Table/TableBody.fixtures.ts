// Copyright (c) Meta Platforms, Inc. and affiliates.
// TableBody 的 parity fixtures。

/** @file TableBody.fixtures.ts — `<tbody>` 独立渲染（无 Table 上下文）。 */

const row = {
  tag: 'tr',
  attrs: {},
  slots: {
    default: [
      {tag: 'td', attrs: {}, slots: {default: 'Alice'}},
      {tag: 'td', attrs: {}, slots: {default: '30'}},
    ],
  },
};

export const fixtures = [
  {name: 'default', props: {}, slots: {default: row}},
  {name: 'empty', props: {}},
  {name: 'consumer-attrs', props: {id: 'body-1', 'data-testid': 'body'}, slots: {default: row}},
  {name: 'consumer-class-style', props: {className: 'my-body'}, slots: {default: row}},
] as const;
