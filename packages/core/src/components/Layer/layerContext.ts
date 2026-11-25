// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Layer/LayerContext.ts +
// src/Layer/LayerDepthContext.tsx + src/Layer/layerInset.ts

/**
 * @file layerContext.ts
 * @input 无（provide/inject 键 + 纯工具）
 * @output LayerProvider 的 provide/inject 键、嵌套深度上下文、inset → CSS 变量映射
 * @position Layer 运行时；Layer.vue / LayerProvider.vue 使用。
 *
 * Vue ↔ React 语义差异：
 * - Vue InjectionKey 在同一 Vue 运行时的 Core 副本之间共享。
 * - 深度上下文：官方 `LayerDepthContext` 用于关闭栈排序。Vue 的 provide/inject 会穿过
 *   Teleport（组件层级不因 DOM 移动而改变），语义等价。
 */

import {inject, provide} from 'vue';
import {createSharedContext} from '../../utils/sharedContext';
import type {LayerContextValue, LayerInset} from './Layer.types';

/** LayerProvider 上下文键（官方 `LayerContext`）。 */
export const LAYER_CONTEXT_KEY = createSharedContext<LayerContextValue | null>('LayerContext', 1, null).key;

/** 嵌套深度键（官方 `LayerDepthContext`）。 */
export const LAYER_DEPTH_KEY = createSharedContext('LayerDepthContext', 1, 0).key;

/** 读取最近的 LayerProvider；没有时返回 null（官方回退语义）。 */
export function useLayerContext(): LayerContextValue | null {
  return inject(LAYER_CONTEXT_KEY, null);
}

/** 当前层在关闭栈中的嵌套深度（无 provider 时为 0）。 */
export function useLayerDepth(): number {
  return inject(LAYER_DEPTH_KEY, 0);
}

/** 为子树提供 depth + 1（Layer.vue 的内容边界内调用）。 */
export function provideLayerDepth(parentDepth: number): void {
  provide(LAYER_DEPTH_KEY, parentDepth + 1);
}

const INSET_PROPERTIES: ReadonlyArray<[keyof LayerInset, string]> = [
  ['blockStart', '--astryx-layer-inset-block-start'],
  ['blockEnd', '--astryx-layer-inset-block-end'],
  ['inlineStart', '--astryx-layer-inset-inline-start'],
  ['inlineEnd', '--astryx-layer-inset-inline-end'],
];

function toCssLength(value: number | string): string {
  return typeof value === 'number' ? `${value}px` : value;
}

/**
 * 官方 `layerInsetProperties`：把 provider 声明的 inset 变成层容器上的内联
 * 自定义属性。未声明的边不写，让 gutter 的 `0px` 回退生效。
 */
export function layerInsetProperties(
  inset: LayerInset | undefined,
): Record<string, string> {
  const style: Record<string, string> = {};
  if (inset) {
    for (const [edge, property] of INSET_PROPERTIES) {
      const value = inset[edge];
      if (value != null && value !== '') {
        style[property] = toCssLength(value);
      }
    }
  }
  return style;
}

/** Combine declarations by edge for callers constructing an inset. */
export function mergeLayerInset(
  outer: LayerInset | undefined,
  inner: LayerInset | undefined,
): LayerInset | undefined {
  if (!outer) return inner;
  if (!inner) return outer;
  return {...outer, ...inner};
}
