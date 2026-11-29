// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/i18n/useCalendarSystem.ts

/**
 * @file useCalendarSystem.ts
 * @input InternationalizationContext 与组件自身可选的 `calendar`
 * @output 日期组件展示的日历系统 + 归一化辅助函数
 * @position 内部 i18n composable；被 InternationalizationProvider、日期组件与
 *   公开日历 hooks 读取。
 *
 * Vue 语义差异（见 docs/parity/InternationalizationProvider.md）：
 * `useCalendarSystem()` 返回 `ComputedRef<CalendarSystem>`（响应 Provider 的
 * calendar 变化），官方 hook 直接返回值。
 */

import {computed, toValue, type ComputedRef, type MaybeRefOrGetter} from 'vue';
import {
  type CalendarSystem,
  isCalendarSystem,
  isCalendarSystemAvailable,
} from './calendarSystem';
import {warnOnce} from '../composables/devWarning';
import {injectInternationalizationContext} from './InternationalizationContext';

/**
 * Normalizes a calendar identifier. An identifier outside `CalendarSystem`
 * resolves to `gregory` and warns once in development.
 */
export function resolveCalendarSystem(
  id: string,
  source: string,
): CalendarSystem {
  if (isCalendarSystem(id)) {
    return id;
  }
  warnOnce(
    `calendar-unsupported:${id}`,
    source,
    `The calendar "${id}" is not supported; showing Gregorian dates.`,
  );
  return 'gregory';
}

/**
 * A calendar this runtime can show, else `gregory`. Calendars outside the
 * Gregorian-aligned set need a `Temporal` that supports them. The fallback
 * warns once for each calendar, on the server and in the browser.
 */
function availableCalendarOrGregorian(
  calendar: CalendarSystem,
  source: string,
): CalendarSystem {
  if (isCalendarSystemAvailable(calendar)) {
    return calendar;
  }
  warnOnce(
    `calendar-unavailable:${calendar}`,
    source,
    `The "${calendar}" calendar needs a Temporal that supports it, and this ` +
      'runtime has none; showing Gregorian dates. Load a Temporal polyfill ' +
      "with every calendar, such as 'temporal-polyfill/full/global', on the " +
      'server and in the browser.',
  );
  return 'gregory';
}

/**
 * The calendar that a caller names, without the provider: an unknown
 * identifier, or one this runtime cannot show, becomes `gregory` and warns
 * once in development.
 */
export function resolveShownCalendar(
  calendar: string,
  source: string,
): CalendarSystem {
  return availableCalendarOrGregorian(
    resolveCalendarSystem(calendar, source),
    source,
  );
}

/**
 * The calendar a date component shows: its own `calendar`, else the
 * provider's resolved calendar, else `gregory`.
 */
export function useCalendarSystem(
  calendar: MaybeRefOrGetter<CalendarSystem | undefined>,
  source: string,
): ComputedRef<CalendarSystem> {
  const context = injectInternationalizationContext();
  return computed(() =>
    resolveShownCalendar(
      toValue(calendar) ?? context.value.calendar ?? 'gregory',
      source,
    ),
  );
}
