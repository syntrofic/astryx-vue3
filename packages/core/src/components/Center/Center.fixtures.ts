// Copyright (c) Meta Platforms, Inc. and affiliates.
// Center parity fixtures（parity-dom 的输入；每个枚举值 / 条件分支至少一例）。

/**
 * @file Center.fixtures.ts
 * @output Center 的 parity fixtures
 * @position `pnpm parity:dom -- Center` 的输入。
 */
export const fixtures = [
  {name: 'default', props: {}, slots: {default: 'Content'}},
  {name: 'axis-both', props: {axis: 'both'}, slots: {default: 'Content'}},
  {name: 'axis-horizontal', props: {axis: 'horizontal'}, slots: {default: 'Content'}},
  {name: 'axis-vertical', props: {axis: 'vertical'}, slots: {default: 'Content'}},
  {name: 'isInline', props: {isInline: true}, slots: {default: 'Content'}},
  {name: 'width-number', props: {width: 300}, slots: {default: 'Content'}},
  {name: 'width-string', props: {width: '100%'}, slots: {default: 'Content'}},
  {name: 'height-number', props: {height: 200}, slots: {default: 'Content'}},
  {name: 'maxWidth-string', props: {maxWidth: '80ch'}, slots: {default: 'Content'}},
  {name: 'minHeight-string', props: {minHeight: '50vh'}, slots: {default: 'Content'}},
  {
    name: 'all-sizing',
    props: {width: 320, height: 200, maxWidth: 640, minHeight: 48},
    slots: {default: 'Content'},
  },
  {name: 'padding', props: {padding: 2}, slots: {default: 'Content'}},
  {name: 'padding-inline', props: {paddingInline: 3}, slots: {default: 'Content'}},
  {name: 'padding-block', props: {paddingBlock: 4}, slots: {default: 'Content'}},
  {
    name: 'padding-edge-overrides',
    props: {padding: 2, paddingInlineEnd: 1, paddingBlockStart: 6},
    slots: {default: 'Content'},
  },
  {
    name: 'vertical-sized',
    props: {axis: 'vertical', width: 300, maxWidth: '80ch', padding: 2},
    slots: {default: 'Content'},
  },
] as const;
