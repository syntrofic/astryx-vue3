// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/i18n/index.ts（公开面，见下方差异）

/**
 * @file index.ts
 * @input InternationalizationProvider / InternationalizationContext / hooks /
 *   translator / types
 * @output i18n 子包的公开面
 * @position 组件入口；由 packages/core/src/index.ts 再导出（见下方「与官方的结构差异」）。
 *
 * 与官方一致的公开 API：
 *   - InternationalizationProvider — Provider 组件及 props
 *   - useTranslator               — 返回 translator 函数
 *   - useLocale                   — 返回 Provider locale
 *   - useCollator                 — Provider 绑定的 locale 感知比较器
 *   - useDirection                — 返回环境文字方向
 *   - getLocaleDirection          — 服务端安全的 locale → direction 辅助
 *   - Translator                  — 消费者注入自有 i18n 运行时的接口
 *   - CalendarSystem              — 日期组件可展示的日历
 *   - Locale / Catalog / MessageEntry / RuntimeCatalog / MessagesByLocale /
 *     ProviderMessagesByLocale / Overrides — 目录类型
 *
 * 与官方的结构差异（见 docs/parity/InternationalizationProvider.md）：
 * 1. Provider 实现在组件目录，根入口与 i18n 子路径均导出相同的组件。
 * 2. 额外导出（Vue 版内部/便捷面）：`useComponentTranslator`（官方仅内部可用，
 *    供后续组件把硬编码英文换成 catalog key）、`registerEnglishFallback`、
 *    `shippedLocaleLoaders`/`SHIPPED_LOCALES`（31 份 catalog 的懒加载表）、
 *    `formatMessage`、`firstStrongDirection`、
 *    `resolveLocaleChain`/`getResolve`。
 * 3. 官方 `useComponentTranslator` 从 `./useComponentTranslator` 直接导入；
 *    Vue 组件可以用 `@syntrofic/core/i18n` 的导出，也可以用
 *    `../../i18n/useComponentTranslator` 私有路径（与官方组件源码写法一致）。
 */

export {InternationalizationProvider} from '../components/InternationalizationProvider';
export type {InternationalizationProviderProps} from '../components/InternationalizationProvider';
export {InternationalizationContext} from './publicContext';
export {
  InternationalizationContextKey,
  DEFAULT_INTERNATIONALIZATION_CONTEXT,
  injectInternationalizationContext,
} from './InternationalizationContext';
export type {InternationalizationContextValue} from './InternationalizationContext';

export {useTranslator} from './useTranslator';
export type {TranslatorFn} from './useTranslator';
export {useComponentTranslator, registerEnglishFallback} from './useComponentTranslator';
export {useLocale} from './useLocale';
export {useCollator} from './useCollator';
export {useDirection} from './useDirection';
export {useListFormatter} from './useListFormatter';
export {getLocaleDirection} from './getLocaleDirection';

export {
  useCalendarSystem,
  resolveCalendarSystem,
  resolveShownCalendar,
} from './useCalendarSystem';
export {
  CALENDAR_SYSTEMS,
  isCalendarSystem,
  isCalendarSystemAvailable,
  isGregorianAligned,
  isGregorianCalendar,
} from './calendarSystem';
export type {CalendarSystem} from './calendarSystem';

export {
  firstStrongDirection,
  hasStrongRightToLeft,
} from './firstStrongDirection';

export {getResolve, resolveLocaleChain} from './resolve';
export {getNavigatorLocale, resolveDefaultLocale} from './defaultLocale';
export {formatMessage} from './messageFormat';
export {englishFallback} from './englishFallback';
export {registerFullEnglishFallback} from './fullEnglishFallback';
export {defaultTranslator} from './defaultTranslator';
export {
  SHIPPED_LOCALES,
  shippedLocaleLoaders,
  enCatalog,
  resolveShippedLocale,
  isShippedLocale,
  loadLocaleCatalog,
  isLocaleCatalogLoaded,
} from './localeLoaders';
export type {ShippedLocale} from './localeLoaders';

export type {Translator} from './translator';
export type {
  Locale,
  Catalog,
  MessageEntry,
  RuntimeCatalog,
  MessagesByLocale,
  ProviderMessagesByLocale,
  Overrides,
} from './types';
