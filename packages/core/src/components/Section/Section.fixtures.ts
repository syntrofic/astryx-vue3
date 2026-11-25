// Copyright (c) Meta Platforms, Inc. and affiliates.
// Section parity fixtures（parity-dom 的输入；每个枚举值 / 条件分支至少一例）。

/**
 * @file Section.fixtures.ts
 * @output Section 的 parity fixtures
 * @position `pnpm parity:dom -- Section` 的输入。
 *
 * body 内容通过 `slots.default` 简写（harness 渲染为文本节点），官方对应 `children`。
 */
export const fixtures = [
  {name: 'default', slots: {default: 'Content'}},
  {name: 'variant-section', props: {variant: 'section'}, slots: {default: 'Content'}},
  {name: 'variant-muted', props: {variant: 'muted'}, slots: {default: 'Content'}},
  {name: 'variant-transparent', props: {variant: 'transparent'}, slots: {default: 'Content'}},
  // 分隔线：单独四条 + 组合（顺序无关，官方用 includes）。
  {name: 'divider-top', props: {dividers: ['top']}, slots: {default: 'Content'}},
  {name: 'divider-bottom', props: {dividers: ['bottom']}, slots: {default: 'Content'}},
  {name: 'divider-start', props: {dividers: ['start']}, slots: {default: 'Content'}},
  {name: 'divider-end', props: {dividers: ['end']}, slots: {default: 'Content'}},
  {
    name: 'dividers-top-bottom',
    props: {dividers: ['top', 'bottom']},
    slots: {default: 'Content'},
  },
  {
    name: 'dividers-start-end',
    props: {dividers: ['start', 'end']},
    slots: {default: 'Content'},
  },
  {
    name: 'dividers-all',
    props: {dividers: ['top', 'bottom', 'start', 'end']},
    slots: {default: 'Content'},
  },
  {name: 'dividers-empty', props: {dividers: []}, slots: {default: 'Content'}},
  // padding：默认（主题 token 链）、显式 step 0 / 2 / 4 / 10。
  {name: 'padding-0', props: {padding: 0}, slots: {default: 'Content'}},
  {name: 'padding-2', props: {padding: 2}, slots: {default: 'Content'}},
  {name: 'padding-4', props: {padding: 4}, slots: {default: 'Content'}},
  {name: 'padding-10', props: {padding: 10}, slots: {default: 'Content'}},
  // 轴 / 逐边覆盖（官方顺序：padding → paddingInline/Block → 逐边）。
  {name: 'padding-inline', props: {paddingInline: 2}, slots: {default: 'Content'}},
  {name: 'padding-block', props: {paddingBlock: 3}, slots: {default: 'Content'}},
  {
    name: 'padding-block-start',
    props: {paddingBlockStart: 1},
    slots: {default: 'Content'},
  },
  {
    name: 'padding-inline-start',
    props: {paddingInlineStart: 1},
    slots: {default: 'Content'},
  },
  {
    name: 'padding-overrides-with-default',
    props: {paddingInline: 2, paddingBlockStart: 6},
    slots: {default: 'Content'},
  },
  {
    name: 'padding-per-edge',
    props: {
      paddingInlineStart: 1,
      paddingInlineEnd: 2,
      paddingBlockStart: 3,
      paddingBlockEnd: 4,
    },
    slots: {default: 'Content'},
  },
  // sizing：官方 StyleX 动态样式 → 内联 CSS 变量（数字 → px，字符串原样）。
  {
    name: 'sizing-number',
    props: {width: 300, height: 200, maxWidth: 640, minHeight: 100},
    slots: {default: 'Content'},
  },
  {
    name: 'sizing-string',
    props: {width: '100%', height: '50vh', maxWidth: '80ch', minHeight: '12rem'},
    slots: {default: 'Content'},
  },
  {name: 'sizing-width-only', props: {width: 300}, slots: {default: 'Content'}},
  // attrs 透传（作用于外层）+ class/style 合并。
  {
    name: 'attrs-class-style',
    props: {
      className: 'consumer',
      style: {marginTop: '5px'},
      id: 'section-1',
      'data-testid': 'section',
    },
    slots: {default: 'Content'},
  },
  // variant + padding + dividers + sizing 组合。
  {
    name: 'combined',
    props: {
      variant: 'muted',
      padding: 3,
      dividers: ['top'],
      width: '100%',
      minHeight: 120,
    },
    slots: {default: 'Content'},
  },
] as const;
