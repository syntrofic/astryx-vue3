// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/hooks/useEntryAnimation.ts

/**
 * @file useEntryAnimation.ts
 * @input 动画预设（slideDown / slideUp / fadeIn / scaleIn）
 * @output useEntryAnimation —— 只在「首屏绘制之后动态插入」的元素上播放入场动画
 * @position FieldStatus 的入场动画来源；官方公开 hook（hooks/useEntryAnimation.ts）。
 *
 * 官方语义（逐条保留）：
 * - 只在元素于首屏绘制之后动态挂载时播放；SSR / hydration 的元素不播放；
 * - `prefers-reduced-motion: reduce` 时 `animation-name: none`；
 * - 动画只捕获一次（挂载时决定），后续重渲染不重新播放。
 *
 * Vue 3.5 hydration binds the component vnode's DOM node before setup.
 * A fresh client mount has no DOM node at setup.
 */

import {computed, getCurrentInstance, inject, ssrContextKey, toValue, type ComputedRef, type MaybeRefOrGetter} from 'vue';

/** 官方动画预设。 */
export type EntryAnimationPreset =
  | 'slideDown'
  | 'slideUp'
  | 'fadeIn'
  | 'scaleIn';

/** 官方模块级 `initialPaintComplete`：首屏绘制完成后为 true。 */
let initialPaintComplete = false;
if (typeof window !== 'undefined') {
  window.requestAnimationFrame?.(() => {
    initialPaintComplete = true;
  });
}

const PRESET_CLASS: Record<EntryAnimationPreset, string> = {
  slideDown: 'astryx-field-status--entry-slide-down',
  slideUp: 'astryx-field-status--entry-slide-up',
  fadeIn: 'astryx-field-status--entry-fade-in',
  scaleIn: 'astryx-field-status--entry-scale-in',
};

/**
 * 返回入场动画的内部类名（挂载时一次性捕获，官方 `useState(() => …)` 语义）。
 * 不播放动画时返回 `null`。预设可随渲染更新，是否播放仍在 setup 中确定一次。
 */
export function useEntryAnimation(
  preset: MaybeRefOrGetter<EntryAnimationPreset> = 'slideDown',
): ComputedRef<string | null> {
  const instance = getCurrentInstance();
  const isServerRendering = instance != null && inject(ssrContextKey, null) != null;
  const isHydrating = instance?.vnode.el != null;
  const animate = !isServerRendering && !isHydrating && initialPaintComplete;
  return computed(() => animate ? PRESET_CLASS[toValue(preset)] : null);
}
