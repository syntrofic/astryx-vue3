// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file rideKeyboard.test.ts
 * @input composables/rideKeyboard.ts 移植
 * @output 键盘 slide 的 ride 曲线（从 transition.start 起算、按 transition 曲线）、
 *   非动画 / 已结束 slide 的立即落位、Reduce Motion 下不移动
 */

import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {createMotionEngine, type Animator, type MotionHandle} from '../motion/animator';
import type {KeyboardTransition} from './keyboardModel';
import {rideKeyboard} from './rideKeyboard';

const originalMatchMedia = window.matchMedia;

function stubMatchMedia(matches: {
  reducedMotion?: boolean;
  coarse?: boolean;
}): void {
  window.matchMedia = ((query: string) => ({
    matches:
      (matches.reducedMotion === true &&
        query.includes('prefers-reduced-motion')) ||
      (matches.coarse === true && query.includes('pointer: coarse')),
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
}

beforeEach(() => {
  document.body.innerHTML = '';
});

afterEach(() => {
  vi.restoreAllMocks();
  window.matchMedia = originalMatchMedia;
  document.body.innerHTML = '';
});

function driven(): {
  animator: Animator;
  flush(ms: number): void;
} {
  const el = document.createElement('div');
  document.body.appendChild(el);
  // ride 以 `transition.start`（document timeline，performance.now）为起点，
  // 所以测试时钟也从 performance.now() 起步。
  let time = performance.now();
  const frames: Array<() => void> = [];
  const animator = createMotionEngine(el, {
    now: () => time,
    requestFrame: callback => {
      frames.push(callback);
      return frames.length;
    },
  });
  return {
    animator,
    flush(ms: number) {
      time += ms;
      for (const callback of frames.splice(0)) {
        callback();
      }
    },
  };
}

/** 一个刚发布的 Gboard slide（从 `performance.now()` 起算）。 */
function transition(
  overrides: Partial<KeyboardTransition> = {},
): KeyboardTransition {
  const start = performance.now();
  return {
    kind: 'show',
    from: 0,
    to: 300,
    start,
    velocity: 0,
    animated: true,
    predicted: false,
    curve: {durationMs: 200, points: [0.1, 0, 0, 1]},
    ...overrides,
  };
}

async function settled(handle: MotionHandle): Promise<boolean> {
  return handle.finished;
}

describe('rideKeyboard', () => {
  it('按键盘自己的曲线从 transition.start 骑到目标（Gboard slide）', async () => {
    vi.spyOn(performance, 'now').mockReturnValue(performance.now());
    const driver = driven();
    const {animator} = driver;
    const handle = rideKeyboard(animator, {y: -300}, transition());
    expect(handle).not.toBeNull();
    // 起点仍在原位（ride 从 transition.start 起算，而不是调用时刻）。
    expect(animator.get('y')).toBe(0);
    driver.flush(100);
    const midway = animator.get('y');
    expect(midway).toBeLessThan(0);
    expect(midway).toBeGreaterThan(-300);
    // 曲线前快后缓：100ms（ease(0.5)）应已走完一半以上。
    expect(midway).toBeLessThan(-150);
    driver.flush(120);
    driver.flush(60);
    expect(animator.get('y')).toBe(-300);
    expect(await settled(handle as MotionHandle)).toBe(true);
  });

  it('非动画 transition 立即落位并返回 null', () => {
    const {animator} = driven();
    const handle = rideKeyboard(
      animator,
      {y: -300},
      transition({animated: false, curve: null}),
    );
    expect(handle).toBeNull();
    expect(animator.get('y')).toBe(-300);
  });

  it('slide 已结束（调用晚到）立即落位', () => {
    const {animator} = driven();
    const handle = rideKeyboard(
      animator,
      {y: -300},
      transition({start: performance.now() - 500}),
    );
    expect(handle).toBeNull();
    expect(animator.get('y')).toBe(-300);
  });

  it('entrance：Reduce Motion 下立即落位并淡入', () => {
    stubMatchMedia({reducedMotion: true, coarse: true});
    const {animator} = driven();
    rideKeyboard(animator, {y: -300}, transition(), {entrance: true});
    expect(animator.get('y')).toBe(-300);
    // 交叉淡化从透明开始（animator 的 entrance 政策）。
    expect(animator.get('opacity')).toBeLessThan(1);
  });

  it('Reduce Motion（非 entrance）：位移不播，只在透明时落位', () => {
    stubMatchMedia({reducedMotion: true, coarse: true});
    const driver = driven();
    const {animator} = driver;
    rideKeyboard(animator, {y: -300}, transition());
    expect(animator.get('y')).toBe(0);
    driver.flush(120);
    expect(animator.get('y')).toBe(-300);
    expect(animator.get('opacity')).toBeLessThan(1);
  });

  it('多个属性一起骑（x 与 y）', () => {
    const {animator} = driven();
    rideKeyboard(animator, {x: 20, y: -300}, transition());
    expect(animator.get('x')).toBe(0);
    expect(animator.get('y')).toBe(0);
  });

  it('细指针 + Reduce Motion：立即落位（instant）', () => {
    stubMatchMedia({reducedMotion: true});
    const {animator} = driven();
    rideKeyboard(animator, {y: -300}, transition());
    expect(animator.get('y')).toBe(-300);
  });
});
