// Copyright (c) Meta Platforms, Inc. and affiliates.
// Nested controls own their own interaction. Native :active still matches the
// parent, so hold its resting paint until the pointer is released or cancelled.
import {isElement, isHTMLElement} from './nodeType';
import {cancelPress} from './pressFeedback';

const active = new WeakMap<HTMLElement, () => void>();

export function cancelContainerPress(
  event: PointerEvent,
  container: Element | null,
  ownAction: Element | null,
  findOwner: (target: Element, root: Element) => Element | null,
): void {
  if (!isHTMLElement(container)) return;
  active.get(container)?.();
  const target = event.target;
  if (!isElement(target) || target === event.currentTarget || ownAction?.contains(target)) return;
  const owner = findOwner(target, container);
  if (!owner) return;
  if (owner.localName === 'label' && ownAction?.contains((owner as HTMLLabelElement).control)) return;

  const view = container.ownerDocument.defaultView;
  if (view && event.pointerType !== 'touch') {
    container.style.setProperty('--_nested-press-paint', 'var(--_nested-press-rest)');
    const release = () => {
      container.style.removeProperty('--_nested-press-paint');
      active.delete(container);
      view.removeEventListener('pointerup', release, true);
      view.removeEventListener('pointercancel', release, true);
      view.removeEventListener('blur', release);
    };
    active.set(container, release);
    view.addEventListener('pointerup', release, true);
    view.addEventListener('pointercancel', release, true);
    view.addEventListener('blur', release);
  }
  cancelPress(container);
}
