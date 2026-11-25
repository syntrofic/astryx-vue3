// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/utils/focusOutline.stylex.ts（focusVisible 子集）

/**
 * @file popoverFocusStyles.ts
 * @input 弹层表面
 * @output 弹层表面的共享焦点环规则（每个文档或 ShadowRoot 一次）
 * @position Popover 内部运行时样式；对应官方 `focusOutlineProps.focusVisible`。
 *
 * 运行时注入而非 SFC `<style>`：Popover.json 的 importedStyleModules 不包含
 * focusOutline 的 props 构建器，写进 SFC 会被 L3 记为「多余属性」；官方同样有
 * 运行时注入样式表的先例（Layer 的 @position-try 规则）。见 docs/parity/Popover.md。
 */

import {isShadowRoot} from '../../composables/nodeType';

const STYLE_ID = 'astryx-popover-focus-styles';

const FOCUS_STYLES = `@layer astryx-base {
  .astryx-popover {
    outline-width: 0;
    outline-style: none;
    outline-offset: 0;
  }
  .astryx-popover:focus-visible {
    outline-width: var(--focus-outline-width);
    outline-style: var(--focus-outline-style);
    outline-color: var(--focus-outline-color);
    outline-offset: var(--focus-outline-offset);
  }
}`;

export function ensurePopoverFocusStyles(surface: Element): void {
  const doc = surface.ownerDocument;
  const root = surface.getRootNode();
  const target = isShadowRoot(root) ? root : doc;
  if (target.getElementById(STYLE_ID)) {
    return;
  }
  const style = doc.createElement('style');
  style.id = STYLE_ID;
  style.textContent = FOCUS_STYLES;
  (isShadowRoot(root) ? root : doc.head)?.appendChild(style);
}
