// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/utils/unicodeDigits.ts（逐字对齐）

/**
 * @file unicodeDigits.ts
 * @input 任意数字脚本的文本
 * @output INVISIBLE_CHARS / digitValue / toAsciiDigits
 * @position i18n 日期解析器的内部工具（官方 NumberInput 也用它，本移植只服务日期）。
 *
 * Locale-independent: a digit's value is a Unicode property, not a locale
 * preference, so this needs no Intl and no locale.
 */

// Built at runtime rather than written as a literal: Babel's
// transform-unicode-property-regex rewrites a `\p{...}` regex LITERAL into an
// enumerated character class, and the copy bundled with Next rejects the
// General_Category short names, failing the sandbox build. Property escapes are
// ES2018 and need no transform in any browser this package supports.
const DECIMAL_DIGIT = new RegExp('\\p{Nd}', 'u');

/**
 * Zero-width joiners, bidi marks and isolates (which Intl writes around RTL
 * numbers and day periods), and the BOM Excel prepends.
 */
export const INVISIBLE_CHARS =
  /[\u200B-\u200D\u200E\u200F\u061C\u2066-\u2069\uFEFF]/g;

/**
 * Value of any Unicode decimal digit. Each digit script lays its ten digits
 * out consecutively, so walking back to the script's zero derives the value
 * for Arabic-Indic, Devanagari, full-width and the rest without shipping a
 * table of them. Returns null for a non-digit, and in the one shape the walk
 * cannot resolve: two digit blocks adjacent in code space (the mathematical
 * alphanumerics).
 */
export function digitValue(char: string): number | null {
  const codePoint = char.codePointAt(0);
  if (codePoint == null || !DECIMAL_DIGIT.test(char)) {
    return null;
  }
  for (let zero = codePoint; codePoint - zero < 10; zero--) {
    if (!DECIMAL_DIGIT.test(String.fromCodePoint(zero - 1))) {
      return codePoint - zero;
    }
  }
  return null;
}

/**
 * Rewrites every decimal digit as its ASCII digit, leaving other characters
 * alone. Returns null when a digit's value cannot be resolved.
 */
export function toAsciiDigits(text: string): string | null {
  let out = '';
  for (const char of text) {
    if (!DECIMAL_DIGIT.test(char)) {
      out += char;
      continue;
    }
    const value = digitValue(char);
    if (value == null) {
      return null;
    }
    out += String(value);
  }
  return out;
}
