// Copyright (c) Meta Platforms, Inc. and affiliates.
// ScrollableArea parity fixtures（parity-dom 的输入；每个枚举值 / 条件分支至少一例）。

/**
 * @file ScrollableArea.fixtures.ts
 * @output ScrollableArea 的 parity fixtures
 * @position `pnpm parity:dom -- ScrollableArea` 的输入。
 *
 * body 内容通过 `slots.default` 简写（harness 渲染为文本节点），官方对应 `children`。
 * `label` 官方必填，每条 fixture 都带。
 */
export const fixtures = [
  {name: 'default', props: {label: 'Test area'}, slots: {default: 'Content'}},
  // axis 三值。
  {
    name: 'axis-inline',
    props: {label: 'Test area', axis: 'inline'},
    slots: {default: 'Content'},
  },
  {
    name: 'axis-block',
    props: {label: 'Test area', axis: 'block'},
    slots: {default: 'Content'},
  },
  {
    name: 'axis-both',
    props: {label: 'Test area', axis: 'both'},
    slots: {default: 'Content'},
  },
  // role 两值。
  {
    name: 'role-region',
    props: {label: 'Landmark', role: 'region'},
    slots: {default: 'Content'},
  },
  // overscroll 两值。
  {
    name: 'overscroll-contain',
    props: {label: 'Test area', overscroll: 'contain'},
    slots: {default: 'Content'},
  },
  // stickyContainment: always（SSR 首帧即按 requested 轴输出 auto/hidden）。
  {
    name: 'sticky-always',
    props: {label: 'Test area', stickyContainment: 'always'},
    slots: {default: 'Content'},
  },
  {
    name: 'sticky-always-both',
    props: {label: 'Test area', stickyContainment: 'always', axis: 'both'},
    slots: {default: 'Content'},
  },
  {
    name: 'sticky-always-inline',
    props: {label: 'Test area', stickyContainment: 'always', axis: 'inline'},
    slots: {default: 'Content'},
  },
  // 内容 padding：默认 0 / 显式 step / 轴与逐边覆盖。
  {name: 'padding-0', props: {label: 'Test area', padding: 0}, slots: {default: 'Content'}},
  {name: 'padding-2', props: {label: 'Test area', padding: 2}, slots: {default: 'Content'}},
  {name: 'padding-6', props: {label: 'Test area', padding: 6}, slots: {default: 'Content'}},
  {
    name: 'padding-inline',
    props: {label: 'Test area', paddingInline: 2},
    slots: {default: 'Content'},
  },
  {
    name: 'padding-block',
    props: {label: 'Test area', paddingBlock: 3},
    slots: {default: 'Content'},
  },
  {
    name: 'padding-per-edge',
    props: {label: 'Test area', paddingInlineStart: 1, paddingBlockEnd: 4},
    slots: {default: 'Content'},
  },
  {
    name: 'padding-overrides',
    props: {
      label: 'Test area',
      padding: 2,
      paddingInline: 3,
      paddingBlockStart: 6,
    },
    slots: {default: 'Content'},
  },
  // sizing：官方组件动态样式 → 内联 CSS 变量。
  {
    name: 'sizing-number',
    props: {label: 'Test area', width: 300, height: 200, maxWidth: 600, minHeight: 100},
    slots: {default: 'Content'},
  },
  {
    name: 'sizing-string',
    props: {label: 'Test area', height: '50vh', maxWidth: '80ch'},
    slots: {default: 'Content'},
  },
  // isFullBleed。
  {
    name: 'full-bleed',
    props: {label: 'Test area', isFullBleed: true},
    slots: {default: 'Content'},
  },
  {
    name: 'full-bleed-sizing',
    props: {label: 'Test area', isFullBleed: true, width: 300, height: '50vh'},
    slots: {default: 'Content'},
  },
  // attrs 透传到 viewport + class/style 合并。
  {
    name: 'attrs-class-style',
    props: {
      label: 'Test area',
      className: 'consumer',
      style: {color: 'red'},
      id: 'scroll-1',
      'data-testid': 'scroll',
    },
    slots: {default: 'Content'},
  },
  // 调用方 style 的 overflow 声明必须被组件行为接管（官方 withoutOwnedOverflow）。
  {
    name: 'caller-overflow-ignored',
    props: {
      label: 'Test area',
      style: {overflow: 'visible', overflowY: 'scroll', color: 'blue'},
    },
    slots: {default: 'Content'},
  },
  // 组合。
  {
    name: 'combined',
    props: {
      label: 'Activity history',
      axis: 'both',
      role: 'region',
      overscroll: 'contain',
      padding: 3,
      height: 240,
      isFullBleed: true,
    },
    slots: {default: 'Content'},
  },
] as const;
