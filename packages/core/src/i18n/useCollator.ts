// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/i18n/useCollator.ts

/**
 * @file useCollator.ts
 * @input InternationalizationContext（inject）+ 可选 Intl.CollatorOptions
 * @output 绑定当前 locale 的 memoized Intl.Collator
 * @position 公开的 Provider 感知字符串比较 composable。需要 locale 正确的排序
 *   时使用，而不是自行构造 Intl.Collator。
 *
 * 无 Provider 时回退 'en'，与 useTranslator/useDirection/useLocale 一致。
 *
 * Vue 语义差异（见 docs/parity/InternationalizationProvider.md）：
 * 返回 `ComputedRef<Intl.Collator>`（locale 变化时重建）；options 按对象身份
 * 参与缓存（与官方的 useMemo 依赖一致：调用方每次传新对象会重建）。
 */

import {computed, type ComputedRef} from 'vue';
import {injectInternationalizationContext} from './InternationalizationContext';

/**
 * Returns an `Intl.Collator` for the active provider locale, memoized across
 * renders where the locale and options object are unchanged.
 *
 * @example
 * ```ts
 * const collator = useCollator({numeric: true});
 * const sorted = [...items].sort((a, b) => collator.value.compare(a.name, b.name));
 * ```
 */
export function useCollator(
  options?: Intl.CollatorOptions,
): ComputedRef<Intl.Collator> {
  const context = injectInternationalizationContext();
  return computed(() => new Intl.Collator(context.value.locale, options));
}
