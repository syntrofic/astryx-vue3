// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Text/textClampContext.ts

/**
 * @file textClampContext.ts
 * @output TextClampContext —— true 表示位于「会截断行」的 Text 内部
 * @position 内部模块；Text 提供、Link 读取。
 *
 * 官方用 `createLayerScopedContext('TextClampContext', 1, false)`：
 * Layer 边界会把它重置为 false（Layer 里的内容不在被截断的文本框内）。
 * Layer 尚未移植，Vue 版先用普通 InjectionKey + 默认 false 等价实现。
 *
 * TEMP-PENDING Layer/layerScopedContext port：Layer 移植后改为 layer-scoped。
 */

import {createLayerScopedContext} from '../Layer/layerScopedContext';
import {computed, type ComputedRef} from 'vue';

/** TextClampContext 值的形状：false | ComputedRef<boolean>。 */
export type TextClampContextValue = boolean | ComputedRef<boolean>;

/** 读取 clamp 上下文的注入 key。默认（未提供）为 false。 */
export const TextClampContext = createLayerScopedContext<TextClampContextValue>(
  'TextClampContext',
  1,
  false,
);

/** 提供方使用：把响应式布尔值包装成上下文值。 */
export function provideTextClampFlag(flag: ComputedRef<boolean>): TextClampContextValue {
  return computed(() => flag.value);
}
