// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17：
//   src/Timestamp/formatInstant.ts（253 行）
//   src/Timestamp/formatRelativeTime.ts（96 行）
//   src/Timestamp/tooltipEntries.ts（resolveTimezoneID / formatTooltipLines 全部）
//   src/utils/plainDate.ts（getWallClock / SHARED_DATE_FORMAT_OPTIONS 部分）
//   src/utils/calendarSystem.ts（formatCalendarInstant 的 gregory 路径）

/**
 * @file Timestamp.format.ts
 * @input Date + format + locale + timezone/calendar 选项
 * @output formatInstant / formatZoneName / formatRelativeTime / resolveTimezoneID /
 *   formatTooltipLines
 * @position Timestamp 的纯格式化边界（官方放在同目录 formatInstant.ts /
 *   formatRelativeTime.ts / tooltipEntries.ts；Vue 版合并为本目录私有模块，
 *   对外 API 与官方一致：这些函数只有 Timestamp 自己消费）。
 *
 * 语义差异：官方 `formatCalendarInstant` 在非 gregory 历法上优先用 Temporal，
 * 运行时无 Temporal 时回退 Intl。Vue 版直接把 calendar 交给 Intl（无 Temporal），
 * 在 gregory 默认路径上与官方逐字节一致；非 gregory 历法的可用性取决于运行时
 * 的 Intl 数据（见 README 偏差表）。
 */

import type {TimestampTooltipEntry, TimestampTooltipLine} from './Timestamp.types';

/** BCP 47 locale 标签（官方 i18n/types.ts 的 `Locale`）。 */
export type Locale = string;

/** 官方 utils/calendarSystem.ts 的 `CalendarSystem`。 */
export type CalendarSystem =
  | 'gregory'
  | 'iso8601'
  | 'buddhist'
  | 'chinese'
  | 'coptic'
  | 'dangi'
  | 'ethioaa'
  | 'ethiopic'
  | 'hebrew'
  | 'indian'
  | 'islamic'
  | 'islamic-civil'
  | 'islamic-rgsa'
  | 'islamic-tbla'
  | 'islamic-umalqura'
  | 'japanese'
  | 'persian'
  | 'roc';

/** 所有命名固定时刻的格式，外加仅 tooltip 使用的 `'full'`。 */
export type InstantFormat =
  | 'date'
  | 'date_long'
  | 'date_weekday'
  | 'date_time'
  | 'time'
  | 'system_date'
  | 'system_date_time'
  | 'system_time'
  | 'unix_seconds'
  | 'full';

export interface FormatInstantOptions {
  /** IANA 时区标识；省略 = 宿主时区。 */
  timeZone?: string;
  /** 是否附加时区缩写（date_time / time 生效）。 */
  isTimezoneShown?: boolean;
  /** 'full' 格式的时区名样式。 */
  timeZoneNameStyle?: 'short' | 'long';
  /** 日期所属历法。@default 'gregory' */
  calendar?: CalendarSystem;
}

// =============================================================================
// Option bags（官方 formatInstant.ts / plainDate.ts 逐条）
// =============================================================================

/** The long absolute style, with seconds and a zone name. */
const FULL_OPTIONS: Intl.DateTimeFormatOptions = {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  second: '2-digit',
  timeZoneName: 'short',
};

/** The time-of-day part, shared by `time` and `date_time`. */
const TIME_OPTIONS: Intl.DateTimeFormatOptions = {
  hour: 'numeric',
  minute: '2-digit',
};

const DATE_TIME_OPTIONS: Intl.DateTimeFormatOptions = {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  ...TIME_OPTIONS,
};

/** 官方 plainDate.ts 的 DATE_FORMAT_*（Timestamp 走的是同名共享选项）。 */
export const SHARED_DATE_FORMAT_OPTIONS = {
  date: {month: 'short', day: 'numeric', year: 'numeric'},
  date_long: {year: 'numeric', month: 'long', day: 'numeric'},
  date_weekday: {weekday: 'short', month: 'short', day: 'numeric', year: 'numeric'},
} satisfies Record<string, Intl.DateTimeFormatOptions>;

interface WallClock {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

const timeZonePartsFormats = new Map<string, Intl.DateTimeFormat>();

function getTimeZoneParts(instant: number, timeZone: string): WallClock {
  let format = timeZonePartsFormats.get(timeZone);
  if (format == null) {
    format = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    timeZonePartsFormats.set(timeZone, format);
  }
  const parts = format.formatToParts(new Date(instant));
  const read = (type: string): number => {
    const token = parts.find(part => part.type === type)?.value;
    return token === undefined ? 0 : Number(token);
  };
  return {
    year: read('year'),
    month: read('month'),
    day: read('day'),
    hour: read('hour') % 24,
    minute: read('minute'),
    second: read('second'),
  };
}

/** 官方 utils/plainDate.ts `getWallClock`：时区下的墙上时钟。 */
export function getWallClock(
  date: Date,
  timeZone: string | null | undefined,
): WallClock {
  return !timeZone
    ? {
        year: date.getFullYear(),
        month: date.getMonth() + 1,
        day: date.getDate(),
        hour: date.getHours(),
        minute: date.getMinutes(),
        second: date.getSeconds(),
      }
    : getTimeZoneParts(date.getTime(), timeZone);
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

/** 官方 calendarSystem.ts `labelCalendar`：iso8601 的标签历法是 gregory。 */
function labelCalendar(calendar: CalendarSystem): string {
  return calendar === 'iso8601' ? 'gregory' : calendar;
}

/**
 * 官方 calendarSystem.ts `formatCalendarInstant` 的 Intl 路径
 * （Temporal 不存在时官方同样回退 Intl）。
 */
function formatCalendarInstant(
  calendar: CalendarSystem,
  date: Date,
  options: Intl.DateTimeFormatOptions,
  locale: Locale,
  timeZone?: string,
): string {
  return new Intl.DateTimeFormat(locale, {
    ...options,
    ...(timeZone === undefined ? {} : {timeZone}),
    calendar: labelCalendar(calendar),
  }).format(date);
}

/** 官方 `formatZoneName`：某一时刻所在时区的长名称。 */
export function formatZoneName(
  date: Date,
  locale: Locale,
  timeZone?: string,
): string {
  return (
    new Intl.DateTimeFormat(locale, {
      timeZoneName: 'long',
      ...(timeZone === undefined ? {} : {timeZone}),
    })
      .formatToParts(date)
      .find(part => part.type === 'timeZoneName')?.value ?? ''
  );
}

/** 官方 `formatInstant`：把一个时刻渲染成一种绝对格式。 */
export function formatInstant(
  date: Date,
  format: InstantFormat,
  locale: Locale,
  {
    timeZone,
    isTimezoneShown = false,
    timeZoneNameStyle = 'short',
    calendar = 'gregory',
  }: FormatInstantOptions = {},
): string {
  const zone = timeZone === undefined ? {} : {timeZone};
  const zoneName = isTimezoneShown
    ? {timeZoneName: 'short' as const}
    : {};

  switch (format) {
    case 'full':
      return formatCalendarInstant(
        calendar,
        date,
        {...FULL_OPTIONS, timeZoneName: timeZoneNameStyle},
        locale,
        timeZone,
      );

    case 'date':
      return formatCalendarInstant(
        calendar,
        date,
        SHARED_DATE_FORMAT_OPTIONS.date,
        locale,
        timeZone,
      );

    case 'date_long':
      return formatCalendarInstant(
        calendar,
        date,
        SHARED_DATE_FORMAT_OPTIONS.date_long,
        locale,
        timeZone,
      );

    case 'date_weekday':
      return formatCalendarInstant(
        calendar,
        date,
        SHARED_DATE_FORMAT_OPTIONS.date_weekday,
        locale,
        timeZone,
      );

    case 'date_time':
      return formatCalendarInstant(
        calendar,
        date,
        {...DATE_TIME_OPTIONS, ...zoneName},
        locale,
        timeZone,
      );

    case 'time':
      return new Intl.DateTimeFormat(locale, {
        ...TIME_OPTIONS,
        ...zoneName,
        ...zone,
      }).format(date);

    case 'system_date': {
      const w = getWallClock(date, timeZone);
      return `${w.year}-${pad(w.month)}-${pad(w.day)}`;
    }

    case 'system_date_time': {
      const w = getWallClock(date, timeZone);
      return `${w.year}-${pad(w.month)}-${pad(w.day)} ${pad(w.hour)}:${pad(w.minute)}:${pad(w.second)}`;
    }

    case 'system_time': {
      const w = getWallClock(date, timeZone);
      return `${pad(w.hour)}:${pad(w.minute)}:${pad(w.second)}`;
    }

    case 'unix_seconds':
      // Unix time in whole seconds since the epoch（与 zone 无关）。
      return String(Math.floor(date.getTime() / 1000));
  }
}

// =============================================================================
// Relative time（官方 formatRelativeTime.ts 逐行）
// =============================================================================

const MINUTE = 60;
const HOUR = 3600;
const DAY = 86400;
const MONTH = 30 * DAY;
const YEAR = 365 * DAY;
const FUTURE_SKEW_TOLERANCE = 30;

type RelativeTimeStyle = 'long' | 'narrow';
type RelativeTimeUnit = 'second' | 'minute' | 'hour' | 'day' | 'month' | 'year';

const relativeFormatters = new Map<string, Intl.RelativeTimeFormat>();

function getRelativeFormatter(
  locale: Locale,
  style: RelativeTimeStyle,
  numeric: Intl.RelativeTimeFormatNumeric,
): Intl.RelativeTimeFormat {
  const key = JSON.stringify([locale, style, numeric]);
  let formatter = relativeFormatters.get(key);
  if (formatter == null) {
    formatter = new Intl.RelativeTimeFormat(locale, {numeric, style});
    relativeFormatters.set(key, formatter);
  }
  return formatter;
}

/** 官方 `formatRelativeTime`：按 Astryx 的时间分档交给 Intl.RelativeTimeFormat。 */
export function formatRelativeTime(
  date: Date,
  now: Date,
  locale: Locale,
  style: RelativeTimeStyle,
): string {
  const diffSeconds = Math.round((now.getTime() - date.getTime()) / 1000);
  const absDiff = Math.abs(diffSeconds);

  if (absDiff < 10 || (diffSeconds < 0 && absDiff <= FUTURE_SKEW_TOLERANCE)) {
    return getRelativeFormatter(locale, style, 'auto').format(0, 'second');
  }

  let count: number;
  let unit: RelativeTimeUnit;
  if (absDiff < MINUTE) {
    count = absDiff;
    unit = 'second';
  } else if (absDiff < HOUR) {
    count = Math.floor(absDiff / MINUTE);
    unit = 'minute';
  } else if (absDiff < DAY) {
    count = Math.floor(absDiff / HOUR);
    unit = 'hour';
  } else if (absDiff < MONTH) {
    count = Math.floor(absDiff / DAY);
    unit = 'day';
  } else if (absDiff < YEAR) {
    count = Math.floor(absDiff / MONTH);
    unit = 'month';
  } else {
    count = Math.floor(absDiff / YEAR);
    unit = 'year';
  }

  const value = diffSeconds < 0 ? count : -count;
  const numeric =
    style === 'long' && unit === 'day' && value === -1 ? 'auto' : 'always';
  return getRelativeFormatter(locale, style, numeric).format(value, unit);
}

// =============================================================================
// Zone resolution（官方 tooltipEntries.ts 的 resolveTimezoneID）
// =============================================================================

const LOCAL_ZONE_ALIAS = 'local';
const warnedTimezoneIDs = new Set<string>();
declare const process: {readonly env?: {readonly NODE_ENV?: string}} | undefined;

/**
 * 把消费者提供的时区标识解析成可安全交给 Intl 的值。
 * 未识别标识回退到宿主时区（每个标识只警告一次），绝不抛出。
 */
export function resolveTimezoneID(
  timezoneID: string | undefined,
  context = 'tooltipEntries',
): string | undefined {
  if (timezoneID === undefined || timezoneID.toLowerCase() === LOCAL_ZONE_ALIAS) {
    return undefined;
  }
  try {
    new Intl.DateTimeFormat('en-US', {timeZone: timezoneID});
  } catch {
    const report = `${context}: ${timezoneID}`;
    if (!warnedTimezoneIDs.has(report)) {
      warnedTimezoneIDs.add(report);
      if (typeof process !== 'undefined' && process.env?.NODE_ENV !== 'production') {
        console.warn(
          `[Timestamp] unknown time zone ${JSON.stringify(timezoneID)} in ${context}. ` +
            "Falling back to the viewer's time zone.",
        );
      }
    }
    return undefined;
  }
  return timezoneID;
}

// =============================================================================
// Tooltip lines（官方 tooltipEntries.ts 的 formatTooltipLines 逐行）
// =============================================================================

/**
 * 官方 `zoneKey`：决定「消费者请求的是哪个时区」的稳定键，用于判断 tooltip 是否
 * 需要用时区缩写区分各行。按**请求的**时区（而非解析后的偏移）取值：请求两个时区
 * 就两行都带缩写，即使读者恰好身处其一，渲染形态也不随读者位置改变。
 */
function zoneKey(resolved: string | undefined): string {
  return resolved === undefined ? LOCAL_ZONE_ALIAS : resolved.toLowerCase();
}

/**
 * 官方 `shouldShowZoneName`：某格式是否应带时区缩写。
 * - `'full'` 总是带（这就是该样式）；
 * - `system_*` 从不带（机器可读形状，尾随 "PST" 会破坏解析）；
 * - `date_time` / `time` 在多时区行或消费者显式命名时区时带。
 */
function shouldShowZoneName(
  format: InstantFormat,
  hasMultipleZones: boolean,
  isNamedZone: boolean,
): boolean {
  if (format === 'full') {
    return true;
  }
  if (format === 'date_time' || format === 'time') {
    return hasMultipleZones || isNamedZone;
  }
  return false;
}

/**
 * 官方 `formatTooltipLines`：把每个 entry 渲染成一行，顺序照给定顺序。
 *
 * 纯函数：同一 `date` / `entries`/locale/宿主时区/历法总得到同样的行。
 * 没有自己的 `timezoneID` 的 entry 继承 `defaultTimezoneID`（已解析）；
 * 显式 `'local'` 仍然固定为宿主时区。
 */
export function formatTooltipLines(
  date: Date,
  entries: ReadonlyArray<TimestampTooltipEntry>,
  locale: Locale,
  calendar: CalendarSystem = 'gregory',
  defaultTimezoneID?: string,
): ReadonlyArray<TimestampTooltipLine> {
  const resolved = entries.map(entry =>
    entry.timezoneID === undefined
      ? defaultTimezoneID
      : resolveTimezoneID(entry.timezoneID),
  );
  // 固定的时区算作一个时区，因此它旁边的宿主时区行也会显示缩写。
  const zoneKeys = new Set(resolved.map(zoneKey));
  if (defaultTimezoneID !== undefined) {
    zoneKeys.add(zoneKey(defaultTimezoneID));
  }
  const hasMultipleZones = zoneKeys.size > 1;

  return entries.map((entry, index) => {
    const format = entry.format ?? 'full';
    const timeZone = resolved[index];

    return {
      ...(entry.label === undefined ? {} : {label: entry.label}),
      isCopyable: entry.isCopyable ?? false,
      zoneName: formatZoneName(date, locale, timeZone),
      value: formatInstant(date, format, locale, {
        timeZone,
        calendar,
        isTimezoneShown: shouldShowZoneName(
          format,
          hasMultipleZones,
          timeZone !== undefined,
        ),
      }),
    };
  });
}

