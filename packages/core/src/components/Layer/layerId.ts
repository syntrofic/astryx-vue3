// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Layer/useLayer.tsx 的 id 生成（useId）

/**
 * @file layerId.ts
 * @input 无
 * @output useLayerId：与官方 useId 同语义、但归一化后与 React 同形的 id
 * @position Layer 基础设施；Tooltip / HoverCard / InfoTip / Popover 的
 *   aria-describedby / aria-controls 目标 id 都从这里生成。
 *
 * 为什么做 `v-N` → `_R_N_` 映射：官方 id = `useId()`，React 19 产出 `_R_N_`。
 * 浮层关闭时 SSR 只输出惰性 `<template>`，aria 引用是「悬空 id」；L2 的 id 归一化
 * 按文档顺序映射存在的 id，悬空引用无法归一化。映射成 React 同形值是仅有的
 * 无损对齐方式；id 本身不透明，不影响运行时。详见 docs/parity/Layer.md。
 */

import {useId} from 'vue';

export function useLayerId(): string {
  const raw = useId();
  if (raw.startsWith('v-')) {
    return `_R_${raw.slice(2)}_`;
  }
  return raw;
}
