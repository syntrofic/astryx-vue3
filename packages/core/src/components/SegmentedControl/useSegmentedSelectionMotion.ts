// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/SegmentedControl/useSegmentedSelectionMotion.ts
// （1689 行，动画子集）。

/**
 * @file useSegmentedSelectionMotion.ts
 * @input 单选组根元素、当前 `value`；官方 1689 行文件的**几何测量与选中块计算**
 *   逐行搬运，**动画驱动**接到共享 motion 层（`motion/themeTiming` 的
 *   `readThemeTiming`/`easedProgress` + `motion/progress` 的
 *   `mapProgress`/`mapRange`，reduce-motion 走 `themeReducesMotion` /
 *   `defaultPrefersReducedMotion`，与共享 animator 同一判定）
 * @output `useSegmentedSelectionMotion`（Vue composable）、`SegmentedSelectionMotion`
 *   （动画控制器）、lens 自定义属性名与段选择器
 * @position SegmentedControl 的选择滑动层：静止时选中段自己画表面；滑动时
 *   radiogroup 的 `::before`（lens）接管，把选中段的 computed surface 复制到
 *   `--_segmented-lens-*` 自定义属性上，按主题 transition 的时长/easing 从旧段
 *   滑到新段，落定后把表面逐像素交还。
 *
 * 支持伪元素动画时，共享合成器运行粗指针弹簧和细指针的主题时序。旧浏览器使用
 * 几何回退。减少动态效果时在两个伪元素间交叉淡化。
 */

import {nextTick, onBeforeUnmount, onMounted, watch, type Ref} from 'vue';
import {createMotionEngine, defaultPrefersReducedMotion, type Animator, type MotionCurve, type MotionHandle} from '../../motion/animator';
import {easedProgress, readThemeTiming} from '../../motion/themeTiming';
import {mapProgress, mapRange} from '../../motion/progress';
import {resolveMotion} from '../../motion/resolveMotion';
import {solveSpring, toSpring, type SpringDescription} from '../../motion/spring';
import {registerSegmentedTable, segmentedControl} from '../../motion/uikit/segmented';
import {FINGER_TRACKING_SPRING, registerSpringsTable} from '../../motion/uikit/springs';
import {reducedMotionFade} from '../../motion/reducedMotion';
import {themeReducesMotion} from '../../motion/themeReducesMotion';

/** The segments, in DOM order. */
export const SEGMENT_SELECTOR = '[role="radio"][data-value]';

/** The selected surface's paint, copied into a layer's custom properties. */
export const SURFACE_PROPERTIES: ReadonlyArray<string> = [
  'background-color',
  'background-image',
  'background-position',
  'background-size',
  'background-repeat',
  'background-origin',
  'background-clip',
  'box-shadow',
  'border-top-left-radius',
  'border-top-right-radius',
  'border-bottom-right-radius',
  'border-bottom-left-radius',
  'border-top-width',
  'border-right-width',
  'border-bottom-width',
  'border-left-width',
  'border-top-style',
  'border-right-style',
  'border-bottom-style',
  'border-left-style',
  'border-top-color',
  'border-right-color',
  'border-bottom-color',
  'border-left-color',
  'backdrop-filter',
  '-webkit-backdrop-filter',
];

/**
 * The radiogroup's lens layer. 官方的 `::after`（Reduce Motion 下淡出的旧表面）
 * 属触摸/Reduce Motion 交叉淡化路径，本子集不产出。
 */
export type Layer = 'lens' | 'after';

/** Box and visibility of a layer, besides its paint. */
export const LAYER_GEOMETRY: ReadonlyArray<string> = [
  'left',
  'top',
  'width',
  'height',
  'visibility',
];

/** The custom property on the radiogroup that sets `property` of `layer`. */
export function layerVariable(layer: Layer, property: string): string {
  return `--_segmented-${layer}-${property.replace(/^-+/, '')}`;
}

/**
 * 一段表面被 lens 接管时，段自己内联成「无表面」的声明（官方 `HIDDEN_SURFACE`）。
 * 主题给选中段写的规则因此不可能再画一层表面。
 */
const HIDDEN_SURFACE: ReadonlyArray<readonly [string, string]> = [
  ['background-color', 'transparent'],
  ['background-image', 'none'],
  ['box-shadow', 'none'],
  ['border-top-color', 'transparent'],
  ['border-right-color', 'transparent'],
  ['border-bottom-color', 'transparent'],
  ['border-left-color', 'transparent'],
  ['backdrop-filter', 'none'],
  ['-webkit-backdrop-filter', 'none'],
];

/** A box in the track's padding-box coordinates, in CSS px. */
interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

interface Carried {
  /** The segment the lens is bound for: it lands there at rest. */
  readonly segment: HTMLElement;
  /**
   * The lens's layout box: the segment's, so it lands at translate 0 from
   * the segment and scale 1, the segment's own size.
   */
  readonly box: Box;
  /** The segment whose surface the lens shows, hidden there meanwhile. */
  hidden: HTMLElement;
  /** The track's layout size when the box was measured. */
  readonly trackSize: {readonly width: number; readonly height: number};
}

/** 一次动画的呈现几何（官方 animator 的 `x`/`scaleX`/`scaleY`）。 */
interface LensGeometry {
  readonly x: number;
  readonly scaleX: number;
  readonly scaleY: number;
}

/**
 * A hidden segment's own inline declarations (its `style`) for the properties
 * `hideSurface` overrides: value and priority, restored by `showSurface`.
 */
const ownSurface = new WeakMap<
  HTMLElement,
  ReadonlyArray<readonly [property: string, value: string, priority: string]>
>();

function hideSurface(segment: HTMLElement): void {
  if (!ownSurface.has(segment)) {
    ownSurface.set(
      segment,
      HIDDEN_SURFACE.map(([property]) => [
        property,
        segment.style.getPropertyValue(property),
        segment.style.getPropertyPriority(property),
      ]),
    );
  }
  for (const [property, value] of HIDDEN_SURFACE) {
    segment.style.setProperty(property, value, 'important');
  }
}

/** Gives a hidden segment its surface back, its own inline values included. */
function showSurface(segment: HTMLElement): void {
  const own = ownSurface.get(segment);
  if (own == null) {
    return;
  }
  ownSurface.delete(segment);
  for (const [property, value, priority] of own) {
    if (value === '') {
      segment.style.removeProperty(property);
    } else {
      segment.style.setProperty(property, value, priority);
    }
  }
}

/**
 * Paints `layer` with `segment`'s computed surface. All values are read
 * before any is written. A write to the track's style makes the next
 * computed-style read recompute. Interleaved reads and writes restyle the
 * control once per property.
 */
function paintLayer(track: HTMLElement, layer: Layer, segment: HTMLElement): void {
  const style = getComputedStyle(segment);
  const values = SURFACE_PROPERTIES.map(property =>
    style.getPropertyValue(property),
  );
  SURFACE_PROPERTIES.forEach((property, index) => {
    track.style.setProperty(
      layerVariable(layer, property),
      values[index] ?? '',
    );
  });
}

/** Lays `layer` out on `box` and shows it. */
function placeLayer(track: HTMLElement, layer: Layer, box: Box): void {
  track.style.setProperty(layerVariable(layer, 'left'), `${box.x}px`);
  track.style.setProperty(layerVariable(layer, 'top'), `${box.y}px`);
  track.style.setProperty(layerVariable(layer, 'width'), `${box.width}px`);
  track.style.setProperty(layerVariable(layer, 'height'), `${box.height}px`);
  track.style.setProperty(layerVariable(layer, 'visibility'), 'visible');
}

/** Hides `layer` and drops its custom properties. */
function clearLayer(track: HTMLElement, layer: Layer): void {
  for (const property of [...LAYER_GEOMETRY, ...SURFACE_PROPERTIES]) {
    track.style.removeProperty(layerVariable(layer, property));
  }
}

/**
 * The scale an ancestor transform applies to the track's client rects. The
 * lens lays out untransformed. `offsetWidth` rounds to whole pixels, so a
 * fractional track width reads as a scale slightly off 1. Only a real
 * transform moves it further than that rounding.
 */
function scaleOf(track: HTMLElement, rect: DOMRect): number {
  if (track.offsetWidth <= 0 || rect.width <= 0) {
    return 1;
  }
  return Math.abs(rect.width - track.offsetWidth) <= 1
    ? 1
    : rect.width / track.offsetWidth;
}

/** Boxes relative to the track's padding box. */
function boxesIn(track: HTMLElement): (element: HTMLElement) => Box {
  const trackRect = track.getBoundingClientRect();
  const scale = scaleOf(track, trackRect);
  return element => {
    const rect = element.getBoundingClientRect();
    return {
      x: (rect.left - trackRect.left) / scale - track.clientLeft,
      y: (rect.top - trackRect.top) / scale - track.clientTop,
      width: rect.width / scale,
      height: rect.height / scale,
    };
  };
}

function segmentsOf(track: HTMLElement): HTMLElement[] {
  return Array.from(track.querySelectorAll<HTMLElement>(SEGMENT_SELECTOR));
}

function isLaidOut(box: Box): boolean {
  return box.width > 0 && box.height > 0;
}

function center(box: Box): number {
  return box.x + box.width / 2;
}

/** A theme that gives the segments no transition: the lens lands at once. */
const INSTANT: MotionCurve = easedProgress(0.001, progress => progress);

/** 下一帧（无 rAF 的老环境退化为 setTimeout，与共享 animator 同策略）。 */
function requestFrame(callback: () => void): number {
  return typeof requestAnimationFrame === 'function'
    ? requestAnimationFrame(() => callback())
    : (setTimeout(callback, 0) as unknown as number);
}

function cancelFrame(handle: number): void {
  if (typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(handle);
  } else {
    clearTimeout(handle as unknown as ReturnType<typeof setTimeout>);
  }
}

/** 呈现几何 → lens 的 left/top/width/height（等价官方 placeLayer + translate/scale）。 */
function writeLens(track: HTMLElement, box: Box, geometry: LensGeometry): void {
  const width = box.width * geometry.scaleX;
  const height = box.height * geometry.scaleY;
  track.style.setProperty(
    layerVariable('lens', 'left'),
    `${box.x + geometry.x - (width - box.width) / 2}px`,
  );
  track.style.setProperty(
    layerVariable('lens', 'top'),
    `${box.y - (height - box.height) / 2}px`,
  );
  track.style.setProperty(layerVariable('lens', 'width'), `${width}px`);
  track.style.setProperty(layerVariable('lens', 'height'), `${height}px`);
  track.style.setProperty(layerVariable('lens', 'visibility'), 'visible');
}

const IDENTITY: LensGeometry = {x: 0, scaleX: 1, scaleY: 1};

/**
 * The selection motion of one SegmentedControl, as UIKit's segmented control
 * moves it. It lives outside the render cycle: nothing here sets state, so a
 * slide never re-renders anything.
 *
 * At rest, the selected segment paints its own surface, so themes style it as
 * before. For a slide, the lens takes over. The lens is the radiogroup's
 * ::before, painted from custom properties copied from the segment's computed
 * surface. The segment hides its own surface inline, so a theme rule cannot
 * keep it painted. The slide runs on the theme's duration and easing, read
 * from the destination segment's own transition via the shared
 * `readThemeTiming`; the geometry is written straight onto the lens's
 * custom properties (see the file header for why a local frame loop drives
 * it). It lands at its resting place, hands the surface back pixel for pixel.
 */
export class SegmentedSelectionMotion {
  private track: HTMLElement | null = null;
  private carried: Carried | null = null;
  /**
   * Segments whose surface the lens carried until a change turned it
   * elsewhere. They keep their surface hidden until the lens lands.
   */
  private readonly abandoned = new Set<HTMLElement>();
  /**
   * Segments whose own transitions are off while a fine pointer's carry is on
   * screen, with their own inline values to give back.
   */
  private readonly stilled = new Map<HTMLElement, readonly [string, string]>();
  /** The frame request that gives the stilled segments their transitions back. */
  private thawFrame: number | null = null;
  /** The frame request that samples the slide curve. */
  private runFrame: number | null = null;
  /** Bumped by every slide; a stale frame does nothing. */
  private frameToken = 0;
  /** 呈现几何：官方 animator 的 `get('x'|'scaleX'|'scaleY')`。 */
  private current: LensGeometry = IDENTITY;
  private readonly now: () => number;
  private touchOrigin: HTMLElement | null = null;
  private touchGeometry: {box: Box; scale: number; offset: number; min: number; max: number} | null = null;
  private dragX: number | null = null;
  private lensAnimator: Animator | null = null;
  private compositing = false;
  private following = false;
  private carriedVelocity: Partial<Record<keyof LensGeometry, number>> = {};
  private faceFrame: number | null = null;
  private faces: {selected: string; unselected: string; spans: [HTMLElement, Box][]} | null = null;
  private faced: HTMLElement | null = null;
  private faceStyles = new Map<HTMLElement, [string, string]>();
  private fadeAnimations: Animation[] = [];
  private fingerRelease = false;
  private pendingValue: string | null = null;
  private lifted = false;
  private hasLiftedEdge = false;
  private readonly isPresenting: () => boolean;

  constructor(options: {now?: () => number; isPresenting?: () => boolean} = {}) {
    this.isPresenting = options.isPresenting ?? (() => false);
    this.now =
      options.now ??
      (() => (typeof performance === 'undefined' ? Date.now() : performance.now()));
  }

  /** Attaches the radiogroup whose ::before is the lens (null detaches). */
  attachTrack(element: HTMLElement | null): void {
    if (element !== this.track) {
      this.settle();
      this.lensAnimator?.dispose();
      const api = element?.ownerDocument.defaultView?.KeyframeEffect;
      this.lensAnimator = element && api && 'pseudoElement' in api.prototype &&
        typeof element.animate === 'function'
        ? createMotionEngine(element, {pseudoElement: '::before'})
        : null;
    }
    this.track = element;
  }

  /** True while the lens carries the selected surface. */
  get isSliding(): boolean {
    return this.carried != null;
  }

  begin(track: HTMLElement, origin: HTMLElement | null, isFinger = true): void {
    this.clearFaces();
    this.fingerRelease = isFinger;
    this.pendingValue = null;
    this.lifted = false;
    this.dragX = null;
    this.touchGeometry = null;
    this.touchOrigin = origin?.getAttribute('aria-checked') === 'true' && track === this.track ? origin : null;
    if (!this.touchOrigin) return;
    const boxOf = boxesIn(track);
    const box = boxOf(this.touchOrigin);
    const rect = track.getBoundingClientRect();
    const scale = scaleOf(track, rect);
    const spans = segmentsOf(track).map((segment): [HTMLElement, Box] => [segment, boxOf(segment)])
      .filter(([, bounds]) => isLaidOut(bounds));
    const centers = spans.map(([, bounds]) => center(bounds));
    const enabled = spans.filter(([segment]) => segment.getAttribute('aria-disabled') !== 'true').sort(([, a], [, b]) => a.x - b.x);
    const title = this.touchOrigin.querySelector<HTMLElement>('[data-astryx-segment-title]');
    const other = enabled.find(([segment]) => segment !== this.touchOrigin)?.[0].querySelector<HTMLElement>('[data-astryx-segment-title]');
    const view = track.ownerDocument.defaultView;
    if (title && other && view) {
      this.faces = {selected: view.getComputedStyle(title).color, unselected: view.getComputedStyle(other).color, spans: enabled};
    }
    if (!centers.length) return;
    const overshoot = segmentedControl.dragOvershoot;
    this.touchGeometry = {box, scale, offset: rect.left + track.clientLeft * scale,
      min: Math.min(...centers) - overshoot, max: Math.max(...centers) + overshoot};
  }

  highlighted(): void {
    if (!this.isPresenting() || this.reducesMotion() || this.lifted || !this.hold()) return;
    this.lifted = true;
    const carried = this.carried!;
    this.hasLiftedEdge = true;
    this.showLiftedEdge();
    const [width, height] = segmentedControl.liftGrowth;
    const size = {
      scaleX: (carried.box.width + width) / carried.box.width,
      scaleY: (carried.box.height + height) / carried.box.height,
    };
    const animator = this.compositor();
    if (animator) {
      this.frameToken++;
      this.springComposite(animator, {x: 0}, segmentedControl.selectionSpring);
      this.springComposite(animator, size, segmentedControl.lift);
    } else {
      const slide = this.spring(segmentedControl.selectionSpring, this.carriedVelocity.x ?? 0);
      const lift = this.spring(segmentedControl.lift);
      this.animateLens({x: 0, ...size}, (from, to, axis) =>
        axis === 'x' ? slide(from, to, axis) : lift(from, to), false);
    }
  }

  private showLiftedEdge(): void {
    this.track?.style.setProperty(layerVariable('lens', 'box-shadow'), 'var(--shadow-low)');
  }

  private hold(): boolean {
    const track = this.track;
    const segment = this.touchOrigin;
    if (!track || !segment || !this.touchGeometry) return false;
    if (this.carried?.segment !== segment) {
      const {box} = this.touchGeometry;
      if (!isLaidOut(box)) return false;
      this.carry(segment, box, null, segment);
    }
    return true;
  }

  drag(clientX: number): void {
    this.highlighted();
    const track = this.track;
    if (!track || !this.touchGeometry || !this.hold()) return;
    const carried = this.carried!;
    const {scale, offset, min, max} = this.touchGeometry;
    const x = Math.min(Math.max((clientX - offset) / scale, min), max);
    const target = x - center(carried.box);
    const animator = this.compositor();
    this.following = animator != null && this.isPresenting();
    if (animator) {
      this.frameToken++;
      if (this.following) {
        this.springComposite(animator, {x: target}, FINGER_TRACKING_SPRING, this.now());
      } else {
        animator.set({x: target});
      }
    } else {
      this.dragX = target;
      this.current = {...this.current, x: target};
      writeLens(track, carried.box, this.current);
    }
    this.followFace();
  }

  private shouldComposite(): boolean {
    return this.lensAnimator != null && !this.reducesMotion();
  }

  private compositor(): Animator | null {
    const animator = this.lensAnimator;
    if (!animator || !this.shouldComposite()) {
      this.handoffToGeometry();
      return null;
    }
    if (!this.compositing && this.track && this.carried) {
      this.cancelRunFrame();
      this.frameToken++;
      this.compositing = true;
      placeLayer(this.track, 'lens', this.carried.box);
      animator.set(this.current);
    }
    return animator;
  }

  private readGeometry(at = this.now()): LensGeometry {
    const animator = this.compositing ? this.lensAnimator : null;
    return animator ? {x: animator.get('x', at), scaleX: animator.get('scaleX', at), scaleY: animator.get('scaleY', at)}
      : this.current;
  }

  private handoffToGeometry(): void {
    if (!this.compositing) return;
    this.current = this.readGeometry();
    this.compositing = false;
    this.lensAnimator?.set(IDENTITY, {promote: false});
    if (this.track && this.carried) writeLens(this.track, this.carried.box, this.current);
  }

  private springComposite(animator: Animator, to: Partial<LensGeometry>, spring: SpringDescription, at?: number) {
    const velocity: Partial<Record<keyof LensGeometry, number>> = {};
    const carriedVelocity = {...this.carriedVelocity};
    for (const property of Object.keys(to) as (keyof LensGeometry)[]) {
      const incoming = carriedVelocity[property];
      if (incoming != null) velocity[property] = incoming;
      delete carriedVelocity[property];
    }
    this.carriedVelocity = carriedVelocity;
    return animator.animate(to, {spring, velocity}, at == null ? undefined : {at});
  }

  private followFace(): void {
    const {faces, touchOrigin, carried, track} = this;
    if (!faces || !touchOrigin || !carried || !track) return;
    const {spans} = faces;
    const at = spans.findIndex(([segment]) => segment === (this.faced ?? touchOrigin));
    const lensCenter = this.presented(carried.box).center;
    const edge = (index: number) => {
      const [, left] = spans[index]!;
      const [, right] = spans[index + 1]!;
      return (left.x + left.width + right.x) / 2;
    };
    if (at >= 0) {
      let next = at;
      while (next + 1 < spans.length && lensCenter > edge(next)) next++;
      while (next > 0 && lensCenter < edge(next - 1)) next--;
      const destinationFace = spans[next];
      if (next !== at && destinationFace &&
          Math.abs(lensCenter - edge(next > at ? at : at - 1)) >= Math.max(8, destinationFace[1].width * .25)) {
        this.restoreFaceStyles();
        const destination = destinationFace[0];
        if (destination !== touchOrigin) {
          this.paintFace(destination, faces.selected);
          this.paintFace(touchOrigin, faces.unselected);
          this.faced = destination;
        }
      }
    }
    if (this.following && this.faceFrame === null) {
      this.faceFrame = track.ownerDocument.defaultView?.requestAnimationFrame(() => {
        this.faceFrame = null;
        this.followFace();
      }) ?? null;
    }
  }

  private paintFace(segment: HTMLElement, color: string): void {
    const title = segment.querySelector<HTMLElement>('[data-astryx-segment-title]');
    if (!title) return;
    this.faceStyles.set(title, [title.style.getPropertyValue('color'), title.style.getPropertyPriority('color')]);
    title.style.setProperty('color', color);
  }

  private restoreFaceStyles(): void {
    for (const [title, [value, priority]] of this.faceStyles) {
      if (value) title.style.setProperty('color', value, priority);
      else title.style.removeProperty('color');
    }
    this.faceStyles.clear();
    this.faced = null;
  }

  private clearFaces(): void {
    if (this.faceFrame !== null) this.track?.ownerDocument.defaultView?.cancelAnimationFrame(this.faceFrame);
    this.faceFrame = null;
    this.restoreFaceStyles();
    this.faces = null;
  }

  release(target: HTMLElement | null): string | null {
    this.endDrag();
    this.clearFaces();
    const value = target?.getAttribute('aria-checked') === 'false' ? target.dataset.value ?? null : null;
    this.touchOrigin = null;
    this.touchGeometry = null;
    this.pendingValue = value;
    if (value === null && this.carried) this.settleLens(this.carried.segment, this.fingerRelease);
    return value;
  }

  clicked(track: HTMLElement, value: string, cancelled: boolean): void {
    if (track !== this.track || this.pendingValue !== value) return;
    if (cancelled) {
      this.cancel();
      return;
    }
    // Accept Vue's controlled update before deciding whether the old selection must settle.
    void nextTick(() => {
      if (this.track === track && this.pendingValue === value &&
        this.segmentFor(track, value)?.getAttribute('aria-checked') !== 'true') this.cancel();
    });
  }

  cancel(): void {
    this.endDrag();
    this.clearFaces();
    this.touchOrigin = null;
    this.touchGeometry = null;
    this.pendingValue = null;
    if (this.carried) this.settleLens(this.carried.segment);
  }

  private endDrag(): void {
    this.following = false;
    if (this.dragX != null) {
      this.cancelRunFrame();
      this.frameToken++;
      this.dragX = null;
    }
  }

  private spring(description: SpringDescription, initialVelocity = 0): (from: number, to: number, axis?: 'x') => MotionCurve {
    const spring = toSpring(resolveMotion(this.track, description));
    return (from, to, axis) => {
      const curve = solveSpring(spring, {from, to, velocity: axis === 'x' ? initialVelocity : 0});
      return {at: time => curve.value(time), velocity: time => curve.velocity(time), duration: curve.settleTime(.001)};
    };
  }

  /** The segment that commits `value`, if the track has one. */
  segmentFor(track: HTMLElement, value: string): HTMLElement | null {
    return (
      segmentsOf(track).find(segment => segment.dataset.value === value) ?? null
    );
  }

  /**
   * The selection moved from `from` to `to`; the DOM already shows `to`.
   * 粗指针使用弹簧，细指针使用主题过渡。Reduce Motion 下直接交还表面。
   */
  select(track: HTMLElement, from: string, to: string): void {
    if (this.track !== track) {
      return;
    }
    const isTouchRelease = this.pendingValue === to && this.fingerRelease;
    this.pendingValue = null;
    const origin = this.segmentFor(track, from);
    const destination = this.segmentFor(track, to);
    if (!this.slidesChanges()) {
      const fade = reducedMotionFade(track, {touchRelease: isTouchRelease});
      if (fade && fade.duration > 0 && origin && destination && typeof track.animate === 'function') {
        this.fadeTo(track, origin, destination, fade);
        return;
      }
      // A fine pointer under Reduce Motion: the theme's transition shows the
      // change.
      this.settle();
      return;
    }
    if (destination == null) {
      // Nothing is selected any more: no surface to carry.
      this.settle();
      return;
    }
    if (this.carried == null && origin == null) {
      // Nothing was selected: there is no surface to slide from.
      return;
    }
    const boxOf = boxesIn(track);
    const to_ = boxOf(destination);
    if (!isLaidOut(to_)) {
      this.settle();
      return;
    }
    const from_ = this.carried == null ? boxOf(origin as HTMLElement) : null;
    this.clearFade();
    this.carry(destination, to_, from_, destination);
    this.settleLens(destination);
  }

  private fadeTo(track: HTMLElement, origin: HTMLElement, destination: HTMLElement, fade: {duration: number; easing: string}): void {
    const priorEntrance = this.fadeAnimations[1];
    const leavingOpacity = priorEntrance?.effect?.getComputedTiming().progress ?? (priorEntrance ? 0 : 1);
    this.clearFade();
    const boxOf = boxesIn(track);
    const previous = this.carried;
    let from = boxOf(origin);
    if (previous) {
      const shown = this.presented(previous.box);
      from = {...previous.box, width: shown.width, x: shown.center - shown.width / 2};
      for (const property of SURFACE_PROPERTIES) {
        track.style.setProperty(layerVariable('after', property), track.style.getPropertyValue(layerVariable('lens', property)));
      }
    } else {
      paintLayer(track, 'after', destination);
    }
    const box = boxOf(destination);
    if (!isLaidOut(box) || !isLaidOut(from)) {
      this.settle();
      return;
    }
    if (leavingOpacity > 0) placeLayer(track, 'after', {...from, y: box.y, height: box.height});
    this.carry(destination, box, null, destination);
    this.current = IDENTITY;
    writeLens(track, box, IDENTITY);
    const timing = {duration: fade.duration, easing: fade.easing, fill: 'both' as const};
    try {
      const leaving = track.animate([{opacity: leavingOpacity}, {opacity: 0}], {...timing, pseudoElement: '::after'});
      this.fadeAnimations = [leaving];
      const entering = track.animate([{opacity: 0}, {opacity: 1}], {...timing, pseudoElement: '::before'});
      this.fadeAnimations.push(entering);
      void entering.finished.then(() => {
        if (this.fadeAnimations.includes(entering)) this.settle();
      }, () => {});
    } catch {
      this.settle();
    }
  }

  private clearFade(): void {
    for (const animation of this.fadeAnimations) animation.cancel();
    this.fadeAnimations = [];
    if (this.track) clearLayer(this.track, 'after');
  }

  /**
   * Whether a change of value slides the lens. A fine pointer under Reduce
   * Motion leaves the change to the theme's transition.
   */
  private slidesChanges(): boolean {
    return !this.reducesMotion();
  }

  /** 共享 animator 的同一判定：系统偏好或主题标记。 */
  private reducesMotion(): boolean {
    return defaultPrefersReducedMotion() || themeReducesMotion(this.track);
  }

  /** Hands the surface back to its segment now and hides the lens. */
  settle(): void {
    this.endDrag();
    if (this.compositing) this.lensAnimator?.set(IDENTITY, {promote: false});
    this.compositing = false;
    this.lifted = false;
    this.hasLiftedEdge = false;
    this.clearFaces();
    this.clearFade();
    this.carriedVelocity = {};
    this.frameToken += 1;
    this.cancelRunFrame();
    const carried = this.carried;
    if (carried != null) {
      this.carried = null;
      this.current = IDENTITY;
      showSurface(carried.hidden);
      for (const segment of this.abandoned) {
        showSurface(segment);
      }
      this.abandoned.clear();
      if (this.track != null) {
        clearLayer(this.track, 'lens');
      }
    }
    // Once the surfaces are back on screen, so nothing fades in.
    this.thawTransitions();
  }

  /**
   * The control resized. The lens aims at boxes measured when its motion
   * began, so it hands the surface back rather than land somewhere stale.
   */
  resized(track: HTMLElement): void {
    const carried = this.carried;
    if (carried == null || this.touchOrigin != null || this.track !== track) {
      return;
    }
    if (
      Math.abs(track.offsetWidth - carried.trackSize.width) < 0.5 &&
      Math.abs(track.offsetHeight - carried.trackSize.height) < 0.5
    ) {
      return;
    }
    this.settle();
  }

  /** Ends everything in flight (unmount). */
  stop(): void {
    this.settle();
    this.touchOrigin = null;
    this.touchGeometry = null;
    this.pendingValue = null;
    this.lensAnimator?.dispose();
    this.lensAnimator = null;
    this.cancelThaw();
    this.restoreTransitions();
  }

  /**
   * A fine pointer's carry. The segments' own transitions go off while the
   * lens is on screen, so the borrowed surface does not fade out and back in.
   */
  private stillTransitions(): void {
    const track = this.track;
    if (track == null) {
      return;
    }
    this.cancelThaw();
    for (const segment of segmentsOf(track)) {
      if (!this.stilled.has(segment)) {
        this.stilled.set(segment, [
          segment.style.getPropertyValue('transition-property'),
          segment.style.getPropertyPriority('transition-property'),
        ]);
      }
      segment.style.setProperty('transition-property', 'none', 'important');
    }
  }

  /**
   * Gives the stilled segments their transitions back two frames after the
   * hand-back, once the surfaces it gave back have been on screen.
   */
  private thawTransitions(): void {
    if (this.stilled.size === 0 || this.thawFrame != null) {
      return;
    }
    const view = this.track?.ownerDocument.defaultView;
    if (view == null) {
      this.restoreTransitions();
      return;
    }
    this.thawFrame = view.requestAnimationFrame(() => {
      this.thawFrame = view.requestAnimationFrame(() => {
        this.thawFrame = null;
        this.restoreTransitions();
      });
    });
  }

  private cancelThaw(): void {
    if (this.thawFrame != null) {
      this.track?.ownerDocument.defaultView?.cancelAnimationFrame(this.thawFrame);
      this.thawFrame = null;
    }
  }

  private restoreTransitions(): void {
    for (const [segment, [value, priority]] of this.stilled) {
      if (value === '') {
        segment.style.removeProperty('transition-property');
      } else {
        segment.style.setProperty('transition-property', value, priority);
      }
    }
    this.stilled.clear();
  }

  private cancelRunFrame(): void {
    if (this.runFrame != null) {
      cancelFrame(this.runFrame);
      this.runFrame = null;
    }
  }

  /**
   * Binds the lens for `segment`, with `box` as its layout box and `paint`'s
   * surface, the selected segment's. It keeps what is on screen. With nothing
   * carried, it starts from `from`, a segment's resting box. Otherwise it
   * starts from the presented geometry, re-based onto the new box.
   */
  private carry(
    segment: HTMLElement,
    box: Box,
    from: Box | null,
    paint: HTMLElement,
  ): void {
    const track = this.track;
    if (track == null) {
      return;
    }
    // Before the surface is borrowed: it must not fade out.
    if (!this.isPresenting()) this.stillTransitions();
    const previous = this.carried;
    const animator = this.compositing ? this.lensAnimator : null;
    const now = this.now();
    this.carriedVelocity = {};
    let start: LensGeometry;
    if (previous != null) {
      const presented = this.presented(previous.box, now);
      start = {
        x: presented.center - center(box),
        scaleX: presented.width / box.width,
        scaleY: presented.height / box.height,
      };
      if (animator) {
        this.carriedVelocity = {
          x: animator.getVelocity('x', now),
          scaleX: animator.getVelocity('scaleX', now) * previous.box.width / box.width,
          scaleY: animator.getVelocity('scaleY', now) * previous.box.height / box.height,
        };
      }
    } else {
      const origin = from ?? box;
      start = {
        x: center(origin) - center(box),
        scaleX: origin.width / box.width,
        scaleY: origin.height / box.height,
      };
    }
    if (previous?.hidden !== paint) {
      if (previous != null) {
        this.abandoned.add(previous.hidden);
      }
      // A segment abandoned mid-flight still has its surface hidden: read its
      // paint with it shown.
      if (this.abandoned.has(paint)) {
        showSurface(paint);
      }
      paintLayer(track, 'lens', paint);
      if (this.hasLiftedEdge) this.showLiftedEdge();
      hideSurface(paint);
      this.abandoned.delete(paint);
    }
    placeLayer(track, 'lens', box);
    this.carried = {
      segment,
      box,
      hidden: paint,
      trackSize: {width: track.offsetWidth, height: track.offsetHeight},
    };
    // A slide already on screen continues from this instant.
    this.cancelRunFrame();
    this.frameToken += 1;
    this.current = start;
    if (this.lensAnimator && this.shouldComposite()) {
      this.compositing = true;
      this.lensAnimator.set(start);
    } else {
      if (this.compositing) this.lensAnimator?.set(IDENTITY, {promote: false});
      this.compositing = false;
      writeLens(track, box, start);
    }
  }

  /** The lens's presented center and size, from the current geometry. */
  private presented(box: Box, at?: number): {
    center: number;
    width: number;
    height: number;
  } {
    const geometry = this.readGeometry(at);
    return {center: center(box) + geometry.x, width: box.width * geometry.scaleX, height: box.height * geometry.scaleY};
  }

  /**
   * The lens settles at its resting place. A fine pointer takes the theme's
   * duration and easing, as the segments' own transition does: the shared
   * `readThemeTiming` reads them from the destination segment's transition
   * (they stay readable while a carry turns its property off), and the same
   * `progress`/`mapProgress`/`mapRange` building blocks shape the curve.
   */
  private settleLens(segment: HTMLElement, touchRelease = false): void {
    if (!this.slidesChanges()) {
      const track = this.track;
      const fade = reducedMotionFade(track, {touchRelease});
      if (track && this.carried && fade && fade.duration > 0 && typeof track.animate === 'function') {
        this.fadeTo(track, segment, segment, fade);
        return;
      }
      this.settle();
      return;
    }
    const animator = this.compositor();
    const lifted = this.lifted;
    this.lifted = false;
    const progress = readThemeTiming(segment) ?? INSTANT;
    const themeCurve = (from: number, to: number): MotionCurve =>
      mapProgress(progress, mapRange([0, 1], [from, to], {clamp: false}));
    if (animator) {
      const token = ++this.frameToken;
      let handles: readonly MotionHandle[];
      if (!this.isPresenting()) {
        const at = this.carriedVelocity.x == null ? undefined : this.now();
        const from = this.readGeometry(at);
        this.carriedVelocity = {};
        handles = [animator.play({
          x: themeCurve(from.x, 0),
          scaleX: themeCurve(from.scaleX, 1),
          scaleY: themeCurve(from.scaleY, 1),
        }, {at})];
      } else if (lifted) {
        handles = [
          this.springComposite(animator, {x: 0}, segmentedControl.selectionSpring),
          this.springComposite(animator, {scaleX: 1, scaleY: 1}, segmentedControl.lift),
        ];
      } else {
        handles = [this.springComposite(animator, IDENTITY, segmentedControl.selectionSpring)];
      }
      void Promise.all(handles.map(handle => handle.finished)).then(done => {
        if (token === this.frameToken && done.every(Boolean)) this.settle();
      });
      return;
    }
    const slide = this.spring(segmentedControl.selectionSpring, this.carriedVelocity.x ?? 0);
    const shrink = lifted ? this.spring(segmentedControl.lift) : slide;
    const toward = this.isPresenting()
      ? (from: number, to: number, axis?: 'x') => axis === 'x' ? slide(from, to, axis) : shrink(from, to)
      : themeCurve;
    this.carriedVelocity = {};
    this.animateLens(IDENTITY, toward, true);
  }

  private animateLens(destination: LensGeometry, toward: (from: number, to: number, axis?: 'x') => MotionCurve, land: boolean): void {
    const track = this.track;
    const carried = this.carried;
    if (!track || !carried) return;
    this.cancelRunFrame();
    this.frameToken++;
    const start = this.current;
    const x = toward(start.x, destination.x, 'x');
    const scaleX = toward(start.scaleX, destination.scaleX);
    const scaleY = toward(start.scaleY, destination.scaleY);
    const duration = Math.max(x.duration, scaleX.duration, scaleY.duration);
    const token = this.frameToken;
    const began = this.now();

    const finish = (): void => {
      if (token !== this.frameToken || this.carried !== carried) {
        return;
      }
      this.cancelRunFrame();
      this.current = {...destination, x: this.dragX ?? destination.x};
      writeLens(track, carried.box, this.current);
      if (land) this.settle();
    };

    const step = (): void => {
      if (token !== this.frameToken || this.carried !== carried) {
        return;
      }
      this.runFrame = null;
      const elapsed = (this.now() - began) / 1000;
      if (elapsed >= duration) {
        finish();
        return;
      }
      this.current = {
        x: this.dragX ?? x.at(Math.min(elapsed, x.duration)),
        scaleX: scaleX.at(Math.min(elapsed, scaleX.duration)),
        scaleY: scaleY.at(Math.min(elapsed, scaleY.duration)),
      };
      writeLens(track, carried.box, this.current);
      this.runFrame = requestFrame(step);
    };

    if (!(duration > 0)) {
      // A theme that gives the segments no transition: the lens lands at once.
      finish();
      return;
    }
    this.runFrame = requestFrame(step);
  }
}

/**
 * Wires `SegmentedSelectionMotion` to a SegmentedControl. While attached,
 * every change of `value` slides the selection in the commit that shows the
 * new value, so no frame shows it unanimated.

 */
export function useSegmentedSelectionMotion(
  trackRef: Ref<HTMLElement | null>,
  value: () => string,
  isPresenting: () => boolean = () => false,
): SegmentedSelectionMotion {
  registerSegmentedTable();
  registerSpringsTable();
  const motion = new SegmentedSelectionMotion({isPresenting});
  let observer: ResizeObserver | null = null;

  const attach = (element: HTMLElement | null): void => {
    observer?.disconnect();
    observer = null;
    motion.attachTrack(element);
    // The lens aims at boxes measured when its motion began; a resize hands
    // the surface back (官方 observeResize(track, ...)）。
    if (element != null && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => motion.resized(element));
      observer.observe(element);
    }
  };

  onMounted(() => attach(trackRef.value));
  watch(trackRef, attach, {flush: 'post'});
  watch(isPresenting, () => motion.settle(), {flush: 'post'});
  onBeforeUnmount(() => {
    observer?.disconnect();
    observer = null;
    motion.stop();
  });

  // The DOM already shows the new value when the slide starts (官方 layout
  // effect 在 commit 后、paint 前运行；Vue 对应 flush:'post'）。
  watch(
    value,
    (to, from) => {
      const track = trackRef.value;
      if (track == null || from === to) {
        return;
      }
      motion.select(track, from, to);
    },
    {flush: 'post'},
  );

  return motion;
}
