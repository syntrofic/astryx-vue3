// Copyright (c) Meta Platforms, Inc. and affiliates.
// Switch 触摸表现测试：纯函数（几何 / rubber band / flip / 提交 / 落定时刻）+
// jsdom PointerEvent 驱动的控制器与组件接线。

import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {defineComponent, h, nextTick, ref, type Component} from 'vue';
import {mount, type VueWrapper} from '@vue/test-utils';
import Switch from './Switch.vue';
import {
  commitOnRelease,
  dragTarget,
  rubberBand,
  rubberBandClamp,
  rubberBandInverse,
  rubberBandUnclamp,
  settleTime,
  startFlip,
  stepFlip,
  switchTouchGeometry,
} from './switchTouch';
import {SwitchTouchController, __resetSwitchTouchForTest} from './useSwitchTouch';

// ---------------------------------------------------------------------------
// 纯函数
// ---------------------------------------------------------------------------
describe('switchTouch (pure)', () => {
  it('derives the thumb geometry from the track box', () => {
    const geometry = switchTouchGeometry(40, 24);
    expect(geometry.trackWidth).toBe(40);
    expect(geometry.trackHeight).toBe(24);
    // UIKit 比例：37/63 × 40 宽，24/28 × 24 高。
    expect(geometry.thumbWidth).toBeCloseTo(23.49, 2);
    expect(geometry.thumbHeight).toBeCloseTo(20.57, 2);
    expect(geometry.inset).toBeCloseTo(1.71, 2);
    expect(geometry.travel).toBeCloseTo(13.07, 1);
    expect(geometry.flipDistance).toBeCloseTo(16.51, 1);
    expect(geometry.liftScaleX).toBeGreaterThan(1);
  });

  it('uses a measured thumb box when given', () => {
    const geometry = switchTouchGeometry(40, 24, {width: 20, height: 20});
    expect(geometry.thumbWidth).toBe(20);
    expect(geometry.thumbHeight).toBe(20);
    expect(geometry.travel).toBeCloseTo(40 - 20 - 4, 5);
  });

  it('rubber-bands past both ends and its inverse round-trips', () => {
    const geometry = switchTouchGeometry(40, 24);
    const clamped = dragTarget(0, 60, geometry);
    expect(clamped).toBeGreaterThan(geometry.travel);
    // 手指越界显示值永远达不到 travel + dimension。
    expect(clamped).toBeLessThanOrEqual(
      geometry.travel + geometry.rubberBandDimension,
    );
    const banded = rubberBand(10, 12);
    expect(banded).toBeGreaterThan(0);
    expect(banded).toBeLessThan(12);
    expect(rubberBandClamp(14, 0, 10, 12)).toBeGreaterThan(10);
    expect(
      rubberBandUnclamp(rubberBandClamp(14, 0, 10, 12), 0, 10, 12),
    ).toBeCloseTo(14, 6);
    expect(rubberBand(5, 0)).toBe(0);
    expect(rubberBandInverse(0.5, 0)).toBe(0);
  });

  it('flips at the finger distance, arms first, and flips back at the press point', () => {
    const geometry = switchTouchGeometry(40, 24); // flipDistance ≈ 16.51
    let flip = startFlip(false);
    flip = stepFlip(flip, 10, geometry);
    expect(flip.isArmed).toBe(false);
    expect(flip.didFlip).toBe(false);
    flip = stepFlip(flip, 17, geometry);
    expect(flip.isArmed).toBe(true);
    expect(flip.isVisuallyOn).toBe(false);
    flip = stepFlip(flip, 18, geometry);
    expect(flip.isVisuallyOn).toBe(true);
    expect(flip.didFlip).toBe(true);
    // Back past the press point: the starting side shows again.
    flip = stepFlip(flip, -1, geometry);
    expect(flip.isVisuallyOn).toBe(false);
    expect(flip.didFlip).toBe(true);
  });

  it('commits the other side when nothing flipped, wherever the finger lifts', () => {
    expect(commitOnRelease(null, false)).toBe(true);
    expect(commitOnRelease(null, true)).toBe(false);
    let flipped = stepFlip(startFlip(false), 20, switchTouchGeometry(40, 24));
    flipped = stepFlip(flipped, 20, switchTouchGeometry(40, 24));
    expect(commitOnRelease(flipped, false)).toBe(true);
  });

  it('never settles sooner than the minimum lift time', () => {
    expect(settleTime(1000, 900, 235)).toBe(1135);
    expect(settleTime(1000, 100, 235)).toBe(1000);
  });
});

// ---------------------------------------------------------------------------
// 控制器（jsdom PointerEvent）
// ---------------------------------------------------------------------------
interface Parts {
  surface: HTMLElement;
  input: HTMLInputElement;
  track: HTMLElement;
  thumb: HTMLElement;
  controller: SwitchTouchController;
}

const cleanups: (() => void)[] = [];

function createParts(presentation: 'touch' | 'pointer' = 'touch'): Parts {
  const surface = document.createElement('div');
  const input = document.createElement('input');
  input.type = 'checkbox';
  const track = document.createElement('div');
  const thumb = document.createElement('div');
  surface.append(input, track);
  track.append(thumb);
  document.body.append(surface);
  const controller = new SwitchTouchController(
    false,
    switchTouchGeometry(40, 24),
  );
  controller.attach({surface, input, track, thumb}, presentation);
  controller.setOtherTrack({
    className: 'astryx-switch astryx-switch--on',
    attributes: {'data-size': 'md', 'data-checked': 'checked'},
  });
  controller.setDefaultThumb({off: 16, on: 20});
  cleanups.push(() => {
    controller.detach();
    surface.remove();
  });
  return {surface, input, track, thumb, controller};
}

function pointer(
  type: string,
  {x, y = 12, id = 1}: {x: number; y?: number; id?: number},
): PointerEvent {
  return new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    composed: true,
    pointerId: id,
    pointerType: 'touch',
    isPrimary: true,
    clientX: x,
    clientY: y,
  });
}

/**
 * jsdom advertises `ontouchstart`, so the shared gesture host correctly puts
 * a finger's lifetime on native Touch Events and uses the paired pointer only
 * for samples/the lift stamp. Dispatch both halves of that real input stream;
 * the official React tests use the same native-touch shape.
 */
function dispatchFinger(
  target: EventTarget,
  type: 'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel',
  point: {x: number; y?: number; id?: number},
): void {
  const {x, y = 12, id = 1} = point;
  target.dispatchEvent(pointer(type, {x, y, id}));
  const touchType = {
    pointerdown: 'touchstart',
    pointermove: 'touchmove',
    pointerup: 'touchend',
    pointercancel: 'touchcancel',
  }[type];
  const event = new Event(touchType, {
    bubbles: true,
    cancelable: true,
    composed: true,
  });
  const touch = {identifier: id, clientX: x, clientY: y, target};
  Object.defineProperty(event, 'changedTouches', {value: [touch]});
  Object.defineProperty(event, 'touches', {
    value: type === 'pointerup' || type === 'pointercancel' ? [] : [touch],
  });
  Object.defineProperty(event, 'targetTouches', {
    value: type === 'pointerup' || type === 'pointercancel' ? [] : [touch],
  });
  target.dispatchEvent(event);
}

async function frames(count = 4): Promise<void> {
  for (let i = 0; i < count; i++) {
    await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
  }
}

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
  __resetSwitchTouchForTest();
  document.body.innerHTML = '';
});

describe('SwitchTouchController (touch presentation)', () => {
  it('lifts the thumb on press and follows a horizontal drag', async () => {
    const {surface, thumb, controller} = createParts();
    dispatchFinger(surface, 'pointerdown', {x: 20});
    await frames();
    // 按住：拇指长到间隙一半（scale > 1）。
    expect(parseFloat(thumb.style.scale || '1')).toBeGreaterThan(1);

    dispatchFinger(document, 'pointermove', {x: 40});
    await frames();
    // 跟手：thumb 的 translate 跟着手指走（不再停在 0）。
    const translate = thumb.style.translate;
    expect(translate).not.toBe('');
    expect(parseFloat(translate)).toBeGreaterThan(0);
    expect(controller.isAttached).toBe(true);
  });

  it('flips the colour fade when the finger crosses the flip distance, then commits on release', async () => {
    const {surface, track, input} = createParts();
    const changes: boolean[] = [];
    input.addEventListener('click', () => changes.push(input.checked));
    dispatchFinger(surface, 'pointerdown', {x: 20});
    await frames();
    dispatchFinger(document, 'pointermove', {x: 60});
    await frames();
    // 第二个事件真正 flip（第一个只 arm）。
    dispatchFinger(document, 'pointermove', {x: 62});
    await frames(20);
    // 淡化层朝 on 侧走（数据上已 flip，wellOn 弹簧 0.68s）。
    const fade = parseFloat(
      track.style.getPropertyValue('--astryx-switch-fade-opacity') || '0',
    );
    expect(fade).toBeGreaterThan(0.3);
    dispatchFinger(document, 'pointerup', {x: 60});
    await frames();
    // 翻转过：开关自己点 input（浏览器不再补 click）。
    expect(changes).toEqual([true]);
  });

  it('toggles on a quick tap through the browser click, never twice', async () => {
    const {surface, input} = createParts();
    const clicks: boolean[] = [];
    input.addEventListener('click', () => clicks.push(input.checked));
    dispatchFinger(surface, 'pointerdown', {x: 20});
    await frames();
    dispatchFinger(document, 'pointerup', {x: 21});
    // 浏览器随后的 click = 激活（本实现的 awaitBrowserClick 认它）。
    input.click();
    await frames();
    expect(clicks).toEqual([true]);
  });

  it('yields to a cancelled touch (a scroll) with no toggle', async () => {
    const {surface, input} = createParts();
    const clicks: boolean[] = [];
    input.addEventListener('click', () => clicks.push(input.checked));
    dispatchFinger(surface, 'pointerdown', {x: 20});
    await frames();
    dispatchFinger(document, 'pointermove', {x: 22, y: 40});
    dispatchFinger(document, 'pointercancel', {x: 22, y: 40});
    await frames();
    expect(clicks).toEqual([]);
  });

  it('does not animate under the fine-pointer presentation but still commits a flipped drag', async () => {
    const {surface, thumb, input} = createParts('pointer');
    const clicks: boolean[] = [];
    input.addEventListener('click', () => clicks.push(input.checked));
    dispatchFinger(surface, 'pointerdown', {x: 20});
    dispatchFinger(document, 'pointermove', {x: 60});
    await frames();
    expect(thumb.style.scale).toBe('');
    dispatchFinger(document, 'pointerup', {x: 60});
    await frames();
    expect(clicks).toEqual([true]);
  });
});

// ---------------------------------------------------------------------------
// 组件接线（coarse pointer + PointerEvent）
// ---------------------------------------------------------------------------
function stubMatchMedia(queries: Record<string, boolean>): void {
  window.matchMedia = ((query: string) => {
    const listeners = new Set<(event: {matches: boolean}) => void>();
    return {
      matches: queries[query] ?? false,
      media: query,
      onchange: null,
      addEventListener: (_type: string, listener: (event: {matches: boolean}) => void) => {
        listeners.add(listener);
      },
      removeEventListener: (_type: string, listener: (event: {matches: boolean}) => void) => {
        listeners.delete(listener);
      },
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    } as unknown as MediaQueryList;
  }) as typeof window.matchMedia;
}

describe('Switch touch wiring', () => {
  let wrapper: VueWrapper | null = null;

  beforeEach(() => {
    stubMatchMedia({'(pointer: coarse)': true});
  });

  afterEach(() => {
    wrapper?.unmount();
    wrapper = null;
    delete (window as {matchMedia?: unknown}).matchMedia;
    __resetSwitchTouchForTest();
    document.body.innerHTML = '';
  });

  async function flush(): Promise<void> {
    await nextTick();
    await nextTick();
  }

  it('presses, drags and toggles through the real DOM under a coarse pointer', async () => {
    wrapper = mount(Switch as Component, {
      attachTo: document.body,
      props: {label: 'Enable', value: false},
    });
    await flush();
    const row = wrapper.find('.astryx-switch-field__wrapper').element as HTMLElement;
    const thumb = wrapper.find('.astryx-switch-thumb').element as HTMLElement;
    const input = wrapper.find('input').element as HTMLInputElement;
    input.addEventListener('click', () => {
      // 记录 click；值由 Vue 的 change 处理器走 update:value。
    });

    dispatchFinger(row, 'pointerdown', {x: 20});
    await flush();
    await frames(3);
    expect(parseFloat(thumb.style.scale || '1')).toBeGreaterThan(1);
    dispatchFinger(document, 'pointermove', {x: 60});
    await flush();
    await frames(3);
    expect(thumb.style.translate).not.toBe('');
    dispatchFinger(document, 'pointerup', {x: 60});
    await flush();
    expect(wrapper.emitted('update:value')?.[0]).toEqual([true]);
  });

  it('does not attach a touch controller while disabled', async () => {
    wrapper = mount(Switch as Component, {
      attachTo: document.body,
      props: {label: 'Enable', value: false, isDisabled: true},
    });
    await flush();
    const row = wrapper.find('.astryx-switch-field__wrapper').element as HTMLElement;
    dispatchFinger(row, 'pointerdown', {x: 20});
    await frames(2);
    const thumb = wrapper.find('.astryx-switch-thumb').element as HTMLElement;
    expect(thumb.style.scale).toBe('');
    expect(thumb.style.translate).toBe('');
    expect(wrapper.emitted('update:value')).toBeUndefined();
  });
});
