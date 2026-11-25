// Copyright (c) Meta Platforms, Inc. and affiliates.

import {armClickGuard} from '../../utils/clickGuard';
import {subscribeInput} from '../../utils/inputStream';
import {markTouchEndCancelled} from '../../utils/touchEndMark';
import type {ArenaBeganInput, ClickDisposition, GestureArena} from './GestureArena';
import type {GestureRecognizer} from './GestureRecognizer';
import {internals} from './recognizerInternals';
import type {TouchBeganInput, TouchInput, TouchSample} from './types';

export interface ContactPlace {
  readonly x: number;
  readonly y: number;
  readonly target: EventTarget | null;
}

interface Finger {
  readonly id: number;
  readonly place: ContactPlace;
  stopWatching: () => void;
  pointer?: number;
  lift?: TouchInput;
  isPointerFed: boolean;
  judgedUncancelable: boolean;
  refused: boolean;
  lastTime: number;
}

interface TouchInputOptions {
  arena: GestureArena;
  document: Document;
  time: (event: {timeStamp: number}) => number;
  onTouchEvent: (event: TouchEvent) => void;
  onTouchRecent: (target: EventTarget | null, time: number) => void;
  onStart: (time: number) => void;
  prepareContact: (place: ContactPlace, time: number, eventTime: number) => ArenaBeganInput | TouchBeganInput | null;
  onBegin: (input: ArenaBeganInput) => void;
  onForget: (id: number, lift?: TouchInput) => void;
  onFinish: (input: TouchInput, disposition: ClickDisposition | undefined) => boolean;
  onBrowserTake: (id: number) => void;
  onActiveChange: () => void;
}

interface WatchedTarget {
  count: number;
  blocking: number;
}

export function placeOf(event: Event, touch: Touch | PointerEvent): ContactPlace {
  const target = touch.target === event.target ? event.composedPath()[0] ?? event.target : touch.target;
  return {target, x: touch.clientX, y: touch.clientY};
}

export function isSamePlace(a: ContactPlace, b: ContactPlace): boolean {
  return a.target === b.target && Math.abs(a.x - b.x) <= 1 && Math.abs(a.y - b.y) <= 1;
}

export function isTouchStylus(touch: Touch): boolean {
  return (touch as Touch & {touchType?: string}).touchType === 'stylus';
}

export function claimsWhileMoving(recognizer: GestureRecognizer): boolean {
  return recognizer.isEnabled && recognizer.claimsTouches &&
    internals(recognizer).acceptsTouchInput && internals(recognizer).family !== 'tap';
}

export function keepsTouchMove(arena: GestureArena, id: number, touchCount: number): boolean {
  return arena.isClaimed(id) || arena.consumerOf(id)?.keepsTouch?.(id) === true ||
    (touchCount === 1 && arena.participantsOf(id).some(recognizer => internals(recognizer).keepsTouch(id)));
}

/** Touch Events own the lifetime. A paired pointer supplies move samples and the lift stamp. */
export class GestureTouchInput {
  private readonly fingers = new Map<number, Finger>();
  private readonly pointers = new Map<number, Finger>();
  private readonly pendingPointers = new Map<number, ContactPlace>();
  private readonly seen = new WeakSet<Event>();
  private readonly watchedTargets = new Map<EventTarget, WatchedTarget>();
  private unsubscribers: (() => void)[] = [];
  private stopEndListener: (() => void) | undefined;
  private cancelsEnd = false;

  constructor(private readonly options: TouchInputOptions) {}

  get isActive(): boolean {
    return this.fingers.size > 0;
  }

  listen(): void {
    const view = this.options.document.defaultView;
    if (!view || this.unsubscribers.length > 0) return;
    this.unsubscribers = [
      subscribeInput(view, 'touchstart', this.start),
      subscribeInput(view, 'touchmove', this.move),
      subscribeInput(view, 'touchcancel', this.cancel),
    ];
    this.stopEndListener = subscribeInput(view, 'touchend', this.end);
  }

  stop(): void {
    for (const unsubscribe of this.unsubscribers.splice(0)) unsubscribe();
    this.stopEndListener?.();
    this.stopEndListener = undefined;
    this.cancelsEnd = false;
    this.pendingPointers.clear();
  }

  private syncEndListener(): void {
    const view = this.options.document.defaultView;
    const cancels = this.isActive;
    if (!view || !this.stopEndListener || cancels === this.cancelsEnd) return;
    this.stopEndListener();
    this.cancelsEnd = cancels;
    this.stopEndListener = subscribeInput(view, 'touchend', this.end, {cancels});
  }

  /** Is this native finger owned by one of the arena's recognizers now? */
  isClaimed(identifier: number): boolean {
    const finger = this.fingers.get(identifier);
    return finger != null && !finger.refused && this.options.arena.isClaimed(finger.id);
  }

  pointerIdOf(id: number): number | null {
    for (const [pointer, finger] of this.pointers) {
      if (finger.id === id) return pointer;
    }
    return null;
  }

  pointerDown(event: PointerEvent): void {
    const place = placeOf(event, event);
    for (const finger of this.fingers.values()) {
      if (!finger.refused && finger.pointer == null && !finger.lift && isSamePlace(finger.place, place)) {
        this.pair(event.pointerId, finger);
        return;
      }
    }
    this.pendingPointers.set(event.pointerId, place);
  }

  pointerMove(event: PointerEvent, history?: ReadonlyArray<TouchSample>): void {
    const finger = this.pointers.get(event.pointerId);
    if (finger) this.feed(finger, {id: finger.id, x: event.clientX, y: event.clientY, time: this.options.time(event), history});
  }

  pointerUp(event: PointerEvent): void {
    this.pendingPointers.delete(event.pointerId);
    const finger = this.pointers.get(event.pointerId);
    if (!finger) return;
    this.pointers.delete(event.pointerId);
    finger.pointer = undefined;
    finger.lift = {id: finger.id, x: event.clientX, y: event.clientY, time: this.options.time(event)};
  }

  pointerCancel(event: PointerEvent): void {
    this.pendingPointers.delete(event.pointerId);
    const finger = this.pointers.get(event.pointerId) ?? this.fingerForCancelledPointer(event);
    if (!finger) return;
    this.pointers.delete(event.pointerId);
    finger.pointer = undefined;
    finger.isPointerFed = false;
    this.browserTook(finger.id, this.options.time(event));
  }

  private fingerForCancelledPointer(event: PointerEvent): Finger | undefined {
    const {target, x, y} = placeOf(event, event);
    let nearest: Finger | undefined;
    let distance = Number.POSITIVE_INFINITY;
    for (const finger of this.fingers.values()) {
      if (finger.pointer != null || finger.lift || finger.refused || finger.place.target !== target) continue;
      const touch = this.options.arena.getTouch(finger.id);
      if (!touch) continue;
      const movement = Math.hypot(touch.x - x, touch.y - y);
      if (movement < distance) {
        nearest = finger;
        distance = movement;
      }
    }
    if (nearest) return nearest;
    const numbered = this.fingers.get(event.pointerId);
    return numbered && numbered.pointer == null && !numbered.lift && !numbered.refused ? numbered : undefined;
  }

  /** A blur cancels recognition now. The native lift must still suppress its click. */
  refuseActive(): number[] {
    const ids: number[] = [];
    for (const finger of this.fingers.values()) {
      if (!finger.refused) ids.push(finger.id);
      finger.refused = true;
      if (finger.pointer != null) this.pointers.delete(finger.pointer);
      finger.pointer = undefined;
    }
    this.pendingPointers.clear();
    return ids;
  }

  private pair(pointer: number, finger: Finger): void {
    this.pendingPointers.delete(pointer);
    this.pointers.set(pointer, finger);
    finger.pointer = pointer;
    finger.isPointerFed = true;
  }

  private feed(finger: Finger, input: TouchInput): void {
    if (finger.refused || input.time < finger.lastTime) return;
    finger.lastTime = input.time;
    this.options.arena.moved([input]);
  }

  private browserTook(id: number, time: number): void {
    this.options.onBrowserTake(id);
    this.options.arena.browserTookOver([id], time);
  }

  private forget(identifier: number, lift?: TouchInput): Finger | undefined {
    const finger = this.fingers.get(identifier);
    if (!finger) return undefined;
    this.fingers.delete(identifier);
    if (finger.pointer != null) this.pointers.delete(finger.pointer);
    finger.stopWatching();
    this.options.onForget(finger.id, lift);
    return finger;
  }

  private dropMissing(event: TouchEvent, time: number): void {
    const known = new Set([...Array.from(event.touches), ...Array.from(event.changedTouches)].map(touch => touch.identifier));
    const gone: number[] = [];
    for (const [identifier, finger] of this.fingers) {
      if (!known.has(identifier)) {
        this.forget(identifier);
        if (!finger.refused) gone.push(finger.id);
      }
    }
    if (gone.length) this.options.arena.cancelled(gone, time);
    this.syncEndListener();
  }

  private readonly start = (event: TouchEvent): void => {
    const {arena, time, prepareContact, onStart, onBegin, onActiveChange} = this.options;
    const stamp = time(event);
    this.options.onTouchEvent(event);
    onStart(stamp);
    this.dropMissing(event, stamp);
    const inputs: ArenaBeganInput[] = [];
    const untracked: TouchBeganInput[] = [];
    const stale: number[] = [];
    for (const touch of Array.from(event.changedTouches)) {
      if (isTouchStylus(touch)) continue;
      const previous = this.forget(touch.identifier);
      if (previous && !previous.refused) stale.push(previous.id);
      const place = placeOf(event, touch);
      const input = prepareContact(place, stamp, event.timeStamp);
      if (!input) continue;
      if (!('recognizers' in input)) {
        untracked.push(input);
        continue;
      }
      const finger: Finger = {
        id: input.id,
        place,
        isPointerFed: false,
        judgedUncancelable: false,
        refused: false,
        lastTime: input.time,
        stopWatching: this.watchTarget(place.target ?? this.options.document, input),
      };
      this.fingers.set(touch.identifier, finger);
      for (const [pointer, pending] of this.pendingPointers) {
        if (isSamePlace(pending, place)) {
          this.pair(pointer, finger);
          break;
        }
      }
      inputs.push(input);
    }
    if (stale.length) arena.cancelled(stale, stamp);
    arena.began(inputs);
    for (const input of inputs) onBegin(input);
    for (const input of untracked) arena.untrackedBegan(input);
    if (Array.from(event.changedTouches).some(touch => !isTouchStylus(touch))) {
      this.options.onTouchRecent(event.composedPath()[0] ?? event.target, stamp);
    }
    this.syncEndListener();
    onActiveChange();
  };

  private readonly move = (event: TouchEvent): void => {
    if (this.seen.has(event)) return;
    this.seen.add(event);
    const {arena, time, onActiveChange} = this.options;
    const stamp = time(event);
    this.options.onTouchEvent(event);
    this.dropMissing(event, stamp);
    const inputs: TouchInput[] = [];
    for (const touch of Array.from(event.changedTouches)) {
      const finger = this.fingers.get(touch.identifier);
      if (!finger || finger.refused) continue;
      const {id} = finger;
      if (!event.cancelable && !finger.judgedUncancelable && !arena.isClaimed(id)) {
        const tracked = arena.getTouch(id);
        if (tracked && !tracked.takenByBrowser && tracked.scroll?.allowsNativePan !== false) {
          finger.judgedUncancelable = true;
          const dx = touch.clientX - tracked.startX;
          const dy = touch.clientY - tracked.startY;
          if (!tracked.scroll || (Math.abs(dx) >= Math.abs(dy)
            ? tracked.scroll.canScroll(dx, 0)
            : tracked.scroll.canScroll(0, dy))) this.browserTook(id, stamp);
        }
      }
      if (!finger.isPointerFed && stamp >= finger.lastTime) {
        finger.lastTime = stamp;
        inputs.push({id, x: touch.clientX, y: touch.clientY, time: stamp});
      }
    }
    arena.moved(inputs);
    onActiveChange();
  };

  private readonly blockingMove = (event: TouchEvent): void => {
    this.move(event);
    if (!event.cancelable || event.defaultPrevented) return;
    const {arena} = this.options;
    for (const touch of Array.from(event.changedTouches)) {
      const finger = this.fingers.get(touch.identifier);
      if (!finger || finger.refused) continue;
      if (keepsTouchMove(arena, finger.id, event.touches.length)) {
        event.preventDefault();
        return;
      }
    }
  };

  private readonly end = (event: TouchEvent): void => {
    if (this.seen.has(event)) return;
    this.seen.add(event);
    const {arena, document, time, onFinish, onActiveChange} = this.options;
    const stamp = time(event);
    this.options.onTouchEvent(event);
    this.dropMissing(event, stamp);
    const inputs: TouchInput[] = [];
    let shouldSuppress = false;
    for (const touch of Array.from(event.changedTouches)) {
      const finger = this.fingers.get(touch.identifier);
      if (!finger) continue;
      const lift = finger.lift ?? {id: finger.id, x: touch.clientX, y: touch.clientY, time: stamp};
      this.forget(touch.identifier, finger.refused ? undefined : lift);
      if (finger.refused) shouldSuppress = true;
      else inputs.push(lift);
    }
    inputs.sort((a, b) => a.time - b.time);
    if (Array.from(event.changedTouches).some(touch => !isTouchStylus(touch))) {
      this.options.onTouchRecent(event.composedPath()[0] ?? event.target, inputs.at(-1)?.time ?? stamp);
    }
    const dispositions = arena.ended(inputs);
    for (const input of inputs) {
      const disposition = dispositions.get(input.id);
      const replayed = onFinish(input, disposition);
      if (replayed || disposition === 'suppress' || disposition === 'defer') shouldSuppress = true;
    }
    if (shouldSuppress) {
      if (event.cancelable) {
        event.preventDefault();
        if (event.defaultPrevented) markTouchEndCancelled();
      }
      armClickGuard(document, {takesLateMouse: true});
    }
    this.syncEndListener();
    onActiveChange();
  };

  private readonly cancel = (event: TouchEvent): void => {
    if (this.seen.has(event)) return;
    this.seen.add(event);
    this.options.onTouchEvent(event);
    const changed = Array.from(event.changedTouches);
    const identifiers = changed.length ? changed.map(touch => touch.identifier) : [...this.fingers.keys()];
    const ids: number[] = [];
    for (const identifier of identifiers) {
      const finger = this.forget(identifier);
      if (finger && !finger.refused) ids.push(finger.id);
    }
    if (ids.length) this.options.arena.cancelled(ids, this.options.time(event));
    this.syncEndListener();
    this.options.onActiveChange();
  };

  private readonly onTargetMove: EventListener = event => this.move(event as TouchEvent);
  private readonly onTargetBlockingMove: EventListener = event => this.blockingMove(event as TouchEvent);
  private readonly onTargetEnd: EventListener = event => this.end(event as TouchEvent);
  private readonly onTargetCancel: EventListener = event => this.cancel(event as TouchEvent);

  private swapTargetMove(target: EventTarget, wasBlocking: boolean, isBlocking: boolean): void {
    target.removeEventListener('touchmove', wasBlocking ? this.onTargetBlockingMove : this.onTargetMove);
    target.addEventListener('touchmove', isBlocking ? this.onTargetBlockingMove : this.onTargetMove, {passive: !isBlocking});
  }

  /** Keep reading this finger when its hit node is moved or detached during a drag. */
  private watchTarget(target: EventTarget, input: ArenaBeganInput): () => void {
    const canBlock = input.recognizers.some(claimsWhileMoving) || input.consumer?.keepsTouch != null;
    let state = this.watchedTargets.get(target);
    if (!state) {
      state = {count: 1, blocking: canBlock ? 1 : 0};
      this.watchedTargets.set(target, state);
      target.addEventListener('touchmove', canBlock ? this.onTargetBlockingMove : this.onTargetMove, {passive: !canBlock});
      target.addEventListener('touchend', this.onTargetEnd, {passive: false});
      target.addEventListener('touchcancel', this.onTargetCancel, {passive: true});
    } else {
      state.count++;
      if (canBlock && state.blocking++ === 0) this.swapTargetMove(target, false, true);
    }
    const watched = state;
    return () => {
      const wasBlocking = watched.blocking > 0;
      watched.count--;
      if (canBlock) watched.blocking--;
      if (watched.count === 0) {
        this.watchedTargets.delete(target);
        target.removeEventListener('touchmove', wasBlocking ? this.onTargetBlockingMove : this.onTargetMove);
        target.removeEventListener('touchend', this.onTargetEnd);
        target.removeEventListener('touchcancel', this.onTargetCancel);
      } else if (wasBlocking && watched.blocking === 0) {
        this.swapTargetMove(target, true, false);
      }
    };
  }
}
