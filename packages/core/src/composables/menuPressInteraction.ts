// Copyright (c) Meta Platforms, Inc. and affiliates.
import {currentGesture as readGesture, listenForGestures} from '../components/Layer/gestureCounter';
import {sharedKey} from '../utils/sharedRealm';

export function currentGesture(doc: Document): number {
  listenForGestures(doc);
  return readGesture();
}

const inputHoldKey = sharedKey('layer/input-hold', 1);

/** A layer that temporarily intercepted input can identify its live shield. */
export function isInputShield(node: Node | null): boolean {
  const realm = globalThis as typeof globalThis & {
    [key: symbol]: {liveShields?: WeakSet<Node>} | undefined;
  };
  return node != null && (realm[inputHoldKey]?.liveShields?.has(node) ?? false);
}

export function focusForMenuPress(target: HTMLElement): void {
  const focusOptions = {preventScroll: true, focusVisible: false};
  target.focus(focusOptions);
}
