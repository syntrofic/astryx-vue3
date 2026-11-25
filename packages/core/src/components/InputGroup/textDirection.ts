// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/i18n/firstStrongDirection.ts（hasStrongRightToLeft 子集）
//           + src/utils/textDirection.ts（18 行）

/**
 * @file textDirection.ts
 * @input 组件的文本内容（字符串 / 数字 / 富节点）
 * @output textDirectionProps —— 纯文本且无 RTL 强方向字符时给 `dir="ltr"`
 * @position Badge / Token / InputGroupText 等把调用方文本放在带
 *   `unicode-bidi: isolate` 的元素里时使用（官方 internal helper）。
 *
 * 语义（逐行照抄官方）：RTL 页面下弱/中性字符在 LTR 文本里会重排
 * （`https://` 读成 `//:https`），所以不含 RTL 字母的纯文本显式 ltr；含一个
 * 则保留页面方向；富节点不判定（其方向由调用方在自己的内容上标注）。
 */

// Unicode Bidi_Class R/AL 的近似集合（官方 STRONG_RTL 正则逐字复制）。
const STRONG_RTL = new RegExp(
  String.raw`[\p{Script=Adlam}\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Mandaic}\p{Script=Nko}\p{Script=Samaritan}\p{Script=Syriac}\p{Script=Thaana}\u061B\u061C\u061F\u0640\u200F\u{10800}-\u{10FFF}\u{1E800}-\u{1EFFF}]`,
  'u',
);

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
 * 官方 `textDirectionProps(content)`：纯文本且无 RTL 强方向字符时 `{dir:'ltr'}`，
 * 否则 `{}`（富节点不判定）。Vue 版的「纯文本」判定由调用方传入 string | null
 * （null 表示富节点）。
 */
export function textDirectionProps(content: string | null): {dir?: 'ltr'} {
  if (content == null) {
    return {};
  }
  return hasStrongRightToLeft(content) ? {} : {dir: 'ltr'};
}
