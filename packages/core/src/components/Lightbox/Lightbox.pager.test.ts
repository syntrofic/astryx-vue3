// Copyright (c) Meta Platforms, Inc. and affiliates.
// Lightbox 分页（官方 hooks/usePager 的 Vue 最小等价）测试：
// UIKit 释放规则 / 积分器 / 橡皮筋（纯函数）+ jsdom 拖拽翻页 / Reduce Motion 交叉淡化。

import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {nextTick, type Component} from 'vue';
import {mount, type VueWrapper} from '@vue/test-utils';
import Lightbox from './Lightbox.vue';
import type {LightboxMedia} from './Lightbox.types';
import {
  PAGING,
  animatedPageScrollCurve,
  pageForRelease,
  pagingSettleVelocity,
  rubberBandClamp,
  solvePaging,
} from './usePager';

// ---------------------------------------------------------------------------
// 纯函数：UIKit 分页释放规则 / 积分器 / 橡皮筋
// ---------------------------------------------------------------------------
describe('usePager (pure)', () => {
  it('慢速释放落在最近的页（过半翻页），不越过起点前后一页', () => {
    const stride = 440;
    // 1.4 页处释放 → 最近的 1 页。
    expect(
      pageForRelease({position: 1.4 * stride, velocity: 0, stride, count: 4, startIndex: 1}),
    ).toBe(1);
    // 1.6 页处释放 → 2 页。
    expect(
      pageForRelease({position: 1.6 * stride, velocity: 0, stride, count: 4, startIndex: 1}),
    ).toBe(2);
    // 首/末页不越界。
    expect(
      pageForRelease({position: -0.3 * stride, velocity: 0, stride, count: 4, startIndex: 0}),
    ).toBe(0);
    expect(
      pageForRelease({position: 3.4 * stride, velocity: 0, stride, count: 4, startIndex: 3}),
    ).toBe(3);
  });

  it('flick（≥ 300px/s）从任意位置翻到速度方向下一页，最多一页', () => {
    const stride = 440;
    // 6% 处快速前甩 → 下一页。
    expect(
      pageForRelease({position: 0.06 * stride, velocity: 600, stride, count: 6, startIndex: 0}),
    ).toBe(1);
    // 快速后甩 → 上一页。
    expect(
      pageForRelease({position: 1.94 * stride, velocity: -600, stride, count: 6, startIndex: 2}),
    ).toBe(1);
    // 3000px/s 也只前进一页（maxPagesFromStart = 1）。
    expect(
      pageForRelease({position: 1.2 * stride, velocity: 3000, stride, count: 6, startIndex: 1}),
    ).toBe(2);
    // 末尾页无法再前进。
    expect(
      pageForRelease({position: 3 * stride, velocity: 3000, stride, count: 4, startIndex: 3}),
    ).toBe(3);
  });

  it('朝起点方向回拖取消：落在拖拽开始页', () => {
    const stride = 440;
    // 从页 2 拖到 1.8 页后往回甩（速度朝页 2 的方向 = 朝起点）→ 回页 2。
    expect(
      pageForRelease({position: 1.8 * stride, velocity: 400, stride, count: 6, startIndex: 2}),
    ).toBe(2);
  });

  it('solvePaging 从 from 落到 to、速度单调收敛且精确落点', () => {
    const curve = solvePaging({from: 0, velocity: 800, to: 440});
    expect(curve.steps).toBeGreaterThan(0);
    expect(curve.at(0)).toBeCloseTo(0, 6);
    expect(curve.at(curve.duration)).toBeCloseTo(440, 6);
    expect(curve.duration).toBeLessThan(2);
    expect(curve.at(curve.duration / 2)).toBeGreaterThan(0);
    expect(curve.at(curve.duration / 2)).toBeLessThan(440);
  });

  it('pagingSettleVelocity 低于 225px/s 清零', () => {
    expect(PAGING.release.velocityFloor).toBe(225);
    expect(pagingSettleVelocity(200)).toBe(0);
    expect(pagingSettleVelocity(-200)).toBe(0);
    expect(pagingSettleVelocity(600)).toBe(600);
    expect(pagingSettleVelocity(-600)).toBe(-600);
  });

  it('rubberBandClamp 越界跟手位移小于手指位移', () => {
    const stride = 440;
    expect(rubberBandClamp(100, 0, 880, stride)).toBe(100);
    const past = rubberBandClamp(1000, 0, 880, stride);
    expect(past).toBeGreaterThan(880);
    expect(past).toBeLessThan(1000);
  });

  it('animatedPageScrollCurve 在 300ms 内从 from 到 to', () => {
    const curve = animatedPageScrollCurve(0, 440);
    expect(curve.duration).toBeCloseTo(0.3, 6);
    expect(curve.at(0)).toBeCloseTo(0, 6);
    expect(curve.at(0.3)).toBeCloseTo(440, 6);
    expect(curve.velocity(0)).toBeCloseTo(0, 6);
  });
});

// ---------------------------------------------------------------------------
// 组件级：触摸拖拽翻页 + Reduce Motion 交叉淡化
// ---------------------------------------------------------------------------
function stubMatchMedia(queries: Record<string, boolean>): void {
  window.matchMedia = ((query: string) => ({
    matches: queries[query] ?? false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
}

const MEDIA: LightboxMedia[] = [
  {src: '/a.png', alt: 'A photo'},
  {src: '/b.png', alt: 'B photo'},
  {src: '/c.png', alt: 'C photo'},
];

const mounted: VueWrapper[] = [];

function mountLightbox(props: Record<string, unknown> = {}): VueWrapper {
  const wrapper = mount(Lightbox as Component, {
    attachTo: document.body,
    props: {isOpen: true, hasZoom: true, media: MEDIA, ...props},
  });
  mounted.push(wrapper);
  return wrapper;
}

async function flush(): Promise<void> {
  await nextTick();
  await nextTick();
  await nextTick();
}

function imageWrapper(): HTMLElement {
  return document.body.querySelector<HTMLElement>('.astryx-lightbox__image-wrapper')!;
}

function track(): HTMLElement {
  return document.body.querySelector<HTMLElement>('.astryx-lightbox__track')!;
}

function pointer(
  type: string,
  {
    x,
    y,
    id = 1,
    pointerType = 'touch',
  }: {x: number; y: number; id?: number; pointerType?: string},
): PointerEvent {
  return new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    pointerId: id,
    pointerType,
    isPrimary: id === 1,
    buttons: type === 'pointerup' || type === 'pointercancel' ? 0 : 1,
    clientX: x,
    clientY: y,
  });
}

/** 舞台宽 400 → stride = 440（图片宽 + 40pt 间距）。 */
function setStageWidth(width = 400): void {
  const wrapper = imageWrapper();
  Object.defineProperty(wrapper, 'clientWidth', {
    configurable: true,
    value: width,
  });
  // pager 监听 resize 并归位到当前页的偏移。
  window.dispatchEvent(new Event('resize'));
}

afterEach(() => {
  for (const wrapper of mounted.splice(0)) {
    try {
      wrapper.unmount();
    } catch {
      // 已卸载。
    }
  }
  document.body.innerHTML = '';
  delete (window as {matchMedia?: unknown}).matchMedia;
  delete (HTMLElement.prototype as {clientWidth?: unknown}).clientWidth;
});

describe('Lightbox pager (jsdom)', () => {
  beforeEach(() => {
    stubMatchMedia({'(pointer: coarse)': true});
    // jsdom 无布局也无 ResizeObserver：pager 只在 attach 时测量一次，彼时
    // setStageWidth 尚未执行（元素还不存在）→ stride 只剩 40px 间距。
    // 在挂载前经原型让 image-wrapper 的 clientWidth 恒为 400（其余元素保持
    // jsdom 的 0），attach 测量即得 stride 440；实例级 setStageWidth 覆写同值。
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
      configurable: true,
      get(this: HTMLElement) {
        return this.classList?.contains('astryx-lightbox__image-wrapper') ? 400 : 0;
      },
    });
  });

  it('触摸向左拖过半页：翻到下一页并滑到该页偏移', async () => {
    const wrapper = mountLightbox({defaultIndex: 0});
    await flush();
    setStageWidth(400);
    await flush();
    const wrapperEl = imageWrapper();
    wrapperEl.dispatchEvent(pointer('pointerdown', {x: 320, y: 150}));
    await new Promise(resolve => setTimeout(resolve, 16));
    wrapperEl.dispatchEvent(pointer('pointermove', {x: 300, y: 150}));
    await new Promise(resolve => setTimeout(resolve, 16));
    wrapperEl.dispatchEvent(pointer('pointermove', {x: 180, y: 150}));
    await new Promise(resolve => setTimeout(resolve, 16));
    wrapperEl.dispatchEvent(pointer('pointermove', {x: 60, y: 150}));
    wrapperEl.dispatchEvent(pointer('pointerup', {x: 60, y: 150}));
    // 翻页动画启动并经过两个绘制帧后上报 index。
    await vi.waitFor(() => {
      expect(wrapper.emitted('update:index')?.at(-1)).toEqual([1]);
    });
    // 落定后轨道停在页 1 的偏移：translate = -(1 × 440)px。
    await vi.waitFor(() => {
      expect(track().style.translate).toContain('-440px');
    });
  });

  it('竖直拖拽不翻页（留给拖拽关闭）', async () => {
    const wrapper = mountLightbox({defaultIndex: 0});
    await flush();
    setStageWidth(400);
    await flush();
    const wrapperEl = imageWrapper();
    wrapperEl.dispatchEvent(pointer('pointerdown', {x: 320, y: 120}));
    document.dispatchEvent(pointer('pointermove', {x: 310, y: 260}));
    document.dispatchEvent(pointer('pointerup', {x: 310, y: 260}));
    await flush();
    expect(wrapper.emitted('update:index')).toBeUndefined();
    expect(track().style.translate ?? '').not.toContain('-440px');
  });

  it('受控换页（Next 按钮）在触摸表现下按 300ms 缓动滑动', async () => {
    const wrapper = mountLightbox({defaultIndex: 0});
    await flush();
    setStageWidth(400);
    await flush();
    const next = document.body.querySelector<HTMLButtonElement>(
      'button[aria-label="Next"]',
    );
    expect(next).not.toBeNull();
    next!.click();
    await flush();
    expect((wrapper.emitted('update:index') ?? []).length).toBeGreaterThan(0);
    await vi.waitFor(() => {
      expect(track().style.translate).toContain('-440px');
    });
  });

  it('Reduce Motion：换页交叉淡化（位移动画后落定，无残留 opacity）', async () => {
    stubMatchMedia({
      '(pointer: coarse)': true,
      '(prefers-reduced-motion: reduce)': true,
    });
    const wrapper = mountLightbox({defaultIndex: 0});
    await flush();
    setStageWidth(400);
    await flush();
    const next = document.body.querySelector<HTMLButtonElement>(
      'button[aria-label="Next"]',
    );
    next!.click();
    await flush();
    await vi.waitFor(() => {
      expect(track().style.translate).toContain('-440px');
    });
    // 交叉淡化结束后 opacity 回到恒等（不残留内联值）。
    await vi.waitFor(() => {
      expect(track().style.opacity).toBe('');
    });
    expect((wrapper.emitted('update:index') ?? []).length).toBeGreaterThan(0);
  });

  it('单张照片没有 pager：不产生轨道 translate', async () => {
    mountLightbox({media: [{src: '/a.png', alt: 'Only'}], defaultIndex: 0});
    await flush();
    setStageWidth(400);
    await flush();
    expect(track().style.translate ?? '').toBe('');
  });
});
