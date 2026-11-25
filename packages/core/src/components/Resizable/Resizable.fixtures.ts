// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Resizable/ResizeHandle.tsx 的 props 面

/**
 * @file Resizable.fixtures.ts
 * @input —
 * @output `fixtures`：ResizeHandle 的 props（**可 JSON 序列化**，不含
 *   `resizable`——它是带回调的不透明对象）
 * @position Resizable 是无 SFC 的内部模块（`ResizeHandle.ts` 渲染函数 +
 *   `resizable.css`），parity-dom/parity-css 按 `*.vue` 发现组件，因此本文件
 *   不是 L2 输入；它是 Resizable.test.ts 的 SSR 夹具。见 README「parity」。
 */

export const fixtures = [
  {name: 'default', props: {}},
  {name: 'divider', props: {hasDivider: true}},
  {name: 'vertical', props: {direction: 'vertical'}},
  {name: 'overlay', props: {position: 'overlay'}},
  {name: 'hidden-pill', props: {isAlwaysVisible: false}},
  {name: 'pill-start', props: {isAlwaysVisible: false, pillPlacement: 'start'}},
  {name: 'pill-end', props: {isAlwaysVisible: false, pillPlacement: 'end'}},
  {name: 'pill-center', props: {isAlwaysVisible: false, pillPlacement: 'center'}},
  {name: 'disabled', props: {isDisabled: true}},
  {name: 'labelled', props: {label: 'Resize sidebar'}},
] as const;
