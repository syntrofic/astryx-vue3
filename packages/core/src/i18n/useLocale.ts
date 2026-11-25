// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/i18n/useLocale.ts

/**
 * @file useLocale.ts
 * @input InternationalizationContext（inject）
 * @output 当前生效的 BCP 47 locale
 * @position 公开的 Provider 感知 locale 访问器。组件把 locale 传给纯格式化
 *   辅助函数（plainDateFormat / formatInstant / 图表 formatter …）或
 *   useCollator() 时使用。无 Provider 时返回 'en'。
 *
 * Vue 语义差异（见 docs/parity/InternationalizationProvider.md）：
 * 返回 `ComputedRef<Locale>`（Provider 切换 locale 时响应式更新），
 * 官方 hook 直接返回 string。模板中自动解包 `{{ locale }}`。
 */

import {computed, type ComputedRef} from 'vue';
import {injectInternationalizationContext} from './InternationalizationContext';
import type {Locale} from './types';

export function useLocale(): ComputedRef<Locale> {
  const context = injectInternationalizationContext();
  return computed(() => context.value.locale);
}
