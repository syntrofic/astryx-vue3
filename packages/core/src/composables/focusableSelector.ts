// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/hooks/focusableSelector.ts

/**
 * @file focusableSelector.ts
 * @output FOCUSABLE_SELECTOR / isDisabledWithin / preferTabStops /
 *   isVisiblyFocusable / getFocusableElements
 * @position 焦点管理的规范选择器与可达性判定：useFocusTrap 与需要自行走 Tab
 *   停靠点的菜单共用同一份实现，避免各组件重复声明选择器而行为漂移。
 *
 * 官方语义（逐条保留）：
 * - 选择器覆盖浏览器原生 Tab 序：button/link/input/select/textarea/[tabindex]，
 *   以及 contenteditable、带 controls 的媒体、iframe、打开 `<details>` 的
 *   `<summary>` —— 朴素选择器会漏掉这些，让焦点逃出 trap。
 * - `isDisabledWithin`：元素自身或到 container 为止的祖先带
 *   `aria-disabled="true"`。
 * - `isVisiblyFocusable`：排除 display:none / visibility:hidden / `[hidden]` /
 *   `[inert]` 子树、关闭且不展示的 `<dialog>`、`aria-hidden="true"` 子树。
 * - `preferTabStops`：带 `tabindex="0"` 的停靠点排在 `tabindex="-1"` 之前，
 *   各自保持文档顺序（jsdom 的 querySelectorAll 可能按选择器分组，必须自己排序）。
 *
 * 语义差异：无行为差异；`Node.DOCUMENT_POSITION_FOLLOWING` 等常量仍从全局
 * Node 读取（与官方一致），SSR 下这些函数不会被调用。
 */

import {sharedWeakMap} from '../utils/sharedRealm';
import {isDialogShown, isDisplayedWhileClosed} from './nodeType';

/**
 * 常见可聚焦元素的规范 CSS 选择器。焦点管理优先 import 这里，不要再复制字符串。
 */
export const FOCUSABLE_SELECTOR =
  'button:not([disabled]), a[href], area[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]):not([disabled]), [contenteditable]:not([contenteditable="false"]), audio[controls], video[controls], iframe, details > summary:first-child';

/**
 * `element` 是否在 `container` 内被 aria-disabled 禁用：它自身或到 container
 * 为止的祖先带 `aria-disabled="true"`。Popover 选初始焦点时会跳过这类元素；
 * Tab 仍然能到达。
 */
export function isDisabledWithin(
  element: Element,
  container: Element,
): boolean {
  const disabled = element.closest('[aria-disabled="true"]');
  return disabled != null && container.contains(disabled);
}

/**
 * `elements` 中 Tab 停靠点在前，组内保持文档顺序。
 * 在带 roving tab stop 的复合组件（grid、toolbar）里，持有 `tabindex="0"` 的
 * 成员排在持有 `-1` 的成员之前。
 */
export function preferTabStops<T extends Element>(
  elements: ReadonlyArray<T>,
): T[] {
  // 浏览器的 querySelectorAll 返回文档顺序；jsdom 可能按选择器分组。这里排序。
  const inDocumentOrder = [...elements].sort((a, b) =>
    a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
  );
  const isTabStop = (element: T): boolean =>
    element.getAttribute('tabindex') !== '-1';
  return [
    ...inDocumentOrder.filter(isTabStop),
    ...inDocumentOrder.filter(element => !isTabStop(element)),
  ];
}

/**
 * 元素当前是否可被感知/聚焦：排除 display:none / visibility:hidden、
 * `[inert]`/`[hidden]` 子树、关闭且不展示的 `<dialog>`，以及
 * `aria-hidden="true"` 子树（WCAG 4.1.2：可聚焦内容必须暴露给辅助技术）。
 */
export function isVisiblyFocusable(el: HTMLElement): boolean {
  if (el.hasAttribute('inert') || el.closest('[inert]')) {
    return false;
  }
  if (el.hidden || el.closest('[hidden]')) {
    return false;
  }
  // 关闭且不展示的 <dialog> 什么都不渲染，里面也无法获得焦点。
  for (
    let dialog = el.closest('dialog');
    dialog != null;
    dialog = dialog.parentElement?.closest('dialog') ?? null
  ) {
    if (
      !isDialogShown(dialog as HTMLDialogElement) &&
      !isDisplayedWhileClosed(dialog as HTMLDialogElement)
    ) {
      return false;
    }
  }
  // closest() 同时匹配元素自身与祖先。
  if (el.closest('[aria-hidden="true"]')) {
    return false;
  }
  if (typeof window !== 'undefined' && window.getComputedStyle) {
    const style = window.getComputedStyle(el);
    if (style.visibility === 'hidden' || style.display === 'none') {
      return false;
    }
  }
  return true;
}

/**
 * 取 container 内所有可聚焦元素（官方同名导出，供菜单等自行走 Tab 停靠点时
 * 使用同一判定）。
 */
export function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
  ).filter(isVisiblyFocusable);
}

// A browser puts the controls of a popover right after the element that the
// popover is shown with. Every copy of Core shares this record of that
// element, for each popover that a browser showed with one.
const popoverSources = sharedWeakMap<Element, HTMLElement>(
  'hooks/focusable-selector/popover-sources',
  1,
);

/**
 * Records the element that a browser shows `popover` with. `null`: the
 * popover keeps its place in the document. Internal.
 */
export function notePopoverSource(
  popover: Element,
  source: HTMLElement | null,
): void {
  if (source == null) {
    popoverSources.delete(popover);
  } else {
    popoverSources.set(popover, source);
  }
}

/**
 * Options that show a popover with `source`, and whether the browser read
 * them. A browser that puts a popover after its source in the focus order
 * reads the `source` option. Internal.
 */
export function popoverSourceOptions(source: HTMLElement | null): {
  options: {readonly source: HTMLElement | undefined};
  wasRead: () => boolean;
} {
  let isRead = false;
  return {
    options: {
      get source() {
        isRead = true;
        return source ?? undefined;
      },
    },
    wasRead: () => isRead,
  };
}

/**
 * Whether the browser puts a popover in the focus order after the element
 * that the popover is shown with. Internal.
 */
export function readsPopoverSource(doc: Document): boolean {
  const probe = doc.createElement('div');
  if (typeof probe.showPopover !== 'function') {
    return false;
  }
  const {options, wasRead} = popoverSourceOptions(null);
  try {
    const show = probe.showPopover as (options?: {source?: HTMLElement}) => void;
    show.call(probe, options);
  } catch {
    // An element that is not a popover does not show.
  }
  return wasRead();
}

/**
 * `elements`, which are in document order, in the order Tab moves through
 * them. The elements inside a popover come right after the element that the
 * popover is shown with, when that element is one of `elements`. Internal.
 */
export function inTabOrder<T extends Element>(elements: ReadonlyArray<T>): T[] {
  const listed = new Set<Element>(elements);
  // The source of the nearest popover around `element` that moves in the
  // order. A popover with no such source keeps its place inside the popover
  // around it.
  const sourceFor = (element: Element): HTMLElement | null => {
    for (
      let popover = element.closest('[popover]');
      popover != null;
      popover = popover.parentElement?.closest('[popover]') ?? null
    ) {
      const source = popoverSources.get(popover);
      if (source != null && !popover.contains(source) && listed.has(source)) {
        return source;
      }
    }
    return null;
  };
  const moved = new Map<Element, T[]>();
  const kept: T[] = [];
  for (const element of elements) {
    const source = sourceFor(element);
    if (source != null) {
      const group = moved.get(source);
      if (group == null) {
        moved.set(source, [element]);
      } else {
        group.push(element);
      }
    } else {
      kept.push(element);
    }
  }
  if (moved.size === 0) {
    return [...elements];
  }
  const withMoved = (element: T): T[] => [
    element,
    ...(moved.get(element) ?? []).flatMap(withMoved),
  ];
  const ordered = kept.flatMap(withMoved);
  // Two popovers that are each shown with a control of the other have no
  // place in this order. Keep the document order.
  return ordered.length === elements.length ? ordered : [...elements];
}
