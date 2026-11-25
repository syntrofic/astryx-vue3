// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 `src/gestures/types.ts`（222 行，逐行等价）。

/**
 * @file types.ts
 * @input Nothing
 * @output Exports the data the gesture system passes around: recognizer
 *   states, pointer kinds, touches (UITouch), the per-event context, the
 *   environment a host provides, and the view-level touch consumer contract
 * @position Shared vocabulary of composables/gestures; no runtime code
 */

import type {SelectionLock} from './GestureRecognizer';
import {isElement} from '../nodeType';

/**
 * UIGestureRecognizer.State. A discrete recognizer goes straight from
 * `possible` to `ended` (UIKit's `.recognized` is the same value).
 */
export type GestureState =
  | 'possible'
  | 'began'
  | 'changed'
  | 'ended'
  | 'cancelled'
  | 'failed';

/** What made the contact. A pen on an iPad is `pen`, not `touch`. */
export type PointerKind = 'touch' | 'mouse' | 'pen';

/**
 * Scroll input a recognizer can take, as UIKit's `UIScrollTypeMask`: a
 * trackpad's two-finger scroll or pinch (`continuous`), or a mouse wheel's
 * notches (`discrete`). A pan takes only a trackpad's; a pinch takes a
 * ctrl-wheel of either.
 */
export type ScrollType = 'continuous' | 'discrete';

export interface Point {
  readonly x: number;
  readonly y: number;
}

/** One position of a contact at one instant, in client (viewporthost) CSS px. */
export interface TouchSample {
  readonly x: number;
  readonly y: number;
  /** Milliseconds on the `performance.now()` clock (an event's `timeStamp`). */
  readonly time: number;
}

export type TouchPhase = 'began' | 'moved' | 'ended' | 'cancelled';

/**
 * The scrollers between a touch and the page, as the host sees them.
 */
export interface NativeScrollProbe {
  canScroll(dx: number, dy: number): boolean;
  readonly isInsideScroller: boolean;
  readonly allowsNativePan: boolean;
}

/**
 * One contact: UITouch. The arena owns it and updates it in place.
 */
export interface GestureTouch {
  /** Unique among the contacts the arena tracks at once. */
  readonly id: number;
  readonly pointerType: PointerKind;
  phase: TouchPhase;
  /** Latest position, client CSS px. */
  x: number;
  y: number;
  /** Timestamp of the latest position. */
  time: number;
  readonly startX: number;
  readonly startY: number;
  readonly startTime: number;
  /** Positions since the previous event, oldest first, ending with the current one. */
  samples: TouchSample[];
  /** The node the contact began on. Opaque to the arena. */
  readonly target: unknown;
  /** The native scrollers under the contact, when the host knows them. */
  readonly scroll: NativeScrollProbe | null;
  /** Set for a wheel's or a trackpad's scroll input, which is no contact. */
  readonly scrollType?: ScrollType;
  /** The browser took this contact for its own pan or zoom. */
  takenByBrowser: boolean;
}

/** The input a host hands the arena for one contact in one event. */
export interface TouchInput {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly time: number;
  /** Extra positions since the previous event, oldest first (coalesced). */
  readonly history?: ReadonlyArray<TouchSample>;
}

/** A new contact: where it is, what made it, and what it landed on. */
export interface TouchBeganInput extends TouchInput {
  readonly pointerType: PointerKind;
  readonly target: unknown;
  readonly scroll?: NativeScrollProbe | null;
  /** Set for a wheel's or a trackpad's scroll input. */
  readonly scrollType?: ScrollType;
}

/** What a recognizer is told alongside the touches that changed. */
export interface GestureEventContext {
  /** Timestamp of the event being processed. */
  readonly time: number;
  /** Every contact the arena currently tracks, not only this recognizer's. */
  readonly allTouches: ReadonlyArray<GestureTouch>;
}

/**
 * Facts about the page a recognizer may need and must not read from the DOM
 * itself.
 */
export interface GestureEnvironment {
  viewportSize(): {readonly width: number; readonly height: number};
  isRtl(view: unknown): boolean;
  viewRect?(view: unknown): {
    readonly left: number;
    readonly top: number;
    readonly width: number;
    readonly height: number;
  } | null;
}

export const DEFAULT_ENVIRONMENT: GestureEnvironment = {
  viewportSize() {
    if (typeof window === 'undefined') {
      return {width: 0, height: 0};
    }
    return {width: window.innerWidth, height: window.innerHeight};
  },
  isRtl(view) {
    if (typeof window === 'undefined' || !isElement(view)) {
      return false;
    }
    return (
      (view.ownerDocument.defaultView ?? window).getComputedStyle(view)
        .direction === 'rtl'
    );
  },
  viewRect(view) {
    if (!isElement(view)) {
      return null;
    }
    const {left, top, width, height} = view.getBoundingClientRect();
    return {left, top, width, height};
  },
};

/**
 * A view-level touch consumer: what UIKit delivers `touchesBegan` /
 * `touchesEnded` to when no gesture recognizer takes the touch (a UIControl).
 */
export interface TouchConsumer {
  touchBegan(touch: GestureTouch): void;
  touchMoved(touch: GestureTouch): void;
  touchEnded(touch: GestureTouch): void;
  touchCancelled(touch: GestureTouch): void;
  allowsAncestorRecognizer?(recognizer: unknown): boolean;
  keepsTouch?(touchId: number): boolean;
  readonly selectionLock?: SelectionLock;
  holdsContextMenu?(touchId: number): boolean;
  isEnabled?(): boolean;
}
