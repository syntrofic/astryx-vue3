// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Avatar/Avatar.tsx（纯函数部分）+
//   src/utils/characters.ts + src/i18n/generated-english/Avatar/Avatar.generated.ts

/**
 * @file initials.ts
 * @output getInitials / firstCharacter / cssString / meaningful / composeAccessibleName
 * @position Avatar 的首字母推导、CSS 字符串转义与可访问名合成（纯函数，SSR 安全）。
 */

/**
 * 一个可以代表某个单词的首字符：字母、数字或 emoji。标点（`(`、`"`、`-`）
 * 不能代表单词。
 *
 * 官方在运行时构造该正则（而不是写字面量），因为部分 Babel 预设会重写
 * `\p{…}` 字面量且缺少 Unicode 数据。Vue 版沿用运行时构造，行为一致。
 */
const INITIAL_CHARACTER = new RegExp(
  '[\\p{L}\\p{N}\\p{Extended_Pictographic}\\p{Regional_Indicator}]',
  'u',
);

/** 可复用同一个分段器（运行时支持 Intl.Segmenter 时使用 grapheme 粒度）。 */
const characterSegmenter =
  typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter(undefined, {granularity: 'grapheme'})
    : null;

/**
 * 字符串的第一个「用户感知字符」；空串返回 `''`。
 * 取代 `.charAt(0)`（会把 emoji 截成半个代理对）。
 */
export function firstCharacter(str: string): string {
  if (characterSegmenter) {
    const first = characterSegmenter.segment(str)[Symbol.iterator]().next();
    return first.done ? '' : first.value.segment;
  }
  const codePoint = str.codePointAt(0);
  return codePoint == null ? '' : String.fromCodePoint(codePoint);
}

/**
 * 单词中可作为首字母的字符（跳过前导标点）；单词没有字母/数字/emoji 时返回 `''`。
 */
function initialCharacter(word: string): string {
  const index = word.search(INITIAL_CHARACTER);
  return index === -1 ? '' : firstCharacter(word.slice(index));
}

/**
 * 从姓名字符串生成首字母：第一个与最后一个单词的首字符（字母、数字或 emoji）。
 * 没有此类字符的单词（如单独的 `-`）被跳过，单词内前导标点被忽略。
 * 没有任何单词能产生首字母时返回 `''`。
 *
 * @example
 * getInitials('John Doe') // 'JD'
 * getInitials('Alice') // 'A'
 * getInitials('Northwind Workbench (automation)') // 'NA'
 */
export function getInitials(name: string): string {
  const initials = name
    .trim()
    .split(/\s+/)
    .map(initialCharacter)
    .filter(initial => initial !== '');
  if (initials.length === 0) {
    return '';
  }
  const first = initials[0];
  const last = initials[initials.length - 1];
  if (first === undefined) {
    return '';
  }
  if (last === undefined || initials.length === 1) {
    return first.toUpperCase();
  }
  return (first + last).toUpperCase();
}

/** 文本作为 CSS 字符串字面量：转义引号、反斜杠与换行。 */
export function cssString(text: string): string {
  return `"${text.replace(/[\\"]/g, char => `\\${char}`).replace(/\n/g, '\\a ')}"`;
}

/**
 * 带内容的字符串：缺失或全空白时返回 `undefined`。
 * 空的可访问名没有意义，和 `Icon` 对 `label=""` 的处理一致。
 */
export function meaningful(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() !== '' ? value : undefined;
}

/**
 * 合成头像的可访问名：自身名字与状态标签都存在时用
 * `@astryx.avatar.nameWithStatus`（英文 `"{name}, {status}"`）。
 *
 * i18n runtime 尚未移植：Vue 版内联官方英文目录的默认文案
 * （见 docs/parity/Avatar.md 偏差）。
 */
export function composeAccessibleName(
  nameLabel: string | undefined,
  statusLabel: string | undefined,
): string | undefined {
  if (nameLabel && statusLabel) {
    return `${nameLabel}, ${statusLabel}`;
  }
  return nameLabel || statusLabel;
}
