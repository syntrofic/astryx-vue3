// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Calendar/hooks/useCalendarNavigation.ts

/**
 * @file useCalendarNavigation.ts
 * @input MaybeRefOrGetter<UseCalendarNavigationOptions>
 * @output useCalendarNavigation —— 月份导航（baseMonth / visibleMonths /
 *   monthYearLabel / navigateMonth / pendingFocus）
 * @position Calendar 公开 composable（官方 useCalendarNavigation 的 Vue 等价物）
 *
 * Vue 语义：options 可传响应式对象 / ref / getter；返回值中的派生量为
 * `ComputedRef`。受控语义与官方一致：`focusDate` 与 `onFocusDateChange`
 * **同时提供**时视为受控（调用方需传 listener；组件内用 `update:focusDate`
 * 监听判断，见 Calendar.vue）。
 */

import {
  computed,
  ref,
  toValue,
  type ComputedRef,
  type MaybeRefOrGetter,
  type Ref,
} from 'vue';
import type {
  ISODateString,
  PlainDate,
  UseCalendarNavigationOptions,
} from './Calendar.types';
import {
  plainDateAddDays,
  plainDateFromISO,
  plainDateToday,
  plainDateToISO,
} from './Calendar.utils';
import {
  calendarAddMonths,
  calendarMonthOf,
  calendarYearMonthOf,
  formatCalendarMonthLabel,
  resolveShownCalendar,
} from './Calendar.calendarSystem';
import {useLocale} from '../../i18n';

export function useCalendarNavigation(
  options: MaybeRefOrGetter<UseCalendarNavigationOptions>,
): {
  baseMonth: ComputedRef<PlainDate>;
  visibleMonths: ComputedRef<PlainDate[]>;
  visibleCalendarMonths: ComputedRef<{year: number; month: number}[]>;
  monthYearLabel: ComputedRef<string>;
  navigateMonth: (
    delta: number,
    focusedDate?: ISODateString,
    offset?: number,
  ) => void;
  pendingFocus: Ref<ISODateString | null>;
  clearPendingFocus: () => void;
} {
  const get = () => toValue(options);
  const locale = useLocale();

  const pendingFocus = ref<ISODateString | null>(null);

  const internalFocusDate = ref<PlainDate>(
    (() => {
      const {focusDate, initialValue} = get();
      if (focusDate) return plainDateFromISO(focusDate);
      if (initialValue) return plainDateFromISO(initialValue);
      return plainDateToday();
    })(),
  );

  const isControlledFocus = computed(
    () =>
      get().focusDate !== undefined && get().onFocusDateChange !== undefined,
  );
  const focusDate = computed<PlainDate>(() =>
    isControlledFocus.value
      ? plainDateFromISO(get().focusDate!)
      : internalFocusDate.value,
  );

  const calendar = computed(() =>
    resolveShownCalendar(get().calendar ?? 'gregory', 'useCalendarNavigation'),
  );

  const shownMonths = computed(() => {
    const first = calendarMonthOf(calendar.value, focusDate.value);
    const numberOfMonths = get().numberOfMonths ?? 1;
    return Array.from({length: numberOfMonths}, (_, i) =>
      calendarAddMonths(calendar.value, first, i),
    );
  });
  const visibleMonths = computed(() =>
    shownMonths.value.map(month => month.start),
  );
  const baseMonth = computed(() => visibleMonths.value[0]!);
  const visibleCalendarMonths = computed(() =>
    shownMonths.value.map(month => calendarYearMonthOf(calendar.value, month)),
  );
  const monthYearLabel = computed(() =>
    shownMonths.value
      .map(month =>
        formatCalendarMonthLabel(calendar.value, month, locale.value),
      )
      .join(' – '),
  );

  function navigateMonth(
    delta: number,
    focusedDate?: ISODateString,
    offset?: number,
  ): void {
    const newMonth = calendarAddMonths(
      calendar.value,
      shownMonths.value[0]!,
      delta,
    ).start;
    const newISO = plainDateToISO(newMonth);

    if (focusedDate) {
      const currentDate = plainDateFromISO(focusedDate);
      const daysToMove = offset ?? 7;
      const targetDate = plainDateAddDays(currentDate, delta * daysToMove);
      pendingFocus.value = plainDateToISO(targetDate);
    }

    get().onFocusDateChange?.(newISO);
    if (!isControlledFocus.value) {
      internalFocusDate.value = newMonth;
    }
  }

  function clearPendingFocus(): void {
    pendingFocus.value = null;
  }

  return {
    baseMonth,
    visibleMonths,
    visibleCalendarMonths,
    monthYearLabel,
    navigateMonth,
    pendingFocus,
    clearPendingFocus,
  };
}

export type {UseCalendarNavigationOptions};
