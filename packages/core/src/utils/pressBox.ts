// Copyright (c) Meta Platforms, Inc. and affiliates.

import {isElement, isHTMLElement} from '../composables/nodeType';

export const PRESS_BOX_ATTRIBUTE = 'data-astryx-press-box';
export const pressBoxProps = {[PRESS_BOX_ATTRIBUTE]: ''} as const;
const pressBoxSelector = `[${PRESS_BOX_ATTRIBUTE}]`;
const pressableSelector = '[data-astryx-pressable]';

export function pressBoxAt(target: EventTarget | null, surface: Element): HTMLElement | null {
  const box = isElement(target) ? target.closest(pressBoxSelector) : null;
  return isHTMLElement(box) && surface.contains(box) ? box : null;
}

export function ownsPressBox(surface: Element): boolean {
  return Array.from(surface.querySelectorAll(pressBoxSelector))
    .some(box => box.closest(pressableSelector) === surface);
}
