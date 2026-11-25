// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file CommandPaletteEmpty.fixtures.ts
 * @output CommandPaletteEmpty 的 parity:dom 输入
 * @position 覆盖默认文本 / 长无断点 token（overflow-wrap） / 插槽元素 / className。
 */

export const fixtures = [
  {name: 'default', props: {}, slots: {default: 'No results'}},
  {
    name: 'long-token',
    props: {},
    slots: {default: 'No results for /Users/example/very/long/path/that/should/wrap'},
  },
  {
    name: 'element-child',
    props: {},
    slots: {default: {tag: 'strong', slots: {default: 'Nothing here'}}},
  },
  {
    name: 'class-name',
    props: {className: 'consumer-empty'},
    slots: {default: 'No results'},
  },
] as const;
