// Copyright (c) Meta Platforms, Inc. and affiliates.
// Layout parity fixtures（parity-dom 输入；每个条件分支至少一例）。

/**
 * @file Layout.fixtures.ts
 * @output Layout 的 parity fixtures
 * @position `node scripts/parity/parity-dom.mjs Layout` 的输入。
 *
 * 槽位节点：fixtures 的 props 必须可 JSON 序列化，因此用**字符串 props**
 * （官方 ReactNode 接受字符串；Vue 侧同名 prop 回退渲染为文本，见 Layout.vue）。
 * `content` 亦可走默认插槽；`content` prop 优先。
 */
export const fixtures = [
  {name: 'default', props: {}, slots: {default: 'Content'}},
  {name: 'content-prop', props: {content: 'Content'}},
  {name: 'height-auto', props: {height: 'auto'}, slots: {default: 'Content'}},
  {name: 'padding-0', props: {padding: 0}, slots: {default: 'Content'}},
  {name: 'padding-2', props: {padding: 2}, slots: {default: 'Content'}},
  {
    name: 'all-slots',
    props: {header: 'H', start: 'S', end: 'E', footer: 'F', content: 'C'},
  },
  {
    name: 'all-slots-dividers',
    props: {
      header: 'H',
      start: 'S',
      end: 'E',
      footer: 'F',
      content: 'C',
      defaultHasDividers: true,
    },
  },
  {
    name: 'content-width-640-both-panels',
    props: {header: 'H', start: 'S', end: 'E', footer: 'F', content: 'C', contentWidth: 640},
  },
  {name: 'content-width-640-single-start', props: {start: 'S', content: 'C', contentWidth: 640}},
  {name: 'content-width-640-single-end', props: {end: 'E', content: 'C', contentWidth: 640}},
  {
    name: 'content-width-intrinsic-single-start',
    props: {start: 'S', content: 'C', contentWidth: 'fit-content'},
  },
  {name: 'content-width-percent', props: {content: 'C', contentWidth: '50%'}},
  {name: 'header-only', props: {header: 'H', content: 'C'}},
  {name: 'footer-only', props: {footer: 'F', content: 'C'}},
  {name: 'start-only', props: {start: 'S', content: 'C'}},
  {name: 'end-only', props: {end: 'E', content: 'C'}},
] as const;
