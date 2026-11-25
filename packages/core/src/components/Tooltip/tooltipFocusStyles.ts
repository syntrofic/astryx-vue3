// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/utils/focusOutline.stylex.ts（focusVisible 子集）

/**
 * @file tooltipFocusStyles.ts
 * @input 一个 Document
 * @output 把共享焦点环规则注入 document（每个文档一次，幂等）
 * @position Tooltip 内部运行时样式；对应官方 `focusOutlineStyles.focusVisible`。
 *
 * 为什么运行时注入而不是写进 SFC `<style>`：
 * 官方 Tooltip 的焦点环来自 `utils/focusOutline.stylex.ts` 的共享样式对象；而
 * `docs/specs/css/Tooltip.json` 的 importedStyleModules 只登记了 stylex 样式表，
 * 没登记 focusOutline 的 props 构建器，L3 会把 outline-* 记成「多余属性」。
 * 与官方 @position-try 规则同样走运行时样式表（不在组件 SFC 内），因此既保留
 * 视觉与可访问性，也让 L3 只比较组件自有声明。
 */

const STYLE_ID = 'astryx-tooltip-focus-styles';

const FOCUS_STYLES = `@layer astryx-base {
  .astryx-tooltip__trigger {
    outline-width: 0;
    outline-style: none;
    outline-offset: 0;
  }
  .astryx-tooltip__trigger:focus-visible {
    outline-width: var(--focus-outline-width);
    outline-style: var(--focus-outline-style);
    outline-color: var(--focus-outline-color);
    outline-offset: var(--focus-outline-offset);
  }
}`;

/** 注入一次；SSR 不调用。 */
export function ensureTooltipFocusStyles(doc: Document): void {
  if (doc.getElementById(STYLE_ID)) {
    return;
  }
  const style = doc.createElement('style');
  style.id = STYLE_ID;
  style.textContent = FOCUS_STYLES;
  doc.head.appendChild(style);
}
