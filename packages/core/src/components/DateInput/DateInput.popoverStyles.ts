// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Popover/usePopover.tsx 的 surface /
// closeButtonWrapper 样式（DateInput 弹层表面）。

/**
 * @file DateInput.popoverStyles.ts
 * @input 一个 Document 或 ShadowRoot
 * @output DateInput 日历弹层表面的视觉规则（每个根节点一次，幂等）
 * @position DateInput 内部运行时样式；对应官方 `usePopover` 的
 *   `styles.surface` / `styles.closeButtonWrapper`。
 *
 * 为什么运行时注入而不是写进 SFC `<style>`：这些声明属于官方 Popover 的
 * StyleX 模块，不在 DateInput 的 spec 内；写进 SFC 会被 parity:css 记为
 * 「多余属性」（与 Popover 的 popoverFocusStyles.ts 同样的处理，见
 * docs/parity/Popover.md）。
 */

import {isDocument} from '../../composables/nodeType';

const STYLE_ID = 'astryx-date-input-popover-styles';

const POPOVER_STYLES = `@layer astryx-base {
  .astryx-date-input__popover {
    background-color: var(--color-background-popover);
    border-radius: var(--radius-container);
    box-shadow: var(--shadow-low);
  }

  @media (forced-colors: active) {
    .astryx-date-input__popover {
      border-width: 1px;
      border-style: solid;
      border-color: CanvasText;
    }
  }

  .astryx-date-input__fallback-close-wrapper {
    position: absolute;
    bottom: 0;
    inset-inline-start: 50%;
    transform: translateX(-50%);
    z-index: 1;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    pointer-events: none;
    padding-block-start: 0;
  }

  .astryx-date-input__fallback-close-wrapper:focus-within {
    width: auto;
    height: auto;
    overflow: visible;
    clip-path: none;
    pointer-events: auto;
    padding-block-start: var(--spacing-1);
  }
}`;

export function ensureDateInputPopoverStyles(root: Document | ShadowRoot): void {
  if (root.getElementById(STYLE_ID)) return;
  const doc = isDocument(root) ? root : root.ownerDocument;
  const style = doc.createElement('style');
  style.id = STYLE_ID;
  style.textContent = POPOVER_STYLES;
  (isDocument(root) ? doc.head : root)?.appendChild(style);
}
