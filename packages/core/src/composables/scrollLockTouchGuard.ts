// Copyright (c) Meta Platforms, Inc. and affiliates.

import {parentAcrossShadow} from './flatTree';
import {canElementScroll} from './gestures/nativeScroll';
import {isElement, isModalDialog, isNode, isShownAsPopover} from './nodeType';

export function isPageZoomedIn(doc: Document): boolean {
  return (doc.defaultView?.visualViewport?.scale ?? 1) > 1;
}

/** Whether a scroller takes the pan before it reaches the viewport. */
export function isPanAbsorbedBeforePage(target: EventTarget | null, dx: number, dy: number): boolean {
  if (!isNode(target)) return false;
  const doc = target.ownerDocument;
  const view = doc?.defaultView;
  if (!doc || !view) return false;
  const vertical = Math.abs(dy) >= Math.abs(dx);
  const x = vertical ? 0 : dx;
  const y = vertical ? dy : 0;
  for (let node: Node | null = target; node; node = parentAcrossShadow(node)) {
    if (!isElement(node)) continue;
    if (node.matches('input[type="range"]:not(:disabled)')) return true;
    if (node === doc.documentElement || node === doc.body || node === doc.scrollingElement) break;
    if (canElementScroll(node, x, y)) return true;
    const style = view.getComputedStyle(node);
    const behavior = vertical ? style.overscrollBehaviorY : style.overscrollBehaviorX;
    if ((behavior === 'contain' || behavior === 'none') && canElementScroll(node, -x, -y)) return true;
    if (style.position === 'fixed' || isModalDialog(node) || isShownAsPopover(node)) break;
  }
  return false;
}
