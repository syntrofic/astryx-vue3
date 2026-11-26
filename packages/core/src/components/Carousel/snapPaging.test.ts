// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file snapPaging.test.ts
 * @output SnapPaging 手势实现的行为锁定：官方运动数学（投影/停止点/分页 settle/
 *   橡皮筋）、UIKit 速度滤波、触控板 wheel 分段与 lift 检测、指针拖拽握手、
 *   held-row translate、速度→停止点、惯性 settle、hand-back 与 Carousel 集成
 * @position 契约 §7；官方 `src/SnapPaging/*` + `src/gestures/*` + `src/motion/*`
 *   的移植验收（jsdom 无 TouchEvent 语义，用 PointerEvent 模拟触摸/笔）
 *
 * 运行：`node_modules/.bin/vitest run packages/core/src/components/Carousel`
 */

import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {defineComponent, h, nextTick, type Component} from 'vue';
import {mount} from '@vue/test-utils';

import Carousel from './Carousel.vue';
import {getGestureHost} from '../../composables/gestures';
import {useSnapPaging} from './useSnapPaging';
import {
  UIKIT,
  VelocityTracker,
  WheelSegmenter,
  createPagingGestures,
  pagingSettleVelocity,
  projectDistance,
  resolveSnapPoint,
  rubberBand,
  scrollTypeOf,
  selectSnapPoint,
  solveAnimatedPageScroll,
  solvePaging,
} from './gestures';
import {
  attachSnapPaging,
  moveHeldSnapPaging,
  moveSnapPaging,
  snapPages,
  type HeldRow,
  type SnapPaging,
} from './snapPagingValue';

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------

function rect(left: number, width: number): DOMRect {
  return {
    left,
    right: left + width,
    top: 0,
    bottom: 10,
    width,
    height: 10,
    x: left,
    y: 0,
    toJSON: () => ({}),
  } as DOMRect;
}

interface RowFixture {
  readonly row: HTMLElement;
  readonly children: HTMLElement[];
  readonly scrollTo: ReturnType<typeof vi.fn>;
}

/** jsdom 不做布局：手工给行与 items 写 scroll 尺寸与 rect。 */
function makeRow(
  options: {count?: number; itemWidth?: number; viewport?: number} = {},
): RowFixture {
  const count = options.count ?? 4;
  const itemWidth = options.itemWidth ?? 100;
  const viewport = options.viewport ?? 100;
  const row = document.createElement('div');
  document.body.appendChild(row);
  const children: HTMLElement[] = [];
  for (let i = 0; i < count; i++) {
    const child = document.createElement('div');
    child.textContent = `item ${i}`;
    Object.defineProperty(child, 'offsetWidth', {
      configurable: true,
      value: itemWidth,
    });
    child.getBoundingClientRect = () => rect(i * itemWidth, itemWidth);
    row.appendChild(child);
    children.push(child);
  }
  row.getBoundingClientRect = () => rect(0, viewport);
  Object.defineProperty(row, 'scrollWidth', {
    configurable: true,
    value: count * itemWidth,
  });
  Object.defineProperty(row, 'clientWidth', {
    configurable: true,
    value: viewport,
  });
  Object.defineProperty(row, 'scrollLeft', {
    configurable: true,
    writable: true,
    value: 0,
  });
  const scrollTo = vi.fn((opts: ScrollToOptions) => {
    if (opts.left != null) {
      row.scrollLeft = opts.left;
    }
  });
  (row as unknown as {scrollTo: unknown}).scrollTo = scrollTo;
  return {row, children, scrollTo};
}

/** 让 rAF 驱动的每帧动画推进 `count` 帧（16ms/帧）。 */
async function frames(count: number): Promise<void> {
  for (let i = 0; i < count; i++) {
    await vi.advanceTimersByTimeAsync(16);
    await nextTick();
  }
}

function pointer(
  target: EventTarget,
  type: 'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel',
  clientX: number,
  options: {pointerType?: string; pointerId?: number; clientY?: number; time?: number} = {},
): void {
  const pointerType = options.pointerType ?? 'touch';
  const pointerId = options.pointerId ?? 1;
  const done = type === 'pointerup' || type === 'pointercancel';
  const event = new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    pointerId,
    pointerType,
    isPrimary: true,
    clientX,
    clientY: options.clientY ?? 10,
    button: done ? -1 : 0,
    buttons: done ? 0 : 1,
  });
  Object.defineProperty(event, 'timeStamp', {value: options.time ?? Date.now()});
  target.dispatchEvent(event);
}

/** 一次触摸拖拽：按下 → 分步移动 → 抬起。 */
async function dragTouch(
  row: HTMLElement,
  fromX: number,
  toX: number,
  options: {steps?: number; stepMs?: number; restBeforeUp?: number} = {},
): Promise<void> {
  const steps = options.steps ?? 3;
  const stepMs = options.stepMs ?? 16;
  // Match the shared host's monotonic clock. jsdom and Vitest fake time have
  // different origins and can otherwise collapse the moves into one sample.
  let time = getGestureHost(row.ownerDocument).arena.now();
  pointer(row, 'pointerdown', fromX, {time});
  for (let i = 1; i <= steps; i++) {
    await vi.advanceTimersByTimeAsync(stepMs);
    time += stepMs;
    pointer(row, 'pointermove', fromX + ((toX - fromX) * i) / steps, {time});
  }
  if (options.restBeforeUp != null) {
    await vi.advanceTimersByTimeAsync(options.restBeforeUp);
    time += options.restBeforeUp;
  }
  pointer(row, 'pointerup', toX, {time});
}

/** 合成一个触控板 wheel（jsdom 不提供 legacy wheelDelta* 字段）。 */
function trackpadWheel(init: {
  deltaX?: number;
  deltaY?: number;
  shiftKey?: boolean;
  deltaMode?: number;
}): WheelEvent {
  const deltaX = init.deltaX ?? 0;
  const deltaY = init.deltaY ?? 0;
  const event = new WheelEvent('wheel', {
    deltaX,
    deltaY,
    deltaMode: init.deltaMode ?? 0,
    shiftKey: init.shiftKey ?? false,
    bubbles: true,
    cancelable: true,
  });
  // 官方 scrollTypeOf 用 legacy 字段识别触控板：delta × 3，且非整 tick。
  Object.defineProperty(event, 'wheelDeltaX', {value: -3 * deltaX});
  Object.defineProperty(event, 'wheelDeltaY', {value: -3 * deltaY});
  return event;
}

/** 鼠标 notched wheel（无 legacy 连续签名）。 */
function mouseWheel(init: {
  deltaX?: number;
  deltaY?: number;
  shiftKey?: boolean;
}): WheelEvent {
  return new WheelEvent('wheel', {
    deltaX: init.deltaX ?? 0,
    deltaY: init.deltaY ?? 0,
    deltaMode: 0,
    shiftKey: init.shiftKey ?? false,
    bubbles: true,
    cancelable: true,
  });
}

function translateX(el: Element): number {
  const text = (el as HTMLElement).style.getPropertyValue('translate');
  return Number.parseFloat(text) || 0;
}

function lastScrollLeft(scrollTo: ReturnType<typeof vi.fn>): number | undefined {
  const call = scrollTo.mock.calls[scrollTo.mock.calls.length - 1]?.[0] as
    | ScrollToOptions
    | undefined;
  return call?.left;
}

/** 结束残留拖拽，让窗口监听器在 fake timer 清理前移除。 */
function cancelPointer(pointerId = 1): void {
  window.dispatchEvent(
    new PointerEvent('pointercancel', {
      bubbles: true,
      pointerId,
      pointerType: 'touch',
      clientX: 0,
      clientY: 10,
    }),
  );
}

// ===========================================================================
// 1. 运动数学（官方 motion/projection.ts + resolveSnapPoint.ts + paging.ts）
// ===========================================================================

describe('SnapPaging — 官方运动数学', () => {
  it('projectDistance 是 WWDC18 投影；慢释放就近、平局朝速度方向', () => {
    expect(projectDistance(1000)).toBeCloseTo(499, 5);
    expect(projectDistance(0)).toBe(0);
    expect(() => projectDistance(1, 1)).toThrow(RangeError);

    expect(selectSnapPoint([0, 100], {position: 50, velocity: 0}).index).toBe(0);
    expect(selectSnapPoint([0, 100], {position: 50, velocity: 600}).index).toBe(1);
  });

  it('resolveSnapPoint：慢释放取投影最近；flick 至少前进一格；回拖回起点；maxSteps=1', () => {
    const points = [0, 100, 200, 300];
    expect(
      resolveSnapPoint({points, position: 60, velocity: 0, flickThreshold: 300})
        .index,
    ).toBe(1);
    // 慢速带投影（0.1s，minSpeed 250）：1200px/s 投影 ≈ 120px → 200。
    expect(
      resolveSnapPoint({
        points,
        position: 60,
        velocity: 1200,
        flickThreshold: 100000,
        projection: {seconds: 0.1, minSpeed: 250},
      }).index,
    ).toBe(2);
    // 无投影时按释放位置判定（最近 0），flick 再至少推进一格 → 1。
    expect(
      resolveSnapPoint({points, position: 6, velocity: 300, flickThreshold: 300})
        .index,
    ).toBe(1);
    // 带投影时按投影位置判定：1600px/s 投影 ≈160 → 200（flick 不再降低目标）。
    expect(
      resolveSnapPoint({
        points,
        position: 6,
        velocity: 1600,
        flickThreshold: 300,
        projection: {seconds: 0.1, minSpeed: 250},
      }).index,
    ).toBe(2);
    // 负向 flick：位置 240 最近的停止点是 200（flick 不会跨过它）。
    expect(
      resolveSnapPoint({
        points,
        position: 240,
        velocity: -300,
        flickThreshold: 300,
      }).index,
    ).toBe(2);
    // 回拖：位置 60、速度朝起点 0 → 回到 0。
    expect(
      resolveSnapPoint({
        points,
        position: 60,
        velocity: -500,
        flickThreshold: 300,
        start: 0,
        fromIndex: 0,
        maxSteps: 1,
      }).index,
    ).toBe(0);
    // 一次释放最多跨一格（从 0 出发到不了 2）。
    expect(
      resolveSnapPoint({
        points,
        position: 150,
        velocity: 3000,
        flickThreshold: 300,
        fromIndex: 0,
        maxSteps: 1,
      }).index,
    ).toBe(1);
  });

  it('pagingSettleVelocity 对低于 velocityFloor 的释放速度归零', () => {
    expect(pagingSettleVelocity(0)).toBe(0);
    expect(pagingSettleVelocity(224)).toBe(0);
    expect(pagingSettleVelocity(225)).toBe(225);
    expect(pagingSettleVelocity(-400)).toBe(-400);
    expect(UIKIT.scroll.decelerationRate).toBe(0.998);
  });

  it('solvePaging 精确落到目标，起始速度约为释放速度的 96%', () => {
    const curve = solvePaging({from: 0, velocity: 1000, to: 100});
    expect(curve.steps).toBeGreaterThan(0);
    expect(curve.duration).toBeGreaterThan(0.1);
    expect(curve.duration).toBeLessThan(2);
    expect(curve.at(0)).toBe(0);
    expect(curve.at(curve.duration)).toBe(100);
    expect(curve.velocity(0)).toBeCloseTo(1000 * 0.96, 0);
    for (let i = 0; i <= 10; i++) {
      const value = curve.at((curve.duration * i) / 10);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(100);
    }
  });

  it('solveAnimatedPageScroll 是 0.3s 正弦缓动，端点精确', () => {
    const curve = solveAnimatedPageScroll({from: 0, to: 200});
    expect(curve.duration).toBeCloseTo(0.3, 5);
    expect(curve.at(0)).toBe(0);
    expect(curve.at(0.15)).toBeCloseTo(100, 0);
    expect(curve.at(0.3)).toBe(200);
    expect(curve.velocity(0)).toBe(0);
    expect(curve.velocity(0.3)).toBe(0);
  });

  it('rubberBand 边缘斜率 0.55、永不越过 dimension', () => {
    expect(rubberBand(1, 100)).toBeCloseTo(0.55, 2);
    expect(rubberBand(100000, 100)).toBeLessThan(100);
    expect(rubberBand(-20, 100)).toBeCloseTo(-rubberBand(20, 100), 10);
  });

  it('snapPages：每个 item 一个停止点（rect + scroll-padding，clamp 到 travel）', () => {
    const {row} = makeRow();
    expect(snapPages(row, 0, 300).stops).toEqual([0, 100, 200, 300]);
    // 末页规则：最后一个停止点若与 end 对齐、且间距明显小于上一档，
    // 该页与前一页合并（官方 end page 语义），skipped 返回被跳过的 item。
    expect(snapPages(row, 0, 300).skipped).toEqual([]);
  });
});

// ===========================================================================
// 2. 速度滤波 + wheel 识别（官方 VelocityTracker / wheelSegmenter）
// ===========================================================================

describe('SnapPaging — UIKit 速度滤波与 wheel 识别', () => {
  it('VelocityTracker：pan = 0.2×当前 + 0.8×上一；scroll 释放 = 0.25/0.75', () => {
    const tracker = new VelocityTracker();
    tracker.add(0, 0, 0);
    tracker.add(10, 0, 10); // 1000 px/s
    tracker.add(30, 0, 20); // 2000 px/s
    expect(tracker.velocity().x).toBeCloseTo(1200, 6);
    expect(tracker.scrollVelocity(25).x).toBeCloseTo(1050, 6);
    // 静止超过 stillness → 释放 0。
    expect(tracker.scrollVelocity(80).x).toBe(0);
    const one = new VelocityTracker();
    one.add(0, 0, 0);
    one.add(10, 0, 10);
    expect(one.scrollVelocity(10).x).toBe(0);
  });

  it('scrollTypeOf：触控板 continuous，鼠标 notched / shift / line 为 discrete', () => {
    expect(scrollTypeOf(trackpadWheel({deltaX: 12.5}))).toBe('continuous');
    expect(scrollTypeOf(trackpadWheel({deltaY: 3.25}))).toBe('continuous');
    expect(scrollTypeOf(mouseWheel({deltaY: 100}))).toBe('discrete');
    expect(scrollTypeOf(mouseWheel({deltaY: 1}))).toBe('discrete');
    expect(scrollTypeOf(trackpadWheel({deltaX: 12.5, shiftKey: true}))).toBe(
      'discrete',
    );
    expect(scrollTypeOf(trackpadWheel({deltaX: 12.5, deltaMode: 1}))).toBe(
      'discrete',
    );
  });

  it('WheelSegmenter：连续 shrinking delta run 触发手指抬起（lift）', () => {
    const segmenter = new WheelSegmenter();
    const first = segmenter.push(0, -24, 220, true);
    expect(first.boundary).toBe('first');
    expect(first.liftNow).toBe(false);
    const push = (time: number, delta: number) =>
      segmenter.push(time, delta, 220, true);
    push(16, -24);
    push(32, -24);
    const lifts = [
      push(48, -22),
      push(64, -18),
      push(80, -13),
      push(96, -9),
    ];
    expect(lifts.some(segment => segment.liftNow)).toBe(true);
    // momentum 阶段的暂停（>=50ms）开启新手势（gap boundary）。
    expect(segmenter.push(400, -24, 220, true).boundary).toBe('gap');
    // finger 阶段的暂停（>=idleMs）是 idle boundary。
    const fresh = new WheelSegmenter();
    fresh.push(0, -24, 220, true);
    expect(fresh.push(300, -24, 220, true).boundary).toBe('idle');
  });
});

// ===========================================================================
// 3. 指针拖拽手势（官方 PanGestureRecognizer 语义投影）
// ===========================================================================

describe('SnapPaging — 指针拖拽手势', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('越过 10px 迟滞后接管，translation 不含迟滞距离', () => {
    const {row} = makeRow();
    const begins: string[] = [];
    const changes: number[] = [];
    const ends: Array<[number, string]> = [];
    const controller = createPagingGestures(row, {
      onBegin: input => begins.push(input),
      onChange: translation => changes.push(translation),
      onEnd: (velocity, input) => ends.push([velocity, input]),
    });

    pointer(row, 'pointerdown', 100);
    pointer(window, 'pointermove', 106); // 6px：未开始
    expect(begins).toEqual([]);
    pointer(window, 'pointermove', 112); // 12px：开始，迟滞 10 被吞掉
    expect(begins).toEqual(['touch']);
    expect(changes).toEqual([2]);
    pointer(window, 'pointermove', 120); // 继续：translation 10
    expect(changes[changes.length - 1]).toBe(10);
    pointer(window, 'pointerup', 120);
    expect(ends.length).toBe(1);
    expect(ends[0]?.[1]).toBe('touch');
    controller.destroy();
  });

  it('垂直主导的拖拽失败、不接管', () => {
    const {row} = makeRow();
    const begins: string[] = [];
    const controller = createPagingGestures(row, {
      onBegin: input => begins.push(input),
    });
    pointer(row, 'pointerdown', 100);
    pointer(window, 'pointermove', 104, {clientY: 30});
    pointer(window, 'pointermove', 112, {clientY: 40});
    expect(begins).toEqual([]);
    pointer(window, 'pointerup', 112, {clientY: 40});
    controller.destroy();
  });

  it('mouse 拖拽不接管（官方 allowedPointerTypes: touch/pen）', () => {
    const {row} = makeRow();
    const begins: string[] = [];
    const controller = createPagingGestures(row, {
      onBegin: input => begins.push(input),
    });
    pointer(row, 'pointerdown', 100, {pointerType: 'mouse'});
    pointer(window, 'pointermove', 160, {pointerType: 'mouse'});
    pointer(window, 'pointerup', 160, {pointerType: 'mouse'});
    expect(begins).toEqual([]);
    controller.destroy();
  });

  it('pen 与 touch 一样接管（pointerType 原样上报）', () => {
    const {row} = makeRow();
    const begins: string[] = [];
    const controller = createPagingGestures(row, {
      onBegin: input => begins.push(input),
    });
    pointer(row, 'pointerdown', 100, {pointerType: 'pen'});
    pointer(window, 'pointermove', 120, {pointerType: 'pen'});
    expect(begins).toEqual(['pen']);
    pointer(window, 'pointerup', 120, {pointerType: 'pen'});
    controller.destroy();
  });

  it('释放速度按 UIKit 滤波（快速轻扫产生显著 px/s）', () => {
    const {row} = makeRow();
    const ends: Array<[number, string]> = [];
    const controller = createPagingGestures(row, {
      onEnd: (velocity, input) => ends.push([velocity, input]),
    });
    pointer(row, 'pointerdown', 100);
    return (async () => {
      await vi.advanceTimersByTimeAsync(16);
      pointer(window, 'pointermove', 80);
      await vi.advanceTimersByTimeAsync(16);
      pointer(window, 'pointermove', 40);
      pointer(window, 'pointerup', 40);
      expect(ends.length).toBe(1);
      expect(ends[0]?.[0] ?? 0).toBeLessThan(-500);
      controller.destroy();
    })();
  });
});

// ===========================================================================
// 4. 触控板 wheel（官方 GestureHost wheel 输入 + WheelSegmenter）
// ===========================================================================

describe('SnapPaging — 触控板 wheel', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('continuous 横向 wheel 接管：preventDefault + translate，结束落到最近停止点', async () => {
    const {row, children, scrollTo} = makeRow();
    const paging = useSnapPaging();
    const detach = attachSnapPaging(paging, row);

    // 12.5px 的连续 delta（非鼠标 tick）：第 1 个事件越过 10px 迟滞并接管。
    const wheel = trackpadWheel({deltaX: 12.5});
    row.dispatchEvent(wheel);
    expect(wheel.defaultPrevented).toBe(true);
    expect(row.style.getPropertyValue('scroll-snap-type')).toBe('none');
    // 累计 5 个事件：位移 52.5，越过半页。
    for (let i = 0; i < 4; i++) {
      await vi.advanceTimersByTimeAsync(16);
      row.dispatchEvent(trackpadWheel({deltaX: 12.5}));
    }
    expect(translateX(children[0] as Element)).toBeCloseTo(-52.5, 1);

    // 停止 220ms 以上：以“静止”释放，落到最近停止点（100）。
    await vi.advanceTimersByTimeAsync(240);
    await frames(40);
    expect(lastScrollLeft(scrollTo)).toBe(100);
    detach();
  });

  it('鼠标 notched wheel 不接管、不 preventDefault', () => {
    const {row} = makeRow();
    const paging = useSnapPaging();
    const detach = attachSnapPaging(paging, row);
    const wheel = mouseWheel({deltaX: 100});
    row.dispatchEvent(wheel);
    expect(wheel.defaultPrevented).toBe(false);
    expect(row.style.getPropertyValue('scroll-snap-type')).toBe('');
    detach();
  });
});

// ===========================================================================
// 5. 加装到行上：held-row / 速度→停止点 / 惯性 settle / hand-back
// ===========================================================================

describe('SnapPaging — held-row 与 settle', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('attach 后 moveHeld=false；move 接管（snap-type none、children translate、onHeld、原生位置不动）', async () => {
    const {row, children, scrollTo} = makeRow();
    const held: Array<HeldRow | null> = [];
    const paging = useSnapPaging();
    const detach = attachSnapPaging(paging, row, value => held.push(value));

    expect(moveHeldSnapPaging(row, () => 0)).toBe(false);
    expect(moveSnapPaging(row, () => 100)).toBe(true);

    expect(row.scrollLeft).toBe(0);
    expect(row.style.getPropertyValue('scroll-snap-type')).toBe('none');
    expect(translateX(children[0] as Element)).toBeCloseTo(0, 1);
    expect(held.length).toBeGreaterThan(0);
    expect(held[held.length - 1]?.offset ?? 1).toBeCloseTo(0, 5);
    expect(held[held.length - 1]?.travel).toBe(300);

    await frames(6);
    const shown = held[held.length - 1];
    expect(shown).not.toBeNull();
    expect(shown?.offset ?? 0).toBeGreaterThan(0);
    expect(shown?.offset ?? 0).toBeLessThan(100);
    // follow 每帧从 lead child 的动画器读位置，和动画器的一帧写入相比会
    // 落后一帧（官方同样按“已呈现”值报告），所以按一帧位移容差比较。
    expect(translateX(children[0] as Element)).toBeLessThan(0);
    expect(
      Math.abs(Math.abs(translateX(children[0] as Element)) - (shown?.offset ?? 0)),
    ).toBeLessThan(15);
    expect(row.scrollLeft).toBe(0);

    await frames(40);
    expect(lastScrollLeft(scrollTo)).toBe(100);
    expect(row.style.getPropertyValue('scroll-snap-type')).toBe('');
    expect(translateX(children[0] as Element)).toBe(0);
    expect(held[held.length - 1]).toBeNull();
    expect(held[held.length - 2]).toEqual({offset: 100, travel: 300});
    detach();
  });

  it('触摸慢拖 60px 后静止释放：落到下一页（最近停止点）', async () => {
    const {row, children, scrollTo} = makeRow();
    const paging = useSnapPaging();
    const detach = attachSnapPaging(paging, row);
    await dragTouch(row, 80, 10, {steps: 3, restBeforeUp: 200});

    expect(row.style.getPropertyValue('scroll-snap-type')).toBe('none');
    await frames(60);
    expect(lastScrollLeft(scrollTo)).toBe(100);
    expect(translateX(children[0] as Element)).toBe(0);
    detach();
  });

  it('快速轻扫（flick ≥ advanceSpeed）从任意位置至少前进一页', async () => {
    const {row, scrollTo} = makeRow();
    const paging = useSnapPaging();
    const detach = attachSnapPaging(paging, row);
    await dragTouch(row, 80, 35, {steps: 3, stepMs: 16});
    await frames(60);
    expect(lastScrollLeft(scrollTo)).toBe(100);
    detach();
  });

  it('held 时 moveHeld 返回 true 并移动到最近停止点', async () => {
    const {row, scrollTo} = makeRow();
    const paging = useSnapPaging();
    const detach = attachSnapPaging(paging, row);
    expect(moveSnapPaging(row, () => 100)).toBe(true);
    // settle 期间行仍被持有：moveHeld 可把目标改到最近停止点 200。
    expect(moveHeldSnapPaging(row, () => 200)).toBe(true);
    await frames(40);
    expect(lastScrollLeft(scrollTo)).toBe(200);
    detach();
  });

  it('pages:"item" 与 "view" 的页列表不同（view 一屏一项）', async () => {
    const view = makeRow({count: 4, itemWidth: 100, viewport: 200});
    const item = makeRow({count: 4, itemWidth: 100, viewport: 200});
    const detachView = attachSnapPaging(useSnapPaging(), view.row);
    const detachItem = attachSnapPaging(useSnapPaging({pages: 'item'}), item.row);

    // 慢拖到 60：item 页最近 100；view 页（[0,200,300]）最近 0 → 回 0。
    await dragTouch(view.row, 100, 30, {steps: 2, restBeforeUp: 200});
    await dragTouch(item.row, 100, 30, {steps: 2, restBeforeUp: 200});
    await frames(60);
    expect(lastScrollLeft(item.scrollTo)).toBe(100);
    expect(lastScrollLeft(view.scrollTo) ?? NaN).toBeCloseTo(0, 5);
    detachView();
    detachItem();
  });

  it('detach 还原行与 items（translate / snap-type / touch-action）', () => {
    const {row, children} = makeRow();
    const paging = useSnapPaging();
    const detach = attachSnapPaging(paging, row);
    expect(row.getAttribute('data-astryx-touch-action')).toBe('pan-y pinch-zoom');
    moveSnapPaging(row, () => 100);
    expect(translateX(children[0] as Element)).toBe(0);
    detach();
    expect(row.hasAttribute('data-astryx-touch-action')).toBe(false);
    expect(row.style.getPropertyValue('scroll-snap-type')).toBe('');
    expect(translateX(children[0] as Element)).toBe(0);
  });
});

// ===========================================================================
// 6. Carousel 集成：followShown 与 held-row 期间按钮状态
// ===========================================================================

function setScrollMetrics(
  el: HTMLElement,
  metrics: {scrollWidth?: number; clientWidth?: number; scrollLeft?: number},
): void {
  if (metrics.scrollWidth !== undefined) {
    Object.defineProperty(el, 'scrollWidth', {
      configurable: true,
      value: metrics.scrollWidth,
    });
  }
  if (metrics.clientWidth !== undefined) {
    Object.defineProperty(el, 'clientWidth', {
      configurable: true,
      value: metrics.clientWidth,
    });
  }
  if (metrics.scrollLeft !== undefined) {
    Object.defineProperty(el, 'scrollLeft', {
      configurable: true,
      writable: true,
      value: metrics.scrollLeft,
    });
  }
  el.dispatchEvent(new Event('scroll'));
}

async function mountPagedCarousel(): Promise<{
  wrapper: ReturnType<typeof mount>;
  scroller: HTMLElement;
  scrollTo: ReturnType<typeof vi.fn>;
}> {
  const Host = defineComponent({
    setup() {
      const paging: SnapPaging = useSnapPaging();
      return () =>
        h(
          Carousel as Component,
          {hasSnap: paging},
          {
            default: () => [
              h('div', 'Slide A'),
              h('div', 'Slide B'),
              h('div', 'Slide C'),
              h('div', 'Slide D'),
            ],
          },
        );
    },
  });
  const wrapper = mount(Host);
  await nextTick();
  const scroller = wrapper.get('.astryx-carousel-scroller').element as HTMLElement;
  scroller.getBoundingClientRect = () => rect(0, 100);
  Array.from(scroller.children).forEach((child, index) => {
    (child as HTMLElement).getBoundingClientRect = () => rect(index * 100, 100);
    Object.defineProperty(child, 'offsetWidth', {
      configurable: true,
      value: 100,
    });
  });
  const scrollTo = vi.fn((opts: ScrollToOptions) => {
    if (opts.left != null) {
      scroller.scrollLeft = opts.left;
    }
  });
  (scroller as unknown as {scrollTo: unknown}).scrollTo = scrollTo;
  setScrollMetrics(scroller, {scrollWidth: 400, clientWidth: 100, scrollLeft: 0});
  await nextTick();
  return {wrapper, scroller, scrollTo};
}

describe('SnapPaging — Carousel 集成', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('按钮移动：接管 held-row，期间 followShown 更新边缘，hand-back 后落到停止点', async () => {
    const {wrapper, scroller, scrollTo} = await mountPagedCarousel();
    let buttons = wrapper.findAll('button.astryx-button');
    expect(buttons[0]?.attributes('aria-disabled')).toBe('true');
    expect(buttons[1]?.attributes('aria-disabled')).toBeUndefined();

    await buttons[1]?.trigger('click');
    expect(scroller.style.getPropertyValue('scroll-snap-type')).toBe('none');
    expect(scroller.scrollLeft).toBe(0);

    // 动画开始后 held offset > 1：起点的 overflowStart → true，Prev 可用。
    await frames(6);
    await nextTick();
    expect(scroller.scrollLeft).toBe(0);
    buttons = wrapper.findAll('button.astryx-button');
    expect(buttons[0]?.attributes('aria-disabled')).toBeUndefined();

    await frames(40);
    expect(lastScrollLeft(scrollTo)).toBe(100);
    expect(scroller.style.getPropertyValue('scroll-snap-type')).toBe('');
    wrapper.unmount();
  });

  it('触摸拖拽在 Carousel 里分页（held 期间 scrollLeft 不动，结束交给原生）', async () => {
    const {wrapper, scroller, scrollTo} = await mountPagedCarousel();
    pointer(scroller, 'pointerdown', 80);
    await vi.advanceTimersByTimeAsync(16);
    pointer(window, 'pointermove', 60);
    await vi.advanceTimersByTimeAsync(16);
    pointer(window, 'pointermove', 10);
    await vi.advanceTimersByTimeAsync(200);
    expect(scroller.style.getPropertyValue('scroll-snap-type')).toBe('none');
    expect(scroller.scrollLeft).toBe(0);
    pointer(window, 'pointerup', 10);
    await frames(60);
    expect(lastScrollLeft(scrollTo)).toBe(100);
    wrapper.unmount();
  });

  it('hasSnap=true（布尔）不走手势分页：不设 touch-action、不接管 wheel', async () => {
    const wrapper = mount(Carousel as Component, {
      props: {hasSnap: true},
      slots: {default: () => [h('div', 'A'), h('div', 'B')]},
    });
    await nextTick();
    const scroller = wrapper.get('.astryx-carousel-scroller').element as HTMLElement;
    expect(scroller.getAttribute('data-snap')).toBe('snap');
    expect(scroller.style.getPropertyValue('touch-action')).toBe('');
    wrapper.unmount();
  });
});

// cancelPointer 留给调试/扩展用例：确保 helper 未被摇树警告。
void cancelPointer;
