// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/FileInput/FileInput.tsx 的数字/列表格式化部分。

import english from '../../i18n/generated-english/FileInput/FileInput.generated';
import {formatMessage} from '../../i18n/messageFormat';
import type {TranslatorFn} from '../../i18n/useTranslator';

/** FileInput uses the active catalog for both the number and its surrounding unit text. */
export function formatFileSize(bytes: number, localeOrTranslator: string | TranslatorFn = 'en'): string {
  const kilobyte = 1024;
  const megabyte = kilobyte * kilobyte;
  const [unit, size] = bytes < kilobyte ? ['bytes', bytes]
    : bytes < megabyte ? ['kilobytes', bytes / kilobyte]
    : ['megabytes', bytes / megabyte];
  const key = `@astryx.fileInput.fileSize.${unit}`;
  if (typeof localeOrTranslator === 'function') return localeOrTranslator(key, {size});
  const message = english[key]!;
  try {
    return formatMessage(message, {size}, localeOrTranslator);
  } catch {
    return formatMessage(message, {size}, 'en');
  }
}

const listFormatters = new Map<string, Intl.ListFormat>();

/** 官方 `useListFormatter()` 的等价物（narrow conjunction，按 locale 缓存）。 */
export function formatList(items: readonly string[], locale = 'en'): string {
  if (typeof Intl === 'undefined' || typeof Intl.ListFormat !== 'function') {
    return items.join(', ');
  }
  let formatter = listFormatters.get(locale);
  if (formatter === undefined) {
    try {
      formatter = new Intl.ListFormat(locale, {type: 'conjunction', style: 'narrow'});
    } catch {
      formatter = new Intl.ListFormat('en', {type: 'conjunction', style: 'narrow'});
    }
    listFormatters.set(locale, formatter);
  }
  return formatter.format(items as string[]);
}
