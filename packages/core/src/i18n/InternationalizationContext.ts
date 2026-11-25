// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/i18n/InternationalizationContext.ts

/**
 * @file InternationalizationContext.ts
 * @input Vue 的 provide/inject、defaultTranslator、i18n 类型
 * @output InternationalizationContext（InjectionKey）与 InternationalizationContextValue
 * @position 客户端 locale + messages 的上下文定义。
 *
 * 与官方结构一致：与 Provider 组件分离，组件可只消费上下文而不引入完整 Provider。
 * 本模块不导入 resolver（只读 locale 的模块因此跳过消息解析器）。
 *
 * Vue 语义差异（见 docs/parity/InternationalizationProvider.md）：
 * - React 的 `createContext` → Vue `InjectionKey` + `inject`；
 * - 上下文值是 `ComputedRef<...>`（Provider 的 props 变化时消费者响应式更新），
 *   这是 Vue 惯用写法；React 版是普通对象。
 * - 官方用 `utils/sharedContext.ts` 的 realm 级共享上下文（`createSharedContext`）；
 *   Vue 版用 realm 级 `Symbol.for` 作为 InjectionKey（`realm.ts` 的 `sharedKey`），
 *   同一页面上两份 `@syntrofic/core` 副本互相 provide/inject 也能命中。
 */

import {computed, inject, type ComputedRef, type InjectionKey} from 'vue';
import type {getResolve} from './resolve';
import type {CalendarSystem} from './calendarSystem';
import type {Locale, MessagesByLocale, Overrides} from './types';
import {defaultTranslator} from './defaultTranslator';
import {sharedKey} from './realm';

type Translate = ReturnType<typeof getResolve>;

export interface InternationalizationContextValue {
  locale: Locale;
  direction: 'ltr' | 'rtl';
  /**
   * The provider's requested calendar system. A context without it means
   * Gregorian dates.
   */
  calendar?: CalendarSystem;
  messages: MessagesByLocale;
  overrides?: Overrides;
  translate: Translate;
}

/**
 * 无 Provider 时的默认上下文值：locale 'en'、ltr、无日历。
 *
 * `translate` 读取 translatingContext.ts 在加载时填入的
 * defaultTranslator 槽；只有在没有任何翻译模块加载时才返回 key
 * （官方注释：任何翻译路径都到不了这个分支）。
 */
export const DEFAULT_INTERNATIONALIZATION_CONTEXT: InternationalizationContextValue =
  {
    locale: 'en',
    direction: 'ltr',
    messages: {},
    translate: (key, values) => defaultTranslator.translate?.(key, values) ?? key,
  };

/** 无 Provider 时 inject 使用的共享 ComputedRef（值恒定）。 */
const defaultContextRef: ComputedRef<InternationalizationContextValue> =
  computed(() => DEFAULT_INTERNATIONALIZATION_CONTEXT);

/**
 * Vue injection key for the nearest `InternationalizationProvider`.
 * 无 Provider 时 `inject` 回退到 {@link defaultContextRef}。
 *
 * 与官方 `createSharedContext` 等价：用 realm 级 `Symbol.for`（`sharedKey`）
 * 而不是模块私有 `Symbol()`，因此同一页面的两份 Core 副本共享同一个 key，
 * 一份副本里的 Provider 能覆盖另一份副本组件的 inject。
 */
export const InternationalizationContextKey: InjectionKey<
  ComputedRef<InternationalizationContextValue>
> = sharedKey('context/InternationalizationContext', 1) as InjectionKey<
  ComputedRef<InternationalizationContextValue>
>;

/**
 * API 命名对齐：官方 `InternationalizationContext` 是 context 对象本身，
 * Vue 版就是同一个 InjectionKey（与主题的 `ThemeContext` 别名同一处理）。
 */
export const InternationalizationContext: typeof InternationalizationContextKey =
  InternationalizationContextKey;

/**
 * 读取最近的 Provider 上下文（无 Provider 时返回默认英文上下文）。
 * 必须在 setup 内调用；组件一般用 `useTranslator` / `useLocale` / `useDirection`。
 */
export function injectInternationalizationContext(): ComputedRef<InternationalizationContextValue> {
  return inject(InternationalizationContextKey, defaultContextRef);
}
