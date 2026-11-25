// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Calendar/hooks/useCalendarConstraints.ts

/**
 * @file useCalendarConstraints.ts
 * @input MaybeRefOrGetter<UseCalendarConstraintsOptions>
 * @output useCalendarConstraints —— min/max、范围跨度、自定义约束的判定
 * @position Calendar 公开 composable（官方 useCalendarConstraints 的 Vue 等价物）
 *
 * Vue 语义：options 可传响应式对象 / ref / getter；`isDateDisabled` 每次调用
 * 读当前 options；`minDate` / `maxDate` 是 `ComputedRef`。
 */

import {computed, toValue, type ComputedRef, type MaybeRefOrGetter} from 'vue';
import type {
  PlainDate,
  UseCalendarConstraintsOptions,
} from './Calendar.types';
import {
  plainDateDiffDays,
  plainDateFromISO,
  plainDateIsAfter,
  plainDateIsBefore,
  plainDateToDate,
} from './Calendar.utils';

export function useCalendarConstraints(
  options: MaybeRefOrGetter<UseCalendarConstraintsOptions>,
): {
  isDateDisabled: (date: PlainDate) => boolean;
  minDate: ComputedRef<PlainDate | null>;
  maxDate: ComputedRef<PlainDate | null>;
} {
  const get = () => toValue(options);
  const minDate = computed(() =>
    get().min ? plainDateFromISO(get().min!) : null,
  );
  const maxDate = computed(() =>
    get().max ? plainDateFromISO(get().max!) : null,
  );

  function isDateDisabled(date: PlainDate): boolean {
    const {
      dateConstraints,
      maxRangeSpan,
      minRangeSpan,
      rangeAnchor,
    } = get();
    const minBound = minDate.value;
    const maxBound = maxDate.value;

    if (minBound && plainDateIsBefore(date, minBound)) return true;
    if (maxBound && plainDateIsAfter(date, maxBound)) return true;

    // Range-span bounds, measured from the in-progress start. Spans count both
    // endpoints, so the reachable distance is `span - 1` days either direction.
    if (rangeAnchor) {
      const distance = Math.abs(plainDateDiffDays(rangeAnchor, date));
      if (maxRangeSpan != null && distance > maxRangeSpan - 1) return true;
      // The anchor itself is never disabled by minRangeSpan.
      if (
        minRangeSpan != null &&
        distance > 0 &&
        distance < minRangeSpan - 1
      ) {
        return true;
      }
    }

    if (dateConstraints) {
      for (const constraint of dateConstraints) {
        if (!constraint(plainDateToDate(date))) return true;
      }
    }

    return false;
  }

  return {isDateDisabled, minDate, maxDate};
}

export type {UseCalendarConstraintsOptions};
