// Copyright (c) Meta Platforms, Inc. and affiliates.
// NavIcon parity fixtures（parity-dom 输入）。

/** @file NavIcon.fixtures.ts — `parity-dom NavIcon` 的输入。 */
export const fixtures = [
  {name: 'text-icon', props: {icon: 'star'}},
  // 官方 NavIcon 只渲染 `icon` prop（children 被忽略）；Vue 的默认插槽是
  // Node prop → slot 的附加能力，不在 parity 中比较（否则 React 侧无子节点）。
  {name: 'empty', props: {}},
] as const;
