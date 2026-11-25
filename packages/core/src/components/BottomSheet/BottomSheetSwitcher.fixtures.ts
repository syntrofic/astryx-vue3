// Copyright (c) Meta Platforms, Inc. and affiliates.
// BottomSheetSwitcher fixtures：与官方 BottomSheetSwitcher（React）共用。

/**
 * @file BottomSheetSwitcher.fixtures.ts
 * @output BottomSheetSwitcher 的 parity fixtures
 * @position parity-dom / SSR 冒烟输入。fixtures 的插槽只能放 HTML 元素
 *   （harness 不支持在 fixtures 里嵌套组件），因此这里校验 flow 包裹层 +
 *   子节点结构；step dialog 的 DOM 由 BottomSheet fixtures 与单测覆盖。
 */

export interface BottomSheetSwitcherFixture {
  name: string;
  props: Record<string, unknown>;
  slots?: Record<string, unknown>;
}

const CHILD = {
  tag: 'div',
  attrs: {class: 'step'},
  slots: {default: 'Step content'},
};

export const fixtures: readonly BottomSheetSwitcherFixture[] = [
  {name: 'default', props: {activeSheet: null}, slots: {default: CHILD}},
  {name: 'active-step', props: {activeSheet: 'details'}, slots: {default: CHILD}},
  {name: 'non-modal', props: {activeSheet: 'details', hasScrim: false}, slots: {default: CHILD}},
];
