// Copyright (c) Meta Platforms, Inc. and affiliates.
// SideNavCollapseButton parity fixtures（parity-dom 输入）。
// 单独渲染（无 SideNav 折叠上下文）时官方与 Vue 都渲染 null；套在可折叠
// SideNav 内的 DOM 由 SideNav 的 collapsible fixtures 覆盖。

/** @file SideNavCollapseButton.fixtures.ts — `parity-dom SideNavCollapseButton` 的输入。 */
export const fixtures = [
  {name: 'standalone', props: {}},
  {name: 'standalone-label', props: {label: 'Toggle'}},
] as const;
