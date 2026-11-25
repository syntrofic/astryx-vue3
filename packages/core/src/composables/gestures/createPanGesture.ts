// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 `src/gestures/createPanGesture.ts`
// （180 行，逐行等价；host 改为 Vue 版 useGestureHost）。

/**
 * @file createPanGesture.ts
 * @input An element and a pan listener
 * @output Exports createPanGesture and its types: the public pan factory. Also
 *   createPan and its types: the pan under it, with the options only Core
 *   passes.
 * @position Public face of composables/gestures. It reports a drag as values
 *   and hands out no recognizer. A Core component whose drag needs more than
 *   the public options uses createPan. Importing it does no DOM work.
 */

import {getGestureHost} from './useGestureHost';
import {
  PanGestureRecognizer,
  type PanGestureRecognizerOptions,
} from './PanGestureRecognizer';
import type {PointerKind, Point} from './types';

/** Where a drag is: it began, moved, ended at the release, or was cancelled. */
export type PanState = 'began' | 'changed' | 'ended' | 'cancelled';

/** What drives a drag: a pointer's kind, or a trackpad's scroll. */
export type PanInput = PointerKind | 'scroll';

/** One report of a drag. */
export interface PanEvent {
  state: PanState;
  /** Movement since the drag began, px: the claim's travel is not part of it. */
  translation: Point;
  /** Movement since the touch began, px, the claim's travel included. */
  totalTranslation: Point;
  /**
   * Velocity in px/s. At `ended` it is the release velocity, 0 when the
   * contact rested before lifting; at `cancelled` it is 0.
   */
  velocity: Point;
  /** What drives the drag. */
  input: PanInput;
}

/** Options of `createPan`. */
export interface PanOptions {
  /** Limit the drag to one axis. */
  axis?: 'x' | 'y';
  onPan: (event: PanEvent) => void;
  /** The recognizer's own options. */
  recognizer?: Omit<PanGestureRecognizerOptions, 'direction'>;
}

/** What `createPan` returns. */
export interface Pan {
  /** Remove every listener the pan added; a drag in progress is cancelled. */
  destroy(): void;
}

const ZERO = {x: 0, y: 0};

/** Report drags on `element` as values, with the recognizer's options. */
export function createPan(element: Element, options: PanOptions): Pan {
  const {axis, onPan} = options;
  const recognizer = new PanGestureRecognizer({
    name: 'pan',
    ...options.recognizer,
    direction: axis === 'x' ? 'horizontal' : axis === 'y' ? 'vertical' : 'any',
  });
  const along = (point: Point): Point =>
    axis === 'x'
      ? {x: point.x, y: 0}
      : axis === 'y'
        ? {x: 0, y: point.y}
        : {x: point.x, y: point.y};
  let input: PanInput = 'touch';
  recognizer.addListener(() => {
    const state = recognizer.state;
    if (
      state !== 'began' &&
      state !== 'changed' &&
      state !== 'ended' &&
      state !== 'cancelled'
    ) {
      return;
    }
    if (state === 'began') {
      const touch = recognizer.trackedTouches[0];
      input =
        touch == null
          ? 'touch'
          : touch.scrollType != null
            ? 'scroll'
            : touch.pointerType;
    }
    onPan({
      state,
      translation: along(recognizer.translation()),
      totalTranslation: along(recognizer.totalTranslation()),
      velocity:
        state === 'cancelled' ? {...ZERO} : along(recognizer.velocity()),
      input,
    });
  });
  let detach: (() => void) | null = getGestureHost(
    element.ownerDocument,
  ).attach(element, recognizer);
  return {
    destroy() {
      const current = detach;
      detach = null;
      current?.();
    },
  };
}

/** Where a drag is. */
export type PanGestureState = 'began' | 'changed' | 'ended' | 'cancelled';

export interface PanGestureEvent {
  state: PanGestureState;
  /** Movement since the drag began, in CSS px. */
  translation: {x: number; y: number};
  /** Velocity in px/s. */
  velocity: {x: number; y: number};
}

export interface PanGestureOptions {
  /** Limit the drag to one axis. */
  axis?: 'x' | 'y';
  onPan: (event: PanGestureEvent) => void;
}

export interface PanGesture {
  /** Remove every listener the pan added; a drag in progress is cancelled. */
  destroy(): void;
}

/**
 * Report drags on `element` as values. The drag claims its touch at UIKit's
 * 10 pt, as `UIPanGestureRecognizer` does, so a tap stays a tap. The pan sets
 * the element's `touch-action` for the axis.
 */
export function createPanGesture(
  element: Element,
  options: PanGestureOptions,
): PanGesture {
  const {axis, onPan} = options;
  // totalTranslation and input stay internal.
  return createPan(element, {
    axis,
    onPan: ({state, translation, velocity}) => {
      onPan({state, translation, velocity});
    },
  });
}
