// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/hooks/useIsomorphicLayoutEffect.ts

/**
 * @file useIsomorphicLayoutEffect.ts
 * @output useIsomorphicLayoutEffect
 * @position SSR 安全的基础 composable：需要在 DOM 提交后同步执行的副作用
 *   （测量、写布局）用它，避免在 setup 顶层触碰 DOM。
 *
 * 官方语义：客户端是 `useLayoutEffect`；服务端退化成 `useEffect`（SSR 期间两者
 * 都不执行），只是为了避免 React 在服务端对 useLayoutEffect 发出警告。
 *
 * 语义差异（Vue ↔ React）：
 * - Vue 的 `onMounted` 只在客户端执行，且在 DOM 补丁/beforeMount 钩子之后、
 *   浏览器绘制之前运行 —— 与 `useLayoutEffect` 在「布局读取」用途上等价；
 *   SSR 期间不执行，因此天然可同构，不需要 `typeof window` 分支。
 * - 官方 hook 依赖数组由 React 管理；Vue 版按官方组件用法（挂载/卸载语义）
 *   实现为一次性的 mount effect。需要随依赖重跑时，在调用方用
 *   `watch(..., {flush: 'post'})`，而不是给本函数加 deps（见 docs/02 §4）。
 * - 清理函数在 `onBeforeUnmount` 执行；Vue 的 `onUnmounted` 之后 DOM 已移除，
 *   本函数与 React layout effect 的 cleanup 时机一致取「卸载前」。
 */

import {getCurrentInstance, onBeforeUnmount, onMounted} from 'vue';

/** effect 可返回清理函数；不支持 async。 */
export type IsomorphicLayoutEffect = () => void | (() => void);

/**
 * 在客户端 DOM 提交后同步执行 `effect`，卸载前执行其清理函数；SSR 期间为 no-op。
 *
 * @example
 * ```ts
 * useIsomorphicLayoutEffect(() => {
 *   const rect = container.value?.getBoundingClientRect();
 *   // ...
 * });
 * ```
 */
export function useIsomorphicLayoutEffect(effect: IsomorphicLayoutEffect): void {
  // 在组件外调用时（例如测试直接调用）让 Vue 的 getCurrentInstance 为空，
  // 此时退化为「立即执行一次」而不是静默丢弃，便于纯逻辑测试。
  if (getCurrentInstance() == null) {
    effect();
    return;
  }
  let cleanup: void | (() => void);
  onMounted(() => {
    cleanup = effect();
  });
  onBeforeUnmount(() => {
    cleanup?.();
  });
}
