// Copyright (c) Meta Platforms, Inc. and affiliates.
// Chat 家族 parity fixtures：官方 `Chat` 是文档聚合（无 React 组件导出），
// parity:dom 对 `Chat` 记为 n/a；这里保留最小用例覆盖 Vue 家族占位的插槽渲染。

export const fixtures = [
  {name: 'default-slot', slots: {default: 'content'}},
  {name: 'empty-slot', props: {}},
] as const;
