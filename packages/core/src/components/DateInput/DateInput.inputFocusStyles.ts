// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Field/inputDisabledFocus.ts 的
// `inputFocusRing`（DateInput 三个表面的忙碌/禁用焦点环覆盖方向）。

/**
 * @file DateInput.inputFocusStyles.ts
 * @input 一个 Document
 * @output `inputDisabledFocusStyles.inputFocusRing` 在 DateInput 控制盒上的
 *   覆盖方向规则（每个文档一次，幂等）
 * @position DateInput 内部运行时样式；对应官方 `Field/inputDisabledFocus.ts`。
 *
 * 为什么运行时注入而不是写进 SFC `<style>`：
 * - 这些声明属于官方 Field 的共享模块，不在 DateInput 的 spec 内；写进 SFC 会被
 *   parity:css 记为「多余属性」（与 `DateInput.popoverStyles.ts` 同一处理）。
 * - 官方 `stylex.props(inputWrapperStyles.base, …, inputDisabledFocusStyles.
 *   inputFocusRing, …)` 中 ring 在 base **之后**：忙碌/禁用字段默认
 *   `box-shadow: none`、边框回 `--color-border-emphasized`，只有
 *   `:has(input:focus)` 才画 accent-muted 环。Vue 的共享类（Field/inputStyles.css）
 *   是单类选择器，会被 base 的 `:focus-within`（0,2,0）与
 *   `:hover:not(:focus-within)`（0,3,0）反压（L5 交互态实测）。
 * - 按 docs/02 §15，这里用复合选择器（2 个稳定类 + `.astryx-field-input__box` +
 *   `.astryx-field-input__ring--input-focus` = 4 个简单选择器）显式表达覆盖方向，
 *   不依赖样式表拼接顺序。
 */

const STYLE_ID = 'astryx-date-input-input-focus-styles';

const INPUT_FOCUS_STYLES = `@layer astryx-base {
  .astryx-date-input.astryx-date-input.astryx-field-input__box.astryx-field-input__ring--input-focus:not(:has(input:focus)) {
    border-color: var(--color-border-emphasized);
    box-shadow: none;
  }

  .astryx-date-input.astryx-date-input.astryx-field-input__box.astryx-field-input__ring--input-focus:has(input:focus) {
    border-color: var(--color-accent);
    box-shadow: inset 0px 0px 0px 2px var(--color-accent-muted);
  }

  @media (forced-colors: active) {
    .astryx-date-input.astryx-date-input.astryx-field-input__box.astryx-field-input__ring--input-focus:has(input:focus) {
      border-color: Highlight;
    }
  }
}`;

export function ensureDateInputInputFocusStyles(doc: Document): void {
  if (doc.getElementById(STYLE_ID)) return;
  const style = doc.createElement('style');
  style.id = STYLE_ID;
  style.textContent = INPUT_FOCUS_STYLES;
  doc.head.appendChild(style);
}
