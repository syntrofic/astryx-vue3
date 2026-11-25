<template>
  <div class="astryx-date-input__month-year-wheels">
    <Wheel
      :label="monthLabel"
      :options="monthOptions"
      :value="month"
      :is-active="isActive"
      :on-change="handleMonthChange" />
    <Wheel
      :label="yearLabel"
      :options="yearOptions"
      :value="year"
      :is-active="isActive"
      :on-change="handleYearChange" />
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/DateInput/MonthYearWheels.tsx（171 行）

/**
 * @file MonthYearWheels.vue
 * @input monthModel / monthIndex / min-max month index / onChange / 两个 label
 * @output 月份 + 年份两列轮盘，值变化折算回同一套月序号。
 * @position TouchDateField（标题点开后的年月轮盘）与 TouchDateTimeField 复用。
 *
 * 官方注释：范围外的月份留在轮盘上（长度随范围变化会让轮盘在手指下跳动），
 * 只以 disabled 表达不可选。
 */

import {computed} from 'vue';
import {useLocale} from '../../i18n';
import {calendarYearSpansEras, formatCalendarYearLabel} from '../../i18n/calendarSystem';
import Wheel from './Wheel.vue';
import {
  clampIndex,
  type MonthLabels,
  type MonthModel,
  type WheelOption,
} from './DateInput.monthModel';

const props = withDefaults(
  defineProps<{
    monthModel: MonthModel;
    labels: MonthLabels;
    monthIndex: number;
    minMonthIndex: number;
    maxMonthIndex: number;
    onChange: (monthIndex: number) => void;
    monthLabel: string;
    yearLabel: string;
    isActive?: boolean;
    keptDay?: number;
  }>(),
  {isActive: true, keptDay: 1},
);

const yearMonth = computed(() => props.monthModel.yearMonthAt(props.monthIndex));
const locale = useLocale();
const year = computed(() => yearMonth.value.year);
const month = computed(() => yearMonth.value.month);

const monthOptions = computed<WheelOption<number>[]>(() => {
  const options: WheelOption<number>[] = [];
  for (let candidate = 1; candidate <= props.monthModel.monthsInYear(year.value); candidate++) {
    const index = props.monthModel.indexOfYearMonth(year.value, candidate);
    options.push({
      value: candidate,
      label: props.labels.monthName(year.value, candidate),
      isDisabled: index < props.minMonthIndex || index > props.maxMonthIndex,
    });
  }
  return options;
});

const years = computed(() => {
  const first = props.monthModel.yearMonthAt(props.minMonthIndex).year;
  const last = props.monthModel.yearMonthAt(props.maxMonthIndex).year;
  return Array.from({length: last - first + 1}, (_, index) => {
    const value = first + index;
    return {
      value,
      label: props.labels.yearLabel(value),
      spansEras: calendarYearSpansEras(props.monthModel.calendar, value, locale.value),
    };
  });
});

const yearOptions = computed<WheelOption<number>[]>(() =>
  years.value.map(({value, label, spansEras}) => ({
    value,
    label: spansEras
      ? formatCalendarYearLabel(props.monthModel.calendar, value, locale.value, {
          month: month.value,
          day: props.keptDay,
        })
      : label,
  })),
);

function handleMonthChange(nextMonth: number | string): void {
  props.onChange(props.monthModel.indexOfYearMonth(year.value, Number(nextMonth)));
}

function handleYearChange(nextYear: number | string): void {
  const delta = Number(nextYear) - year.value;
  const candidate = props.monthModel.shiftYears(props.monthIndex, delta);
  props.onChange(clampIndex(candidate, props.minMonthIndex, props.maxMonthIndex));
}
</script>

<style>
@layer astryx-base {
  /* 官方 MonthYearWheels.tsx wheels */
  .astryx-date-input__month-year-wheels {
    display: flex;
    block-size: calc(6 * 44px);
    gap: var(--spacing-2);
  }
}
</style>
