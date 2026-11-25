// Copyright (c) Meta Platforms, Inc. and affiliates.
// MobileNavToggle parity fixtures（parity-dom 输入）。

/** @file MobileNavToggle.fixtures.ts — `parity-dom MobileNavToggle` 的输入。
 * 无 AppShell 上下文时官方渲染 null（断点以上/未启用），Vue 版同样返回空。 */
export const fixtures = [
  {name: 'default', props: {}},
  {name: 'label', props: {label: 'Menu'}},
] as const;
