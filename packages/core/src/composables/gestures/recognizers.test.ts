// Copyright (c) Meta Platforms, Inc. and affiliates.
// 识别器单测：pan / swipe / pinch / screen-edge pan（官方 __tests__ 的等价用例）。

import {describe, expect, it} from 'vitest';
import {GestureArena, type GestureClock} from './GestureArena';
import type {GestureRecognizer} from './GestureRecognizer';
import {PanGestureRecognizer} from './PanGestureRecognizer';
import {SwipeGestureRecognizer} from './SwipeGestureRecognizer';
import {PinchGestureRecognizer} from './PinchGestureRecognizer';
import {ScreenEdgePanGestureRecognizer} from './ScreenEdgePanGestureRecognizer';
import type {GestureEnvironment, NativeScrollProbe, Point} from './types';

const clock: GestureClock = {now: () => 0, setTimeout: () => 0, clearTimeout: () => {}};

const ENVIRONMENT: GestureEnvironment = {
  viewportSize: () => ({width: 400, height: 800}),
  isRtl: () => false,
  viewRect: () => ({left: 0, top: 0, width: 400, height: 800}),
};

function arena(environment: GestureEnvironment = ENVIRONMENT) {
  return new GestureArena({clock, environment});
}

function began(
  a: GestureArena,
  recognizers: GestureRecognizer[],
  points: Array<{id: number; x: number; y: number; scroll?: NativeScrollProbe | null}>,
  time = 0,
) {
  a.began(
    points.map(point => ({
      id: point.id,
      x: point.x,
      y: point.y,
      time,
      pointerType: 'touch' as const,
      target: null,
      scroll: point.scroll ?? null,
      recognizers,
    })),
  );
}

function moved(a: GestureArena, points: Array<{id: number; x: number; y: number}>, time: number) {
  a.moved(points.map(point => ({...point, time})));
}

const probe = (canScroll: boolean): NativeScrollProbe => ({
  canScroll: () => canScroll,
  isInsideScroller: canScroll,
  allowsNativePan: true,
});

describe('PanGestureRecognizer', () => {
  it('begins at the per-axis hysteresis and excludes its travel', () => {
    const a = arena();
    const pan = new PanGestureRecognizer();
    const snaps: Point[] = [];
    pan.addListener(r => {
      if (r.state === 'began' || r.state === 'changed') {
        snaps.push(r.translation());
      }
    });
    began(a, [pan], [{id: 1, x: 0, y: 0}]);
    moved(a, [{id: 1, x: 9, y: 9}], 10);
    expect(pan.state).toBe('possible');
    moved(a, [{id: 1, x: 10, y: 0}], 20);
    expect(pan.state).toBe('began');
    expect(pan.translation()).toEqual({x: 0, y: 0});
    expect(pan.travelAtBegan).toEqual({x: 10, y: 0});
    moved(a, [{id: 1, x: 30, y: 0}], 30);
    expect(pan.state).toBe('changed');
    expect(pan.translation()).toEqual({x: 20, y: 0});
    expect(pan.totalTranslation()).toEqual({x: 30, y: 0});
    expect(snaps.length).toBeGreaterThan(0);
  });

  it('reports UIKit velocity (0.2 / 0.8 blend) at the release', () => {
    const a = arena();
    const pan = new PanGestureRecognizer();
    const velocities: Point[] = [];
    pan.addListener(r => {
      if (r.state === 'ended') {
        velocities.push(r.velocity());
      }
    });
    began(a, [pan], [{id: 1, x: 0, y: 0}]);
    // 10 px per 10 ms = 1000 px/s on both intervals.
    moved(a, [{id: 1, x: 20, y: 0}], 10);
    moved(a, [{id: 1, x: 30, y: 0}], 20);
    moved(a, [{id: 1, x: 40, y: 0}], 30);
    a.ended([{id: 1, x: 40, y: 0, time: 35}]);
    expect(velocities[0]?.x).toBeCloseTo(1000, 5);
  });

  it('reads a release velocity of 0 after resting past the stillness window', () => {
    const a = arena();
    const pan = new PanGestureRecognizer();
    const velocities: Point[] = [];
    pan.addListener(r => {
      if (r.state === 'ended') {
        velocities.push(r.velocity());
      }
    });
    began(a, [pan], [{id: 1, x: 0, y: 0}]);
    moved(a, [{id: 1, x: 20, y: 0}], 10);
    moved(a, [{id: 1, x: 30, y: 0}], 20);
    a.ended([{id: 1, x: 30, y: 0, time: 200}]);
    expect(velocities[0]).toEqual({x: 0, y: 0});
  });

  it('fails a horizontal pan whose movement is vertical', () => {
    const a = arena();
    const pan = new PanGestureRecognizer({direction: 'horizontal'});
    began(a, [pan], [{id: 1, x: 0, y: 0}]);
    moved(a, [{id: 1, x: 0, y: 30}], 10);
    expect(pan.state).toBe('failed');
    expect(pan.numberOfTouches).toBe(1);
  });

  it('ignores a second finger past maximumNumberOfTouches once moving', () => {
    const a = arena();
    const pan = new PanGestureRecognizer({maximumNumberOfTouches: 1});
    began(a, [pan], [{id: 1, x: 0, y: 0}]);
    moved(a, [{id: 1, x: 20, y: 0}], 10);
    expect(pan.state).toBe('began');
    began(a, [pan], [{id: 2, x: 100, y: 0}], 20);
    expect(pan.numberOfTouches).toBe(1);
    expect(pan.state).toBe('began');
  });

  it('fails a scrollEdge pan when a scroller under the finger can scroll', () => {
    const a = arena();
    const pan = new PanGestureRecognizer({scrollEdge: true});
    began(a, [pan], [{id: 1, x: 0, y: 0, scroll: probe(true)}]);
    moved(a, [{id: 1, x: 0, y: 20}], 10);
    // The content still scrolls this way: it is the browser's. The pan has
    // failed and keeps the finger until it lifts.
    expect(pan.state).toBe('failed');
    expect(pan.numberOfTouches).toBe(1);
  });

  it('begins a scrollEdge pan at the edge (scroller cannot move)', () => {
    const a = arena();
    const pan = new PanGestureRecognizer({scrollEdge: true});
    began(a, [pan], [{id: 1, x: 0, y: 0, scroll: probe(false)}]);
    moved(a, [{id: 1, x: 0, y: 20}], 10);
    expect(pan.state).toBe('began');
  });

  it('reports movement on the locked axis only', () => {
    const a = arena();
    const pan = new PanGestureRecognizer({lockAxis: true});
    began(a, [pan], [{id: 1, x: 0, y: 0}]);
    moved(a, [{id: 1, x: 30, y: 12}], 20);
    expect(pan.lockedAxis).toBe('x');
    expect(pan.translation().y).toBe(0);
  });

  it('a firstMoveDecides pan fails on a first move the wrong way', () => {
    const a = arena();
    const pan = new PanGestureRecognizer({direction: 'down', firstMoveDecides: true});
    began(a, [pan], [{id: 1, x: 0, y: 0}]);
    moved(a, [{id: 1, x: 0, y: -20}], 10);
    expect(pan.state).toBe('failed');
  });
});

describe('SwipeGestureRecognizer', () => {
  it('recognizes while moving once the minimum distance is reached', () => {
    const a = arena();
    const swipe = new SwipeGestureRecognizer({direction: 'right'});
    const ends: string[] = [];
    swipe.addListener(r => ends.push(`${r.state}:${r.recognizedDirection}`));
    began(a, [swipe], [{id: 1, x: 10, y: 10}]);
    moved(a, [{id: 1, x: 30, y: 10}], 20);
    expect(ends).toEqual([]);
    moved(a, [{id: 1, x: 70, y: 10}], 40);
    expect(ends).toEqual(['ended:right']);
  });

  it('fails a swipe that travels the wrong way', () => {
    const a = arena();
    const swipe = new SwipeGestureRecognizer({direction: 'right'});
    const transitions: string[] = [];
    swipe.addTransitionListener((_r, _from, to) => transitions.push(to));
    began(a, [swipe], [{id: 1, x: 100, y: 10}]);
    moved(a, [{id: 1, x: 40, y: 10}], 20);
    expect(transitions).toContain('failed');
  });

  it('fails a swipe that strays too far across its direction', () => {
    const a = arena();
    const swipe = new SwipeGestureRecognizer({direction: 'right'});
    const transitions: string[] = [];
    swipe.addTransitionListener((_r, _from, to) => transitions.push(to));
    began(a, [swipe], [{id: 1, x: 10, y: 10}]);
    moved(a, [{id: 1, x: 40, y: 80}], 20);
    expect(transitions).toContain('failed');
  });

  it('fails a swipe held past maximumDuration', () => {
    const a = arena();
    const swipe = new SwipeGestureRecognizer({direction: 'up'});
    const transitions: string[] = [];
    swipe.addTransitionListener((_r, _from, to) => transitions.push(to));
    began(a, [swipe], [{id: 1, x: 10, y: 100}]);
    a.advanceTime(520);
    expect(transitions).toContain('failed');
  });
});

describe('PinchGestureRecognizer', () => {
  it('begins after the span changes by the hysteresis and reports scale', () => {
    const a = arena();
    const pinch = new PinchGestureRecognizer();
    began(a, [pinch], [
      {id: 1, x: 100, y: 100},
      {id: 2, x: 200, y: 100},
    ]);
    expect(pinch.scale).toBe(1);
    // Span 110: +10 past the 8 px hysteresis.
    moved(a, [{id: 1, x: 90, y: 100}], 20);
    expect(pinch.state).toBe('began');
    expect(pinch.scale).toBeCloseTo(110 / 108, 5);
    moved(a, [{id: 2, x: 220, y: 100}], 30);
    expect(pinch.state).toBe('changed');
    expect(pinch.focalPoint()).toEqual({x: 155, y: 100});
  });

  it('ends an active pinch when one finger lifts', () => {
    const a = arena();
    const pinch = new PinchGestureRecognizer();
    const transitions: string[] = [];
    pinch.addTransitionListener((_r, _from, to) => transitions.push(to));
    began(a, [pinch], [
      {id: 1, x: 100, y: 100},
      {id: 2, x: 200, y: 100},
    ]);
    moved(a, [{id: 1, x: 90, y: 100}], 20);
    a.ended([{id: 1, x: 90, y: 100, time: 30}]);
    expect(transitions).toContain('ended');
  });
});

describe('ScreenEdgePanGestureRecognizer', () => {
  it('begins from the leading edge band on movement away from it', () => {
    const a = arena();
    const pan = new ScreenEdgePanGestureRecognizer();
    began(a, [pan], [{id: 1, x: 5, y: 300}]);
    moved(a, [{id: 1, x: 30, y: 300}], 20);
    expect(pan.state).toBe('began');
    expect(pan.activeEdge).toBe('left');
  });

  it('fails a touch outside every band at once', () => {
    const a = arena();
    const pan = new ScreenEdgePanGestureRecognizer();
    const transitions: string[] = [];
    pan.addTransitionListener((_r, _from, to) => transitions.push(to));
    began(a, [pan], [{id: 1, x: 200, y: 300}]);
    expect(transitions).toContain('failed');
  });

  it('resolves leading against RTL: the right edge', () => {
    const rtl: GestureEnvironment = {
      viewportSize: () => ({width: 400, height: 800}),
      isRtl: () => true,
      viewRect: () => ({left: 0, top: 0, width: 400, height: 800}),
    };
    const a = arena(rtl);
    const pan = new ScreenEdgePanGestureRecognizer();
    began(a, [pan], [{id: 1, x: 396, y: 300}]);
    moved(a, [{id: 1, x: 360, y: 300}], 20);
    expect(pan.state).toBe('began');
    expect(pan.activeEdge).toBe('right');
  });

  it('takes no mouse pan', () => {
    const a = arena();
    const pan = new ScreenEdgePanGestureRecognizer();
    a.began([
      {
        id: 1,
        x: 5,
        y: 300,
        time: 0,
        pointerType: 'mouse',
        target: null,
        recognizers: [pan],
      },
    ]);
    expect(pan.numberOfTouches).toBe(0);
  });
});
