// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/hooks/usePressFeedback.ts

/**
 * @file usePressFeedback.ts
 * @output usePressFeedback
 * @position 把元素标记为触摸按压模型的 pressable 表面，并确保驱动它的
 *   document 级控制器已安装。每个绘制按压的组件都调用它，并把结果展开到
 *   绘制按压的元素上。
 *
 * 官方语义：安装是按 holder 计数的 —— 第一个挂载的 pressable 安装控制器，
 * 最后一个卸载时移除；每个元素不增加监听或状态（一次按压只写一个属性）。
 *
 * 用法：把返回值展开到绘制按压的元素上，并在同一元素上组合
 * `interactionOverlayStyles` 的某个成员（`backgroundColor` / `backgroundImage` /
 * `pressedBackgroundColor`）。控制器在按住时写 `data-astryx-press="on"`，释放后
 * 写 `"fading"`；样式表按 `--color-overlay-pressed` 绘制与淡出。
 *
 * 语义差异（Vue ↔ React）：
 * - React 在 effect 里安装；Vue 在 `onMounted` 安装、`onBeforeUnmount` 释放，
 *   SSR 不触碰 window。
 * - 返回常量对象（`pressableProps`），模板 `v-bind="pressableProps"` 即可。
 */

import {onBeforeUnmount, onMounted} from 'vue';
import {installPressFeedback, pressableProps} from './pressFeedback';

/**
 * 标记元素为 pressable 表面并确保控制器已安装。
 *
 * @example
 * ```vue
 * <button v-bind="pressable" class="astryx-button" />
 * <script setup lang="ts">
 * const pressable = usePressFeedback();
 * </script>
 * ```
 */
export function usePressFeedback(): typeof pressableProps {
  let release: (() => void) | null = null;
  onMounted(() => {
    release = installPressFeedback();
  });
  onBeforeUnmount(() => {
    release?.();
    release = null;
  });
  return pressableProps;
}
