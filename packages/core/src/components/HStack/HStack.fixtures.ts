// Copyright (c) Meta Platforms, Inc. and affiliates.
// HStack parity fixtures（parity-dom 的输入；每个枚举值 / 条件分支至少一例）。

/**
 * @file HStack.fixtures.ts
 * @output HStack 的 parity fixtures
 * @position `pnpm parity:dom -- HStack` 的输入。官方 HStack 是 Stack 的薄包装，
 *   渲染结果应等同于 `<Stack direction="horizontal" .../>`。
 */
export const fixtures = [
  {name: 'default', props: {}, slots: {default: 'Content'}},
  {name: 'hAlign-start', props: {hAlign: 'start'}, slots: {default: 'Content'}},
  {name: 'hAlign-center', props: {hAlign: 'center'}, slots: {default: 'Content'}},
  {name: 'hAlign-end', props: {hAlign: 'end'}, slots: {default: 'Content'}},
  {name: 'hAlign-between', props: {hAlign: 'between'}, slots: {default: 'Content'}},
  {name: 'hAlign-around', props: {hAlign: 'around'}, slots: {default: 'Content'}},
  {name: 'hAlign-evenly', props: {hAlign: 'evenly'}, slots: {default: 'Content'}},
  {name: 'vAlign-start', props: {vAlign: 'start'}, slots: {default: 'Content'}},
  {name: 'vAlign-center', props: {vAlign: 'center'}, slots: {default: 'Content'}},
  {name: 'vAlign-end', props: {vAlign: 'end'}, slots: {default: 'Content'}},
  {name: 'vAlign-stretch', props: {vAlign: 'stretch'}, slots: {default: 'Content'}},
  {name: 'justify-alias', props: {justify: 'center'}, slots: {default: 'Content'}},
  {name: 'align-alias', props: {align: 'center'}, slots: {default: 'Content'}},
  {
    name: 'hAlign-over-justify',
    props: {hAlign: 'end', justify: 'center'},
    slots: {default: 'Content'},
  },
  {name: 'gap-2', props: {gap: 2}, slots: {default: 'Content'}},
  {name: 'gap-4', props: {gap: 4}, slots: {default: 'Content'}},
  {name: 'wrap', props: {wrap: 'wrap'}, slots: {default: 'Content'}},
  {name: 'padding-2', props: {padding: 2}, slots: {default: 'Content'}},
  {
    name: 'padding-inline-3',
    props: {paddingInline: 3},
    slots: {default: 'Content'},
  },
  {name: 'isScrollable', props: {isScrollable: true}, slots: {default: 'Content'}},
  {name: 'width-number', props: {width: 320}, slots: {default: 'Content'}},
  {name: 'width-string', props: {width: '100%'}, slots: {default: 'Content'}},
  {name: 'as-section', props: {as: 'section'}, slots: {default: 'Content'}},
] as const;
