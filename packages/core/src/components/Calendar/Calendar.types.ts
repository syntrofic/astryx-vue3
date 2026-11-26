// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Calendar/Calendar.tsx（类型部分）
//           + src/utils/dateTypes.ts + src/Calendar/hooks/*（类型部分）

/**
 * @file Calendar.types.ts
 * @input 官方 Calendar 的 props/types 定义
 * @output CalendarProps / CalendarHandle / ISODateString / DayOfWeek /
 *   DayOfWeekName / DateRange / PlainDate / CalendarSystem / CalendarDay
 *   以及 hooks 的 Options/Return 类型
 * @position Calendar 模块公共类型面；与官方 .d.ts 逐条对齐（ADR-5）。
 *
 * Vue 机制映射：
 * - `onChange` / `onFocusDateChange` 与模板事件共用 Vue 的派发入口；
 * - 模板 ref 暴露 `el` 和 `navigateTo`，`handleRef` 接收导航句柄；
 * - `children` 无（Calendar 无插槽内容）。
 */

import type {XStyle} from '../../utils';
import type {VueRef} from '../../composables/useMergedRefs';
import type {StyleValue} from 'vue';

/** ISO 8601 date string in YYYY-MM-DD format. Example: "2026-01-28" */
export type ISODateString =
  `${number}${number}${number}${number}-${number}${number}-${number}${number}`;

/** Day of week: 0 = Sunday through 6 = Saturday */
export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** Three-letter lowercase weekday name, 'sun' through 'sat'. */
export type DayOfWeekName =
  | 'sun'
  | 'mon'
  | 'tue'
  | 'wed'
  | 'thu'
  | 'fri'
  | 'sat';

/** Immutable date record with 1-based month. */
export interface PlainDate {
  readonly year: number;
  /** 1-based (1 = January, 12 = December) */
  readonly month: number;
  readonly day: number;
}

/** Date range with start and end dates */
export interface DateRange {
  start: ISODateString;
  end: ISODateString;
}

/**
 * The calendar systems the 官方 `calendar` prop accepts。Vue 版实现官方全部
 * 16 种 ECMA-402 历法（`i18n/calendarMath.ts`，纯 TS、不依赖 Temporal）。
 */
export type CalendarSystem =
  | 'gregory'
  | 'iso8601'
  | 'buddhist'
  | 'roc'
  | 'japanese'
  | 'persian'
  | 'indian'
  | 'hebrew'
  | 'chinese'
  | 'dangi'
  | 'coptic'
  | 'ethiopic'
  | 'ethioaa'
  | 'islamic-civil'
  | 'islamic-tbla'
  | 'islamic-umalqura';

/** How a month navigation moves the focused day. */
export type NavigationUnit = 'days' | 'months' | 'years';

/** Imperative handle for calendar navigation. */
export interface CalendarHandle {
  /** Navigate the calendar to show the month containing the given date */
  navigateTo: (date: ISODateString) => void;
}

// ─── Base Props (shared across all modes) ─────────────────────

export interface CalendarBaseProps {
  /**
   * 官方 `ref?: React.Ref<HTMLDivElement>` 的 Vue 投影（Vue 保留字 `ref`
   * 不能作 prop 名）：Ref 对象 / 可写 current / callback 均接收根元素；
   * `defineExpose({el})` 已让模板 ref 拿到同一元素，该 prop 保留给需要
   * callback-ref 语义的迁移代码。
   */
  containerRef?: VueRef<HTMLDivElement>;
  /** Receives the imperative navigation handle after mounting. */
  handleRef?: VueRef<CalendarHandle>;
  /** Number of months to display (default: 1) */
  numberOfMonths?: 1 | 2;
  /** Minimum selectable date in ISO format */
  min?: ISODateString;
  /** Maximum selectable date in ISO format */
  max?: ISODateString;
  /**
   * Custom date constraint functions. Date is disabled if ANY function returns
   * false. Use for complex rules like "weekdays only" or "no holidays".
   */
  dateConstraints?: ReadonlyArray<(date: Date) => boolean>;
  /**
   * Range mode only. Maximum number of days a selected range may span,
   * counting both endpoints.
   */
  maxRangeSpan?: number;
  /**
   * Range mode only. Minimum number of days a selected range must span,
   * counting both endpoints.
   */
  minRangeSpan?: number;
  /**
   * Controlled focus date (which month is visible). If not provided, defaults
   * to the selected date, else today clamped into the `min`/`max` window.
   */
  focusDate?: ISODateString;
  /** Callback when visible month changes via navigation */
  onFocusDateChange?: (focusDate: ISODateString) => void;
  /** Show days from adjacent months (grayed out). @default true */
  hasOutsideDays?: boolean;
  /** Show ISO 8601 week numbers in a side column. @default false */
  hasWeekNumbers?: boolean;
  /**
   * Give each month only the rows it needs instead of a fixed 6-row grid.
   * @default false
   */
  hasVariableRowCount?: boolean;
  /**
   * First day of week. Accepts a number (0 = Sunday … 6 = Saturday) or a
   * three-letter day name ('sun'–'sat', case-insensitive). @default 0
   */
  weekStartsOn?: DayOfWeek | DayOfWeekName;
  /**
   * The calendar system the grid shows. Values and callbacks use Gregorian ISO dates.
   * Defaults to the calendar from InternationalizationProvider, then Gregorian.
   */
  calendar?: CalendarSystem;
  /** 官方 `xstyle`：合并到根元素的内联样式。 */
  xstyle?: XStyle;
  className?: string;
  style?: StyleValue;
  onBlur?: (event: FocusEvent) => void;
  onKeyDown?: (event: KeyboardEvent) => void;
}

// ─── Mode-specific Props (discriminated union) ────────────────

export interface CalendarSingleProps extends CalendarBaseProps {
  /** Selection mode */
  mode?: 'single';
  /** Selected date in ISO format (YYYY-MM-DD), or null for controlled empty state */
  value?: ISODateString | null;
  /** Default value for uncontrolled mode */
  defaultValue?: ISODateString;
  /** Callback when date is selected */
  onChange?: (value: ISODateString, valueAsDate: Date) => void;
}

export interface CalendarRangeProps extends CalendarBaseProps {
  /** Selection mode */
  mode: 'range';
  /** Selected date range, or null for controlled empty state */
  value?: DateRange | null;
  /** Default value for uncontrolled mode */
  defaultValue?: DateRange;
  /** Callback when range is selected */
  onChange?: (value: DateRange) => void;
}

export type CalendarProps = CalendarSingleProps | CalendarRangeProps;

/** The Vue entry uses the same selection branches with a shared change event. */
export type CalendarRuntimeProps = (
  | Omit<CalendarSingleProps, 'onChange'>
  | Omit<CalendarRangeProps, 'onChange'>
) & {
  'onUpdate:focusDate'?: (focusDate: ISODateString) => void;
};

/** A single day in the calendar grid (`CalendarDay`，官方 useCalendarDays 导出)。 */
export interface CalendarDay {
  /** The PlainDate for this day */
  date: PlainDate;
  /** ISO date string (YYYY-MM-DD) */
  iso: ISODateString;
  /** Whether this day is outside the current month */
  isOutside: boolean;
  /** The day number (1-31) */
  dayNumber: number;
}

/** One weekday header cell. */
export interface WeekdayHeader {
  dayOfWeek: DayOfWeek;
  name: string;
}

// ─── useCalendarDays types ───────────────────────────────────

export interface UseCalendarDaysOptions {
  /** The year to generate days for, in `calendar`'s numbering */
  year: number;
  /** The month's position in its year (1-based). */
  month: number;
  /** First day of week (0=Sunday through 6=Saturday) */
  weekStartsOn?: DayOfWeek;
  /** Use variable rows per month vs. fixed 6-row grid */
  hasVariableRowCount?: boolean;
  /** @default 'gregory' */
  calendar?: CalendarSystem;
}

export interface UseCalendarDaysReturn {
  /** All days in the grid (includes outside days) */
  days: CalendarDay[];
  /** Days grouped into weeks */
  weeks: CalendarDay[][];
  /** Localized day names for the header */
  dayNames: string[];
  /** Total number of cells in the grid */
  totalCells: number;
}

// ─── useCalendarConstraints types ────────────────────────────

export interface UseCalendarConstraintsOptions {
  /** Minimum selectable date in ISO format */
  min?: ISODateString;
  /** Maximum selectable date in ISO format */
  max?: ISODateString;
  /** Custom date constraint functions. */
  dateConstraints?: ReadonlyArray<(date: Date) => boolean>;
  /** Maximum days a range may span, both endpoints counted. */
  maxRangeSpan?: number;
  /** Minimum days a range must span, both endpoints counted. */
  minRangeSpan?: number;
  /** The in-progress range start (null when no selection is underway). */
  rangeAnchor?: PlainDate | null;
}

export interface UseCalendarConstraintsReturn {
  /** Check if a PlainDate is disabled */
  isDateDisabled: (date: PlainDate) => boolean;
  /** Parsed min date (or null) */
  minDate: PlainDate | null;
  /** Parsed max date (or null) */
  maxDate: PlainDate | null;
}

// ─── useCalendarNavigation types ─────────────────────────────

export interface UseCalendarNavigationOptions {
  /** Initial value to determine starting month */
  initialValue?: ISODateString;
  /** Controlled focus date (which month is visible) */
  focusDate?: ISODateString;
  /** Callback when visible month changes */
  onFocusDateChange?: (focusDate: ISODateString) => void;
  /** Number of months to display */
  numberOfMonths?: 1 | 2;
  /** @default 'gregory' */
  calendar?: CalendarSystem;
}

export interface UseCalendarNavigationReturn {
  /** The Gregorian first day of the focus month */
  baseMonth: PlainDate;
  /** The Gregorian first day of each visible month */
  visibleMonths: PlainDate[];
  /** The year and month numbers of each visible month in `calendar`. */
  visibleCalendarMonths: {year: number; month: number}[];
  /** Formatted label for the month header, in `calendar` */
  monthYearLabel: string;
  /** Navigate to previous/next month */
  navigateMonth: (
    delta: number,
    focusedDate?: ISODateString,
    offset?: number,
  ) => void;
  /** Target date to focus after navigation */
  pendingFocus: ISODateString | null;
  /** Clear the pending focus */
  clearPendingFocus: () => void;
}
