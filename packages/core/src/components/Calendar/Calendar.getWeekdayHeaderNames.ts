// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Calendar/getWeekdayHeaderNames.ts

/**
 * @file Calendar.getWeekdayHeaderNames.ts
 * @input 生成的 CLDR 星期表 + 共享日期格式化
 * @output getWeekdayHeaders / getWeekdayHeaderNames —— 某 locale 的星期表头
 * @position 包内部纯工具（官方不对外导出）
 */

import type {DayOfWeek} from './Calendar.types';
import {
  characterCount,
  plainDateWeekdayNames,
} from './Calendar.utils';
import {
  weekdayHeaderNamesByLocale,
  type WeekdayHeaderNames,
} from './weekdayHeaderNames.generated';

const weekdayNamesByLocale = weekdayHeaderNamesByLocale as Readonly<
  Record<string, WeekdayHeaderNames>
>;
const englishWeekdayNames: WeekdayHeaderNames = weekdayNamesByLocale.en!;

/** The longest abbreviated name a header row takes; the generator uses the same. */
export const MAX_ABBREVIATED_HEADER_LENGTH = 4;

function fitsHeader(names: ReadonlyArray<string>): boolean {
  return names.every(
    name => characterCount(name) <= MAX_ABBREVIATED_HEADER_LENGTH,
  );
}

/**
 * A language with no generated row keeps its own words. `Intl` has no CLDR
 * short width, so names too long for the column fall to the narrow width.
 */
function sundayFirstNames(locale: string): ReadonlyArray<string> {
  let parsed: Intl.Locale;
  try {
    parsed = new Intl.Locale(locale);
  } catch {
    return englishWeekdayNames;
  }
  const generated =
    weekdayNamesByLocale[parsed.baseName] ??
    weekdayNamesByLocale[parsed.language];
  if (generated != null) {
    return generated;
  }
  const abbreviated = plainDateWeekdayNames(parsed.baseName);
  if (abbreviated == null) {
    return englishWeekdayNames;
  }
  if (fitsHeader(abbreviated)) {
    return abbreviated;
  }
  return (
    plainDateWeekdayNames(parsed.baseName, 'narrow') ?? englishWeekdayNames
  );
}

/** One weekday header cell: its day of week and its name. */
export interface WeekdayHeader {
  dayOfWeek: DayOfWeek;
  name: string;
}

/**
 * The seven weekday headers for a locale, in column order for the week that
 * starts on `weekStartsOn`. Unicode extensions are ignored.
 */
export function getWeekdayHeaders(
  locale: string,
  weekStartsOn: DayOfWeek = 0,
): WeekdayHeader[] {
  const names = sundayFirstNames(locale);
  return Array.from({length: 7}, (_, offset) => {
    const dayOfWeek = ((weekStartsOn + offset) % 7) as DayOfWeek;
    return {dayOfWeek, name: names[dayOfWeek]!};
  });
}

/** The names alone, in the same order as `getWeekdayHeaders`. */
export function getWeekdayHeaderNames(
  locale: string,
  weekStartsOn: DayOfWeek = 0,
): string[] {
  return getWeekdayHeaders(locale, weekStartsOn).map(header => header.name);
}
