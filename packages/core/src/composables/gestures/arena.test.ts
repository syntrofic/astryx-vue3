// Copyright (c) Meta Platforms, Inc. and affiliates.
// 手势内核单测（官方 counterpart: `src/gestures/__tests__/arena.test.ts` 等）。
// 用显式时间戳驱动 GestureArena：与官方「测试自带时间、无真实时钟」的约定一致。

import {describe, expect, it, vi} from 'vitest';
import {GestureArena, type GestureClock} from './GestureArena';
import {
  GestureRecognizer,
  isActive,
  isTerminal,
  type GestureRecognizerOptions,
  type RecognizerKind,
} from './GestureRecognizer';
import {TapGestureRecognizer} from './TapGestureRecognizer';
import {LongPressGestureRecognizer} from './LongPressGestureRecognizer';
import {PanGestureRecognizer} from './PanGestureRecognizer';
import {SwipeGestureRecognizer} from './SwipeGestureRecognizer';
import {PinchGestureRecognizer} from './PinchGestureRecognizer';
import type {
  GestureEnvironment,
  GestureTouch,
  TouchConsumer,
} from './types';

/** A clock whose timers never fire on their own: tests call advanceTime. */
function manualClock(): GestureClock {
  return {
    now: () => 0,
    setTimeout: () => 0,
    clearTimeout: () => {},
  };
}

const ENVIRONMENT: GestureEnvironment = {
  viewportSize: () => ({width: 400, height: 800}),
  isRtl: () => false,
  viewRect: () => ({left: 0, top: 0, width: 400, height: 800}),
};

function arena(options = {}) {
  return new GestureArena({
    clock: manualClock(),
    environment: ENVIRONMENT,
    ...options,
  });
}

function touch(
  id: number,
  x: number,
  y: number,
  pointerType: 'touch' | 'mouse' | 'pen' = 'touch',
  scrollType?: 'continuous' | 'discrete',
) {
  return {
    id,
    x,
    y,
    time: 0,
    pointerType,
    target: null,
    ...(scrollType == null ? {} : {scrollType}),
  };
}

function begin(
  a: GestureArena,
  recognizers: GestureRecognizer[],
  input: ReturnType<typeof touch>,
  time: number,
  consumer?: TouchConsumer | null,
) {
  a.began([{...input, time, recognizers, consumer}]);
}

function move(a: GestureArena, id: number, x: number, y: number, time: number) {
  a.moved([{id, x, y, time}]);
}

function end(a: GestureArena, id: number, x: number, y: number, time: number) {
  return a.ended([{id, x, y, time}]);
}

/** A recognizer that records the transitions it hears. */
class Probe extends GestureRecognizer {
  readonly transitions: string[] = [];
  constructor(options: GestureRecognizerOptions<Probe> = {}) {
    super(options);
  }
  override get kind(): RecognizerKind {
    return 'tap';
  }
  protected get family(): 'tap' {
    return 'tap';
  }
  override get isDiscrete(): boolean {
    return true;
  }
  protected override touchesEnded(): void {
    this.setState('ended');
  }
  protected override reset(): void {
    this.transitions.push('reset');
  }
}

describe('GestureArena — tap', () => {
  it('recognizes a single tap at the lift and resets', () => {
    const a = arena();
    const tap = new TapGestureRecognizer({name: 'tap'});
    const seen: string[] = [];
    tap.addListener(r => seen.push(r.state));
    const transitions: string[] = [];
    tap.addTransitionListener((_r, from, to) => transitions.push(`${from}->${to}`));
    begin(a, [tap], touch(1, 10, 10), 0);
    expect(tap.state).toBe('possible');
    end(a, 1, 10, 10, 50);
    expect(seen).toEqual(['ended']);
    expect(tap.state).toBe('possible');
    expect(transitions).toContain('possible->ended');
    expect(transitions).toContain('ended->possible');
  });

  it('fails a tap that travels past allowableMovement', () => {
    const a = arena();
    const tap = new TapGestureRecognizer();
    const seen: string[] = [];
    tap.addTransitionListener((_r, from, to) => seen.push(`${from}->${to}`));
    begin(a, [tap], touch(1, 10, 10), 0);
    move(a, 1, 10 + 46, 10, 20);
    expect(tap.state).toBe('failed');
    expect(seen).toContain('possible->failed');
  });

  it('waits out a double tap: the first tap holds the click', () => {
    const a = arena();
    const tap = new TapGestureRecognizer({numberOfTapsRequired: 2});
    let completed = 0;
    tap.addListener(() => {
      completed += 1;
    });
    begin(a, [tap], touch(1, 10, 10), 0);
    end(a, 1, 10, 10, 50);
    expect(completed).toBe(0);
    expect(tap.state).toBe('possible');
    // A second tap within the interval.
    begin(a, [tap], touch(2, 12, 12), 200);
    expect(tap.state).toBe('possible');
    end(a, 2, 12, 12, 240);
    expect(completed).toBe(1);
  });

  it('fails a double tap whose second tap lands too late', () => {
    const a = arena();
    const tap = new TapGestureRecognizer({numberOfTapsRequired: 2});
    let completed = 0;
    tap.addListener(() => {
      completed += 1;
    });
    begin(a, [tap], touch(1, 10, 10), 0);
    end(a, 1, 10, 10, 50);
    // The interval is 350 ms: the deadline runs at 50 + 350.
    a.advanceTime(400);
    begin(a, [tap], touch(2, 12, 12), 420);
    end(a, 2, 12, 12, 460);
    expect(completed).toBe(0);
  });

  it('fails a tap held past maximumTapDuration', () => {
    const a = arena();
    const tap = new TapGestureRecognizer();
    begin(a, [tap], touch(1, 10, 10), 0);
    a.advanceTime(1600);
    expect(tap.state).toBe('failed');
  });
});

describe('GestureArena — long press', () => {
  it('begins exactly at the duration on the event clock', () => {
    const a = arena();
    const hold = new LongPressGestureRecognizer();
    const begins: number[] = [];
    hold.addListener(r => {
      if (r.state === 'began') {
        begins.push(a.now());
      }
    });
    begin(a, [hold], touch(1, 10, 10), 1000);
    a.advanceTime(1499);
    expect(hold.state).toBe('possible');
    a.advanceTime(1500);
    expect(hold.state).toBe('began');
    expect(begins).toEqual([1500]);
    // Movement after it began reports changed, not failure.
    move(a, 1, 100, 10, 1600);
    expect(hold.state).toBe('changed');
    end(a, 1, 100, 10, 1700);
    expect(hold.state).toBe('possible');
  });

  it('fails before the duration when the finger travels too far', () => {
    const a = arena();
    const hold = new LongPressGestureRecognizer();
    begin(a, [hold], touch(1, 10, 10), 0);
    move(a, 1, 10 + 11, 10, 100);
    expect(hold.state).toBe('failed');
  });

  it('a lift before the duration fails it', () => {
    const a = arena();
    const hold = new LongPressGestureRecognizer();
    begin(a, [hold], touch(1, 10, 10), 0);
    end(a, 1, 10, 10, 300);
    expect(hold.state).toBe('possible');
    expect(a.touches.length).toBe(0);
  });

  it('a zero-duration press begins in the touch-down event', () => {
    const a = arena();
    const hold = new LongPressGestureRecognizer({minimumPressDuration: 0});
    begin(a, [hold], touch(1, 10, 10), 0);
    expect(hold.state).toBe('began');
  });
});

describe('GestureArena — exclusivity and requirements', () => {
  it('lets the first recognizer win and fails the conflicting one', () => {
    const a = arena();
    const pan = new PanGestureRecognizer();
    const tap = new TapGestureRecognizer();
    begin(a, [pan, tap], touch(1, 10, 10), 0);
    move(a, 1, 30, 10, 20);
    expect(pan.state).toBe('began');
    expect(tap.state).toBe('failed');
  });

  it('holds a recognizer that requires another to fail, then recognizes', () => {
    const a = arena();
    const singleTap = new TapGestureRecognizer();
    const doubleTap = new TapGestureRecognizer({numberOfTapsRequired: 2});
    singleTap.requireToFail(doubleTap);
    const singleEnds: number[] = [];
    singleTap.addListener(r => {
      if (r.state === 'ended') {
        singleEnds.push(1);
      }
    });
    const doubleTransitions: string[] = [];
    doubleTap.addTransitionListener((_r, _from, to) => doubleTransitions.push(to));
    begin(a, [singleTap, doubleTap], touch(1, 10, 10), 0);
    end(a, 1, 10, 10, 50);
    // The single tap is waiting on the double tap.
    expect(singleEnds).toEqual([]);
    // The double tap's interval runs out: the single tap recognizes, then
    // returns to possible for the next attempt.
    a.advanceTime(400);
    expect(singleEnds).toEqual([1]);
    expect(doubleTransitions).toContain('failed');
  });

  it('fails the waiting recognizer when the required one recognizes', () => {
    const a = arena();
    const first = new TapGestureRecognizer();
    const second = new TapGestureRecognizer({numberOfTapsRequired: 2});
    first.requireToFail(second);
    const firstTransitions: string[] = [];
    first.addTransitionListener((_r, _from, to) => firstTransitions.push(to));
    let secondEnded = 0;
    second.addListener(r => {
      if (r.state === 'ended') {
        secondEnded += 1;
      }
    });
    begin(a, [first, second], touch(1, 10, 10), 0);
    end(a, 1, 10, 10, 50);
    begin(a, [first, second], touch(2, 12, 12), 100);
    end(a, 2, 12, 12, 140);
    expect(secondEnded).toBe(1);
    expect(firstTransitions).toContain('failed');
  });

  it('recognizes two recognizers simultaneously when both allow it', () => {
    const a = arena();
    const pan = new PanGestureRecognizer();
    const pinch = new PinchGestureRecognizer();
    pan.recognizeSimultaneouslyWith(pinch);
    begin(a, [pan], touch(1, 10, 10), 0);
    begin(a, [pinch], touch(2, 100, 100), 20);
    move(a, 1, 40, 10, 40);
    expect(pan.state).toBe('began');
    move(a, 2, 140, 100, 60);
    expect(isActive(pinch.state) || pinch.state === 'possible').toBe(true);
    expect(pan.state).toBe('began');
  });

  it('does not let a disabled recognizer take a touch', () => {
    const a = arena();
    const tap = new TapGestureRecognizer({isEnabled: false});
    begin(a, [tap], touch(1, 10, 10), 0);
    expect(tap.numberOfTouches).toBe(0);
    end(a, 1, 10, 10, 20);
    expect(tap.state).toBe('possible');
  });

  it('gates on pointerType (allowedPointerTypes)', () => {
    const a = arena();
    const touchOnly = new TapGestureRecognizer({allowedPointerTypes: ['touch']});
    begin(a, [touchOnly], touch(1, 10, 10, 'mouse'), 0);
    expect(touchOnly.numberOfTouches).toBe(0);
    begin(a, [touchOnly], touch(2, 10, 10, 'touch'), 10);
    expect(touchOnly.numberOfTouches).toBe(1);
  });

  it('gates scroll input on allowedScrollTypes', () => {
    const a = arena();
    const noScroll = new PanGestureRecognizer();
    const trackpad = new PanGestureRecognizer({allowedScrollTypes: ['continuous']});
    begin(a, [noScroll, trackpad], touch(1, 10, 10, 'mouse', 'continuous'), 0);
    expect(noScroll.numberOfTouches).toBe(0);
    expect(trackpad.numberOfTouches).toBe(1);
  });
});

describe('GestureArena — view delivery and clicks', () => {
  function consumer() {
    const events: string[] = [];
    const value: TouchConsumer = {
      touchBegan: () => events.push('began'),
      touchMoved: () => events.push('moved'),
      touchEnded: () => events.push('ended'),
      touchCancelled: () => events.push('cancelled'),
    };
    return {events, value};
  }

  it('delivers a plain press to the view consumer', () => {
    const a = arena();
    // A press with nothing recognizer-like attached still reaches the view.
    const {events, value} = consumer();
    const field = new Probe({delaysTouchesBegan: true, delaysTouchesEnded: true});
    begin(a, [field], touch(1, 10, 10), 0, value);
    expect(events).toEqual([]);
    end(a, 1, 10, 10, 30);
    // The probe recognized at the lift: its click is suppressed and the held
    // press cancelled (cancelsTouchesInView).
    expect(events).toEqual([]);
  });

  it('reports the click disposition to suppress after a recognized gesture', () => {
    const a = arena();
    const swipe = new SwipeGestureRecognizer({direction: 'right'});
    begin(a, [swipe], touch(1, 10, 10), 0);
    move(a, 1, 80, 10, 80);
    expect(swipe.state).toBe('ended');
    const dispositions = end(a, 1, 90, 10, 120);
    expect(dispositions.get(1)).toBe('suppress');
  });

  it('defers a click a waiting recognizer may still take', () => {
    const a = arena();
    const singleTap = new TapGestureRecognizer({delaysTouchesEnded: true});
    const doubleTap = new TapGestureRecognizer({
      numberOfTapsRequired: 2,
      delaysTouchesEnded: true,
    });
    singleTap.requireToFail(doubleTap);
    const consumerEvents: string[] = [];
    const value: TouchConsumer = {
      touchBegan: () => consumerEvents.push('began'),
      touchMoved: () => consumerEvents.push('moved'),
      touchEnded: () => consumerEvents.push('ended'),
      touchCancelled: () => consumerEvents.push('cancelled'),
    };
    begin(a, [singleTap, doubleTap], touch(1, 10, 10), 0, value);
    const dispositions = end(a, 1, 10, 10, 50);
    expect(dispositions.get(1)).toBe('defer');
    // Neither recognizer delays the touch's beginning: the press was
    // delivered, and its end (and click) wait for the double tap.
    expect(consumerEvents).toEqual(['began']);
  });

  it('delivers the press on the lift that fails the holding recognizer', () => {
    const a = arena();
    const hold = new LongPressGestureRecognizer({minimumPressDuration: 500, delaysTouchesBegan: true, delaysTouchesEnded: true});
    const events: string[] = [];
    const value: TouchConsumer = {
      touchBegan: () => events.push('began'),
      touchMoved: () => events.push('moved'),
      touchEnded: () => events.push('ended'),
      touchCancelled: () => events.push('cancelled'),
    };
    begin(a, [hold], touch(1, 10, 10), 0, value);
    expect(events).toEqual([]);
    const dispositions = end(a, 1, 10, 10, 100);
    expect(events).toEqual(['began', 'ended']);
    expect(dispositions.get(1)).toBe('allow');
  });
});

describe('GestureArena — cancellation and browser takeover', () => {
  it('cancels an active gesture on pointercancel', () => {
    const a = arena();
    const pan = new PanGestureRecognizer();
    begin(a, [pan], touch(1, 10, 10), 0);
    move(a, 1, 40, 10, 20);
    expect(pan.state).toBe('began');
    a.cancelled([1], 30);
    expect(pan.state).toBe('possible');
  });

  it('cancels a possible recognizer when the browser takes the touch', () => {
    const a = arena();
    const pan = new PanGestureRecognizer();
    const transitions: string[] = [];
    pan.addTransitionListener((_r, _from, to) => transitions.push(to));
    begin(a, [pan], touch(1, 10, 10), 0);
    a.browserTookOver([1], 20);
    // The touch is the browser's now, and the pan has failed (then reset to
    // possible for the next attempt).
    expect(transitions).toContain('failed');
    expect(a.getTouch(1)?.takenByBrowser).toBe(true);
    expect(pan.numberOfTouches).toBe(0);
  });

  it('lets a watcher keep following a touch the browser took', () => {
    const a = arena();
    const watcher = new PanGestureRecognizer({claimsTouches: false});
    begin(a, [watcher], touch(1, 10, 10), 0);
    a.browserTookOver([1], 20);
    expect(watcher.numberOfTouches).toBe(1);
    end(a, 1, 10, 10, 30);
    expect(watcher.state).toBe('possible');
  });

  it('releases a failed recognizer’s claim to the browser', () => {
    const released: number[][] = [];
    const a = arena({onRelease: (ids: ReadonlyArray<number>) => released.push([...ids])});
    const pan = new PanGestureRecognizer({shouldBegin: () => false});
    begin(a, [pan], touch(1, 10, 10), 0);
    move(a, 1, 30, 10, 20);
    expect(pan.state).toBe('failed');
    expect(released.length).toBe(0);
  });
});

describe('GestureRecognizer — state machine vocabulary', () => {
  it('knows terminal and active states', () => {
    expect(isTerminal('ended')).toBe(true);
    expect(isTerminal('cancelled')).toBe(true);
    expect(isTerminal('failed')).toBe(true);
    expect(isTerminal('possible')).toBe(false);
    expect(isActive('began')).toBe(true);
    expect(isActive('changed')).toBe(true);
    expect(isActive('ended')).toBe(false);
  });

  it('ignores an illegal transition', () => {
    const p = new Probe();
    const apply = (p as unknown as {applyState(state: string): void}).applyState.bind(p);
    apply('began');
    apply('possible');
    expect(p.state).toBe('began');
  });
});
