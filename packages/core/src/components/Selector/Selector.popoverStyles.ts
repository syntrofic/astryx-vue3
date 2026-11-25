// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Popover/usePopover.tsx 的 surface 样式
// （Selector 浮层表面）。

/**
 * @file Selector.popoverStyles.ts
 * @input 一个 Document
 * @output Selector 浮层表面的视觉规则（每个文档一次，幂等）
 * @position Selector 内部运行时样式；对应官方 `usePopover` 的 `styles.surface`
 *   （官方 Selector 经 `usePopover` 打开浮层时自动拿到背景 / 圆角 / 阴影）。
 *
 * 为什么运行时注入而不是写进 SFC `<style>`：这些声明属于官方 Popover 的
 * StyleX 模块，不在 Selector 的 spec 内；写进 SFC 会被 parity:css 记为
 * 「多余属性」（与 DateInput.popoverStyles.ts / Popover 的处理相同）。
 */

const STYLE_ID = 'astryx-selector-popover-styles';

const POPOVER_STYLES = `@layer astryx-base {
  .astryx-selector__popup {
    background-color: var(--color-background-popover);
    --_popover-radius: var(--radius-container);
    border-radius: var(--_popover-radius);
    box-shadow: var(--shadow-low);
  }

  @media (forced-colors: active) {
    .astryx-selector__popup {
      border-width: 1px;
      border-style: solid;
      border-color: CanvasText;
    }
  }
}`;

export function ensureSelectorPopoverStyles(doc: Document): void {
  if (doc.getElementById(STYLE_ID)) return;
  const style = doc.createElement('style');
  style.id = STYLE_ID;
  style.textContent = POPOVER_STYLES;
  doc.head.appendChild(style);
}
