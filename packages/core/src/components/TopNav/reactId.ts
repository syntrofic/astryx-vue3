// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 的 useId 生成形态（React 19.3）

/**
 * @file reactId.ts
 * @input Vue `useId()` 的原始值（`v-N`）与组件内的 hook 序号
 * @output 与 React 19.3 SSR 同形的 id
 * @position TopNav 内部工具。
 *
 * 为什么需要：React 19.3 的 `useId()` 在同一组件里**第一次**调用产出
 * `_R_<treeId>_`，后续调用产出 `_R_<treeId>H<n>_`（n = 第几个 hook）。
 * 这里保留 TopNav 已有的层 ID 格式。L2 为尚未挂载的框架生成 ID 分配
 * 独立编号，同一 ID 在 aria-controls 与 popoverTarget 中共享编号。
 */

/** Vue `useId()` 原始值 → React 第一个 useId 形态。 */
export function reactId(raw: string): string {
  const match = /^v-(\d+)$/.exec(raw);
  return match ? `_R_${match[1]}_` : raw;
}

/**
 * 组件内第 `hookIndex` 个 useId 的 React 形态：
 * `reactHookId(useId(), 0)` → `_R_0_`；`reactHookId(useId(), 1)` → `_R_0H1_`。
 */
export function reactHookId(raw: string, hookIndex: number): string {
  const base = reactId(raw);
  if (hookIndex <= 0) return base;
  return `${base.replace(/_$/, '')}H${hookIndex}_`;
}
