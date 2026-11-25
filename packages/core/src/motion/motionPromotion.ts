// Copyright (c) Meta Platforms, Inc. and affiliates.

import type {Channel} from './waapi';

const PROMOTION_LINGER_MS = 500;

interface StylesheetRead {
  lift: () => boolean;
  read: () => void;
  write: () => void;
}

const sheetReads: StylesheetRead[] = [];

function queueStylesheetRead(entry: StylesheetRead): void {
  sheetReads.push(entry);
  if (sheetReads.length !== 1) return;
  queueMicrotask(() => {
    const active = sheetReads.splice(0).filter(({lift}) => lift());
    for (const {read} of active) read();
    for (const {write} of active) write();
  });
}

/** Keeps the animated CSS channels composited through a drag and its release. */
export function createMotionPromotion(pseudoElement: string | undefined, remainingMotion: () => number) {
  const property = pseudoElement == null
    ? 'will-change'
    : `--astryx-motion-will-change-${pseudoElement.replace(/^:+/, '')}`;
  const channels = new Set<Channel>();
  let active: {element: HTMLElement; inline: string; priority: string; stylesheet: string} | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;

  function release(): void {
    clearTimeout(timer);
    timer = undefined;
    if (!active) return;
    const {element, inline, priority} = active;
    if (inline) element.style.setProperty(property, inline, priority);
    else element.style.removeProperty(property);
    active = undefined;
    channels.clear();
  }

  function refresh(): void {
    if (!active) return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (remainingMotion() > 0) refresh();
      else release();
    }, remainingMotion() + PROMOTION_LINGER_MS);
  }

  function write(): void {
    if (!active) return;
    const {element, inline, priority, stylesheet} = active;
    const own = pseudoElement == null ? (inline || stylesheet) : '';
    const reasons = own.split(',').map(reason => reason.trim()).filter(reason => reason && reason !== 'auto');
    element.style.setProperty(property, [...new Set([...reasons, ...channels])].join(', '), priority);
  }

  function promote(element: HTMLElement, next: Iterable<Channel>): void {
    const previousSize = channels.size;
    for (const channel of next) channels.add(channel);
    if (!channels.size) return;
    if (!active) {
      const inline = element.style.getPropertyValue(property);
      const snapshot = active = {element, inline, priority: element.style.getPropertyPriority(property), stylesheet: ''};
      if (pseudoElement == null && !inline) {
        // Batch the authored stylesheet reads outside the pointer event.
        queueStylesheetRead({
          lift() {
            if (active !== snapshot || !element.isConnected) return false;
            element.style.removeProperty(property);
            return true;
          },
          read() {
            snapshot.stylesheet = element.ownerDocument.defaultView?.getComputedStyle(element).getPropertyValue(property) ?? '';
          },
          write,
        });
      }
    }
    if (channels.size !== previousSize) write();
    refresh();
  }

  return {promote, refresh, release};
}
