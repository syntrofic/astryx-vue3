// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue port of Astryx Layer/useBackdropPress.

import {isHTMLElement, isShownAsPopover} from '../../composables/nodeType';
import {outsideDismissalCount} from './outsidePress';

export interface BackdropPressHandlers {
  onPointerDownCapture: (event: PointerEvent) => void;
  onPointerUpCapture: (event: PointerEvent) => void;
  onPointerCancelCapture: (event: PointerEvent) => void;
  onClick: (event: MouseEvent) => void;
}

export function useBackdropPress(
  onBackdropPress: () => void,
  isEnabled: () => boolean,
): BackdropPressHandlers {
  let started = false;
  let ended = false;
  let autoPopovers: Element[] = [];
  let dismissalCount = 0;

  function reset() {
    started = false;
    ended = false;
    autoPopovers = [];
  }

  return {
    onPointerDownCapture(event) {
      reset();
      const host = event.currentTarget;
      if (!isHTMLElement(host) || event.target !== host) return;
      started = true;
      dismissalCount = outsideDismissalCount(host.ownerDocument);
      autoPopovers = Array.from(host.ownerDocument.querySelectorAll('[popover="auto"], [popover=""]'))
        .filter(layer => !layer.contains(host) && isShownAsPopover(layer));
    },
    onPointerUpCapture(event) {
      ended = started && event.target === event.currentTarget;
      started = false;
    },
    onPointerCancelCapture: reset,
    onClick(event) {
      const host = event.currentTarget;
      const closesHost = ended && isHTMLElement(host) && event.target === host
        && outsideDismissalCount(host.ownerDocument) === dismissalCount
        && autoPopovers.every(isShownAsPopover);
      reset();
      if (closesHost && isEnabled()) onBackdropPress();
    },
  };
}
