// Copyright (c) Meta Platforms, Inc. and affiliates.
import {isHTMLElement, isShownAsPopover} from './nodeType';

/** Keep a native auto popover open while its adjacent clear control is pressed. */
export function useClearButtonLayerInvoker(id: string, isOpen: () => boolean) {
  function onPointerDown(event: PointerEvent): void {
    const button = event.currentTarget;
    if (!isHTMLElement(button)) return;
    const document = button.ownerDocument;
    const root = button.getRootNode();
    const layer = 'getElementById' in root && typeof root.getElementById === 'function'
      ? (root as Document | ShadowRoot).getElementById(id)
      : document.getElementById(id);
    if (!isOpen() && (layer == null || !isShownAsPopover(layer))) return;

    button.setAttribute('popovertarget', id);
    const release = () => {
      document.removeEventListener('pointerup', release);
      document.removeEventListener('pointercancel', release);
      // Native light dismiss reads the invoker after the pointerup listeners.
      document.defaultView?.setTimeout(() => button.removeAttribute('popovertarget'), 0);
    };
    document.addEventListener('pointerup', release);
    document.addEventListener('pointercancel', release);
  }

  function onClickCapture(event: MouseEvent): void {
    const button = event.currentTarget;
    if (!isHTMLElement(button) || button.getAttribute('popovertarget') !== id) return;
    event.preventDefault();
    button.removeAttribute('popovertarget');
  }

  return {onPointerDown, onClickCapture};
}
