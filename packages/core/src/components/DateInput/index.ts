// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/DateInput/index.ts

/**
 * @file index.ts
 * @input DateInput.vue 与类型面
 * @output DateInput 组件 + 官方 index.ts 的公开类型集合
 * @position 组件入口；由 packages/core/src/index.ts 重新导出（Lead 统一生成）。
 */

export {default as DateInput} from './DateInput.vue';
export {hasEditableDateSegments} from './nativeDateSegments';
export {useTypedDateField} from './DateInput.useTypedDate';
export type {
  DateInputProps,
  DateInputSize,
  DateInputFormat,
  DateInputNativePicker,
  DateInputPresentation,
  DateInputStatus,
  DateInputStatusType,
  DateInputEntryError,
  EntryErrorBehavior,
  ISODateString,
  DayOfWeek,
  DayOfWeekName,
  CalendarSystem,
  PickerPresentation,
} from './DateInput.types';

export {MonthScroller, MonthYearWheels, Wheel, DEFAULT_MONTH_REACH, clampIndex, createMonthModel, dateInMonth, monthLabels} from './datePickerTouch';
