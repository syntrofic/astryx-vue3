// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/utils/nodeType.ts（焦点/可见性相关子集）

/**
 * @file nodeType.ts
 * @output isElement / isHTMLElement / isModalDialog / isDialogShown /
 *   isDisplayedWhileClosed / isShownAsPopover
 * @position composables 内部共享的 DOM 节点判定；官方 src/utils/nodeType.ts 是
 *   focusableSelector / useFocusTrap / useAnnounce 共用的同一份判定。
 *
 * 官方 nodeType.ts 还有大量其它判定（isText节点、isRenderable、isFocusable…）。
 * 本文件只移植本批 composables 与焦点管理实际用到的子集；后续 composables 需要
 * 其余判定时继续从这里导出，避免重复声明。
 */

export function isNode(value: unknown): value is Node {
  return typeof value === 'object' && value != null && typeof (value as Node).nodeType === 'number';
}

export function isDocument(value: unknown): value is Document {
  return isNode(value) && value.nodeType === 9;
}

export function isShadowRoot(value: unknown): value is ShadowRoot {
  return isNode(value) && value.nodeType === 11 && 'host' in value;
}

/** Focus as seen by the element's document or shadow root. */
export function activeElementFor(element: Element | null): Element | null {
  if (!element) return null;
  const root = element.getRootNode();
  return isShadowRoot(root) ? root.activeElement : element.ownerDocument.activeElement;
}

/** 是否为 Element（跨 realm 安全，jsdom/iframe 都成立）。 */
export function isElement(value: unknown): value is Element {
  return (
    typeof value === 'object' &&
    value != null &&
    'nodeType' in value &&
    (value as Node).nodeType === 1
  );
}

/** 是否为 HTML Element（排除 SVG/MathML）。 */
export function isHTMLElement(value: unknown): value is HTMLElement {
  return (
    isElement(value) && value.namespaceURI === 'http://www.w3.org/1999/xhtml'
  );
}

/** 元素是否以 popover 形式展示（`:popover-open`）。 */
export function isShownAsPopover(element: Element): boolean {
  try {
    return element.matches(':popover-open');
  } catch {
    // 没有该伪类的引擎：没有 popover 可展示。
    return false;
  }
}

/** 元素是否为「以 showModal() 打开的 dialog」。 */
export function isModalDialog(element: Element): boolean {
  try {
    return element.tagName === 'DIALOG' && element.matches(':modal');
  } catch {
    // 没有 `:modal` 的引擎：不认为存在模态 dialog。
    return false;
  }
}

/**
 * dialog 是否在顶层（已 open，或以 popover 展示）。
 * 非模态 Drawer 用 showPopover() 展示，从不设置 open。
 */
export function isDialogShown(dialog: HTMLDialogElement): boolean {
  return dialog.open || isShownAsPopover(dialog);
}

/**
 * 关闭的 dialog 是否仍按普通流被页面展示（有盒子、可聚焦）。
 * 关闭且 display:none 的 dialog 没有盒子，不展示任何内容。
 */
export function isDisplayedWhileClosed(dialog: HTMLDialogElement): boolean {
  return !isDialogShown(dialog) && dialog.getClientRects().length > 0;
}
