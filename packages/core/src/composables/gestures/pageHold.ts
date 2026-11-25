// Copyright (c) Meta Platforms, Inc. and affiliates.

import {subscribeInput} from '../../utils/inputStream';
import {sharedWeakMap} from '../../utils/sharedRealm';
import {isCoarsePointer, watchCoarsePointer} from '../mediaQuery';
import {gestureHosts} from './hostRegistry';

export type PageScrollDecision = (origin: EventTarget | null, dx: number, dy: number) => boolean;

interface Finger {
  identifier: number | null;
  x: number;
  y: number;
  verdict: boolean | null;
}

interface PageHold {
  decisions: Set<{decide: PageScrollDecision}>;
  start: () => void;
  stop: () => void;
}

const PAGE_HOLD_SLOP = 5;
// 与官方 `gestures/page-hold/holds-by-document` v1 逐字符一致的注册键：
// 每份 Core 拷贝经同一 per-document 入口压住页面。
const holds = sharedWeakMap<Document, PageHold>('gestures/page-hold/holds-by-document', 1);

function createPageHold(doc: Document): PageHold {
  const decisions = new Set<{decide: PageScrollDecision}>();
  const view = doc.defaultView;
  let finger: Finger | null = null;
  let stopTouch: (() => void) | undefined;
  let stopPointer: (() => void) | undefined;
  let stopMedia: (() => void) | undefined;

  function onTouchStart(event: TouchEvent): void {
    const contacts = Array.from(event.touches);
    const activeId = finger?.identifier;
    if (activeId != null && contacts.some(touch => touch.identifier === activeId) &&
        !Array.from(event.changedTouches).some(touch => touch.identifier === activeId)) {
      // Permit the pinch without losing the first finger's verdict.
      return;
    }
    const touch = contacts[0];
    finger = contacts.length === 1 && touch
      ? {identifier: touch.identifier, x: touch.clientX, y: touch.clientY, verdict: null}
      : null;
  }

  function onTouchMove(event: TouchEvent): void {
    const touch = event.touches[0];
    if (!finger || event.touches.length !== 1 || !touch) return;
    finger.identifier ??= touch.identifier;
    const host = gestureHosts.get(doc);
    if (finger.identifier !== touch.identifier ||
      host?.isTouchClaimed(touch.identifier) || host?.isTouchClaimedFrom(finger.x, finger.y)) return;
    if (finger.verdict === null) {
      const dx = touch.clientX - finger.x;
      const dy = touch.clientY - finger.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < PAGE_HOLD_SLOP) return;
      const target = event.composedPath()[0] ?? event.target;
      finger.verdict = [...decisions].some(({decide}) => decide(target, dx, dy));
    }
    if (finger.verdict && event.cancelable) event.preventDefault();
  }

  function listen(coarse: boolean): void {
    if (!view) return;
    if (!coarse) {
      stopTouch?.();
      stopTouch = undefined;
      finger = null;
    } else if (!stopTouch) {
      const start = subscribeInput(view, 'touchstart', onTouchStart);
      const move = subscribeInput(view, 'touchmove', onTouchMove, {cancels: true});
      stopTouch = () => {
        start();
        move();
      };
    }
  }

  function followPrimaryPointer(): void {
    stopMedia ??= watchCoarsePointer(view, listen);
    listen(isCoarsePointer(view));
  }

  return {
    decisions,
    start() {
      if (!view) return;
      stopPointer = subscribeInput(view, 'pointerdown', event => {
        if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return;
        stopPointer?.();
        stopPointer = undefined;
        followPrimaryPointer();
        if (stopTouch) finger = {identifier: null, x: event.clientX, y: event.clientY, verdict: null};
      });
      if (isCoarsePointer(view)) followPrimaryPointer();
    },
    stop() {
      stopPointer?.();
      stopPointer = undefined;
      stopMedia?.();
      stopMedia = undefined;
      listen(false);
    },
  };
}

/** Hold one-finger pans rejected by the overlay's scroll chain while locked. */
export function holdPageScroll(doc: Document, decide: PageScrollDecision): () => void {
  let hold = holds.get(doc);
  if (!hold) {
    hold = createPageHold(doc);
    holds.set(doc, hold);
  }
  const entry = {decide};
  hold.decisions.add(entry);
  if (hold.decisions.size === 1) hold.start();
  const owned = hold;
  return () => {
    if (owned.decisions.delete(entry) && owned.decisions.size === 0) owned.stop();
  };
}
