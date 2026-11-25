// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/i18n/InternationalizationProvider.tsx

/**
 * @file InternationalizationProvider.types.ts
 * @input i18n 类型
 * @output InternationalizationProviderProps
 * @position Provider 组件的 props 类型；与官方 interface 逐条对齐。
 *
 * Vue 语义差异：官方的 `children: ReactNode`（必填）→ Vue 默认插槽；
 * `locale` 在官方为必填，Vue 版可省略（省略 → `resolveDefaultLocale()`：
 * `navigator.languages[0]` → `navigator.language` → `'en'`，SSR 回退 `'en'`）。
 * 显式传 `null` 仍在开发期抛 `devPropError`（保留官方对误传 null 的诊断）。
 * 其余 props 同名、同类型、同默认（无默认值 → undefined）。
 */

import type {CalendarSystem} from '../../i18n/calendarSystem';
import type {
  Locale,
  Overrides,
  ProviderMessagesByLocale,
} from '../../i18n/types';

export interface InternationalizationProviderProps {
  /**
   * BCP 47 language tag. Examples: `'en'`, `'pt'`, `'pt-BR'`, `'zh-Hans'`.
   *
   * Regional tags are respected — resolving a message walks the tag from
   * most-specific to least-specific (`pt-BR` → `pt`), then falls back to
   * the shipped `en` catalog.
   *
   * Vue 版扩展：省略时从运行环境推断（`navigator.languages[0]` →
   * `navigator.language` → `'en'`；SSR 无 navigator 时为 `'en'`）。
   * 官方要求显式传入；需要与官方完全一致的确定性输出时请始终传入。
   */
  locale?: Locale;
  /**
   * Additional shipped catalogs to make available for the selected locale.
   * `en` is bundled with astryx and never needs to be listed here.
   *
   * @example
   * ```vue
   * <InternationalizationProvider locale="fr-FR" :messages="{'fr-FR': frFR}">
   *   <slot />
   * </InternationalizationProvider>
   * ```
   */
  messages?: ProviderMessagesByLocale;
  /**
   * Sparse per-locale overrides applied on top of shipped defaults.
   * Only the keys you want to override need to be listed.
   *
   * @example
   * ```vue
   * <InternationalizationProvider
   *   locale="fr"
   *   :overrides="{fr: {'@astryx.pagination.next': 'Suivant'}}"
   * />
   * ```
   */
  overrides?: Overrides;
  /**
   * Optional explicit text direction override. When omitted, direction is derived
   * from `locale` via `Intl.Locale.getTextInfo()`. Provide this to force a
   * direction (e.g. RTL layout testing under an English catalog) or to skip the
   * derivation when you already know the direction.
   *
   * This sets the direction astryx reads via context; it does NOT set the DOM
   * `dir` attribute. You must set `dir` on `<html>` (or a wrapping element)
   * yourself — astryx components mirror layout and directional icons from the
   * DOM `dir`, so an RTL locale won't visually mirror without it. Keep the two
   * in sync (e.g. `dir={getLocaleDirection(locale)}` on both).
   */
  dir?: 'ltr' | 'rtl';
  /**
   * The calendar system of this subtree, such as `'persian'` or `'hebrew'`.
   * `Calendar` shows it, and Timestamp, PowerSearch, and Lab's Schedule write
   * their dates in it. `DateInput`, `DateRangeInput`, and `DateTimeInput`
   * show it too. Values stay Gregorian ISO dates. When omitted, the calendar is
   * Gregorian. A component's own `calendar` prop takes precedence.
   */
  calendar?: CalendarSystem;
}
