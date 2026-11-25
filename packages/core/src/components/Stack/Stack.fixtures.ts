// Copyright (c) Meta Platforms, Inc. and affiliates.
// Stack parity fixtures（parity-dom 的输入；每个枚举值 / 条件分支至少一例）。

/**
 * @file Stack.fixtures.ts
 * @output Stack 的 parity fixtures
 * @position `pnpm parity:dom -- Stack` 的输入；React 官方组件与 Vue 组件用同一份
 *   props 渲染后比较归一化 DOM。
 *
 * body 内容通过 `slots.default` 简写（harness 渲染为文本节点），官方对应 `children`。
 */
export const fixtures = [
  {name: 'default', props: {}, slots: {default: 'Content'}},
  {name: 'horizontal', props: {direction: 'horizontal'}, slots: {default: 'Content'}},
  {name: 'vertical', props: {direction: 'vertical'}, slots: {default: 'Content'}},
  {name: 'gap-0', props: {gap: 0}, slots: {default: 'Content'}},
  {name: 'gap-0.5', props: {gap: 0.5}, slots: {default: 'Content'}},
  {name: 'gap-2', props: {gap: 2}, slots: {default: 'Content'}},
  {name: 'gap-10', props: {gap: 10}, slots: {default: 'Content'}},
  {
    name: 'horizontal-hAlign-center',
    props: {direction: 'horizontal', hAlign: 'center'},
    slots: {default: 'Content'},
  },
  {
    name: 'horizontal-vAlign-center',
    props: {direction: 'horizontal', vAlign: 'center'},
    slots: {default: 'Content'},
  },
  {
    name: 'vertical-hAlign-center',
    props: {direction: 'vertical', hAlign: 'center'},
    slots: {default: 'Content'},
  },
  {
    name: 'vertical-vAlign-between',
    props: {direction: 'vertical', vAlign: 'between'},
    slots: {default: 'Content'},
  },
  {name: 'justify-center', props: {justify: 'center'}, slots: {default: 'Content'}},
  {name: 'align-stretch', props: {align: 'stretch'}, slots: {default: 'Content'}},
  {name: 'wrap', props: {wrap: 'wrap'}, slots: {default: 'Content'}},
  {name: 'wrap-reverse', props: {wrap: 'wrap-reverse'}, slots: {default: 'Content'}},
  {name: 'nowrap', props: {wrap: 'nowrap'}, slots: {default: 'Content'}},
  {name: 'padding', props: {padding: 3}, slots: {default: 'Content'}},
  {name: 'padding-inline', props: {paddingInline: 2}, slots: {default: 'Content'}},
  {name: 'padding-block', props: {paddingBlock: 4}, slots: {default: 'Content'}},
  {
    name: 'padding-edge-overrides',
    props: {padding: 2, paddingInlineStart: 1, paddingBlockEnd: 6},
    slots: {default: 'Content'},
  },
  {name: 'isScrollable', props: {isScrollable: true}, slots: {default: 'Content'}},
  {
    name: 'sizing-number',
    props: {width: 320, height: 200, maxWidth: 640, minHeight: 48},
    slots: {default: 'Content'},
  },
  {
    name: 'sizing-string',
    props: {width: '100%', height: '50vh', maxWidth: '80ch', minHeight: '12rem'},
    slots: {default: 'Content'},
  },
  {name: 'as-section', props: {as: 'section'}, slots: {default: 'Content'}},
  {name: 'as-ul', props: {as: 'ul'}, slots: {default: 'Content'}},
] as const;
