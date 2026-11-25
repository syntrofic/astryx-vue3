<!--
  Copyright (c) Meta Platforms, Inc. and affiliates.
  移植自 @astryxdesign/core@0.7.17 src/i18n/InternationalizationProvider.tsx（179 行）
-->
<template>
  <slot />
</template>

<script setup lang="ts">
/**
 * @file InternationalizationProvider.vue
 * @input props：locale（可省略，省略时按 navigator 推断）、messages、overrides、
 *   dir、calendar + 默认插槽
 * @output 非视觉上下文边界：向下游 Astryx 组件提供 locale / direction /
 *   calendar / messages / overrides / translate。**不渲染任何 DOM 元素**。
 * @position i18n 的 Provider 组件（官方位于 src/i18n/，本仓库按「组件=目录」约定
 *   放在 components/InternationalizationProvider/，公开 API 不变）。
 *
 * 与官方一致：没有 Provider 时组件仍工作（用 shipped en catalog 静默回退）；
 * 没有 children 以外的输出、不设置 DOM `dir`。
 *
 * Vue 语义差异（见 docs/parity/InternationalizationProvider.md）：
 * - React context value 是普通对象，Vue 用 `provide` + `ComputedRef`，
 *   props 变化时消费者响应式更新；
 * - 值对象按官方 useMemo 的依赖（locale/direction/calendar/messages/overrides）
 *   重新计算：translate 每次 props 变化重建，与官方一致；
 * - `locale` 可省略（官方必填）：省略时 `resolveDefaultLocale()` =
 *   `navigator.languages[0]` → `navigator.language` → `'en'`（SSR `'en'`）；
 *   显式 `null` 仍在开发期抛 devPropError。
 */

import {computed, provide} from 'vue';
import {
  InternationalizationContextKey,
  type InternationalizationContextValue,
} from '../../i18n/InternationalizationContext';
import {getResolve} from '../../i18n/resolve';
import {getLocaleDirection} from '../../i18n/getLocaleDirection';
import {resolveCalendarSystem} from '../../i18n/useCalendarSystem';
import {resolveDefaultLocale} from '../../i18n/defaultLocale';
import type {CalendarSystem} from '../../i18n/calendarSystem';
import type {
  Locale,
  MessagesByLocale,
  ProviderMessagesByLocale,
} from '../../i18n/types';
import {devPropError} from '../../composables';
import type {InternationalizationProviderProps} from './InternationalizationProvider.types';

defineOptions({name: 'AstryxInternationalizationProvider', inheritAttrs: false});

const props = defineProps<InternationalizationProviderProps>();

const PROVIDER_NAME = 'InternationalizationProvider';

// 与官方一致：开发期显式传 null 时抛带修复指引的错误。
// （官方用 bundler 替换的 process.env.NODE_ENV；这里在 process 不存在时视为开发环境。）
declare const process:
  | {readonly env: {readonly NODE_ENV?: string}}
  | undefined;
function isDev(): boolean {
  try {
    return typeof process === 'undefined' || process?.env.NODE_ENV !== 'production';
  } catch {
    return true;
  }
}
if (isDev() && props.locale === null) {
  throw devPropError(
    PROVIDER_NAME,
    'locale',
    'cannot be null: pass a BCP 47 language tag (for example locale="en" or ' +
      'locale="pt-BR"), or omit it to follow the runtime locale.',
  );
}

/**
 * 最终生效的 locale：显式 prop 优先；省略时按运行环境推断
 * （`navigator.languages[0]` → `navigator.language` → `'en'`）。
 */
const resolvedLocale = computed<Locale>(
  () => props.locale ?? resolveDefaultLocale(),
);

/**
 * 官方 normalizeMessages：把 runtime string catalog 归一化成 rich catalog
 * （context 的 messages 字段保持 MessagesByLocale 形状）。混合输入也支持。
 */
function normalizeMessages(
  messages: ProviderMessagesByLocale,
): MessagesByLocale {
  const hasRuntimeCatalog = Object.values(messages).some(catalog =>
    Object.values(catalog).some(entry => typeof entry === 'string'),
  );
  if (!hasRuntimeCatalog) {
    return messages as MessagesByLocale;
  }

  return Object.fromEntries(
    Object.entries(messages).map(([locale, catalog]) => [
      locale,
      Object.fromEntries(
        Object.entries(catalog).map(([key, entry]) => [
          key,
          typeof entry === 'string' ? {defaultMessage: entry} : entry,
        ]),
      ),
    ]),
  ) as MessagesByLocale;
}

// 官方：const direction = dir ?? getLocaleDirection(locale);
// Vue：locale 可能由运行环境推断，所以 dir 基于最终生效的 locale 推导。
const direction = computed<'ltr' | 'rtl'>(
  () => props.dir ?? getLocaleDirection(resolvedLocale.value),
);

// 官方：calendarProp != null ? resolveCalendarSystem(...) : 'gregory'
const calendar = computed<CalendarSystem>(() =>
  props.calendar != null
    ? resolveCalendarSystem(props.calendar, PROVIDER_NAME)
    : 'gregory',
);

const messages = computed<MessagesByLocale>(() =>
  normalizeMessages(props.messages ?? {}),
);

// 官方 value = useMemo(..., [locale, direction, calendar, messages, overrides])；
// translate 由 getResolve(locale, providedMessages, overrides) 生成。
const translate = computed(() =>
  getResolve(resolvedLocale.value, props.messages ?? {}, props.overrides),
);

const context = computed<InternationalizationContextValue>(() => ({
  locale: resolvedLocale.value,
  direction: direction.value,
  calendar: calendar.value,
  messages: messages.value,
  overrides: props.overrides,
  translate: translate.value,
}));

provide(InternationalizationContextKey, context);
</script>
