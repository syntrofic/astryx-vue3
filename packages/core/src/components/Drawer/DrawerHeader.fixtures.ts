// Copyright (c) Meta Platforms, Inc. and affiliates.
// DrawerHeader fixtures：与官方 DrawerHeader（React）共用；props 可 JSON 序列化。

/**
 * @file DrawerHeader.fixtures.ts
 * @output DrawerHeader 的 parity fixtures
 * @position parity-dom / SSR 冒烟输入。close 按钮分支依赖函数 prop
 *   （fixtures 禁止），DOM 由单测覆盖。
 */

export interface DrawerHeaderFixture {
  name: string;
  props: Record<string, unknown>;
}

export const fixtures: readonly DrawerHeaderFixture[] = [
  {name: 'title', props: {title: 'Drawer title'}},
  {name: 'title-subtitle', props: {title: 'Drawer title', subtitle: 'Supporting text'}},
  {name: 'start-content', props: {title: 'Drawer title', startContent: 'Back'}},
  {name: 'end-content', props: {title: 'Drawer title', endContent: 'Action'}},
  {name: 'divider', props: {title: 'Drawer title', hasDivider: true}},
  {
    name: 'end-compensation-inline',
    props: {title: 'Drawer title', endContent: 'Action', endContentEdgeCompensation: 'inline'},
  },
  {
    name: 'end-compensation-all',
    props: {title: 'Drawer title', endContent: 'Action', endContentEdgeCompensation: 'all'},
  },
  {name: 'className', props: {title: 'Drawer title', className: 'custom-drawer-header'}},
];
