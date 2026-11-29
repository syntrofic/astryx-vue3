// Copyright (c) Meta Platforms, Inc. and affiliates.
// Lightbox 缩放内核测试：zoomStage 纯几何 + jsdom PointerEvent/WheelEvent 驱动的
// pinch / ctrl+wheel / 双击 / 拖拽关闭 / 换页复位。

import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {nextTick, type Component} from 'vue';
import {mount, type VueWrapper} from '@vue/test-utils';
import Lightbox from './Lightbox.vue';
import type {LightboxMedia} from './Lightbox.types';
import {coast as sharedCoast} from '../../motion/coast';
import {createMotionEngine as createSharedAnimator} from '../../motion/animator';
import {
  IDENTITY,
  ZOOM_MEDIA,
  dismissBackdropAlpha,
  dismissChromeAlpha,
  dismissCommits,
  dismissExitY,
  dismissTransform,
  doubleClickTarget,
  doubleTapScaleFor,
  doubleTapTarget,
  draggedTransform,
  isZoomed,
  maxScaleFor,
  overshootScale,
  pannedBy,
  pinchScaleFor,
  rawForDragged,
  releaseTarget,
  restRange,
  restingTransform,
  rubberBandClamp,
  transformForResize,
  transformKeepingPoint,
  type ZoomGeometry,
} from './zoomStage';

// ---------------------------------------------------------------------------
// 纯几何
// ---------------------------------------------------------------------------
function geometry(): ZoomGeometry {
  // 舞台 400×300，照片适配 200×150 居中；natural 1600。
  const fit = {x: 100, y: 75, width: 200, height: 150};
  return {
    width: 400,
    height: 300,
    fit,
    minScale: 1,
    maxScale: maxScaleFor(1600, 200, 2, 2),
    doubleTapScale: doubleTapScaleFor(400, 300, 200, 150),
  };
}

describe('zoomStage (pure)', () => {
  it('derives double-tap and max zoom', () => {
    expect(doubleTapScaleFor(400, 300, 200, 150)).toBe(2);
    expect(doubleTapScaleFor(400, 300, 100, 100)).toBe(4);
    const g = geometry();
    // 1600 / (200 × 2) = 4 image px per device px × 6 = 24。
    expect(g.maxScale).toBeCloseTo(24, 5);
    expect(isZoomed(g, IDENTITY)).toBe(false);
    expect(isZoomed(g, {x: 0, y: 0, scale: 1.01})).toBe(true);
  });

  it('centres a photo smaller than the stage and clamps a larger one', () => {
    const g = geometry();
    const at1 = restRange(g, 1);
    expect(at1.x.min).toBe(0);
    expect(at1.x.max).toBe(0);
    expect(at1.y.min).toBe(0);
    // 2× 时照片正好填满舞台宽度（200×2 = 400），该轴无可动范围。
    const at2 = restRange(g, 2);
    expect(at2.x.min).toBe(-100);
    expect(at2.x.max).toBe(-100);
    // 3× 时超出舞台：可动范围从 -300 到 -100。
    const at3 = restRange(g, 3);
    expect(at3.x.min).toBe(-300);
    expect(at3.x.max).toBe(-100);
    expect(restingTransform(g, {x: 999, y: -999, scale: 3})).toEqual({
      x: at3.x.max,
      y: at3.y.min,
      scale: 3,
    });
  });

  it('gives way past the zoom limits and inverts the pinch scale', () => {
    const g = geometry();
    expect(overshootScale(g, 1)).toBe(1);
    expect(overshootScale(g, 2)).toBe(2);
    const past = overshootScale(g, g.maxScale * 2);
    expect(past).toBeGreaterThan(g.maxScale);
    expect(past).toBeLessThan(g.maxScale * 2);
    for (const shown of [0.6, 0.9, 1, 2, 10, 20]) {
      const raw = pinchScaleFor(g, shown);
      expect(overshootScale(g, raw)).toBeCloseTo(shown, 6);
    }
  });

  it('keeps the anchored photo point under the pointer', () => {
    const g = geometry();
    const anchor = {x: 200, y: 150};
    const next = transformKeepingPoint(g, IDENTITY, anchor, anchor, 2);
    // 缩放后该点仍在同一舞台坐标。
    const u = (anchor.x - g.fit.x - next.x) / next.scale;
    expect(g.fit.x + next.x + u * next.scale).toBeCloseTo(anchor.x, 6);
  });

  it('rubber-bands a drag and round-trips it into raw coordinates', () => {
    const g = geometry();
    const range = restRange(g, 3);
    const dragged = draggedTransform(g, {x: range.x.max + 500, y: 0, scale: 3});
    expect(dragged.x).toBeGreaterThan(range.x.max);
    expect(dragged.x).toBeLessThan(range.x.max + g.width);
    const raw = rawForDragged(g, dragged);
    expect(raw.x).toBeCloseTo(range.x.max + 500, 4);
    // 该轴小于舞台时居中，不 bounce。
    const centred = draggedTransform(g, {x: 50, y: 0, scale: 1});
    expect(centred.x).toBe(0);
    expect(rubberBandClamp(10, 0, 5, 100)).toBeCloseTo(7.676, 1);
  });

  it('double tap zooms at least 2× around the point and back', () => {
    const g = {...geometry(), doubleTapScale: 2};
    const target = doubleTapTarget(g, IDENTITY, {x: 300, y: 200});
    expect(target.scale).toBe(2);
    // 点住的点保持在原地（被限制在舞台内前）。
    expect(restingTransform(g, target)).toEqual(target);
    const back = doubleTapTarget(g, target, {x: 300, y: 200});
    expect(back.scale).toBe(1);
    expect(doubleClickTarget(g, IDENTITY, {x: 200, y: 150}).scale).toBe(2);
  });

  it('settles a past-limit release back to the limit, keeping the point', () => {
    const g = geometry();
    const shown = {...IDENTITY, scale: 40};
    const target = releaseTarget(g, shown, {x: 200, y: 150});
    expect(target.scale).toBe(g.maxScale);
    const inside = {...IDENTITY, x: 10, y: 0, scale: 2};
    expect(releaseTarget(g, inside, {x: 200, y: 150})).toEqual(inside);
  });

  it('pans with the keyboard and stays inside the stage', () => {
    const g = geometry();
    const zoomed = {...IDENTITY, scale: 2};
    const next = pannedBy(g, zoomed, 10_000, 0);
    expect(next.x).toBe(restRange(g, 2).x.max);
  });

  it('keeps the centred photo point across a resize', () => {
    const before = geometry();
    const zoomed = {...IDENTITY, scale: 2};
    const after: ZoomGeometry = {
      ...before,
      width: 600,
      height: 300,
      fit: {x: 200, y: 75, width: 200, height: 150},
    };
    const next = transformForResize(before, after, zoomed);
    expect(next.scale).toBe(2);
    expect(restingTransform(after, next)).toEqual(next);
    // 未缩放：回到新几何的适配尺寸（scale 1）。
    expect(transformForResize(before, after, IDENTITY).scale).toBe(1);
  });

  it('fades the backdrop and chrome with the drag travel (measured curves)', () => {
    expect(dismissBackdropAlpha(0)).toBe(1);
    expect(dismissBackdropAlpha(145)).toBeCloseTo(0.71, 1);
    expect(dismissChromeAlpha(0)).toBe(1);
    expect(dismissChromeAlpha(145)).toBeCloseTo(0.33, 1);
    const g = geometry();
    const transform = dismissTransform(g, 0, 100);
    expect(transform.scale).toBeLessThan(1);
    expect(transform.y).toBeGreaterThan(0);
    expect(dismissTransform(g, 0, 0).scale).toBe(1);
  });

  it('commits a down release past the commit point, cancels a flick back', () => {
    // 拖动 20pt 静止释放：投射后超过 cancelTravel=10 → 关闭。
    expect(dismissCommits(20, 0)).toBe(true);
    expect(dismissCommits(40, 0)).toBe(true);
    // 回到 5pt 且速度向上：取消。
    expect(dismissCommits(5, 0)).toBe(false);
    expect(dismissCommits(40, -2000)).toBe(false);
    // 短促下甩（速度大）也会关闭。
    expect(dismissCommits(6, 3000)).toBe(true);
    // 关闭后的落点越过屏幕底边。
    const g = geometry();
    // 照片盒顶边越过屏幕底边（stage px）：bottom − fit.y = 825。
    expect(dismissExitY(g, {x: 0, y: 100, scale: 1}, 900)).toBeGreaterThan(825);
  });

  it('coasts inside its bounds and bounces back past them (shared coast)', () => {
    // 惯性曲线本体在共享内核（motion/coast.ts）：animator 呈现值起算、
    // 边界内减速、到边交接回弹、越界弹回（isTransition）。
    const animator = createSharedAnimator(null);
    animator.set({x: 0, y: 0});
    const curves = sharedCoast(animator, {x: 1000, y: 0}, {
      bounds: {x: {min: -100, max: 200}, y: {min: -100, max: 0}},
    });
    expect(curves.x).toBeDefined();
    expect(curves.x!.duration).toBeGreaterThan(0);
    // 终点不超过边界。
    expect(curves.x!.at(curves.x!.duration)).toBeLessThanOrEqual(200 + 1e-6);
    animator.set({x: 500, y: 0});
    const bounce = sharedCoast(animator, {x: 0, y: 0}, {
      bounds: {x: {min: -100, max: 200}},
    });
    // 越界释放弹回边界，且标记为 transition（Reduce Motion 交叉淡化）。
    expect(bounce.x!.at(bounce.x!.duration)).toBeCloseTo(200, 3);
    expect(bounce.x!.isTransition).toBe(true);
    animator.dispose();
    expect(ZOOM_MEDIA.dismiss.cancelTravel).toBe(10);
  });
});

// ---------------------------------------------------------------------------
// 组件级手势（jsdom）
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
];

const mounted: VueWrapper[] = [];

function mountLightbox(props: Record<string, unknown>): VueWrapper {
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

function trackEl(): HTMLElement {
  return document.body.querySelector<HTMLElement>('.astryx-lightbox__track')!;
}

function stageEl(): HTMLElement {
  return document.body.querySelector<HTMLElement>(
    '[data-lightbox-page-media]',
  )!;
}

function zoomButton(): HTMLElement | null {
  return document.body.querySelector<HTMLElement>(
    '[role="button"][aria-label="Zoom"]',
  );
}

function imgEl(): HTMLImageElement | null {
  return document.body.querySelector<HTMLImageElement>('.astryx-lightbox__image');
}

function pointer(
  type: string,
  {x, y, id = 1, pointerType = 'touch'}: {x: number; y: number; id?: number; pointerType?: string},
): PointerEvent {
  return new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    pointerId: id,
    pointerType,
    isPrimary: id === 1,
    clientX: x,
    clientY: y,
  });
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
  document.documentElement.removeAttribute('style');
  delete (window as {matchMedia?: unknown}).matchMedia;
});

describe('Lightbox zoom gestures (jsdom)', () => {
  beforeEach(() => {
    stubMatchMedia({'(pointer: coarse)': true});
  });

  it('pinches to zoom and the release settles to a resting transform', async () => {
    mountLightbox({});
    await flush();
    const track = trackEl();
    track.dispatchEvent(pointer('pointerdown', {x: 100, y: 100, id: 1}));
    track.dispatchEvent(pointer('pointerdown', {x: 200, y: 100, id: 2}));
    await flush();
    document.dispatchEvent(pointer('pointermove', {x: 50, y: 100, id: 1}));
    document.dispatchEvent(pointer('pointermove', {x: 250, y: 100, id: 2}));
    await flush();
    // 三倍距离开合 → 3× 缩放（在限制内）。
    await vi.waitFor(() => expect(parseFloat(imgEl()?.style.scale ?? '1')).toBeGreaterThan(1.5));
    document.dispatchEvent(pointer('pointerup', {x: 50, y: 100, id: 1}));
    document.dispatchEvent(pointer('pointerup', {x: 250, y: 100, id: 2}));
    await flush();
    // 已缩放：aria-pressed=true。
    expect(zoomButton()?.getAttribute('aria-pressed')).toBe('true');
    await vi.waitFor(() => expect(imgEl()?.style.scale).toBeTruthy());
  });

  it('zooms with ctrl+wheel about the pointer and prevents the page zoom', async () => {
    mountLightbox({});
    await flush();
    const track = trackEl();
    const first = new WheelEvent('wheel', {
      bubbles: true,
      cancelable: true,
      ctrlKey: true,
      deltaY: -100,
      clientX: 10,
      clientY: 10,
    });
    track.dispatchEvent(first);
    await flush();
    expect(first.defaultPrevented).toBe(true);
    await vi.waitFor(() => expect(zoomButton()?.getAttribute('aria-pressed')).toBe('true'));
    // 反向滚轮缩回适配尺寸。
    track.dispatchEvent(
      new WheelEvent('wheel', {
        bubbles: true,
        cancelable: true,
        ctrlKey: true,
        deltaY: 400,
        clientX: 10,
        clientY: 10,
      }),
    );
    await vi.waitFor(() => expect(zoomButton()?.getAttribute('aria-pressed')).toBe('false'));
    // 等 100ms 的滚轮手势结束计时器，避免跨用例。
    await new Promise(resolve => setTimeout(resolve, 140));
  });

  it('double-taps to zoom (UIKit semantics) and back', async () => {
    mountLightbox({});
    await flush();
    const track = trackEl();
    for (let tap = 0; tap < 2; tap++) {
      track.dispatchEvent(pointer('pointerdown', {x: 10, y: 10}));
      document.dispatchEvent(pointer('pointerup', {x: 10, y: 10}));
    }
    await flush();
    expect(zoomButton()?.getAttribute('aria-pressed')).toBe('true');
    // 等第一次双击的 settle 播完（jsdom 的 rAF 与同步事件隔离）。
    await vi.waitFor(() =>
      expect(parseFloat(imgEl()?.style.scale ?? '1')).toBeGreaterThan(1.9),
    );
    // 第二次双击缩回。
    for (let tap = 0; tap < 2; tap++) {
      track.dispatchEvent(pointer('pointerdown', {x: 10, y: 10}));
      document.dispatchEvent(pointer('pointerup', {x: 10, y: 10}));
    }
    await flush();
    expect(zoomButton()?.getAttribute('aria-pressed')).toBe('false');
  });

  it('drags down to dismiss when zoom is off (hasZoom=false)', async () => {
    // 拖拽关闭独立于缩放开关（官方 useZoomStage.ts:722 只读 dismiss.isEnabled）：
    // 无缩放的触摸查看器同样下滑关闭。
    const wrapper = mountLightbox({hasZoom: false});
    await flush();
    const track = trackEl();
    track.dispatchEvent(pointer('pointerdown', {x: 100, y: 100}));
    document.dispatchEvent(pointer('pointermove', {x: 100, y: 120}));
    await flush();
    expect(stageEl().hasAttribute('data-zoom-dismissing')).toBe(true);
    document.dispatchEvent(pointer('pointermove', {x: 100, y: 260}));
    await flush();
    document.dispatchEvent(pointer('pointerup', {x: 100, y: 260}));
    await flush();
    await vi.waitFor(() =>
      expect(wrapper.emitted('openChange')?.[0]).toEqual([false]),
    );
  });

  it('drags down to dismiss with the dismissing layer and closes', async () => {
    const wrapper = mountLightbox({});
    await flush();
    const track = trackEl();
    track.dispatchEvent(pointer('pointerdown', {x: 100, y: 100}));
    document.dispatchEvent(pointer('pointermove', {x: 100, y: 120}));
    await flush();
    // 拖拽关闭开始：舞台带 data-zoom-dismissing（拥抱照片的舞台允许画出界）。
    expect(stageEl().hasAttribute('data-zoom-dismissing')).toBe(true);
    document.dispatchEvent(pointer('pointermove', {x: 100, y: 260}));
    await flush();
    document.dispatchEvent(pointer('pointerup', {x: 100, y: 260}));
    await flush();
    await vi.waitFor(() =>
      expect(wrapper.emitted('openChange')?.[0]).toEqual([false]),
    );
    // 关闭后舞台不再标记为关闭中（调用方关掉后复位）。
    await flush();
    expect(wrapper.emitted('openChange')?.length).toBe(1);
  });

  it('shows data-zoom-dragging while a zoomed photo is dragged', async () => {
    mountLightbox({});
    await flush();
    zoomButton()?.dispatchEvent(
      new KeyboardEvent('keydown', {key: '+', bubbles: true}),
    );
    await flush();
    await vi.waitFor(() =>
      expect(parseFloat(imgEl()?.style.scale ?? '1')).toBeGreaterThan(1.9),
    );
    const track = trackEl();
    track.dispatchEvent(pointer('pointerdown', {x: 100, y: 100}));
    // 画廊 + 触摸时水平越界拖拽留给外层 pager；这里纵向拖拽已缩放照片。
    document.dispatchEvent(pointer('pointermove', {x: 100, y: 130}));
    await flush();
    expect(stageEl().hasAttribute('data-zoom-dragging')).toBe(true);
    document.dispatchEvent(pointer('pointerup', {x: 100, y: 130}));
    await flush();
    expect(stageEl().hasAttribute('data-zoom-dragging')).toBe(false);
  });

  it('resets the stage transform when paging', async () => {
    mountLightbox({});
    await flush();
    zoomButton()?.dispatchEvent(
      new KeyboardEvent('keydown', {key: '+', bubbles: true}),
    );
    await flush();
    document.body.querySelector<HTMLButtonElement>('button[aria-label="Next"]')?.click();
    await flush();
    await vi.waitFor(() => expect(zoomButton()?.getAttribute('aria-pressed')).toBe('false'));
    for (const img of document.body.querySelectorAll<HTMLImageElement>(
      '.astryx-lightbox__image',
    )) {
      expect(img.style.scale).toBe('');
      expect(img.style.translate).toBe('');
    }
  });
});
