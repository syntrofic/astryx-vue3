// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Breadcrumbs/Breadcrumbs.fixtures.ts（parity:dom 输入）

/**
 * @file Breadcrumbs.fixtures.ts
 * @output parity:dom 输入
 * @position 覆盖 default / supporting / 自定义 label / 默认与自定义分隔符 /
 *   className / data-testid / 空 trail。
 *
 * 限制：parity harness 的 slots 只能构造原生元素（不能构造组件），因此 children
 * 用 `<li>` 占位——Breadcrumbs 根 DOM（nav aria-label / ol 结构 / data-variant）
 * 与 children 是否真是 BreadcrumbItem 无关；真实 item 组合、分隔符插槽、
 * 自动当前项在 Breadcrumbs.test.ts 覆盖。
 */

const item = (text: string) => ({tag: 'li', attrs: {}, slots: {default: text}});

export const fixtures = [
  {name: 'default', props: {}, slots: {default: [item('Home'), item('Projects'), item('My Project')]}},
  {name: 'empty', props: {}},
  {name: 'supporting', props: {variant: 'supporting'}, slots: {default: [item('Home'), item('Page')]}},
  {name: 'custom-label', props: {label: 'Trail'}, slots: {default: item('Home')}},
  {name: 'separator-angle', props: {separator: '›'}, slots: {default: item('Home')}},
  {name: 'separator-arrow', props: {separator: '→'}, slots: {default: item('Home')}},
  {
    name: 'supporting-separator',
    props: {variant: 'supporting', separator: '|'},
    slots: {default: item('Home')},
  },
  {name: 'caller-class', props: {className: 'caller-class'}, slots: {default: item('Home')}},
  {name: 'data-testid', props: {'data-testid': 'breadcrumbs-fixture'}, slots: {default: item('Home')}},
] as const;
