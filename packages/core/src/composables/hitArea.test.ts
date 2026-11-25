// Copyright (c) Meta Platforms, Inc. and affiliates.
// 触摸命中区（utils/hitArea.ts）的 jsdom 单测。
//
// 官方没有发布 hitArea 的测试；本文件按官方语义逐条覆盖：
// - 纯几何：clampedHitInsets / groupGrowth / resolveHitTarget；
// - 活控件：coarse 门控、测量与写入、邻居裁剪、指针 coarse→fine 清零；
// - 按下竞争：落在扩展带、但更近邻居的点击被吞掉；更近自己的放行；
//   mouse 按下不武装检查；detail 0（键盘/AT）放行。

import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {
  INTERACTIVE_SELECTOR,
  MIN_TOUCH_TARGET,
  NO_HIT_INSETS,
  clampedHitInsets,
  groupGrowth,
  resetHitAreaForTests,
  resolveHitTarget,
  watchHitArea,
  writeHitInsets,
  type HitInsets,
  type HitRect,
} from './hitArea';
import {__resetSharedMutationObserversForTest} from './sharedMutationObserver';

// --- 测试环境打桩 -----------------------------------------------------------

let rafQueue: FrameRequestCallback[] = [];
let mqlListeners: Set<() => void> = new Set();
let coarse = false;
let mql: MediaQueryList;

function installMatchMedia(): void {
  mql = {
    matches: coarse,
    media: '(pointer: coarse)',
    onchange: null,
    addEventListener: (_type: string, listener: () => void) => {
      mqlListeners.add(listener);
    },
    removeEventListener: (_type: string, listener: () => void) => {
      mqlListeners.delete(listener);
    },
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  } as unknown as MediaQueryList;
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn(() => mql),
  });
}

function setCoarse(next: boolean): void {
  coarse = next;
  (mql as unknown as {matches: boolean}).matches = next;
  mqlListeners.forEach(listener => listener());
}

/** 刷一帧：跑掉当前排队的 rAF 回调与微任务。 */
async function flushFrame(): Promise<void> {
  const queued = rafQueue;
  rafQueue = [];
  for (const callback of queued) {
    callback(performance.now());
  }
  await Promise.resolve();
  await new Promise(resolve => setTimeout(resolve, 0));
}

function rect(left: number, top: number, width: number, height: number): HitRect {
  return {left, top, right: left + width, bottom: top + height};
}

function stubRect(element: Element, box: HitRect): void {
  const width = box.right - box.left;
  const height = box.bottom - box.top;
  element.getBoundingClientRect = () =>
    ({
      left: box.left,
      top: box.top,
      right: box.right,
      bottom: box.bottom,
      x: box.left,
      y: box.top,
      width,
      height,
      toJSON() {
        return this;
      },
    }) as DOMRect;
}

function makeButton(testId: string): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.testid = testId;
  button.textContent = testId;
  document.body.appendChild(button);
  return button;
}

function pointerEvent(
  type: 'pointerdown' | 'pointercancel',
  options: {x: number; y: number; pointerType?: string},
): Event {
  const event = new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: options.x,
    clientY: options.y,
  });
  Object.defineProperty(event, 'pointerType', {
    configurable: true,
    value: options.pointerType ?? 'touch',
  });
  return event;
}

function clickEvent(options: {
  x: number;
  y: number;
  detail?: number;
}): MouseEvent {
  return new MouseEvent('click', {
    bubbles: true,
    cancelable: true,
    detail: options.detail ?? 1,
    clientX: options.x,
    clientY: options.y,
  });
}

beforeEach(() => {
  rafQueue = [];
  mqlListeners = new Set();
  coarse = false;
  installMatchMedia();
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    rafQueue.push(callback);
    return rafQueue.length;
  });
  vi.stubGlobal('cancelAnimationFrame', () => {});
});

afterEach(() => {
  resetHitAreaForTests();
  __resetSharedMutationObserversForTest();
  document.body.innerHTML = '';
  vi.unstubAllGlobals();
  delete (window as {matchMedia?: unknown}).matchMedia;
  mqlListeners.clear();
  rafQueue = [];
});

// --- 纯几何 -----------------------------------------------------------------

describe('clampedHitInsets', () => {
  it('grows a small lone target toward 44px, centered', () => {
    const target = rect(0, 0, 30, 30);
    expect(clampedHitInsets(target, [], MIN_TOUCH_TARGET)).toEqual({
      top: 7,
      right: 7,
      bottom: 7,
      left: 7,
    });
  });

  it('returns no insets when the target is already big enough', () => {
    expect(clampedHitInsets(rect(0, 0, 44, 44), [])).toEqual(NO_HIT_INSETS);
    expect(clampedHitInsets(rect(0, 0, 60, 44), [])).toEqual(NO_HIT_INSETS);
  });

  it('stops a side at half the gap to a neighbour beside it', () => {
    const target = rect(0, 0, 30, 30);
    const neighbour = rect(34, 0, 30, 30);
    expect(clampedHitInsets(target, [neighbour])).toEqual({
      top: 7,
      right: 2,
      bottom: 7,
      left: 7,
    });
  });

  it('clamps only the larger gap side for a diagonal neighbour', () => {
    const target = rect(0, 0, 30, 30);
    // 对角邻居：x 间隙 4、y 间隙 10。挡间隙更大的一侧（bottom）。
    const neighbour = rect(34, 40, 30, 30);
    expect(clampedHitInsets(target, [neighbour])).toEqual({
      top: 7,
      right: 7,
      bottom: 5,
      left: 7,
    });
  });

  it('lets overlapping neighbours (ancestors, overlays) stop nothing', () => {
    const target = rect(10, 10, 30, 30);
    expect(clampedHitInsets(target, [rect(0, 0, 200, 200)])).toEqual({
      top: 7,
      right: 7,
      bottom: 7,
      left: 7,
    });
  });

  it('honours a full growth override (group box)', () => {
    const target = rect(0, 0, 30, 30);
    const full = {top: 0, right: 40, bottom: 0, left: 0};
    expect(clampedHitInsets(target, [rect(60, 0, 30, 30)], 44, full)).toEqual({
      top: 0,
      right: 15,
      bottom: 0,
      left: 0,
    });
  });
});

describe('groupGrowth', () => {
  it('returns no insets without members', () => {
    expect(groupGrowth(rect(0, 0, 100, 30), [])).toEqual(NO_HIT_INSETS);
  });

  it('grows an end member past the group and shrinks a side wider than it', () => {
    const group = rect(0, 0, 200, 30);
    const members = [rect(50, 0, 30, 30), rect(120, 0, 30, 30)];
    // 每个成员向 44 扩 7；组左右都比成员宽 50，因此左/右收缩为 -43。
    expect(groupGrowth(group, members)).toEqual({
      top: 7,
      right: -43,
      bottom: 7,
      left: -43,
    });
  });

  it('keeps the members targets when the group matches them', () => {
    const group = rect(0, 0, 60, 30);
    const members = [rect(0, 0, 30, 30), rect(30, 0, 30, 30)];
    // 组左右与端成员齐平：两侧都扩 7（两成员之间不留缝，但边缘仍向组外扩）。
    expect(groupGrowth(group, members)).toEqual({
      top: 7,
      right: 7,
      bottom: 7,
      left: 7,
    });
  });
});

describe('resolveHitTarget', () => {
  const rects = [rect(0, 0, 30, 30), rect(34, 0, 30, 30)];

  it('finds the nearest target inside its growth', () => {
    expect(resolveHitTarget(31, 15, rects)).toBe(0);
    expect(resolveHitTarget(33, 15, rects)).toBe(1);
  });

  it('is -1 outside every target growth', () => {
    expect(resolveHitTarget(31, 200, rects)).toBe(-1);
  });

  it('picks the nearer center when targets overlap', () => {
    const overlapping = [rect(0, 0, 40, 40), rect(20, 0, 40, 40)];
    expect(resolveHitTarget(24, 20, overlapping)).toBe(0);
    expect(resolveHitTarget(31, 20, overlapping)).toBe(1);
  });
});

describe('writeHitInsets', () => {
  it('writes the four custom properties in px', () => {
    const element = makeButton('a');
    writeHitInsets(element, {top: 1, right: 2.5, bottom: 3, left: 4});
    expect(element.style.getPropertyValue('--astryx-hit-inset-top')).toBe('1px');
    expect(element.style.getPropertyValue('--astryx-hit-inset-right')).toBe(
      '2.5px',
    );
    expect(element.style.getPropertyValue('--astryx-hit-inset-bottom')).toBe(
      '3px',
    );
    expect(element.style.getPropertyValue('--astryx-hit-inset-left')).toBe(
      '4px',
    );
  });
});

// --- 活控件（watchHitArea） -------------------------------------------------

describe('watchHitArea', () => {
  it('measures a lone control under a coarse pointer', async () => {
    coarse = true;
    (mql as unknown as {matches: boolean}).matches = true;
    const button = makeButton('a');
    stubRect(button, rect(0, 0, 30, 30));
    const onInsets = vi.fn();
    watchHitArea(button, onInsets);
    await flushFrame();
    expect(onInsets).toHaveBeenCalledTimes(1);
    expect(onInsets).toHaveBeenLastCalledWith({
      top: 7,
      right: 7,
      bottom: 7,
      left: 7,
    } satisfies HitInsets);
  });

  it('clamps against a neighbouring button read from the page', async () => {
    coarse = true;
    (mql as unknown as {matches: boolean}).matches = true;
    const a = makeButton('a');
    const b = makeButton('b');
    stubRect(a, rect(0, 0, 30, 30));
    stubRect(b, rect(34, 0, 30, 30));
    expect(document.querySelectorAll(INTERACTIVE_SELECTOR).length).toBe(2);
    const onInsets = vi.fn();
    watchHitArea(a, onInsets);
    await flushFrame();
    expect(onInsets).toHaveBeenLastCalledWith({
      top: 7,
      right: 2,
      bottom: 7,
      left: 7,
    });
  });

  it('does nothing under a fine pointer', async () => {
    const button = makeButton('a');
    stubRect(button, rect(0, 0, 30, 30));
    const onInsets = vi.fn();
    watchHitArea(button, onInsets);
    await flushFrame();
    expect(onInsets).not.toHaveBeenCalled();
  });

  it('delivers zero insets when the pointer turns fine', async () => {
    coarse = true;
    (mql as unknown as {matches: boolean}).matches = true;
    const button = makeButton('a');
    stubRect(button, rect(0, 0, 30, 30));
    const onInsets = vi.fn();
    watchHitArea(button, onInsets);
    await flushFrame();
    expect(onInsets).toHaveBeenLastCalledWith({
      top: 7,
      right: 7,
      bottom: 7,
      left: 7,
    });
    setCoarse(false);
    await flushFrame();
    expect(onInsets).toHaveBeenLastCalledWith(NO_HIT_INSETS);
  });

  it('stops measuring after the returned stop runs', async () => {
    coarse = true;
    (mql as unknown as {matches: boolean}).matches = true;
    const button = makeButton('a');
    stubRect(button, rect(0, 0, 30, 30));
    const onInsets = vi.fn();
    const stop = watchHitArea(button, onInsets);
    await flushFrame();
    stop();
    onInsets.mockClear();
    stubRect(button, rect(0, 0, 60, 60));
    await flushFrame();
    expect(onInsets).not.toHaveBeenCalled();
  });
});

// --- 按下竞争（点击落在扩展带） ---------------------------------------------

describe('hit area press competition', () => {
  async function measureDiagonalPair(): Promise<{
    a: HTMLButtonElement;
    b: HTMLButtonElement;
    stop: () => void;
  }> {
    coarse = true;
    (mql as unknown as {matches: boolean}).matches = true;
    const a = makeButton('a');
    const b = makeButton('b');
    stubRect(a, rect(0, 0, 30, 30));
    stubRect(b, rect(34, 34, 30, 30));
    const stop = watchHitArea(a, vi.fn());
    await flushFrame();
    return {a, b, stop};
  }

  it('swallows a tap in the band that is nearer the diagonal neighbour', async () => {
    const {a, stop} = await measureDiagonalPair();
    // (32, 36) 落在 a 扩展后的角（right +2 / bottom +7 内），但离 b 更近。
    a.dispatchEvent(pointerEvent('pointerdown', {x: 32, y: 36}));
    const click = clickEvent({x: 32, y: 36});
    a.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    stop();
  });

  it('lets a tap in the band that is nearest the control through', async () => {
    const {a, stop} = await measureDiagonalPair();
    a.dispatchEvent(pointerEvent('pointerdown', {x: 31, y: 15}));
    const click = clickEvent({x: 31, y: 15});
    a.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(false);
    stop();
  });

  it('does not arm the check for a mouse press', async () => {
    const {a, stop} = await measureDiagonalPair();
    a.dispatchEvent(
      pointerEvent('pointerdown', {x: 32, y: 36, pointerType: 'mouse'}),
    );
    const click = clickEvent({x: 32, y: 36});
    a.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(false);
    stop();
  });

  it('lets keyboard/AT activation (detail 0) through', async () => {
    const {a, stop} = await measureDiagonalPair();
    a.dispatchEvent(pointerEvent('pointerdown', {x: 32, y: 36}));
    const click = clickEvent({x: 32, y: 36, detail: 0});
    a.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(false);
    stop();
  });

  it('disarms a check when pointercancel arrives', async () => {
    const {a, stop} = await measureDiagonalPair();
    a.dispatchEvent(pointerEvent('pointerdown', {x: 32, y: 36}));
    a.dispatchEvent(pointerEvent('pointercancel', {x: 32, y: 36}));
    const click = clickEvent({x: 32, y: 36});
    a.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(false);
    stop();
  });
});
