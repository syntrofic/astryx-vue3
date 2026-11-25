// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/hooks/useAnimatedLayout.ts

/**
 * @file useAnimatedLayout.ts
 * @input 容器元素（滚动容器或面板）的 ref
 * @output `useAnimatedLayout({containerRef})` → 不透明的 `AnimatedLayout` handle，
 *   传给 Collapsible / List 等会改变尺寸的组件
 * @position `motion/animatedLayout.ts` 的 Vue hook 外壳（官方同名 hook）。
 *
 * 官方用 `useMemo` 让 handle 跨渲染稳定；Vue 在 setup 里创建一次即可：容器在
 * 变化运行时才读取，因此 ref 之后赋值也能被看到。SSR 安全（只创建闭包）。
 */

import {createAnimatedLayout, type AnimatedLayout} from '../motion/animatedLayout';
import type {Ref} from 'vue';

export interface UseAnimatedLayoutOptions {
  /** 内容在其中滑动的容器：滚动容器或面板。 */
  containerRef: Readonly<Ref<HTMLElement | null>>;
}

/**
 * 返回一个 handle，传给会改变尺寸的组件（如 Collapsible）。
 *
 * @example
 * ```ts
 * const containerRef = ref<HTMLElement | null>(null);
 * const animatedLayout = useAnimatedLayout({containerRef});
 * // <div ref="containerRef"><Collapsible :animated-layout="animatedLayout">…</Collapsible></div>
 * ```
 */
export function useAnimatedLayout({
  containerRef,
}: UseAnimatedLayoutOptions): AnimatedLayout {
  return createAnimatedLayout(() => containerRef.value);
}

export type {AnimatedLayout};
