// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/PowerSearch/formatFilterValue.ts（247 行）
//         + formatTokenValue.ts（271 行）+ powerSearchDateZone.ts（95 行）
//         + utils/characters.ts 的 truncate 语义

/**
 * @file format.ts
 * @input OperatorValue / FilterValue / strings / locale / timezoneID / width budget
 * @output 过滤器 token 的显示文案与日期转换工具
 * @position 纯工具；PowerSearch.vue / PowerSearchToken.vue / 编辑器共用。
 *
 * i18n 接线（共享层，2026-11-25）：文案只能经 `PowerSearchFormatStrings`
 * （`PowerSearch.strings.ts` 的 `format` 分组）传入——本模块不再内联英文、
 * 也不再有英文默认值；locale 由调用方从 `useLocale()` 传入（无 Provider 时
 * `'en'`）。
 */

import {registerEnglishFallback, type Locale, type TranslatorFn} from '../../i18n';
import {formatCalendarInstant, formatCalendarInstantRange, type CalendarSystem} from '../../i18n/calendarSystem';
import formatFilterValueEnglish from '../../i18n/generated-english/PowerSearch/formatFilterValue.generated';
import {relativeDateLabel} from './relativeDateOptions';
import type {PowerSearchFormatStrings} from './PowerSearch.strings';
import type {InternalConfig} from './internalConfig';
import type {
  DateTimeRange,
  DateTimeRangePart,
  EnumItem,
  FilterValue,
  OperatorValue,
} from './PowerSearch.types';

registerEnglishFallback(formatFilterValueEnglish);

// =============================================================================
// 字符截断（官方 utils/characters.truncateCharacters）
// =============================================================================

const segmenter =
  typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter(undefined, {granularity: 'grapheme'})
    : null;

function splitCharacters(value: string): string[] {
  if (segmenter) {
    return [...segmenter.segment(value)].map(entry => entry.segment);
  }
  return [...value];
}

/**
 * 官方 `truncateCharacters(str, limit, ellipsis?)`：
 * 未超长原样返回；超长时保留前 `limit - ellipsis.length` 个用户字符 + 省略号。
 */
export function truncateCharacters(
  value: string,
  limit: number,
  ellipsis = '…',
): string {
  const characters = splitCharacters(value);
  if (characters.length <= limit) {
    return value;
  }
  const keep = Math.max(limit - splitCharacters(ellipsis).length, 0);
  return characters.slice(0, keep).join('') + ellipsis;
}

// =============================================================================
// 日期 zone（官方 powerSearchDateZone.ts）
// =============================================================================

/** 官方 `resolveDateZone`：date-only 未给 zone 时按 UTC 日读。 */
export function resolveDateZone(
  timezoneID: string | undefined,
  isDateOnly: boolean,
): string | undefined {
  if (timezoneID) {
    return timezoneID;
  }
  return isDateOnly ? 'UTC' : undefined;
}

const pad = (value: number, width = 2): string =>
  String(value).padStart(width, '0');

function zonedParts(
  instant: number,
  zone: string | undefined,
): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
} {
  const date = new Date(instant);
  const formatter = new Intl.DateTimeFormat('en-US', {
    ...(zone == null ? {} : {timeZone: zone}),
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const parts = formatter.formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes): number => {
    const match = parts.find(part => part.type === type);
    return match == null ? 0 : Number(match.value);
  };
  return {
    year: get('year'),
    month: get('month'),
    day: get('day'),
    hour: get('hour') % 24,
    minute: get('minute'),
  };
}

/** 官方 `unixSecondsToISODate`。 */
export function unixSecondsToISODate(
  unixSeconds: number,
  zone: string | undefined,
): string {
  const parts = zonedParts(unixSeconds * 1000, zone);
  return `${pad(parts.year, 4)}-${pad(parts.month)}-${pad(parts.day)}`;
}

/** 官方 `unixSecondsToISODateTime`（`YYYY-MM-DDTHH:MM`）。 */
export function unixSecondsToISODateTime(
  unixSeconds: number,
  zone: string | undefined,
): string {
  const parts = zonedParts(unixSeconds * 1000, zone);
  return `${pad(parts.year, 4)}-${pad(parts.month)}-${pad(parts.day)}T${pad(
    parts.hour,
  )}:${pad(parts.minute)}`;
}

// 把「zone 内的墙钟时间」换算成 UTC 毫秒：先按 UTC 读回该墙钟，再扣掉时区偏移。
function wallClockToUtcMs(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  zone: string | undefined,
): number {
  const utcGuess = Date.UTC(year, month - 1, day, hour, minute, 0, 0);
  if (zone == null) {
    // 官方 `plainDateToDate(...).setHours(...)`：本地时区。
    const date = new Date(year, month - 1, day, hour, minute, 0, 0);
    return date.getTime();
  }
  const parts = zonedParts(utcGuess, zone);
  const asUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    0,
    0,
  );
  const offset = asUtc - utcGuess;
  return utcGuess - offset;
}

/** 官方 `isoDateToUnixSeconds`。 */
export function isoDateToUnixSeconds(
  isoDate: string,
  zone: string | undefined,
): number {
  const [year = 1970, month = 1, day = 1] = isoDate
    .split('-')
    .map(part => Number(part));
  return Math.floor(
    wallClockToUtcMs(year, month, day, 0, 0, zone) / 1000,
  );
}

/** 官方 `isoDateTimeToUnixSeconds`（`YYYY-MM-DDTHH:MM`）。 */
export function isoDateTimeToUnixSeconds(
  isoDateTime: string,
  zone: string | undefined,
): number {
  const [datePart = '', timePart = '00:00'] = isoDateTime.split('T');
  const [year = 1970, month = 1, day = 1] = datePart
    .split('-')
    .map(part => Number(part));
  const [hour = 0, minute = 0] = timePart.split(':').map(part => Number(part));
  return Math.floor(
    wallClockToUtcMs(year, month, day, hour, minute, zone) / 1000,
  );
}

/** 官方 `resolveDateTimeRangePart`。 */
const SECONDS_BY_UNIT = {
  second: 1,
  minute: 60,
  hour: 3600,
  day: 86400,
  week: 604800,
  month: 2592000,
  year: 31536000,
} as const;

export function resolveDateTimeRangePart(
  part: DateTimeRangePart,
  nowSeconds = Date.now() / 1000,
): number {
  switch (part.type) {
    case 'NOW':
      return Math.floor(nowSeconds);
    case 'ABSOLUTE':
      return part.unixSeconds;
    case 'RELATIVE':
      return Math.floor(nowSeconds - part.backValue * SECONDS_BY_UNIT[part.unit]);
  }
}

// =============================================================================
// 值格式化（官方 formatFilterValue.ts）
// =============================================================================

function formatEnumLabel(
  value: string,
  enumValues: ReadonlyArray<EnumItem>,
): string {
  const item = enumValues.find(entry => entry.value === value);
  return item?.label ?? value;
}

/**
 * 官方 `formatSharedNumber`：Provider locale 的数字读法（数字系统/小数符/
 * 分组）。PowerSearch 自己的数字读数都走这里。
 */
export function formatSharedNumber(
  value: number,
  locale: Locale = 'en',
  options?: Pick<
    Intl.NumberFormatOptions,
    'useGrouping' | 'maximumFractionDigits'
  >,
): string {
  return new Intl.NumberFormat(locale, options).format(value);
}

function formatNumber(
  value: number,
  locale: Locale,
  units?: string,
): string {
  const formatted = formatSharedNumber(value, locale);
  return units ? `${formatted} ${units}` : formatted;
}

/**
 * 官方 `formatDateAbsolute`：date-only 在该 zone 读日；带时间读日期+时间。
 */
export function formatDateAbsolute(
  unixSeconds: number,
  locale: Locale,
  timezoneID: string | undefined,
  isDateOnly = true,
  calendar: CalendarSystem = 'gregory',
): string {
  const options: Intl.DateTimeFormatOptions = isDateOnly
    ? {year: 'numeric', month: 'short', day: 'numeric'}
    : {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      };
  return formatCalendarInstant(
    calendar,
    new Date(unixSeconds * 1000),
    options,
    locale,
    resolveDateZone(timezoneID, isDateOnly),
  );
}

/** Absolute ranges are stable during SSR. Relative ranges read one shared
 * instant for both ends, and only after hydration has finished. */
export function formatDateRange(
  range: DateTimeRange,
  locale: Locale,
  timezoneID: string | undefined,
  calendar: CalendarSystem = 'gregory',
  canReadClock = true,
): string | null {
  const readsClock = range.start.type !== 'ABSOLUTE' || range.end.type !== 'ABSOLUTE';
  if (readsClock && !canReadClock) return null;
  const nowSeconds = readsClock ? Date.now() / 1000 : 0;
  const instant = (part: DateTimeRangePart) => new Date(resolveDateTimeRangePart(part, nowSeconds) * 1000);
  return formatCalendarInstantRange(
    calendar, instant(range.start), instant(range.end),
    {year: 'numeric', month: 'short', day: 'numeric'}, locale, resolveDateZone(timezoneID, true),
  );
}

/** 官方 `formatFilterValue`（tokenizer 值文本）。 */
export function formatFilterValue(
  config: InternalConfig,
  operatorValue: OperatorValue,
  filterValue: FilterValue,
  maxLength: number,
  t: TranslatorFn,
  locale: Locale,
  timezoneID?: string,
  calendar?: CalendarSystem,
): string;
export function formatFilterValue(
  operatorValue: OperatorValue,
  filterValue: FilterValue,
  maxLength: number,
  strings: PowerSearchFormatStrings,
  locale?: Locale,
  timezoneID?: string,
  calendar?: CalendarSystem,
  canReadClock?: boolean,
): string;
export function formatFilterValue(
  ...args: [InternalConfig, OperatorValue, FilterValue, number, TranslatorFn, Locale, string?, CalendarSystem?]
    | [OperatorValue, FilterValue, number, PowerSearchFormatStrings, Locale?, string?, CalendarSystem?, boolean?]
): string {
  if (typeof args[2] === 'number') {
    const [operatorValue, filterValue, maxLength, strings, locale, timezoneID, calendar, canReadClock] =
      args as [OperatorValue, FilterValue, number, PowerSearchFormatStrings, Locale?, string?, CalendarSystem?, boolean?];
    return formatFilterValueText(operatorValue, filterValue, maxLength, strings, locale, timezoneID, calendar, canReadClock);
  }
  const [, operatorValue, filterValue, maxLength, t, locale, timezoneID, calendar] =
    args as [InternalConfig, OperatorValue, FilterValue, number, TranslatorFn, Locale, string?, CalendarSystem?];
  return formatFilterValueText(operatorValue, filterValue, maxLength, {
    t,
    itemsCount: count => t('@astryx.powersearch.valueEditor.itemsCount', {count}),
    entitiesCount: count => t('@astryx.powersearch.valueEditor.entitiesCount', {count}),
    filtersCount: count => t('@astryx.powersearch.valueEditor.filtersCount', {count}),
    get dateRange() { return t('@astryx.powersearch.valueEditor.dateRange'); },
  }, locale, timezoneID, calendar);
}

function formatFilterValueText(
  operatorValue: OperatorValue,
  filterValue: FilterValue,
  maxLength: number,
  strings: Pick<PowerSearchFormatStrings, 't' | 'itemsCount' | 'entitiesCount' | 'filtersCount' | 'dateRange'>,
  locale: Locale = 'en',
  timezoneID?: string,
  calendar: CalendarSystem = 'gregory',
  canReadClock = true,
): string {
  switch (filterValue.type) {
    case 'empty':
      return '';

    case 'string':
      return truncateCharacters(filterValue.value, maxLength);

    case 'integer':
      return formatNumber(
        filterValue.value,
        locale,
        operatorValue.type === 'integer' ? operatorValue.units : undefined,
      );

    case 'float':
      return formatNumber(
        filterValue.value,
        locale,
        operatorValue.type === 'float' ? operatorValue.units : undefined,
      );

    case 'enum':
      if (operatorValue.type === 'enum') {
        return truncateCharacters(
          formatEnumLabel(filterValue.value, operatorValue.values),
          maxLength,
        );
      }
      return truncateCharacters(filterValue.value, maxLength);

    case 'string_list': {
      const items = filterValue.value;
      if (items.length === 0) return '';
      if (items.length === 1) return truncateCharacters(items[0] ?? '', maxLength);
      const joined = items.join(', ');
      if (joined.length <= maxLength) return joined;
      return strings.itemsCount(items.length);
    }

    case 'enum_list': {
      const items = filterValue.value;
      if (items.length === 0) return '';
      if (operatorValue.type === 'enum_list') {
        const labels = items.map(value =>
          formatEnumLabel(value, operatorValue.values),
        );
        if (labels.length === 1) {
          return truncateCharacters(labels[0] ?? '', maxLength);
        }
        const joined = labels.join(', ');
        if (joined.length <= maxLength) return joined;
        return strings.itemsCount(labels.length);
      }
      if (items.length === 1) {
        return truncateCharacters(items[0] ?? '', maxLength);
      }
      return strings.itemsCount(items.length);
    }

    case 'entity_list': {
      const entities = filterValue.value;
      if (entities.length === 0) return '';
      if (entities.length === 1) {
        return truncateCharacters(entities[0]?.label ?? '', maxLength);
      }
      const joined = entities.map(entity => entity.label).join(', ');
      if (joined.length <= maxLength) return joined;
      return strings.entitiesCount(entities.length);
    }

    case 'time':
      return filterValue.value;

    case 'date_absolute':
      return truncateCharacters(
        formatDateAbsolute(
          filterValue.unixSeconds,
          locale,
          timezoneID,
          operatorValue.type !== 'date_absolute' ||
            operatorValue.isDateOnly !== false,
          calendar,
        ),
        maxLength,
      );

    case 'date_relative': {
      const label = operatorValue.type === 'date_relative' && strings.t
        ? relativeDateLabel(operatorValue, filterValue.value, strings.t)
        : filterValue.value;
      return label;
    }

    case 'date_range': {
      const days = formatDateRange(filterValue.value, locale, timezoneID, calendar, canReadClock);
      return days == null ? strings.dateRange : truncateCharacters(days, maxLength);
    }

    case 'custom':
      if (operatorValue.type === 'custom') {
        return truncateCharacters(
          operatorValue.getString(filterValue.value),
          maxLength,
        );
      }
      return filterValue.value;

    case 'nested':
      return strings.filtersCount(filterValue.value.length);

    default:
      return '';
  }
}

// =============================================================================
// Token 文本（官方 formatTokenValue.ts）
// =============================================================================

/** 官方 `formatTokenLabel`：`{field}: {operator}`；无 operator 时只有 field。 */
export function formatTokenLabel(
  strings: PowerSearchFormatStrings,
  fieldLabel: string,
  operatorLabel: string,
): string {
  if (operatorLabel === '') {
    return fieldLabel;
  }
  return strings.fieldOperator(fieldLabel, operatorLabel);
}

/** 官方 `formatTokenText`：`{label} {value}`。 */
export function formatTokenText(
  strings: PowerSearchFormatStrings,
  label: string,
  value: string,
): string {
  return strings.labelValue(label, value);
}

// 官方 LABEL_MARK / VALUE_MARK：判断 locale 是否把全文写成「label + 空格 + value」。
const LABEL_MARK = '\uE000';
const VALUE_MARK = '\uE001';

/** 官方 `tokenTextKeepsParts`。 */
export function tokenTextKeepsParts(
  strings: PowerSearchFormatStrings,
): boolean {
  const pattern = formatTokenText(strings, LABEL_MARK, VALUE_MARK);
  return new RegExp(`^${LABEL_MARK}\\s+${VALUE_MARK}$`).test(pattern);
}

// 官方 `truncateString`：limit + 3 的预算。
function truncateString(value: string, limit: number): string {
  return truncateCharacters(value, limit + 3, '...');
}

function getEnumLabel(
  values: ReadonlyArray<EnumItem>,
  value: string,
): string {
  return values.find(entry => entry.value === value)?.label ?? value;
}

const MAX_FRACTION_DIGITS = 100;

const tokenNumeralLocales = new Map<string, boolean>();

function usesTokenNumerals(locale: Locale): boolean {
  const cached = tokenNumeralLocales.get(locale);
  if (cached != null) {
    return cached;
  }
  const uses =
    formatSharedNumber(1234567.5, locale, {
      useGrouping: false,
      maximumFractionDigits: MAX_FRACTION_DIGITS,
    }) === '1234567.5';
  tokenNumeralLocales.set(locale, uses);
  return uses;
}

function formatNumberAsToken(value: number, locale: Locale): string {
  return usesTokenNumerals(locale)
    ? String(value)
    : formatSharedNumber(value, locale, {
        useGrouping: false,
        maximumFractionDigits: MAX_FRACTION_DIGITS,
      });
}

function itemsSummary(
  count: number,
  strings: PowerSearchFormatStrings,
): string {
  return strings.itemsCount(count);
}

function formatListText(
  labels: ReadonlyArray<string>,
  maxLength: number,
  strings: PowerSearchFormatStrings,
): string | null {
  if (labels.length === 0) return null;
  if (labels.length === 1) {
    return truncateString(labels[0] ?? '', maxLength);
  }
  const totalLength = labels.reduce((sum, label) => sum + label.length, 0);
  if (totalLength > maxLength) {
    return itemsSummary(labels.length, strings);
  }
  return labels.join(', ');
}

/**
 * 官方 `formatTokenValueText`：token 上显示的值文本。
 * 文案（列表摘要 / date range / nested 计数）来自共享 i18n 的
 * `PowerSearchFormatStrings`；日期/数字按 `locale` 读。
 */
export function formatTokenValueText(
  operatorValue: OperatorValue,
  filterValue: FilterValue,
  maxLength: number,
  strings: PowerSearchFormatStrings,
  locale: Locale = 'en',
  timezoneID?: string,
  calendar: CalendarSystem = 'gregory',
  canReadClock = true,
): string | null {
  switch (filterValue.type) {
    case 'empty':
      return null;

    case 'string':
      return truncateString(filterValue.value, maxLength);

    case 'integer':
    case 'float':
      return formatNumberAsToken(filterValue.value, locale);

    case 'enum':
      if (operatorValue.type === 'enum') {
        return truncateString(
          getEnumLabel(operatorValue.values, filterValue.value),
          maxLength,
        );
      }
      return truncateString(filterValue.value, maxLength);

    case 'string_list':
      return formatListText(filterValue.value, maxLength, strings);

    case 'enum_list': {
      const items = filterValue.value;
      if (items.length === 0) return null;
      if (operatorValue.type === 'enum_list') {
        return formatListText(
          items.map(value => getEnumLabel(operatorValue.values, value)),
          maxLength,
          strings,
        );
      }
      if (items.length === 1) {
        return truncateString(items[0] ?? '', maxLength);
      }
      return itemsSummary(items.length, strings);
    }

    case 'entity_list':
      return formatListText(
        filterValue.value.map(entity => entity.label),
        maxLength,
        strings,
      );

    case 'time':
      return filterValue.value;

    case 'date_absolute':
      return truncateString(
        formatDateAbsolute(
          filterValue.unixSeconds,
          locale,
          timezoneID,
          operatorValue.type !== 'date_absolute' ||
            operatorValue.isDateOnly !== false,
          calendar,
        ),
        maxLength,
      );

    case 'date_relative': {
      const label = operatorValue.type === 'date_relative' && strings.t
        ? relativeDateLabel(operatorValue, filterValue.value, strings.t)
        : filterValue.value;
      return truncateString(label, maxLength);
    }

    case 'date_range': {
      const days = formatDateRange(filterValue.value, locale, timezoneID, calendar, canReadClock);
      return days == null ? strings.dateRange : truncateString(days, maxLength);
    }

    case 'custom':
      if (operatorValue.type === 'custom') {
        return truncateString(
          operatorValue.getString(filterValue.value),
          maxLength,
        );
      }
      return filterValue.value;

    case 'nested':
      return strings.filtersCount(filterValue.value.length);

    default:
      return null;
  }
}
