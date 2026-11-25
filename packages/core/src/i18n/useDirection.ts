// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/i18n/useDirection.ts

/**
 * @file useDirection.ts
 * @input InternationalizationContext（inject）
 * @output 'ltr' | 'rtl'
 * @position 读取环境文字方向的 composable。无 Provider 时返回 'ltr'
 *   （与 useTranslator 的英文静默回退模式一致）。
 *
 * 渲染期最后手段。优先顺序：CSS 逻辑属性 → 共享 `rtlStyles.mirror`（方向性
 * 图标的 CSS scaleX，而不是换 icon 名）→ 行为逻辑里的惰性 DOM 读取
 * （isRtlElement）。只有在渲染期确实需要该值时才用它；Provider 的 direction
 * 可能与实际 `<html dir>` 不一致（hydration 时）。
 *
 * Vue 语义差异：返回 `ComputedRef<'ltr' | 'rtl'>`，官方 hook 直接返回值。
 */

import {computed, type ComputedRef} from 'vue';
import {injectInternationalizationContext} from './InternationalizationContext';

export function useDirection(): ComputedRef<'ltr' | 'rtl'> {
  const context = injectInternationalizationContext();
  return computed(() => context.value.direction);
}
