// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/utils/characters.ts（日期格式化所需子集）

/**
 * @file characters.ts
 * @input 可能含多码元字符（emoji、组合字符）的字符串
 * @output `characterCount` / `firstCharacter`
 * @position i18n 日期格式化的内部工具（官方 characters.ts 的子集）。
 */

const characterSegmenter =
  typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter(undefined, {granularity: 'grapheme'})
    : null;

function splitCharacters(str: string): string[] {
  if (characterSegmenter) {
    return [...characterSegmenter.segment(str)].map(s => s.segment);
  }
  return [...str];
}

/** Number of user-perceived characters in a string. */
export function characterCount(str: string): number {
  if (str === '') {
    return 0;
  }
  return splitCharacters(str).length;
}

/** The first user-perceived character of a string, or '' when empty. */
export function firstCharacter(str: string): string {
  if (characterSegmenter) {
    const first = characterSegmenter.segment(str)[Symbol.iterator]().next();
    return first.done ? '' : first.value.segment;
  }
  const codePoint = str.codePointAt(0);
  return codePoint == null ? '' : String.fromCodePoint(codePoint);
}
