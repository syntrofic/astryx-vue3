// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file TabList.fixtures.ts
 * @output parity:dom 输入（官方 TabList vs Vue TabList，同一份 props）
 * @position Tab / TabMenu 在 TabList 之外渲染时官方会 throw，无法做独立 fixture；
 *   这里用原生 `<button data-tab-value>` 占位覆盖容器（nav / div + tablist /
 *   尺寸 / 布局 / 分隔线 / fullBleed / overflow）分支。Tab / TabMenu 的真实 DOM
 *   由单测与手工 SSR 对照覆盖（见 README）。
 */

export interface TabListFixture {
  name: string;
  props: Record<string, unknown>;
  slots?: Record<string, unknown>;
}

const stops = [
  {tag: 'button', attrs: {type: 'button', 'data-tab-value': 'home'}, slots: {default: 'Home'}},
  {tag: 'button', attrs: {type: 'button', 'data-tab-value': 'settings'}, slots: {default: 'Settings'}},
];

export const fixtures: readonly TabListFixture[] = [
  {name: 'default', props: {value: 'home'}, slots: {default: stops}},
  {
    name: 'role-tablist',
    props: {value: 'home', role: 'tablist', 'aria-label': 'Sections'},
    slots: {default: stops},
  },
  {
    name: 'size-sm',
    props: {value: 'home', size: 'sm'},
    slots: {default: stops},
  },
  {
    name: 'size-lg',
    props: {value: 'home', size: 'lg'},
    slots: {default: stops},
  },
  {
    name: 'layout-fill',
    props: {value: 'home', layout: 'fill'},
    slots: {default: stops},
  },
  {
    name: 'layout-hug',
    props: {value: 'home', layout: 'hug'},
    slots: {default: stops},
  },
  {
    name: 'has-divider',
    props: {value: 'home', hasDivider: true},
    slots: {default: stops},
  },
  {
    name: 'full-bleed',
    props: {value: 'home', isFullBleed: true},
    slots: {default: stops},
  },
  {
    name: 'overflow-visible',
    props: {value: 'home', overflow: 'visible'},
    slots: {default: stops},
  },
  {
    name: 'overflow-scroll',
    props: {value: 'home', overflow: 'scroll'},
    slots: {default: stops},
  },
  {
    name: 'aria-labelledby',
    props: {value: 'home', 'aria-labelledby': 'heading-id'},
    slots: {default: stops},
  },
  {
    name: 'custom-role',
    props: {value: 'home', role: 'navigation', 'aria-label': 'Custom'},
    slots: {default: stops},
  },
  {
    name: 'caller-class',
    props: {value: 'home', className: 'caller-class'},
    slots: {default: stops},
  },
];
