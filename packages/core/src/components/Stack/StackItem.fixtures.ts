// Copyright (c) Meta Platforms, Inc. and affiliates.
// StackItem parity fixtures（parity-dom 的输入；每个枚举值 / 条件分支至少一例）。

/**
 * @file StackItem.fixtures.ts
 * @output StackItem 的 parity fixtures
 * @position `pnpm parity:dom -- StackItem` 的输入。
 */
export const fixtures = [
  {name: 'default', props: {}, slots: {default: 'Item'}},
  {name: 'size-fill', props: {size: 'fill'}, slots: {default: 'Item'}},
  {name: 'size-static', props: {size: 'static'}, slots: {default: 'Item'}},
  {name: 'cross-start', props: {crossAlignSelf: 'start'}, slots: {default: 'Item'}},
  {name: 'cross-center', props: {crossAlignSelf: 'center'}, slots: {default: 'Item'}},
  {name: 'cross-end', props: {crossAlignSelf: 'end'}, slots: {default: 'Item'}},
  {name: 'cross-stretch', props: {crossAlignSelf: 'stretch'}, slots: {default: 'Item'}},
  {name: 'scrollable', props: {isScrollable: true}, slots: {default: 'Item'}},
  {
    name: 'fill-scrollable',
    props: {size: 'fill', isScrollable: true},
    slots: {default: 'Item'},
  },
  {name: 'as-span', props: {as: 'span'}, slots: {default: 'Item'}},
  {name: 'as-li', props: {as: 'li'}, slots: {default: 'Item'}},
] as const;
