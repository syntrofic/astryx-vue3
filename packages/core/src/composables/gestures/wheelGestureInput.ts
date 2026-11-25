// Copyright (c) Meta Platforms, Inc. and affiliates.

import {subscribeInput} from '../../utils/inputStream';
import type {GestureArena, GestureClock} from './GestureArena';
import type {GestureRecognizer} from './GestureRecognizer';
import {WHEEL_FOLLOW_END_MS, WHEEL_FOLLOW_END_V_MS, WHEEL_PINCH_SPAN, wheelEndMs} from './constants';
import {isElementNode, isNode, parentAcrossShadow} from './domUtils';
import {canElementScroll, createNativeScrollProbe, parseTouchAction} from './nativeScroll';
import {internals} from './recognizerInternals';
import type {ScrollType} from './types';
import {scrollTypeOf, wheelPixels} from './wheelInput';
import {type WheelSegment, WheelSegmenter} from './wheelSegmenter';

interface WheelInputOptions {
  readonly arena: GestureArena;
  readonly clock: GestureClock;
  readonly document: Document;
  readonly time: (event: WheelEvent) => number;
  readonly nextContactId: () => number;
  readonly recognizersFor: (element: Element) => ReadonlyArray<GestureRecognizer>;
  readonly touchActionFor: (element: Element) => string | null;
  readonly hasFingers: () => boolean;
}

export function canTakeWheel(recognizer: GestureRecognizer): boolean {
  const {family} = internals(recognizer);
  return recognizer.isEnabled && recognizer.claimsTouches && recognizer.allowedScrollTypes.size > 0 &&
    (family === 'pan' || family === 'pinch');
}

interface WheelGesture {
  readonly kind: 'pan' | 'pinch';
  /** A mouse wheel's notches, or a trackpad's continuous scroll. */
  readonly scrollType: ScrollType;
  readonly ids: readonly [] | readonly [number] | readonly [number, number];
  /** A pan's contact, or a pinch's center. */
  x: number;
  y: number;
  /** A pinch's span between its two contacts. */
  span: number;
  /** The latest wheel's time. */
  last: number;
  /**
   * How long after its last wheel it ends, ms. A trackpad pan stream waits
   * out its axis's pause bound, whoever keeps it. A pinch or a mouse wheel's
   * notches wait 100 ms.
   */
  readonly endMs: number;
  timer: unknown;
  /** The recognizers that took it; none where the page keeps it. */
  readonly takers: ReadonlyArray<GestureRecognizer>;
  /** A trackpad scroll a pan follows, until its fingers lift. */
  follow?: WheelFollow;
}

/** A trackpad scroll a pan follows: where its fingers lift, and what waits until then. */
interface WheelFollow {
  /** The fingers lifted: the momentum after them never moves the pan. */
  lifted: boolean;
  /**
   * Shrinking deltas held until the splitter decides. They are the fingers'
   * when larger ones follow, and the start of momentum when it reads the
   * lift.
   */
  heldX: number;
  heldY: number;
  /** The time of the fingers' last move the pan took. */
  lastMove: number;
  /** The fingers' travel as of that move: the contact without any held delta. */
  trueX: number;
  trueY: number;
  /** Where the pan was shown at that move, which the undecided stretch moves on from. */
  baseX: number;
  baseY: number;
  /** The fingers' speed at that move, content px per ms. */
  speedX: number;
  speedY: number;
  /**
   * The reading behind that speed: the fingers' travel where it began, and
   * its interval in ms.
   */
  readFromX: number;
  readFromY: number;
  readSpan: number;
  /** The fingers' speed before that reading, content px per ms. */
  priorSpeedX: number;
  priorSpeedY: number;
}

/**
 * A provisional lead `debt` after a move of `moved`. The debt is what a
 * followed pan shows past the fingers' travel, or short of it. Half the move
 * is absorbed, so the pan keeps moving the way the fingers do.
 */
function absorbedDebt(debt: number, moved: number): number {
  return Math.sign(debt) * Math.max(0, Math.abs(debt) - Math.abs(moved) / 2);
}

/**
 * A stall held a bunched wheel's frames back, and the move just before it took
 * their time. So the wheel joins that move's reading. It can restore what the
 * late move lowered, but never passes the speed before it.
 */
function joinReading(f: WheelFollow, trueX: number, trueY: number): void {
  if (f.readSpan <= 0) {
    return;
  }
  f.speedX = joinedSpeed(
    f.speedX,
    (trueX - f.readFromX) / f.readSpan,
    f.priorSpeedX,
  );
  f.speedY = joinedSpeed(
    f.speedY,
    (trueY - f.readFromY) / f.readSpan,
    f.priorSpeedY,
  );
}

/**
 * A joined reading, held to the speed before the late move. It only ever
 * raises the current speed, in the current direction.
 */
function joinedSpeed(current: number, reading: number, prior: number): number {
  const held =
    Math.sign(reading) * Math.min(Math.abs(reading), Math.abs(prior));
  return held * current >= 0 && Math.abs(held) > Math.abs(current)
    ? held
    : current;
}

/**
 * `target` where it is ahead of `shown` in the direction of `speed`, else
 * `shown`: a reconcile that never steps back.
 */
function ahead(shown: number, target: number, speed: number): number {
  return speed === 0 || (target - shown) * Math.sign(speed) > 0
    ? target
    : shown;
}

/** Read without the pan class, which a page with no pan never ships. */
function isScrollEdgePan(recognizer: GestureRecognizer): boolean {
  return (recognizer as {scrollEdge?: boolean}).scrollEdge === true;
}

/**
 * Whether a pan takes a contact moving by (cx, cy), by its own direction
 * rule, `axisRatio` included. A move its rule leaves undecided stays the
 * page's.
 */
function panTakesMove(
  recognizer: GestureRecognizer,
  cx: number,
  cy: number,
): boolean {
  return (
    (internals(recognizer).classify?.({x: cx, y: cy}) ?? 'begin') === 'begin'
  );
}

/** The host's shared wheel and trackpad stream, from hit testing through inertial release. */
export class GestureWheelInput {
  private readonly wheelsSeen = new WeakSet<WheelEvent>();
  private readonly segmenter = new WheelSegmenter();
  private wheelSegment: WheelSegment | null = null;
  private wheel: WheelGesture | null = null;
  private stopWheelLatch: (() => void) | null = null;

  constructor(private readonly options: WheelInputOptions) {}

  /** Physical input starts a different gesture. */
  end(time?: number): void {
    this.segmenter.end();
    this.endWheel(time);
  }

  /** An enabled or attached recognizer changed while it could own this stream. */
  takerChanged(recognizer: GestureRecognizer): void {
    const wheel = this.wheel;
    if (wheel && wheel.takers.includes(recognizer) && !this.wheelHasTaker(wheel)) {
      this.endWheel(wheel.last);
    }
  }

  /** The shared capture listener follows a taken wheel across element boundaries. */
  private latchWheel(): void {
    const view = this.options.document.defaultView;
    if (view && this.stopWheelLatch == null) {
      this.stopWheelLatch = subscribeInput(view, 'wheel', this.onWheel, {cancels: true});
    }
  }

  /**
   * Wheel and trackpad input. A wheel gesture drives the recognizers that
   * allow its scroll type, as a contact that moves with the content. A pan
   * takes it along its own axis, once no scroller between the pointer and
   * the pan's element can scroll that way. The gesture's first wheel decides
   * this. A pinch takes a ctrl-wheel, as a trackpad pinches, as two contacts
   * whose span follows exp(-deltaY / 100). A wheel the page keeps is never
   * prevented, and a wheel a recognizer takes always is. A gesture ends its
   * end window after its last wheel (wheelEndMs), at that wheel's time, so
   * its release keeps its velocity. A gesture a recognizer took is latched
   * to it, as a browser latches a scroller. While the gesture lasts, the
   * shared input stream hands this every wheel first, wherever it lands. So
   * a pan whose element moves from under a still pointer keeps the gesture.
   * The page listener exists only during a gesture.
   */
  readonly onWheel = (event: Event): void => {
    const wheel = event as WheelEvent;
    if (this.wheelsSeen.has(wheel)) {
      return;
    }
    this.wheelsSeen.add(wheel);
    const time = this.options.time(wheel);
    const kind = wheel.ctrlKey ? 'pinch' : 'pan';
    let gesture = this.wheel;
    if (
      gesture != null &&
      (gesture.kind !== kind || time - gesture.last >= gesture.endMs)
    ) {
      this.endWheel(time);
      gesture = null;
    }
    if (
      gesture != null &&
      gesture.ids.length > 0 &&
      gesture.follow?.lifted !== true &&
      !this.wheelHasTaker(gesture)
    ) {
      // Every recognizer that took it has left (detached, disabled or
      // cancelled), so the rest of the gesture is the page's. A followed
      // pan's own lift does not count. Its momentum stays latched and
      // prevented until the splitter's next gesture or the end timer, and
      // moves nothing. The release is stamped at its last wheel.
      this.endWheel(gesture.last);
      const left = wheelPixels(wheel, this.options.document.defaultView);
      gesture = {
        kind,
        scrollType: scrollTypeOf(wheel),
        ids: [],
        x: wheel.clientX,
        y: wheel.clientY,
        span: WHEEL_PINCH_SPAN,
        last: time,
        endMs: wheelEndMs(
          kind,
          scrollTypeOf(wheel),
          Math.abs(left.dx) > Math.abs(left.dy),
        ),
        timer: null,
        takers: [],
      };
      this.wheel = gesture;
    }
    let {dx, dy} = wheelPixels(wheel, this.options.document.defaultView);
    const horizontal = Math.abs(dx) > Math.abs(dy);
    // The splitter reads a pan's stream only. A ctrl-wheel pinch has no
    // fingers' phase or momentum to tell apart, and ends 100 ms after its
    // last wheel.
    let seg: WheelSegment | null = null;
    if (kind === 'pan') {
      // Only a trackpad's wheel can join its glide late; a mouse wheel's
      // notches keep the splitter's other rules.
      seg = this.segmenter.push(
        time,
        horizontal ? dx : dy,
        horizontal ? WHEEL_FOLLOW_END_MS : WHEEL_FOLLOW_END_V_MS,
        scrollTypeOf(wheel) === 'continuous',
      );
    } else {
      this.segmenter.end();
    }
    this.wheelSegment = seg;
    if (seg?.boundary != null) {
      if (gesture != null) {
        this.endWheel(time);
        gesture = null;
      }
    }
    // A late wheel the glide took was the fingers' first when this one grows.
    if (seg != null && seg.carried !== 0) {
      if (horizontal) {
        dx += seg.carried;
      } else {
        dy += seg.carried;
      }
    }
    if (gesture == null) {
      gesture = this.beginWheel(wheel, kind, dx, dy, time);
      this.wheel = gesture;
      if (gesture.ids.length > 0) {
        this.latchWheel();
      }
    }
    gesture.last = time;
    if (gesture.timer != null) {
      this.options.clock.clearTimeout(gesture.timer);
    }
    // A trackpad scroll waits out a slow drag's pauses, whoever
    // keeps it; a pinch or a mouse wheel's notches 100 ms.
    gesture.timer = this.options.clock.setTimeout(() => {
      this.segmenter.end();
      this.endWheel();
    }, gesture.endMs);
    if (gesture.ids.length === 0) {
      return;
    }
    wheel.preventDefault();
    if (gesture.kind === 'pan' && gesture.follow) {
      const f = gesture.follow;
      if (f.lifted) {
        return;
      }
      if (this.wheelSegment?.liftNow === true) {
        // Momentum began: the fingers lifted before the held deltas. The pan
        // keeps the travel it showed through the undecided stretch. It lets
        // go here, still moving at the fingers' speed, so its release carries
        // on from it. The rest of the momentum never moves the pan.
        this.followProvisionally(gesture, f, time);
        f.lifted = true;
        this.options.arena.ended([
          {id: gesture.ids[0], x: gesture.x, y: gesture.y, time},
        ]);
        return;
      }
      if (this.wheelSegment?.decaying === true) {
        // Undecided: the real deltas wait for the splitter while the
        // fingers' last speed carries the pan on. A held wheel with its own
        // frame ends the reading a stall's bunch joins.
        f.heldX += dx;
        f.heldY += dy;
        if (this.wheelSegment.bunched) {
          // A raised speed moves on from where the pan is shown, so the
          // position never jumps inside the bunch.
          const since = time - f.lastMove;
          const speedX = f.speedX;
          const speedY = f.speedY;
          joinReading(f, f.trueX - f.heldX, f.trueY - f.heldY);
          f.baseX += (speedX - f.speedX) * since;
          f.baseY += (speedY - f.speedY) * since;
        } else {
          f.readSpan = 0;
        }
        this.followProvisionally(gesture, f, time);
        return;
      }
      // The fingers' own delta; the held ones were theirs too. Their moves
      // absorb what the pan shows ahead of their travel, or behind it, half a
      // move at a time. So the pan never steps back, and ends on their travel.
      const beforeX = f.trueX - f.heldX;
      const beforeY = f.trueY - f.heldY;
      const debtX = absorbedDebt(gesture.x - beforeX, dx);
      const debtY = absorbedDebt(gesture.y - beforeY, dy);
      const trueX = beforeX - dx;
      const trueY = beforeY - dy;
      // A wheel the splitter reads as one stall's merge has no speed of its
      // own. It joins the reading of the move before its bunch, whose
      // interval holds its time.
      const elapsed = time - f.lastMove;
      if (this.wheelSegment?.bunched === true) {
        joinReading(f, trueX, trueY);
      } else if (elapsed > 0) {
        f.priorSpeedX = f.speedX;
        f.priorSpeedY = f.speedY;
        f.readFromX = f.trueX;
        f.readFromY = f.trueY;
        f.readSpan = elapsed;
        f.speedX = (trueX - f.trueX) / elapsed;
        f.speedY = (trueY - f.trueY) / elapsed;
      }
      f.trueX = trueX;
      f.trueY = trueY;
      f.heldX = 0;
      f.heldY = 0;
      f.lastMove = time;
      gesture.x = trueX + debtX;
      gesture.y = trueY + debtY;
      f.baseX = gesture.x;
      f.baseY = gesture.y;
      this.options.arena.moved([
        {id: gesture.ids[0], x: gesture.x, y: gesture.y, time},
      ]);
      return;
    }
    if (gesture.kind === 'pan') {
      gesture.x -= dx;
      gesture.y -= dy;
      this.options.arena.moved([
        {id: gesture.ids[0], x: gesture.x, y: gesture.y, time},
      ]);
    } else {
      gesture.span *= Math.exp(-dy / 100);
      this.options.arena.moved(this.pinchContacts(gesture, time));
    }
  };

  /**
   * Move a followed pan through the splitter's undecided stretch. It moves on
   * from where it was shown at the fingers' last move, at their last speed.
   * It never passes what that speed projects for the time since.
   */
  private followProvisionally(
    gesture: WheelGesture,
    f: WheelFollow,
    time: number,
  ): void {
    const [id] = gesture.ids;
    if (id == null) return;
    const elapsed = Math.max(0, time - f.lastMove);
    const x = f.baseX + f.speedX * elapsed;
    const y = f.baseY + f.speedY * elapsed;
    if (x === gesture.x && y === gesture.y) {
      return;
    }
    gesture.x = x;
    gesture.y = y;
    this.options.arena.moved([{id, x, y, time}]);
  }

  /** Start a wheel gesture: who takes it, decided once, or nobody. */
  private beginWheel(
    wheel: WheelEvent,
    kind: 'pan' | 'pinch',
    dx: number,
    dy: number,
    time: number,
  ): WheelGesture {
    const type = scrollTypeOf(wheel);
    const isHorizontal = Math.abs(dx) > Math.abs(dy);
    const kept: WheelGesture = {
      kind,
      scrollType: type,
      ids: [],
      x: wheel.clientX,
      y: wheel.clientY,
      span: WHEEL_PINCH_SPAN,
      last: time,
      endMs: wheelEndMs(kind, type, isHorizontal),
      timer: null,
      takers: [],
    };
    // A contact already down keeps its gesture; the wheel stays the page's.
    // So does a first wheel another handler already prevented, or one that
    // cannot be cancelled: no recognizer could take it from the page.
    if (
      this.options.arena.touches.length > 0 ||
      this.options.hasFingers() ||
      (dx === 0 && dy === 0) ||
      wheel.defaultPrevented ||
      !wheel.cancelable
    ) {
      return kept;
    }
    // Every scroller under the pointer, the page included, as a finger's
    // probe reads them, without touch-action, which a wheel ignores.
    // What the wheel landed on: at a shadow host's listener the event's
    // target is the host, and a scroller inside its tree must count.
    const target = wheel.composedPath()[0] ?? wheel.target;
    const scroll = createNativeScrollProbe(target, {
      readsTouchAction: false,
    });
    const takers: GestureRecognizer[] = [];
    for (
      let node: Node | null = isNode(target) ? target : null;
      node != null;
      node = parentAcrossShadow(node)
    ) {
      if (!isElementNode(node)) {
        continue;
      }
      for (const recognizer of this.options.recognizersFor(node)) {
        // A pan follows a trackpad, never a mouse wheel's notches, which
        // scroll what is under the pointer.
        if (
          !recognizer.isEnabled ||
          !recognizer.claimsTouches ||
          !recognizer.allowedScrollTypes.has(type) ||
          internals(recognizer).family !== kind ||
          (kind === 'pan' && type !== 'continuous')
        ) {
          continue;
        }
        if (
          kind === 'pan' &&
          (!panTakesMove(recognizer, -dx, -dy) ||
            this.scrollerTakes(
              target,
              node,
              dx,
              dy,
              isHorizontal,
              this.keepsAxis(node, isHorizontal),
            ) ||
            // A scroll-edge pan only past every scroller's edge.
            (isScrollEdgePan(recognizer) && scroll.canScroll(-dx, -dy)))
        ) {
          continue;
        }
        takers.push(recognizer);
      }
    }
    if (takers.length === 0) {
      return kept;
    }
    const base = {
      pointerType: 'mouse' as const,
      target,
      scroll,
      scrollType: type,
      recognizers: takers,
      consumer: null,
    };
    const firstId = this.options.nextContactId();
    const ids = kind === 'pan' ? [firstId] as const : [firstId, this.options.nextContactId()] as const;
    const gesture: WheelGesture = {...kept, ids, takers};
    if (kind === 'pan' && type === 'continuous') {
      gesture.follow = {
        lifted: false,
        heldX: 0,
        heldY: 0,
        lastMove: time,
        trueX: kept.x,
        trueY: kept.y,
        baseX: kept.x,
        baseY: kept.y,
        speedX: 0,
        speedY: 0,
        readFromX: kept.x,
        readFromY: kept.y,
        readSpan: 0,
        priorSpeedX: 0,
        priorSpeedY: 0,
      };
    }
    this.options.arena.began(
      kind === 'pan'
        ? [{...base, id: ids[0], x: wheel.clientX, y: wheel.clientY, time}]
        : this.pinchContacts(gesture, time).map(input => ({
            ...base,
            ...input,
          })),
    );
    // Every recognizer it was offered to may decline it (its own
    // shouldReceiveTouch). Then nobody took the wheel, and it scrolls the
    // page from its first step, as with no gesture system.
    if (ids.every(id => this.options.arena.participantsOf(id).length === 0)) {
      this.options.arena.cancelled(ids, time);
      return kept;
    }
    return gesture;
  }

  /**
   * Whether a scroller between `target` and `boundary` (both included)
   * scrolls this wheel now, along the wheel's major axis. It uses the edge
   * test a finger's probe uses (canElementScroll). With `keepsBoundary`, the
   * boundary's own scroll is its recognizers', as it is for a finger.
   */
  private scrollerTakes(
    target: unknown,
    boundary: Element,
    dx: number,
    dy: number,
    isHorizontal: boolean,
    keepsBoundary: boolean,
  ): boolean {
    for (
      let node: Node | null = isNode(target) ? target : null;
      node != null;
      node = parentAcrossShadow(node)
    ) {
      if (node === boundary && keepsBoundary) {
        break;
      }
      if (
        isElementNode(node) &&
        canElementScroll(node, isHorizontal ? -dx : 0, isHorizontal ? 0 : -dy)
      ) {
        return true;
      }
      if (node === boundary) {
        break;
      }
    }
    return false;
  }

  /**
   * Whether the touch-action the host derives for `element` keeps the
   * wheel's axis from the browser. A finger's pan along that axis is then
   * the element's recognizers', and so is a trackpad's scroll of the element
   * itself.
   */
  private keepsAxis(element: Element, isHorizontal: boolean): boolean {
    const touchAction = this.options.touchActionFor(element);
    if (touchAction == null) return false;
    const allowed = parseTouchAction(touchAction);
    return isHorizontal ? !allowed.x : !allowed.y;
  }

  /** A ctrl-wheel pinch's two contacts, `span` apart around its center. */
  private pinchContacts(
    gesture: WheelGesture,
    time: number,
  ): {id: number; x: number; y: number; time: number}[] {
    if (gesture.ids.length !== 2) return [];
    return [
      {id: gesture.ids[0], x: gesture.x - gesture.span / 2, y: gesture.y, time},
      {id: gesture.ids[1], x: gesture.x + gesture.span / 2, y: gesture.y, time},
    ];
  }

  /** Whether a recognizer that took this wheel gesture still takes part in it. */
  private wheelHasTaker(gesture: WheelGesture): boolean {
    // A cancelled or failed recognizer keeps that state until its contacts
    // end, which a wheel gesture's do only here.
    return gesture.takers.some(recognizer => {
      const {state} = recognizer;
      return (
        recognizer.isEnabled &&
        (state === 'began' ||
          state === 'changed' ||
          (state === 'possible' && recognizer.isInvolved()))
      );
    });
  }

  /**
   * End the trackpad pan a recognizer still drives, when the page loses focus
   * or hides, and return its contacts to cancel. The rest of its stream is
   * the page's until the stream ends, as a touch the browser takes is. A
   * ctrl-wheel pinch keeps its stream, so the page never zooms for it. A
   * gesture the page keeps stays as it is. So does a pan its lift released:
   * its momentum stays latched and prevented until the stream ends.
   */
  dropDrivenWheel(): ReadonlyArray<number> {
    const gesture = this.wheel;
    if (
      gesture == null ||
      gesture.kind !== 'pan' ||
      gesture.ids.length === 0 ||
      gesture.follow?.lifted === true
    ) {
      return [];
    }
    const kept: WheelGesture = {...gesture, ids: [], takers: []};
    delete kept.follow;
    this.wheel = kept;
    this.stopWheelLatch?.();
    this.stopWheelLatch = null;
    return gesture.ids;
  }

  /**
   * End the wheel gesture in progress. On its own timer, it ends its end
   * window after its last wheel. A taker that leaves (a detach, a disable)
   * passes that last wheel's time. An input that ends it sooner (a press,
   * the next gesture's first wheel) passes its own time. Both times are on
   * the wheels' time base (eventTime), never the host's clock, which need
   * not share it.
   */
  private endWheel(endTime?: number): void {
    const gesture = this.wheel;
    this.stopWheelLatch?.();
    this.stopWheelLatch = null;
    if (gesture == null) {
      return;
    }
    this.wheel = null;
    if (gesture.timer != null) {
      this.options.clock.clearTimeout(gesture.timer);
    }
    if (gesture.ids.length === 0 || gesture.follow?.lifted) {
      return;
    }
    // Fingers that stop without a lift end on their travel, where it runs
    // ahead of what the pan shows. What the undecided stretch showed past it
    // stays, as a step back would show.
    if (gesture.follow != null) {
      const f = gesture.follow;
      const x = ahead(gesture.x, f.trueX - f.heldX, f.speedX);
      const y = ahead(gesture.y, f.trueY - f.heldY, f.speedY);
      if (x !== gesture.x || y !== gesture.y) {
        gesture.x = x;
        gesture.y = y;
        this.options.arena.moved([{id: gesture.ids[0], x, y, time: gesture.last}]);
      }
    }
    // A trackpad scroll whose fingers stop releases still, past the
    // velocity's stillness interval. A pinch releases 100 ms after its last
    // wheel, and a lift released the pan already. The release is never later
    // than the input that ends it (a press, the next gesture's first wheel).
    // The arena's clock only moves forward, so a later stamp would move that
    // input's times too.
    const end = gesture.last + gesture.endMs;
    const time =
      endTime == null ? end : Math.max(gesture.last, Math.min(end, endTime));
    this.options.arena.ended(
      gesture.kind === 'pan'
        ? [{id: gesture.ids[0], x: gesture.x, y: gesture.y, time}]
        : this.pinchContacts(gesture, time),
    );
  }
}
