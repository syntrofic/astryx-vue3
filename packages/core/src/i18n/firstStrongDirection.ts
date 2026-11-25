// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/i18n/firstStrongDirection.ts（逐字对齐）

/**
 * @file firstStrongDirection.ts
 * @input 一段文本
 * @output 'ltr' | 'rtl' | null —— 文本第一个强方向字符的方向；没有强方向字符时 null
 * @position 给整块散文按自身文本方向渲染的组件共用（Markdown 块）。
 *   服务端安全：不读上下文。
 *
 * 与官方行为一致（Unicode Bidirectional Algorithm 规则 P2/P3 的近似实现），
 * 供 Markdown / RichText 等组件使用。
 */

// 每个含 Unicode property escape 的正则在运行时构造：源码构建可能重写带该
// escape 的正则字面量，而 Next.js 打包的 Babel 副本没有做这种替换所需的 Unicode 数据。

/**
 * STRONG_RTL：Unicode 双向算法中强 RTL 的字符（Bidi_Class `R` 与 `AL`）。
 */
const STRONG_RTL = new RegExp(
  String.raw`[\p{Script=Adlam}\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Mandaic}\p{Script=Nko}\p{Script=Samaritan}\p{Script=Syriac}\p{Script=Thaana}\u061B\u061C\u061F\u0640\u200F\u{10800}-\u{10FFF}\u{1E800}-\u{1EFFF}]`,
  'u',
);

/**
 * WEAK_NUMBER_OR_NEUTRAL：扫描跳过的字符（Bidi_Class `AN`、`EN`、`ET`、`ON`）。
 */
const WEAK_NUMBER_OR_NEUTRAL =
  /[0-9\u0600-\u0605\u0609\u060A\u0660-\u0669\u066A-\u066C\u06DD\u06F0-\u06F9\u0890\u0891\u08E2\uFF10-\uFF19\u{1091F}\u{10B39}-\u{10B3F}\u{10D30}-\u{10D39}\u{10D40}-\u{10D49}\u{10D6E}\u{10E60}-\u{10E7E}\u{10ED0}-\u{10ED8}\u{1CCF0}-\u{1CCF9}\u{1D7CE}-\u{1D7FF}\u{1EEF0}\u{1EEF1}\u{1FBF0}-\u{1FBF9}]/u;

/**
 * STRONG_LTR：Bidi_Class `L`（字母、letter numbers、LRM、十进制数字）。
 */
const STRONG_LTR = new RegExp(String.raw`[\p{Letter}\p{Nl}\p{Nd}\u200E]`, 'u');

/**
 * COMBINING_MARK：Bidi_Class `NSM` —— 组合标记继承基字符方向。
 */
const COMBINING_MARK = new RegExp(String.raw`\p{Mark}`, 'u');

/** Whether the text holds a strongly right-to-left character anywhere. */
export function hasStrongRightToLeft(text: string): boolean {
  for (const character of text) {
    if (STRONG_RTL.test(character)) {
      return true;
    }
  }
  return false;
}

/**
 * 近似 Unicode 双向算法 P2/P3：第一个强方向字符的方向；没有则 null。
 * 不跳过 isolated run。循环按 code point 读取，代理对算一个字符。
 */
export function firstStrongDirection(text: string): 'ltr' | 'rtl' | null {
  for (const character of text) {
    if (
      COMBINING_MARK.test(character) ||
      WEAK_NUMBER_OR_NEUTRAL.test(character)
    ) {
      continue;
    }
    if (STRONG_RTL.test(character)) {
      return 'rtl';
    }
    if (STRONG_LTR.test(character)) {
      return 'ltr';
    }
  }
  return null;
}
