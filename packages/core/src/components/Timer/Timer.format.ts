// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/utils/timeFormat.ts（formatElapsedDuration 部分）

/**
 * @file Timer.format.ts
 * @input locale + 时长分片（largest unit first）
 * @output formatElapsedDuration —— 与官方逐行一致的紧凑时长格式化
 * @position Timer 的私有格式化器（官方来自共享 `utils/timeFormat.ts`；共享模块尚未移植，
 *   本文件为本组件目录内的最小等价实现，移植共享 i18n/utils 后应改为 import）。
 *
 * 官方用 Intl.ListFormat + Intl.NumberFormat（unit/narrow）拼装，单位词、数字与连接词
 * 全部来自 Intl，因此不需要 catalog 字符串。
 */

export type Locale = string;
export type ElapsedDurationUnit = 'hour' | 'minute' | 'second';

const unitFormats = new Map<string, Intl.NumberFormat>();
const unitLists = new Map<string, Intl.ListFormat>();

function unitFormat(
  locale: Locale,
  unit: ElapsedDurationUnit,
  isPadded: boolean,
): Intl.NumberFormat {
  const key = `${locale}|${unit}|${String(isPadded)}`;
  let format = unitFormats.get(key);
  if (format == null) {
    format = new Intl.NumberFormat(locale, {
      style: 'unit',
      unit,
      unitDisplay: 'narrow',
      minimumIntegerDigits: isPadded ? 2 : 1,
      // A count is never grouped: 1000 hours reads "1000h".
      useGrouping: false,
    });
    unitFormats.set(key, format);
  }
  return format;
}

/**
 * Formats a compact elapsed duration as the locale writes it, from its parts,
 * largest unit first. Each part after the first has two digits.
 * en: [["minute", 2], ["second", 8]] → "2m 08s"; [["hour", 1], ["minute", 2]]
 * → "1h 02m"; [["second", 34]] → "34s".
 */
export function formatElapsedDuration(
  locale: Locale,
  parts: ReadonlyArray<readonly [ElapsedDurationUnit, number]>,
): string {
  let list = unitLists.get(locale);
  if (list == null) {
    list = new Intl.ListFormat(locale, {type: 'unit', style: 'narrow'});
    unitLists.set(locale, list);
  }
  return list.format(
    parts.map(([unit, value], index) =>
      unitFormat(locale, unit, index > 0).format(value),
    ),
  );
}
