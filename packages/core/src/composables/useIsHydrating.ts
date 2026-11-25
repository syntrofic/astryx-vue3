// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/hooks/useIsHydrating.ts

/**
 * @file useIsHydrating.ts
 * @output useIsHydrating
 * @position SSR 首帧一致性基础：需要「首帧渲染服务端 markup、水合完成后才切到
 *   客户端形态」的组件（官方 useEntryAnimation 的消费者）用它，而不是
 *   first-paint flag / 定时器 / rAF / mount effect。
 *
 * 官方语义：SSR 渲染与「水合服务端 HTML 的那次客户端渲染」返回 true，其余
 * 客户端渲染返回 false（React `useSyncExternalStore` 的 server/client snapshot）。
 *
 * 语义差异（Vue ↔ React）：
 * - Vue 3 没有公开的 hydration 标志（`isHydrating` 在 runtime-core 内部）。
 *   本实现返回 `shallowRef(true)`，在 `onMounted` 置 false：
 *   · SSR 渲染期间恒为 true；
 *   · 客户端首次渲染（无论是否在 hydration）也是 true，挂载后变 false；
 *   · 客户端纯 CSR 应用因此会多一次 true 首帧，与官方「CSR 首帧即 false」
 *     不同。这是 Vue 无公开水合状态下的既定折中，登记在
 *     `docs/parity/composables.md`；需要严格区分的场景由调用方传入自己的
 *     hydration 标志。
 * - 返回只读 `Ref<boolean>`，模板自动解包；逻辑代码读 `.value`。
 */

import {onMounted, readonly, shallowRef, type Ref} from 'vue';

/**
 * SSR 与客户端首帧返回 true，挂载完成后返回 false。
 *
 * @example
 * ```ts
 * const isHydrating = useIsHydrating();
 * // <div :data-hydrating="isHydrating ? '' : undefined">
 * ```
 */
export function useIsHydrating(): Readonly<Ref<boolean>> {
  const hydrating = shallowRef(true);
  if (typeof window !== 'undefined') {
    onMounted(() => {
      hydrating.value = false;
    });
  }
  return readonly(hydrating) as Readonly<Ref<boolean>>;
}
