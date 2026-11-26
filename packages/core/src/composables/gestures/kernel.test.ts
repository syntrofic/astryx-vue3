// Copyright (c) Meta Platforms, Inc. and affiliates.
// 内核其余单测：VelocityTracker、WheelSegmenter/wheelInput、touchAction 派生、
// geometry、nativeScroll probe、Vue 手势宿主（PointerEvent + wheel 主路径）。

import {beforeEach, describe, expect, it, vi} from 'vitest';
import {VelocityTracker} from './VelocityTracker';
import {WheelSegmenter, isBunched} from './wheelSegmenter';
import {scrollTypeOf, wheelPixels} from './wheelInput';
import {
  combinedNativeBehavior,
  deriveTouchAction,
  intersectTouchAction,
} from './touchAction';
import {ALL_NATIVE_TOUCH} from './GestureRecognizer';
import {TapGestureRecognizer} from './TapGestureRecognizer';
import {centroid, distance, travel, angleBetween, unwrapAngle} from './geometry';
import {createNativeScrollProbe} from './nativeScroll';
import {GestureHost, getGestureHost} from './useGestureHost';
import {PanGestureRecognizer} from './PanGestureRecognizer';
import type {GestureClock} from './GestureArena';
import type {GestureTouch} from './types';

const clock: GestureClock = {now: () => 0, setTimeout: () => 0, clearTimeout: () => {}};

function touch(x: number, y: number, time = 0): GestureTouch {
  return {
    id: 1,
    pointerType: 'touch',
    phase: 'moved',
    x,
    y,
    time,
    startX: 0,
    startY: 0,
    startTime: 0,
    samples: [],
    target: null,
    scroll: null,
    takenByBrowser: false,
  };
}

describe('VelocityTracker', () => {
  it('blends the newest interval 0.2 / 0.8', () => {
    const tracker = new VelocityTracker();
    tracker.add(0, 0, 0);
    tracker.add(10, 0, 10); // 1000 px/s
    tracker.add(30, 0, 20); // 2000 px/s
    // 0.2 * 2000 + 0.8 * 1000
    expect(tracker.velocity().x).toBeCloseTo(1200, 5);
  });

  it('reads 0 after a rest longer than the stillness window', () => {
    const tracker = new VelocityTracker();
    tracker.add(0, 0, 0);
    tracker.add(10, 0, 10);
    tracker.add(30, 0, 20);
    expect(tracker.velocity(100)).toEqual({x: 0, y: 0});
    expect(tracker.velocity(50).x).toBeCloseTo(1200, 5);
  });

  it('needs two moves before a release carries velocity', () => {
    const tracker = new VelocityTracker();
    tracker.add(0, 0, 0);
    tracker.add(10, 0, 10);
    expect(tracker.velocity(15)).toEqual({x: 0, y: 0});
  });

  it('blends a scrolling release 0.25 / 0.75', () => {
    const tracker = new VelocityTracker();
    tracker.add(0, 0, 0);
    tracker.add(10, 0, 10);
    tracker.add(30, 0, 20);
    // pan 1200; previous pan 1000 → 0.25 * 1200 + 0.75 * 1000
    expect(tracker.scrollVelocity(30).x).toBeCloseTo(1050, 5);
  });

  it('ignores a sample older than the newest', () => {
    const tracker = new VelocityTracker();
    tracker.add(10, 0, 20);
    tracker.add(0, 0, 10);
    expect(tracker.lastSample).toEqual({x: 10, y: 0, time: 20});
  });

  it('re-bases by an offset without changing velocity', () => {
    const tracker = new VelocityTracker();
    tracker.add(0, 0, 0);
    tracker.add(10, 0, 10);
    tracker.add(20, 0, 20);
    const before = tracker.velocity().x;
    tracker.offsetBy(100, 50);
    expect(tracker.velocity().x).toBeCloseTo(before, 5);
  });
});

describe('WheelSegmenter', () => {
  it('marks a merge within 1.5 ms as bunched', () => {
    expect(isBunched(1)).toBe(true);
    expect(isBunched(16)).toBe(false);
  });

  it('starts a gesture on the first wheel and again after an idle pause', () => {
    const segmenter = new WheelSegmenter();
    expect(segmenter.push(0, 10, 220, true).boundary).toBe('first');
    expect(segmenter.push(16, 10, 220, true).boundary).toBeNull();
    expect(segmenter.push(300, 10, 220, true).boundary).toBe('idle');
  });

  it('reads a trackpad lift from a run of shrinking deltas', () => {
    const segmenter = new WheelSegmenter();
    const pushes = [
      [0, 20],
      [16, 19],
      [32, 17],
      [48, 14],
      [64, 11],
      [80, 8],
      [96, 6],
    ] as const;
    let liftNow = false;
    for (const [time, delta] of pushes) {
      const segment = segmenter.push(time, delta, 220, true);
      liftNow ||= segment.liftNow;
    }
    expect(liftNow).toBe(true);
    expect(segmenter.phase).toBe('momentum');
  });

  it('starts a new gesture on a reversal in momentum', () => {
    const segmenter = new WheelSegmenter();
    let result = segmenter.push(0, 20, 220, true);
    for (const [time, delta] of [
      [16, 19],
      [32, 17],
      [48, 14],
      [64, 11],
      [80, 8],
      [96, 6],
    ] as const) {
      result = segmenter.push(time, delta, 220, true);
    }
    const reversed = segmenter.push(250, -10, 220, true);
    expect(reversed.boundary).toBe('reversal');
    expect(result.phase).toBe('momentum');
  });
});

describe('wheelInput', () => {
  function wheel(init: WheelEventInit & {wheelDeltaX?: number; wheelDeltaY?: number}) {
    const event = new WheelEvent('wheel', init);
    Object.defineProperty(event, 'wheelDeltaX', {
      value: init.wheelDeltaX ?? 0,
    });
    Object.defineProperty(event, 'wheelDeltaY', {
      value: init.wheelDeltaY ?? 0,
    });
    return event;
  }

  it('reads a trackpad delta (a third of its legacy wheelDelta) as continuous', () => {
    expect(
      scrollTypeOf(wheel({deltaX: 20, deltaY: 0, wheelDeltaX: 60, wheelDeltaY: 0})),
    ).toBe('continuous');
  });

  it('reads a line-mode or Shift wheel as a mouse wheel', () => {
    expect(scrollTypeOf(wheel({deltaY: 40, deltaMode: 1, wheelDeltaY: 120}))).toBe(
      'discrete',
    );
    expect(scrollTypeOf(wheel({deltaY: 40, shiftKey: true, wheelDeltaY: 120}))).toBe(
      'discrete',
    );
  });

  it('converts line and page deltas to pixels', () => {
    expect(wheelPixels(wheel({deltaX: 2, deltaY: 3, deltaMode: 1}), null)).toEqual({
      dx: 80,
      dy: 120,
    });
    expect(
      wheelPixels(wheel({deltaX: 1, deltaY: 2, deltaMode: 2}), {
        innerWidth: 400,
        innerHeight: 800,
      } as Window),
    ).toEqual({dx: 400, dy: 1600});
  });
});

describe('touchAction', () => {
  it('leaves a tap-like recognizer manipulation only', () => {
    expect(deriveTouchAction([])).toBeNull();
    expect(deriveTouchAction([new TapGestureRecognizer()])).toBe('manipulation');
  });

  it('gives a horizontal pan the vertical axis and pinch-zoom', () => {
    const pan = new PanGestureRecognizer({direction: 'horizontal'});
    expect(deriveTouchAction([pan])).toBe('pan-y pinch-zoom');
  });

  it('leaves every behavior for a watcher', () => {
    const watcher = new PanGestureRecognizer({claimsTouches: false});
    expect(combinedNativeBehavior([watcher])).toEqual(ALL_NATIVE_TOUCH);
    expect(deriveTouchAction([watcher])).toBeNull();
  });

  it('intersects a derived value with a narrower caller value', () => {
    expect(intersectTouchAction('pan-y pinch-zoom', 'pan-x pan-y')).toBe('pan-y');
    expect(intersectTouchAction('manipulation', 'none')).toBe('none');
    expect(intersectTouchAction('manipulation', 'auto')).toBe('manipulation');
  });
});

describe('geometry', () => {
  it('centroids touches, optionally excluding some', () => {
    const a = touch(0, 0);
    const b = {...touch(10, 20), id: 2};
    expect(centroid([a, b])).toEqual({x: 5, y: 10});
    expect(centroid([a, b], new Set([2]))).toEqual({x: 0, y: 0});
    expect(centroid([])).toEqual({x: 0, y: 0});
  });

  it('measures distance, travel and angles', () => {
    expect(distance({x: 0, y: 0}, {x: 3, y: 4})).toBe(5);
    expect(travel({...touch(3, 4), startX: 0, startY: 0})).toBe(5);
    expect(angleBetween({x: 0, y: 0}, {x: 1, y: 0})).toBe(0);
    expect(unwrapAngle(3 * Math.PI, 0)).toBeCloseTo(Math.PI, 5);
  });
});

describe('nativeScroll probe', () => {
  function scroller(height: number, scrollHeight: number, scrollTop = 0) {
    const element = document.createElement('div');
    Object.defineProperty(element, 'clientHeight', {value: height});
    Object.defineProperty(element, 'scrollHeight', {value: scrollHeight});
    element.scrollTop = scrollTop;
    element.style.overflowY = 'auto';
    document.body.append(element);
    return element;
  }

  it('reports a scroller that has room to move', () => {
    const element = scroller(100, 400, 100);
    const probe = createNativeScrollProbe(element);
    expect(probe.canScroll(0, 10)).toBe(true);
    expect(probe.isInsideScroller).toBe(true);
  });

  it('reports no room at the end of the range', () => {
    const element = scroller(100, 400, 300);
    const probe = createNativeScrollProbe(element);
    // At the end: a finger moving down drags the content back toward its
    // start (possible), moving up has no room (the browser would rubber-band).
    expect(probe.canScroll(0, 10)).toBe(true);
    expect(probe.canScroll(0, -10)).toBe(false);
  });

  it('builds an empty probe for a non-element target', () => {
    const probe = createNativeScrollProbe(null);
    expect(probe.canScroll(0, 10)).toBe(false);
    expect(probe.isInsideScroller).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Vue gesture host: attach, pointer path, wheel path, click suppression.
// ---------------------------------------------------------------------------

const hostClock: GestureClock = {
  now: () => 0,
  setTimeout: () => 0,
  clearTimeout: () => {},
};

function stamp(event: Event, time: number): void {
  Object.defineProperty(event, 'timeStamp', {value: time, configurable: true});
}

function pointer(
  type: string,
  target: Element,
  {
    x = 0,
    y = 0,
    pointerId = 1,
    pointerType = 'touch',
    time = 0,
    button = 0,
    buttons = 1,
  }: Record<string, number | string> = {},
): PointerEvent {
  const event = new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: x as number,
    clientY: y as number,
    button: button as number,
    buttons: buttons as number,
  });
  Object.defineProperty(event, 'pointerId', {value: pointerId});
  Object.defineProperty(event, 'pointerType', {value: pointerType});
  Object.defineProperty(event, 'isPrimary', {value: true});
  stamp(event, time as number);
  return event as unknown as PointerEvent;
}

function nativeTouch(
  type: 'touchstart' | 'touchmove' | 'touchend' | 'touchcancel',
  target: Element,
  {
    x = 0,
    y = 0,
    identifier = 1,
    time = 0,
    lifts = false,
  }: {
    x?: number;
    y?: number;
    identifier?: number;
    time?: number;
    lifts?: boolean;
  } = {},
): TouchEvent {
  const event = new Event(type, {
    bubbles: true,
    cancelable: true,
    composed: true,
  });
  const touch = {identifier, clientX: x, clientY: y, target};
  Object.defineProperty(event, 'changedTouches', {value: [touch]});
  Object.defineProperty(event, 'touches', {value: lifts ? [] : [touch]});
  Object.defineProperty(event, 'targetTouches', {value: lifts ? [] : [touch]});
  stamp(event, time as number);
  target.dispatchEvent(event);
  return event as unknown as TouchEvent;
}

describe('GestureHost', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('shares one host per document', () => {
    expect(getGestureHost(document)).toBe(getGestureHost(document));
  });

  it('sets the derived touch-action on the attached element', () => {
    const element = document.createElement('div');
    document.body.append(element);
    const host = new GestureHost(document, {clock: hostClock, inputMode: 'pointer-events'});
    const pan = new PanGestureRecognizer({direction: 'horizontal'});
    const detach = host.attach(element, pan);
    expect(element.getAttribute('data-astryx-touch-action')).toBe(
      'pan-y pinch-zoom',
    );
    detach();
    expect(element.hasAttribute('data-astryx-touch-action')).toBe(false);
  });

  it('keeps native Touch Events authoritative where the implementation is complete', () => {
    const element = document.createElement('div');
    document.body.append(element);
    const key = 'Touch';
    const hadTouch = key in window;
    const originalTouch = (window as unknown as {Touch?: unknown}).Touch;
    Object.defineProperty(window, key, {
      configurable: true,
      writable: true,
      value: class Touch {},
    });
    try {
      const host = new GestureHost(document, {clock: hostClock});
      const pan = new PanGestureRecognizer({direction: 'horizontal'});
      host.attach(element, pan);
      element.dispatchEvent(pointer('pointerdown', element, {x: 10, y: 10, time: 0}));
      // A native lifetime owns the finger here: the paired pointer alone only
      // waits for its touchstart, so it must not begin a second contact.
      expect(pan.state).toBe('possible');
      nativeTouch('touchstart', element, {x: 10, y: 10, time: 0});
      element.dispatchEvent(pointer('pointermove', element, {x: 40, y: 10, time: 20}));
      expect(pan.state).toBe('began');
      element.dispatchEvent(pointer('pointerup', element, {x: 40, y: 10, time: 40, buttons: 0}));
      nativeTouch('touchend', element, {x: 40, y: 10, time: 40, lifts: true});
    } finally {
      if (hadTouch) {
        Object.defineProperty(window, key, {
          configurable: true,
          writable: true,
          value: originalTouch,
        });
      } else {
        delete (window as unknown as {Touch?: unknown}).Touch;
      }
      element.remove();
    }
  });

  it('feeds pointer events to the arena and reports the drag', () => {
    const element = document.createElement('div');
    document.body.append(element);
    const host = new GestureHost(document, {clock: hostClock, inputMode: 'pointer-events'});
    const pan = new PanGestureRecognizer({direction: 'horizontal'});
    const states: string[] = [];
    let translation = 0;
    pan.addListener(r => {
      states.push(r.state);
      translation = r.translation().x;
    });
    host.attach(element, pan);
    element.dispatchEvent(pointer('pointerdown', element, {x: 10, y: 10, time: 0}));
    element.dispatchEvent(pointer('pointermove', element, {x: 40, y: 10, time: 20}));
    expect(states).toContain('began');
    expect(pan.state).toBe('began');
    element.dispatchEvent(pointer('pointermove', element, {x: 60, y: 10, time: 40}));
    expect(translation).toBeGreaterThan(0);
    element.dispatchEvent(
      pointer('pointerup', element, {x: 60, y: 10, time: 60, buttons: 0}),
    );
    expect(pan.numberOfTouches).toBe(0);
  });

  it('cancels a gesture in flight when the recognizer detaches', () => {
    const element = document.createElement('div');
    document.body.append(element);
    const host = new GestureHost(document, {clock: hostClock, inputMode: 'pointer-events'});
    const pan = new PanGestureRecognizer({direction: 'horizontal'});
    const transitions: string[] = [];
    pan.addTransitionListener((_r, _from, to) => transitions.push(to));
    const detach = host.attach(element, pan);
    element.dispatchEvent(pointer('pointerdown', element, {x: 10, y: 10, time: 0}));
    element.dispatchEvent(pointer('pointermove', element, {x: 40, y: 10, time: 20}));
    expect(pan.state).toBe('began');
    detach();
    // The gesture is cancelled. With nothing attached the host's listeners
    // go and the contact is cancelled with them (`spec:AST-094` FR24), so the
    // recognizer's terminal state resets to `possible` as UIKit's does once
    // its touches end.
    expect(transitions).toContain('cancelled');
    expect(pan.state).toBe('possible');
  });

  it('takes a trackpad wheel as a pan contact and prevents the page scroll', () => {
    const element = document.createElement('div');
    document.body.append(element);
    const host = new GestureHost(document, {clock: hostClock, inputMode: 'pointer-events'});
    const pan = new PanGestureRecognizer({
      direction: 'horizontal',
      allowedScrollTypes: ['continuous'],
    });
    const states: string[] = [];
    pan.addListener(r => states.push(r.state));
    host.attach(element, pan);
    const first = new WheelEvent('wheel', {
      bubbles: true,
      cancelable: true,
      deltaX: 20,
      deltaY: 0,
      clientX: 10,
      clientY: 10,
    });
    Object.defineProperty(first, 'wheelDeltaX', {value: 60});
    Object.defineProperty(first, 'wheelDeltaY', {value: 0});
    stamp(first, 0);
    element.dispatchEvent(first);
    expect(first.defaultPrevented).toBe(true);
    const second = new WheelEvent('wheel', {
      bubbles: true,
      cancelable: true,
      deltaX: 30,
      deltaY: 0,
      clientX: 10,
      clientY: 10,
    });
    Object.defineProperty(second, 'wheelDeltaX', {value: 90});
    Object.defineProperty(second, 'wheelDeltaY', {value: 0});
    stamp(second, 16);
    element.dispatchEvent(second);
    expect(second.defaultPrevented).toBe(true);
    expect(states).toContain('began');
    // A new press ends the trackpad gesture (and starts its own contact).
    element.dispatchEvent(pointer('pointerdown', element, {x: 0, y: 0, time: 300}));
    expect(states).toContain('ended');
  });

  it('leaves a mouse notched wheel to the page', () => {
    const element = document.createElement('div');
    document.body.append(element);
    const host = new GestureHost(document, {clock: hostClock, inputMode: 'pointer-events'});
    const pan = new PanGestureRecognizer({
      direction: 'horizontal',
      allowedScrollTypes: ['continuous'],
    });
    host.attach(element, pan);
    const event = new WheelEvent('wheel', {
      bubbles: true,
      cancelable: true,
      deltaX: 40,
      deltaY: 0,
      deltaMode: 1,
    });
    Object.defineProperty(event, 'wheelDeltaX', {value: 120});
    Object.defineProperty(event, 'wheelDeltaY', {value: 0});
    stamp(event, 0);
    element.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    expect(pan.state).toBe('possible');
  });

  it('delivers presses to an attached view consumer', () => {
    const element = document.createElement('div');
    document.body.append(element);
    const host = new GestureHost(document, {clock: hostClock, inputMode: 'pointer-events'});
    const events: string[] = [];
    host.attachConsumer(element, {
      touchBegan: () => events.push('began'),
      touchMoved: () => events.push('moved'),
      touchEnded: () => events.push('ended'),
      touchCancelled: () => events.push('cancelled'),
    });
    element.dispatchEvent(pointer('pointerdown', element, {x: 10, y: 10, time: 0}));
    element.dispatchEvent(
      pointer('pointerup', element, {x: 10, y: 10, time: 30, buttons: 0}),
    );
    expect(events).toEqual(['began', 'ended']);
  });

  it('suppresses the click a recognized drag would have produced', () => {
    const element = document.createElement('div');
    document.body.append(element);
    const host = new GestureHost(document, {clock: hostClock, inputMode: 'pointer-events'});
    const pan = new PanGestureRecognizer({direction: 'horizontal'});
    host.attach(element, pan);
    element.dispatchEvent(pointer('pointerdown', element, {x: 0, y: 0, time: 0}));
    element.dispatchEvent(pointer('pointermove', element, {x: 40, y: 0, time: 20}));
    element.dispatchEvent(
      pointer('pointerup', element, {x: 40, y: 0, time: 40, buttons: 0}),
    );
    const click = new MouseEvent('click', {bubbles: true, cancelable: true, detail: 1});
    element.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
  });

  it('detaching the last recognizer removes the host listeners', () => {
    const element = document.createElement('div');
    document.body.append(element);
    const host = new GestureHost(document, {clock: hostClock, inputMode: 'pointer-events'});
    const detach = host.attach(element, new PanGestureRecognizer());
    expect(host.attachmentCount).toBe(1);
    detach();
    expect(host.attachmentCount).toBe(0);
    const release = host.retain();
    expect(() => release()).not.toThrow();
  });

  it('ignores pointerdown with no participant', () => {
    const host = new GestureHost(document, {clock: hostClock, inputMode: 'pointer-events'});
    const spy = vi.fn();
    host.onDeferredClick = spy;
    document.body.dispatchEvent(pointer('pointerdown', document.body, {time: 0}));
    expect(spy).not.toHaveBeenCalled();
  });
});
