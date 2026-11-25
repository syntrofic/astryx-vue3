// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/utils/calendarSystem.ts

/**
 * @file Calendar.calendarSystem.ts
 * @input Gregorian PlainDate、日历系统标识
 * @output CalendarMonth / CalendarYearMonth 与月份运算、月份标签格式化
 * @position Calendar 目录对共享历法实现的薄封装（官方在
 *   `src/utils/calendarSystem.ts`；契约禁止改本仓库 `utils/`，故实现在
 *   `i18n/calendarSystem.ts`，此处仅按 Calendar 的既有引用面转出）。
 *
 * 官方 `calendarSystem.ts` 依赖 Temporal 才能处理非 Gregorian 历法；本仓库的
 * i18n 实现用 `i18n/calendarMath.ts`（纯 TS，无依赖）替换了 Temporal，
 * 因此 16 种 ECMA-402 历法全部可用（原先 Gregorian-only 的 TEMP-PENDING 已消除）。
 */

export type {
  CalendarDateFields,
  CalendarMonth,
  CalendarYearMonth,
  CalendarSystem,
} from '../../i18n/calendarSystem';
export type {PlainDate} from '../../i18n/dateTypes';

export {
  CALENDAR_SYSTEMS,
  calendarAddMonths,
  calendarDateFromFields,
  calendarDayOfMonth,
  calendarMonthFromYearMonth,
  calendarMonthLabelDay,
  calendarMonthOf,
  calendarMonthOfYear,
  calendarMonthsBetween,
  calendarMonthsInCalendarYear,
  calendarMonthsInYear,
  calendarShiftMonths,
  calendarShiftYears,
  calendarYearMonthOf,
  calendarYearSpansEras,
  formatCalendarDate,
  formatCalendarDateToParts,
  formatCalendarInstant,
  formatCalendarInstantRange,
  formatCalendarMonthLabel,
  formatCalendarMonthName,
  formatCalendarYearLabel,
  isCalendarSystem,
  isCalendarSystemAvailable,
  isGregorianAligned,
  isGregorianCalendar,
  isInCalendarMonth,
} from '../../i18n/calendarSystem';

export {resolveShownCalendar} from '../../i18n/useCalendarSystem';
