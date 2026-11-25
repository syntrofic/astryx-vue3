// Copyright (c) Meta Platforms, Inc. and affiliates.
// VStack parity fixtures（parity-dom 的输入；每个枚举值 / 条件分支至少一例）。

/**
 * @file VStack.fixtures.ts
 * @output VStack 的 parity fixtures
 * @position `pnpm parity:dom -- VStack` 的输入。官方 VStack 是 Stack 的薄包装，
 *   渲染结果应等同于 `<Stack direction="vertical" .../>`。
 */
export const fixtures = [
  {name: 'default', props: {}, slots: {default: 'Content'}},
  {name: 'hAlign-start', props: {hAlign: 'start'}, slots: {default: 'Content'}},
  {name: 'hAlign-center', props: {hAlign: 'center'}, slots: {default: 'Content'}},
  {name: 'hAlign-end', props: {hAlign: 'end'}, slots: {default: 'Content'}},
  {name: 'hAlign-stretch', props: {hAlign: 'stretch'}, slots: {default: 'Content'}},
  {name: 'vAlign-start', props: {vAlign: 'start'}, slots: {default: 'Content'}},
  {name: 'vAlign-center', props: {vAlign: 'center'}, slots: {default: 'Content'}},
  {name: 'vAlign-end', props: {vAlign: 'end'}, slots: {default: 'Content'}},
  {name: 'vAlign-between', props: {vAlign: 'between'}, slots: {default: 'Content'}},
  {name: 'vAlign-around', props: {vAlign: 'around'}, slots: {default: 'Content'}},
  {name: 'vAlign-evenly', props: {vAlign: 'evenly'}, slots: {default: 'Content'}},
  {name: 'justify-alias', props: {justify: 'center'}, slots: {default: 'Content'}},
  {name: 'align-alias', props: {align: 'center'}, slots: {default: 'Content'}},
  {
    name: 'vAlign-over-justify',
    props: {vAlign: 'end', justify: 'center'},
    slots: {default: 'Content'},
  },
  {name: 'gap-2', props: {gap: 2}, slots: {default: 'Content'}},
  {name: 'gap-6', props: {gap: 6}, slots: {default: 'Content'}},
  {name: 'wrap', props: {wrap: 'wrap'}, slots: {default: 'Content'}},
  {name: 'padding-4', props: {padding: 4}, slots: {default: 'Content'}},
  {name: 'padding-block-2', props: {paddingBlock: 2}, slots: {default: 'Content'}},
  {name: 'isScrollable', props: {isScrollable: true}, slots: {default: 'Content'}},
  {name: 'height-number', props: {height: 320}, slots: {default: 'Content'}},
  {name: 'minHeight-string', props: {minHeight: '50vh'}, slots: {default: 'Content'}},
  {name: 'as-section', props: {as: 'section'}, slots: {default: 'Content'}},
] as const;
