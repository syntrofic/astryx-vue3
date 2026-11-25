// Copyright (c) Meta Platforms, Inc. and affiliates.

import {armClickGuard, withoutClickGuard} from './clickGuard';
import {subscribeInput} from './inputStream';

export const BROWSER_CLICK_WAIT_MS = 300;

export interface BrowserClickWaitHandlers {
  readonly onClicked: (isCancelled: boolean) => void;
  readonly onNoClick: () => void;
}

/** Report a tap's browser click once its handlers have completed. */
export function awaitBrowserClick(
  target: Element,
  {onClicked, onNoClick}: BrowserClickWaitHandlers,
): () => void {
  const view = target.ownerDocument.defaultView;
  if (!view) {
    let ended = false;
    queueMicrotask(() => { if (!ended) onNoClick(); });
    return () => { ended = true; };
  }

  let report: number | undefined;
  const stopListening = subscribeInput(view, 'click', event => {
    if (!event.isTrusted || !target.contains(event.target as Node | null)) return;
    stop();
    report = view.setTimeout(() => onClicked(event.defaultPrevented), 0);
  });
  const timeout = view.setTimeout(() => {
    stop();
    onNoClick();
  }, BROWSER_CLICK_WAIT_MS);
  function stop(): void {
    stopListening();
    view?.clearTimeout(timeout);
  }
  return () => {
    stop();
    if (report !== undefined) view.clearTimeout(report);
  };
}

/** Activate the DOM element and report whether a handler cancelled its click. */
export function clickAndReport(element: HTMLElement): boolean {
  const view = element.ownerDocument.defaultView;
  let clicked: MouseEvent | undefined;
  const capture = (event: MouseEvent) => {
    if (!clicked && event.target === element) clicked = event;
  };
  view?.addEventListener('click', capture, true);
  try {
    element.click();
  } finally {
    view?.removeEventListener('click', capture, true);
  }
  return clicked?.defaultPrevented === true;
}

/** Activate for a recognized release and suppress the browser's duplicate. */
export function clickForLift(element: HTMLElement): boolean {
  armClickGuard(element.ownerDocument);
  return withoutClickGuard(() => clickAndReport(element));
}
