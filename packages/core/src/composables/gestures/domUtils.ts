// Copyright (c) Meta Platforms, Inc. and affiliates.
// 本文件是官方若干共享工具在 gestures 目录内的**自包含等价实现**，用于让手势内核
// 不依赖尚未移植的 `utils/flatTree` / `utils/scrollView` / `utils/touchQueries` /
// `hooks/isRtlElement`。逐段移植自：
// - `utils/flatTree.ts`：`parentAcrossShadow` / `containsAlongFlatTree`
// - `utils/scrollView.ts`：`SCROLLABLE_OVERFLOW` / `parseTouchAction` /
//   `rootOverflow` / `isInsideScrollView`
// - `utils/touchQueries.ts`：`isIosWebKit` 的判定式
// - `hooks/isRtlElement.ts`
// 这些工具移植为共享模块后，本文件应改为 re-export（见 docs/parity/composables.md）。

/**
 * @file domUtils.ts
 * @input DOM nodes and styles
 * @output The small DOM predicates the gesture kernel needs: flat-tree
 *   traversal, scroll-view parsing, iOS WebKit and RTL detection
 * @position Internal helper of composables/gestures; not a public API
 */

export {containsAlongFlatTree, parentAcrossShadow} from '../flatTree';
export {isNode, isElement as isElementNode, isHTMLElement as isHTMLElementNode} from '../nodeType';
import {parentAcrossShadow} from '../flatTree';
import {isElement as isElementNode, isHTMLElement as isHTMLElementNode} from '../nodeType';

/** Whether `el` renders right-to-left, per its computed `direction`. */
export function isRtlElement(el: Element | null): boolean {
  if (el == null || typeof window === 'undefined') {
    return false;
  }
  return window.getComputedStyle(el).direction === 'rtl';
}

/**
 * Whether this is iOS WebKit: the browser whose long press selects text and
 * whose styles alone can refuse it (the touch event stream is not exposed).
 */
export function isIosWebKit(): boolean {
  if (typeof navigator === 'undefined') {
    return false;
  }
  const ua = navigator.userAgent;
  const isIos =
    /iPad|iPhone|iPod/.test(ua) ||
    // iPadOS 13+ reports a Mac user agent with touch points.
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return isIos && /AppleWebKit/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
}

// --- utils/scrollView.ts -----------------------------------------------------

/** Overflow values that scroll. */
export const SCROLLABLE_OVERFLOW: ReadonlySet<string> = new Set([
  'auto',
  'scroll',
  'overlay',
]);

/** How far a box must overflow, in px, before it counts as scrolling. */
const OVERFLOW_TOLERANCE_PX = 1;

/** What a `touch-action` value lets the browser pan. */
export interface AllowedPans {
  readonly x: boolean;
  readonly y: boolean;
}

/** Parse a computed `touch-action` into the axes it allows. */
export function parseTouchAction(value: string): AllowedPans {
  const tokens = value.trim().split(/\s+/);
  if (tokens.includes('auto') || tokens.includes('manipulation')) {
    return {x: true, y: true};
  }
  if (tokens.includes('none')) {
    return {x: false, y: false};
  }
  return {
    x: tokens.some(
      token =>
        token === 'pan-x' || token === 'pan-left' || token === 'pan-right',
    ),
    y: tokens.some(
      token =>
        token === 'pan-y' || token === 'pan-up' || token === 'pan-down',
    ),
  };
}

/**
 * Whether `touch-action` on `element` and on every box above it leaves a pan
 * on `axis` to the browser.
 */
export function touchActionAllowsPan(
  element: Element,
  axis: keyof AllowedPans,
): boolean {
  const view = element.ownerDocument.defaultView;
  if (view == null) {
    return false;
  }
  for (
    let node: Node | null = element;
    node != null;
    node = parentAcrossShadow(node)
  ) {
    if (
      isElementNode(node) &&
      !parseTouchAction(view.getComputedStyle(node).touchAction || 'auto')[axis]
    ) {
      return false;
    }
  }
  return true;
}

/** The document's root overflow for an axis. */
export function rootOverflow(doc: Document, axis: 'x' | 'y'): string {
  const view = doc.defaultView;
  if (view == null) {
    return 'hidden';
  }
  for (const element of [doc.documentElement, doc.body]) {
    if (element == null) {
      continue;
    }
    const style = view.getComputedStyle(element);
    const value = axis === 'x' ? style.overflowX : style.overflowY;
    if (value === 'hidden' || value === 'clip') {
      return 'hidden';
    }
    if (SCROLLABLE_OVERFLOW.has(value)) {
      return value;
    }
  }
  return 'hidden';
}

/** Whether any scroller between `element` and the page can scroll at all. */
export function isInsideScrollView(
  element: Element,
  {readsTouchAction = true}: {readsTouchAction?: boolean} = {},
): boolean {
  const doc = element.ownerDocument;
  const view = doc.defaultView;
  if (view == null) {
    return false;
  }
  const root = doc.scrollingElement ?? doc.documentElement;
  let panX = true;
  let panY = true;
  for (let node: Node | null = element; node != null; ) {
    if (isElementNode(node)) {
      const style = view.getComputedStyle(node);
      if (readsTouchAction) {
        const pans = parseTouchAction(style.touchAction || 'auto');
        panX &&= pans.x;
        panY &&= pans.y;
      }
      const isRoot = node === root || node === doc.documentElement;
      const overflowX = isRoot ? rootOverflow(doc, 'x') : style.overflowX;
      const overflowY = isRoot ? rootOverflow(doc, 'y') : style.overflowY;
      const scrollsX = SCROLLABLE_OVERFLOW.has(overflowX);
      const scrollsY = SCROLLABLE_OVERFLOW.has(overflowY);
      if (scrollsX || scrollsY) {
        const target = isRoot ? root : node;
        const overflow =
          (target as HTMLElement).scrollWidth -
            (target as HTMLElement).clientWidth >
            OVERFLOW_TOLERANCE_PX ||
          (target as HTMLElement).scrollHeight -
            (target as HTMLElement).clientHeight >
            OVERFLOW_TOLERANCE_PX;
        if (overflow && ((panX && scrollsX) || (panY && scrollsY))) {
          return true;
        }
      }
      if (isRoot) {
        break;
      }
    }
    node = parentAcrossShadow(node);
  }
  return false;
}
