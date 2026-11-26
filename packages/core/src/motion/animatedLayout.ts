// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/animatedLayout.ts（4139 行）的核心子集

/**
 * @file animatedLayout.ts
 * @input DOM（布局矩形、computed style）与 Web Animations；主题的 move 曲线/时长、
 *   Reduce Motion 交叉淡化
 * @output `createAnimatedLayout`（不透明 handle）、`reportLayoutChange`、
 *   `playLayoutChange`、`holdLayoutExit`、`releaseLayoutExit`、
 *   `applyLayoutChangeTransition`
 * @position motion 内核：尺寸变化时「变化元素之后的内容滑动到新位置」的唯一模块
 *   （spec:AST-105 的 size-change glide）。组件通过 `useAnimatedLayout` 拿 handle。
 *
 * 工作方式（已移植的核心）：
 * - `measureBefore()` 在变化提交前记录：从变化元素向上走到 handle 的容器，每层记录
 *   变化元素之后/之前兄弟元素的矩形（`display: contents` 继续下钻；绝对/固定/
 *   隐藏/零尺寸跳过）。
 * - `animate()` 在提交后（layout effect）读新位置，对每个位移 ≥ 0.5px 的兄弟元素
 *   播放「从旧位置到 0」的 compositor translate（本 Vue 版用共享 animator 的
 *   `y` 通道），时长/曲线取主题的 `--duration-medium` / `--ease-move`。
 * - `playLayoutChange()` 让变化元素自己以同一 motion 现身；`holdLayoutExit()` 让
 *   离场元素留在屏幕上但立即让出空间（负 end margin），淡出/裁切后由组件隐藏。
 * - Reduce Motion（`prefers-reduced-motion` 或主题标记）：细指针立即落位，粗指针
 *   用 200ms 交叉淡化。
 *
 * 批次起点、可见带和相邻元素联动的实现状态见 docs/parity/motion.md。
 */

import {animatorFor, motionNow, type MotionHandle} from './animator';
import {LATE_START_MS} from './frameBlock';
import {batchPresented} from './presentation';
import {parseCssEasing, parseMotionRoleValue} from './roles';
import {cubicBezier} from './bezier';
import {solveSpring, toSpring, type SpringDescription} from './spring';
import {reducedMotionCrossFade} from './uikit/timing';
import {themeReducesMotion} from './themeReducesMotion';
import {inertCopy, placeOver, visiblePartCopy, wrapText} from './transientCopy';
import {paintedBackground} from './inertClone';
import {sharedKey, sharedWeakMap} from '../utils/sharedRealm';

/** 小于这么多像素的位移不值得播。 */
const MIN_SHIFT_PX = 0.5;
/** 触摸交叉淡化的上限（design:reduced-motion DR2）。 */
const CROSS_FADE_CAP_MS = 200;
/** 主题 duration token 缺失时的回退（core 声明的 `--duration-medium`）。 */
const FALLBACK_DURATION_MS = 410;
/** 主题 easing token 缺失时的回退（core 声明的 `--ease-move`）。 */
const FALLBACK_EASING = 'cubic-bezier(0.24, 1, 0.4, 1)';

const AREA = sharedKey('animated-layout/area', 1);

/** 一个区域的动画句柄（官方不透明 handle）。 */
export interface AnimatedLayout {
  readonly '@astryxdesign/core/animated-layout/v1'?: never;
}

/** 创建一个布局动画 handle，变化运行时才读取区域。 */
export function createAnimatedLayout(area: () => Element | null): AnimatedLayout {
  return Object.freeze(Object.defineProperty({}, AREA, {value: area}));
}

/** @internal Share the area lookup with the Table expansion observer. */
export function readAnimatedLayoutArea(handle: AnimatedLayout | null | undefined): Element | null {
  if (handle == null) return null;
  const area = (handle as {readonly [AREA]?: () => Element | null})[AREA];
  if (typeof area === 'function') return area();
  // Older Vue callers may still hold a handle created before the shared protocol.
  const legacy = handle as {readonly container?: () => Element | null};
  return typeof legacy.container === 'function' ? legacy.container() : null;
}

/** 一次变化播什么。 */
type LayoutMotion =
  | {kind: 'glide'; durationMs: number; easing: string; remaining(t: number): number}
  | {kind: 'fade'; durationMs: number; easing: string}
  | {kind: 'instant'};

function matches(element: Element, query: string): boolean {
  const view = element.ownerDocument.defaultView;
  return (
    typeof view?.matchMedia === 'function' && view.matchMedia(query).matches
  );
}

function computedStyleOf(element: Element): CSSStyleDeclaration | null {
  const view = element.ownerDocument.defaultView;
  return view == null ? null : view.getComputedStyle(element);
}

/** 从主题令牌读一个时长（ms）；`0` / 缺失返回 null。 */
function themeDurationMs(area: Element, token: string): number | null {
  const style = computedStyleOf(area);
  if (style == null) {
    return null;
  }
  const text = style.getPropertyValue(token).trim();
  if (text === '') {
    return null;
  }
  const ms = parseMotionRoleValue('duration', text);
  return ms != null && ms > 0 ? ms : null;
}

/** 从主题令牌读一条 easing；缺失返回 null。 */
function themeEasing(area: Element): string | null {
  const style = computedStyleOf(area);
  if (style == null) {
    return null;
  }
  const text =
    style.getPropertyValue('--ease-move').trim() ||
    style.getPropertyValue('--ease-standard').trim();
  if (text === '') {
    return null;
  }
  return parseCssEasing(text) != null ? text : null;
}

const releaseGlides = new WeakMap<Element, Extract<LayoutMotion, {kind: 'glide'}>>();

export function glideNextChange(area: Element, spring: SpringDescription, velocity: number): void {
  const curve = solveSpring(toSpring(spring), {from: 0, to: 1, velocity});
  const durationMs = Math.max(16, curve.settleTime(0.001) * 1000);
  const glide = {
    kind: 'glide' as const,
    durationMs,
    easing: 'linear',
    remaining: (time: number) => time >= durationMs ? 0 : 1 - curve.value(time / 1000),
  };
  releaseGlides.set(area, glide);
  const view = area.ownerDocument.defaultView;
  if (typeof view?.requestAnimationFrame === 'function') {
    view.requestAnimationFrame(() => view.requestAnimationFrame(() => {
      if (releaseGlides.get(area) === glide) releaseGlides.delete(area);
    }));
  } else {
    setTimeout(() => {
      if (releaseGlides.get(area) === glide) releaseGlides.delete(area);
    }, 32);
  }
}

/** 区域此刻的 motion：Reduce Motion 优先，否则主题的 medium move。 */
function layoutMotion(area: Element): LayoutMotion {
  if (
    matches(area, '(prefers-reduced-motion: reduce)') ||
    themeReducesMotion(area)
  ) {
    if (!matches(area, '(pointer: coarse)')) {
      return {kind: 'instant'};
    }
    const [x1, y1, x2, y2] = reducedMotionCrossFade.curve;
    return {
      kind: 'fade',
      durationMs: Math.min(
        CROSS_FADE_CAP_MS,
        reducedMotionCrossFade.durationMs,
      ),
      easing: `cubic-bezier(${x1}, ${y1}, ${x2}, ${y2})`,
    };
  }
  const release = releaseGlides.get(area);
  if (release) return release;
  const durationMs =
    themeDurationMs(area, '--duration-medium') ?? FALLBACK_DURATION_MS;
  const easing = themeEasing(area) ?? FALLBACK_EASING;
  const points = parseCssEasing(easing) ?? [0.24, 1, 0.4, 1];
  const ease = cubicBezier(points as [number, number, number, number]);
  return {
    kind: 'glide',
    durationMs,
    easing,
    remaining: t => (t >= durationMs ? 0 : 1 - ease(t / durationMs)),
  };
}

/** @internal The shared clock for a layout change in this area. */
export function layoutMotionFor(area: Element): LayoutMotion {
  return layoutMotion(area);
}

/** 元素是否参与滑动（绝对/固定/隐藏/零尺寸/`display: contents` 跳过）。 */
function isCandidate(element: Element): boolean {
  if (element.nodeType !== 1) {
    return false;
  }
  const style = computedStyleOf(element);
  if (style == null) {
    return false;
  }
  if (
    style.position === 'absolute' ||
    style.position === 'fixed' ||
    style.display === 'none' ||
    style.visibility === 'hidden'
  ) {
    return false;
  }
  if (style.display === 'contents') {
    return false;
  }
  const rect = element.getBoundingClientRect();
  return rect.width > 0 || rect.height > 0;
}

function rectOf(element: Element): DOMRect {
  return element.getBoundingClientRect();
}

function originOf(area: Element): LayoutRide {
  const box = rectOf(area);
  return {x: box.left - area.scrollLeft, y: box.top - area.scrollTop};
}

function visibleRect(area: Element): DOMRect {
  const box = rectOf(area);
  const view = area.ownerDocument.defaultView;
  const left = Math.max(box.left, 0);
  const top = Math.max(box.top, 0);
  return new DOMRect(left, top, Math.max(0, Math.min(box.right, view?.innerWidth ?? box.right) - left),
    Math.max(0, Math.min(box.bottom, view?.innerHeight ?? box.bottom) - top));
}

function intersects(a: DOMRect, b: DOMRect): boolean {
  return a.width > 0 && a.height > 0 && a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom;
}

/** Geometry with the active glide removed, so a retarget adds only the new move. */
function layoutRectOf(element: Element): DOMRect {
  const box = rectOf(element);
  const glide = glides.get(element);
  if (!glide) return box;
  const offset = glide.offsetAt(timelineNow(element));
  return new DOMRect(box.left - offset.x, box.top - offset.y, box.width, box.height);
}

function visibleBand(area: Element, reach: number): {top: number; bottom: number} | null {
  const view = area.ownerDocument.defaultView;
  if (!view || view.innerHeight <= 0) return null;
  let top = view.visualViewport?.offsetTop ?? 0;
  let bottom = top + (view.visualViewport?.height ?? view.innerHeight);
  for (let node: Element | null = area; node; node = node.parentElement) {
    if (!/^(auto|scroll|clip|hidden)$/.test(view.getComputedStyle(node).overflowY)) continue;
    const rect = node.getBoundingClientRect();
    top = Math.max(top, rect.top);
    bottom = Math.min(bottom, rect.bottom);
  }
  return {top: top - reach, bottom: bottom + reach};
}

/** Records the visible band and its possible travel, along the changed branch. */
function collectCandidates(
  changed: Element,
  area: Element,
  out: Map<Element, DOMRect>,
  reach: number,
): ReadonlySet<Element> {
  const followers = new Set<Element>();
  const band = visibleBand(area, reach);
  function visit(element: Element): DOMRect | undefined {
    const recorded = out.get(element);
    if (!recorded && computedStyleOf(element)?.display === 'contents') {
      for (const child of Array.from(element.children)) visit(child);
      return undefined;
    }
    if (!recorded && !isCandidate(element)) return undefined;
    const rect = recorded ?? layoutRectOf(element);
    if (!band || (rect.bottom >= band.top && rect.top <= band.bottom)) {
      out.set(element, rect);
      followers.add(element);
    }
    return rect;
  }
  if (!out.has(changed)) out.set(changed, layoutRectOf(changed));
  for (let node: Element | null = changed; node && node !== area; node = node.parentElement) {
    const parentStyle = node.parentElement ? computedStyleOf(node.parentElement) : null;
    const ordered = parentStyle?.writingMode === 'horizontal-tb' &&
      (parentStyle.display === 'block' || parentStyle.display === 'flex' && parentStyle.flexDirection === 'column');
    for (const step of ['nextElementSibling', 'previousElementSibling'] as const) {
      for (let sibling = node[step]; sibling; sibling = sibling[step]) {
        const rect = visit(sibling);
        if (ordered && band && rect &&
            (step === 'nextElementSibling' ? rect.top > band.bottom : rect.bottom < band.top)) break;
      }
    }
  }
  return followers;
}

/** 区域的面积。 */
function areaOf(
  handle: AnimatedLayout | null | undefined,
  element: Element,
): Element | null {
  const area = readAnimatedLayoutArea(handle);
  return area != null && area !== element && area.contains(element) ? area : null;
}

/** 一个区域的待处理变化。 */
interface Batch {
  changed: Set<Element>;
  before: Map<Element, DOMRect>;
  followers: Map<Element, ReadonlySet<Element>>;
  beforeMove: Array<(candidates: ReadonlyArray<Element>) => void>;
  origin: LayoutRide;
  scheduled: boolean;
  changedSize: number;
  reach: number;
}

const batches = new WeakMap<Element, Batch>();

function batchFor(area: Element): Batch {
  let batch = batches.get(area);
  if (batch == null) {
    batch = {changed: new Set(), before: new Map(), followers: new Map(), beforeMove: [],
      origin: originOf(area), scheduled: false, changedSize: 0, reach: 0};
    batches.set(area, batch);
  }
  return batch;
}

/** 一次变化的报告句柄。 */
export interface LayoutChange {
  /** 在变化提交前（引发变化的事件里）调用。 */
  measureBefore(): void;
  /**
   * 在变化提交后（layout effect）调用；返回这次变化是否被测量。
   * `beforeMove` 在同一提交的布局测量之后、任何 glide 开始之前运行。
   */
  animate(beforeMove?: (candidates: ReadonlyArray<Element>) => void): boolean;
}

function flushLayoutBatch(area: Element, batch: Batch): void {
  if (batches.get(area) !== batch) return;
  batches.delete(area);
  const motion = layoutMotion(area);
  const notify = (candidates: ReadonlyArray<Element>) => {
    for (const callback of batch.beforeMove) callback(candidates);
  };
  if (motion.kind === 'instant' || !area.isConnected) {
    notify([]);
    return;
  }
  const candidates = new Set<Element>();
  for (const change of batch.changed) {
    for (const follower of batch.followers.get(change) ?? []) candidates.add(follower);
  }
  const visible = visibleRect(area);
  const origin = originOf(area);
  const originShift = {x: origin.x - batch.origin.x, y: origin.y - batch.origin.y};
  const changes = [...batch.changed];
  const nearer = (delta: number, originDelta: number) => Math.abs(delta + originDelta) < Math.abs(delta) ? delta + originDelta : delta;
  const moves = new Map<Element, LayoutRide>();
  const visibleElements = new Set<Element>();
  for (const element of candidates) {
    const before = batch.before.get(element);
    if (!element.isConnected || !before || !isCandidate(element)) continue;
    const after = layoutRectOf(element);
    const rtl = isRtl(element.parentElement ?? element);
    let x = rtl ? before.right - after.right : before.left - after.left;
    let y = before.top - after.top;
    // A leading sibling stays anchored to the area when scrolling or an outer layout shift moves it.
    if (changes.every(change => (element.compareDocumentPosition(change) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0)) {
      x = nearer(x, originShift.x);
      y = nearer(y, originShift.y);
    }
    moves.set(element, {x, y});
    if (intersects(before, visible) || intersects(after, visible)) visibleElements.add(element);
  }
  notify([...moves.keys()]);
  const start = area.ownerDocument.timeline?.currentTime == null
    ? clockOf(area.ownerDocument)
    : layoutStartFor(area.ownerDocument);
  batchPresented(() => {
    for (const [element, move] of moves) {
      if (!element.isConnected || !visibleElements.has(element)) continue;
      let {x, y} = move;
      for (let parent = element.parentElement; parent && parent !== area; parent = parent.parentElement) {
        const ancestor = moves.get(parent);
        if (ancestor) {
          x -= ancestor.x;
          y -= ancestor.y;
          break;
        }
      }
      if (Math.abs(x) < MIN_SHIFT_PX && Math.abs(y) < MIN_SHIFT_PX) continue;
      if (motion.kind === 'fade') playVisibilityEffect(element, motion, 0, 1, 'block-end', start);
      else playGlide(element, {x, y}, motion, start);
    }
  });
}

type Target = {readonly current: Element | null} | (() => Element | null);

function resolveTarget(target: Target): Element | null {
  return typeof target === 'function' ? target() : target.current;
}

/** 报告 `element` 的尺寸变化给 handle 的区域。 */
export function reportLayoutChange(
  handle: AnimatedLayout | null | undefined,
  target: Target,
): LayoutChange {
  return {
    measureBefore() {
      const element = resolveTarget(target);
      if (element == null || handle == null) {
        return;
      }
      const area = areaOf(handle, element);
      if (area == null) {
        return;
      }
      beginChange(element.ownerDocument);
      const batch = batchFor(area);
      if (batch.changed.has(element)) {
        return;
      }
      batch.changed.add(element);
      batch.changedSize += Math.max(1, rectOf(element).height);
      const reach = Math.max(batch.changedSize, visibleRect(area).height);
      const rebuild = reach > batch.reach;
      if (rebuild) batch.reach = Math.max(reach, batch.reach * 2);
      for (const changed of rebuild ? batch.changed : [element]) {
        batch.followers.set(changed, collectCandidates(changed, area, batch.before, batch.reach));
      }
    },
    animate(beforeMove) {
      const element = resolveTarget(target);
      if (element == null || handle == null) {
        return false;
      }
      const area = areaOf(handle, element);
      const batch = area == null ? undefined : batches.get(area);
      if (area == null || batch == null || !batch.changed.has(element)) {
        return false;
      }
      if (beforeMove) batch.beforeMove.push(beforeMove);
      if (!batch.scheduled) {
        batch.scheduled = true;
        queueMicrotask(() => flushLayoutBatch(area, batch));
      }
      return true;
    },
  };
}

interface Glide {
  readonly start: number;
  readonly durationMs: number;
  readonly shownBefore: LayoutRide;
  offsetAt(time: number): LayoutRide;
  readonly handle: MotionHandle;
}

const glides = new WeakMap<Element, Glide>();

/** The layout motion an adopter can follow without inspecting unrelated element animations. */
export function layoutGlideOf(element: Element): MotionHandle | null {
  return glides.get(element)?.handle ?? null;
}

/** @internal Ends the current glide at the element's layout position. */
export function landLayoutGlide(element: Element): void {
  const glide = glides.get(element);
  if (!glide) return;
  const time = layoutStartFor(element.ownerDocument);
  const offset = glide.offsetAt(time);
  const animator = animatorFor(element as HTMLElement);
  const base: Partial<Record<'x' | 'y', number>> = {};
  for (const axis of ['x', 'y'] as const) {
    if (glide.handle.properties.includes(axis)) {
      base[axis] = animator.get(axis, time) - offset[axis];
    }
  }
  glides.delete(element);
  glide.handle.stop();
  animator.set(base);
}

/** Add a layout correction to the prior displacement without seizing another axis. */
function playGlide(
  element: Element,
  shift: LayoutRide,
  motion: Extract<LayoutMotion, {kind: 'glide'}>,
  start: number,
): void {
  const animator = animatorFor(element as HTMLElement);
  const previous = glides.get(element);
  const shownBefore = previous?.offsetAt(start) ?? NO_RIDE;
  const tracks: Partial<Record<'x' | 'y', {duration: number; at(t: number): number; velocity(t: number): number}>> = {};
  const priorEnd = previous ? previous.start + previous.durationMs : start;
  const durationMs = Math.max(motion.durationMs, priorEnd - start);
  const duration = durationMs / 1000;
  const offsetAt = (time: number): LayoutRide => {
    const carry = time < priorEnd ? previous?.offsetAt(time) ?? NO_RIDE : NO_RIDE;
    const remaining = motion.remaining(Math.max(0, time - start));
    return {x: carry.x + shift.x * remaining, y: carry.y + shift.y * remaining};
  };
  for (const property of ['x', 'y'] as const) {
    if (Math.abs(shift[property]) < MIN_SHIFT_PX && Math.abs(shownBefore[property]) < MIN_SHIFT_PX) continue;
    const at = (t: number) => offsetAt(start + t * 1000)[property];
    tracks[property] = {
      duration,
      at,
      velocity(t) {
        const from = Math.max(0, t - 0.001);
        const to = Math.min(duration, t + 0.001);
        return to > from ? (at(to) - at(from)) / (to - from) : 0;
      },
    };
  }
  const handle = animator.play(tracks, {at: start});
  const glide: Glide = {
    start, durationMs, shownBefore: offsetAt(start), handle, offsetAt,
  };
  glides.set(element, glide);
  void handle.finished.then(() => {
    if (glides.get(element) === glide) glides.delete(element);
  });
}

interface VisibilityPlayback {
  animation: Animation | null;
  finished: Promise<boolean>;
  shown: () => number;
  stop: () => void;
}

const visibilityEffects = new WeakMap<Element, VisibilityPlayback>();
const stoppedVisibility = new WeakMap<Element, {document: Document; at: number; shown: number}>();

function timelineNow(element: Element): number {
  const time = element.ownerDocument.timeline?.currentTime;
  return typeof time === 'number' ? time : element.ownerDocument.defaultView?.performance.now() ?? motionNow();
}

function takeShown(element: Element, atRest: number): number {
  const running = visibilityEffects.get(element);
  const stopped = stoppedVisibility.get(element);
  stoppedVisibility.delete(element);
  if (!running) {
    const elapsed = stopped ? timelineNow(element) - stopped.at : Infinity;
    return stopped?.document === element.ownerDocument && elapsed >= 0 && elapsed <= 16 ? stopped.shown : atRest;
  }
  const shown = running.shown();
  visibilityEffects.delete(element);
  running.stop();
  return shown;
}

function visibilityFrame(edge: LayoutEdge, shown: number, rtl: boolean): Keyframe {
  const hidden = `${100 * (1 - Math.max(0, Math.min(1, shown)))}%`;
  const sides = ['0', '0', '0', '0'];
  const index = edge === 'block-start' ? 0 : edge === 'block-end' ? 2 : (edge === 'inline-end') !== rtl ? 1 : 3;
  sides[index] = hidden;
  return {opacity: shown, clipPath: `inset(${sides.join(' ')})`};
}

function playVisibilityEffect(
  element: Element,
  motion: Exclude<LayoutMotion, {kind: 'instant'}>,
  from: number,
  to: number,
  edge: LayoutEdge,
  start: number,
): VisibilityPlayback {
  const fading = motion.kind === 'fade';
  const ease = fading ? parseCssEasing(motion.easing) : null;
  const eased = ease ? cubicBezier(ease as [number, number, number, number]) : (p: number) => p;
  const fraction = (elapsed: number) => from + (to - from) * (motion.kind === 'glide'
    ? 1 - motion.remaining(elapsed) : eased(Math.min(1, elapsed / motion.durationMs)));
  const rtl = edge.startsWith('inline') && isRtl(element);
  const animation = playFrames(element, time => fading
    ? {opacity: time === 0 ? from : to} : visibilityFrame(edge, fraction(time), rtl),
  motion.durationMs, fading ? motion.easing : 'linear', start, fading, to === 0 ? 'both' : 'backwards');
  if (animation) {
    return {animation, finished: animation.finished.then(() => true, () => false),
      shown: () => fraction(Math.max(0, Number(animation.currentTime) || 0)), stop: () => animation.cancel()};
  }
  const animator = animatorFor(element as HTMLElement);
  const effect = animator.play({opacity: {
    duration: motion.durationMs / 1000,
    at: time => fraction(time * 1000),
    velocity: () => 0,
  }}, {at: start});
  return {
    animation: null,
    finished: effect.finished,
    shown: () => effect.value('opacity'),
    stop() {
      effect.stop();
      animator.set({opacity: 1});
    },
  };
}

/** Reveal the changed element on the same clock as its layout glide. */
export function playLayoutChange(
  handle: AnimatedLayout | null | undefined,
  element: Element,
  {edge = 'block-end'}: {edge?: LayoutEdge} = {},
): Animation | null {
  const area = areaOf(handle, element);
  if (!area || !intersects(rectOf(element), visibleRect(area))) return null;
  const motion = layoutMotion(area);
  if (motion.kind === 'instant') return null;
  const from = takeShown(element, 0);
  const playback = playVisibilityEffect(element, motion, from, 1, edge, layoutStartFor(element.ownerDocument));
  visibilityEffects.set(element, playback);
  void playback.finished.then(() => {
    if (visibilityEffects.get(element) === playback) visibilityEffects.delete(element);
  });
  return playback.animation;
}

/** 被 holdLayoutExit 替换掉的内联样式，release 时原样放回。 */
interface ReplacedStyles {
  readonly values: ReadonlyArray<readonly [string, string, string]>;
  readonly inert: boolean;
  playback?: VisibilityPlayback;
}

const replaced = new WeakMap<HTMLElement, ReplacedStyles>();

const EXIT_PROPERTIES = [
  'margin-block-start',
  'margin-block-end',
  'margin-inline-start',
  'margin-inline-end',
  'pointer-events',
  'opacity',
  'transition-duration',
  'transition-timing-function',
] as const;

/** 边缘：披露/rail 两态展开收起用哪一条边。 */
export type LayoutEdge =
  | 'block-start'
  | 'block-end'
  | 'inline-start'
  | 'inline-end';

/** 一个元素沿边缘展示的范围（视口 px）。 */
export interface LayoutRide {
  readonly x: number;
  readonly y: number;
}

/** 裁剪函数：从 `edge` 边遮住 `hiddenPx`。 */
function pxClip(edge: LayoutEdge, hiddenPx: number, rtl: boolean): string {
  if (edge === 'block-start') {
    return `inset(${hiddenPx}px 0 0 0)`;
  }
  if (edge === 'block-end') {
    return `inset(0 0 ${hiddenPx}px 0)`;
  }
  // 与官方 edgeClip 的索引一致：`(edge === 'inline-end') !== rtl ? 右侧 : 左侧`。
  // LTR 下 inline-start 隐藏左侧、inline-end 隐藏右侧；RTL 镜像。此前两个分支写反了。
  if (edge === 'inline-start') {
    return rtl ? `inset(0 ${hiddenPx}px 0 0)` : `inset(0 0 0 ${hiddenPx}px)`;
  }
  return rtl ? `inset(0 0 0 ${hiddenPx}px)` : `inset(0 ${hiddenPx}px 0 0)`;
}

/** `edge` 边在 `rtl` 下是否镜像。 */
function isRtl(element: Element): boolean {
  const view = element.ownerDocument.defaultView;
  return view?.getComputedStyle(element).direction === 'rtl';
}

interface ChangeStart {
  readonly frame: number;
  readonly at: number;
  last: number;
}

const changeStarts = sharedWeakMap<Document, ChangeStart>(
  'motion/animated-layout/change-starts',
  1,
);

function clockOf(doc: Document): number {
  return (doc.defaultView?.performance ?? performance).now();
}

function startFor(doc: Document, frame: number): ChangeStart {
  const now = clockOf(doc);
  const held = changeStarts.get(doc);
  if (held != null && held.frame === frame) {
    held.last = now;
    return held;
  }
  const start: ChangeStart = {
    frame,
    at: now - frame <= LATE_START_MS ? frame : now,
    last: now,
  };
  changeStarts.set(doc, start);
  const view = doc.defaultView;
  (view?.setTimeout ?? setTimeout)(() => {
    if (changeStarts.get(doc) === start) {
      changeStarts.delete(doc);
    }
  }, 0);
  return start;
}

function beginChange(doc: Document): void {
  const held = changeStarts.get(doc);
  if (held != null && clockOf(doc) - held.last > LATE_START_MS) {
    changeStarts.delete(doc);
  }
}

/** The document-timeline origin shared by changes applied in this task. */
export function layoutStartFor(document: Document): number {
  const now = document.timeline?.currentTime;
  return now == null ? 0 : startFor(document, Number(now)).at;
}

/** `element` 之后第一个参与布局的盒子（下一个兄弟，或祖先的后续兄弟）。 */
function adjacentInFlow(element: Element, area: Element, previous = false): Element | null {
  const view = element.ownerDocument.defaultView;
  const takesPart = (node: Element): boolean => {
    const style = view?.getComputedStyle(node);
    if (style == null) {
      return false;
    }
    return (
      style.position !== 'absolute' &&
      style.position !== 'fixed' &&
      style.display !== 'none' &&
      style.visibility !== 'hidden'
    );
  };
  const firstBox = (from: Element): Element | null => {
    const style = view?.getComputedStyle(from);
    if (style == null) {
      return from;
    }
    if (style.display === 'contents') {
      for (
        let child = previous ? from.lastElementChild : from.firstElementChild;
        child != null;
        child = previous ? child.previousElementSibling : child.nextElementSibling
      ) {
        const box = firstBox(child);
        if (box != null) {
          return box;
        }
      }
      return null;
    }
    return takesPart(from) ? from : null;
  };
  let node: Element | null = element;
  while (node != null && node !== area) {
    for (
      let sibling = previous ? node.previousElementSibling : node.nextElementSibling;
      sibling != null;
      sibling = previous ? sibling.previousElementSibling : sibling.nextElementSibling
    ) {
      const box = firstBox(sibling);
      if (box != null) {
        return box;
      }
    }
    node = node.parentElement;
  }
  return null;
}

/** Keep the exiting box in flow, measuring where its neighbors land without it. */
function giveUpSpace(
  element: HTMLElement,
  area: Element,
  beforeRect: DOMRect,
  edge: LayoutEdge,
): boolean {
  const parent = element.parentElement;
  const parentStyle = parent ? computedStyleOf(parent) : null;
  const flexRow = parentStyle?.display.includes('flex') && parentStyle.flexDirection.startsWith('row');
  const margin = edge === 'block-end' && flexRow ? 'margin-inline-end' : `margin-${edge}`;
  const inline = margin.includes('inline');
  const atStart = edge.endsWith('start');
  const axis = inline ? 'inline' : 'block';
  const layoutSize = inline ? element.offsetWidth : element.offsetHeight;
  const extent = inline ? beforeRect.width : beforeRect.height;
  const size = layoutSize || extent;
  const next = adjacentInFlow(element, area);
  if (!next && !atStart) {
    element.style.setProperty(margin, `${-size}px`);
    return true;
  }
  const rtl = isRtl(element);
  const place = (node: Element) => {
    const rect = rectOf(node);
    return {block: rect.top, inline: rtl ? -rect.right : rect.left};
  };
  if (!layoutSize) {
    const before = next ? place(next)[axis] : 0;
    element.style.setProperty(margin, `${-size}px`);
    return next === null || Math.abs(place(next)[axis] - before) > 0.5;
  }
  const checked = new Set<Element>();
  if (next) checked.add(next);
  const afterParent = parent && parent !== area ? adjacentInFlow(parent, area) : null;
  if (afterParent) checked.add(afterParent);
  if (atStart) {
    const before = adjacentInFlow(element, area, true);
    if (before) checked.add(before);
    checked.add(element);
  }
  const shown = place(element);
  const bounds = rectOf(element);
  const scale = ((inline ? bounds.width : bounds.height) / layoutSize) || 1;
  const position = element.style.getPropertyValue('position');
  const priority = element.style.getPropertyPriority('position');
  element.style.setProperty('position', 'absolute', 'important');
  const targets = [...checked].map(node => ({node, target: node === element ? shown : place(node)}));
  if (position) element.style.setProperty('position', position, priority);
  else element.style.removeProperty('position');
  element.style.setProperty(margin, `${-size}px`);
  const first = targets[0]!;
  const correction = (first.target[axis] - place(first.node)[axis]) / scale;
  element.style.setProperty(margin, `${-size + correction}px`);
  return targets.every(({node, target}) => {
    const landed = place(node);
    return Math.abs(landed.inline - target.inline) <= 1 && Math.abs(landed.block - target.block) <= 1;
  });
}

/**
 * 变化元素的离场（`spec:AST-105` FR4）：内容留在屏幕上但立即让出空间
 * （负的 end margin 实测校正，之后的内容跟着滑上去），不可交互，按同一 motion
 * 淡出/裁切，动画结束后调用 `done`（组件此时隐藏或卸载它）。
 *
 * 返回 false 表示立即落位、没有 hold（无 handle / 未被测量 / 区域外 /
 * Reduce Motion 细指针 / 布局无法用 end margin 让出空间）：组件自己隐藏元素。
 */
export function holdLayoutExit(
  handle: AnimatedLayout | null | undefined,
  element: HTMLElement,
  done: () => void,
  {edge = 'block-end'}: {edge?: LayoutEdge} = {},
): boolean {
  if (handle == null) {
    return false;
  }
  const area = areaOf(handle, element);
  if (area == null) {
    return false;
  }
  const batch = batches.get(area);
  const changes = [...(batch?.changed ?? [])].filter(change => change === element || change.contains(element));
  if (!batch || changes.length === 0) {
    return false;
  }
  const motion = layoutMotion(area);
  if (motion.kind === 'instant') {
    return false;
  }
  const previousRect = batch.before.get(element);
  const currentRect = rectOf(element);
  const measured = currentRect.height > 0 ? currentRect : previousRect ?? currentRect;
  if (!intersects(measured, visibleRect(area))) return false;
  releaseLayoutExit(element);
  const prior: ReplacedStyles = {
    values: EXIT_PROPERTIES.map(property => [
      property,
      element.style.getPropertyValue(property),
      element.style.getPropertyPriority(property),
    ] as const),
    inert: element.hasAttribute('inert'),
  };
  if (!giveUpSpace(element, area, measured, edge)) {
    restoreExit(element, prior);
    for (const change of changes) batch.changed.delete(change);
    return false;
  }
  element.style.setProperty('pointer-events', 'none');
  element.setAttribute('inert', '');
  const from = takeShown(element, 1);
  const playback = playVisibilityEffect(element, motion, from, 0, edge, layoutStartFor(element.ownerDocument));
  prior.playback = playback;
  replaced.set(element, prior);
  visibilityEffects.set(element, playback);
  void playback.finished.then(() => {
    if (replaced.get(element) === prior) done();
  });
  return true;
}

function restoreExit(element: HTMLElement, prior: ReplacedStyles): void {
  for (const [property, value, priority] of prior.values) {
    if (value) element.style.setProperty(property, value, priority);
    else element.style.removeProperty(property);
  }
  if (!prior.inert) element.removeAttribute('inert');
}

/** Release the outgoing animation and let a same-frame reversal continue from its paint. */
export function releaseLayoutExit(element: HTMLElement): void {
  const prior = replaced.get(element);
  if (!prior) return;
  replaced.delete(element);
  const playback = prior.playback;
  if (playback && visibilityEffects.get(element) === playback) {
    visibilityEffects.delete(element);
    stoppedVisibility.set(element, {document: element.ownerDocument, at: timelineNow(element), shown: playback.shown()});
    playback.stop();
  }
  restoreExit(element, prior);
}

/**
 * 披露控件（chevron）随同一 motion 转动：有 handle 时把 glide 的时长与曲线写成
 * 内联 transition；无 handle 时清掉内联值，让组件自己的 transition 生效。
 */
export function applyLayoutChangeTransition(
  handle: AnimatedLayout | null | undefined,
  element: HTMLElement | SVGElement | null,
): void {
  if (element == null) {
    return;
  }
  const area = handle == null ? null : areaOf(handle, element);
  if (area == null) {
    element.style.removeProperty('transition-duration');
    element.style.removeProperty('transition-timing-function');
    return;
  }
  const motion = layoutMotion(area);
  if (motion.kind !== 'glide') {
    element.style.setProperty('transition-duration', '0s');
    element.style.removeProperty('transition-timing-function');
    return;
  }
  element.style.setProperty(
    'transition-duration',
    `${Math.round(motion.durationMs * 1000) / 1000}ms`,
  );
  element.style.setProperty('transition-timing-function', motion.easing);
}

// ---------------------------------------------------------------------------
// FR8：原地换内容（swap）与 FR9：两态边缘展开（edge reveal）
// ---------------------------------------------------------------------------

/** 一次 held swap：区域的旧状态副本。 */
export interface LayoutSwap {
  readonly area: Element;
  /** 旧内容的不参与副本（`inertCopy`/`visiblePartCopy`）。 */
  readonly copy: HTMLElement;
  /** 原元素提交前的位置（视口坐标）。 */
  readonly rect: DOMRect;
}

/** 播放 swap 需要的东西。 */
export interface LayoutSwapMotion {
  /** 副本挂到哪个宿主（元素祖先之外，避免影响布局）。 */
  readonly host: Element;
  /** 副本插到哪个节点前（默认最后）。 */
  readonly copyBefore?: Element | null;
  /** 副本的每帧样式（progress 0→1，ride 为随 glide 的位移）。 */
  readonly copy?: (progress: number, ride: LayoutRide) => Keyframe;
  /** 副本文字自己的 opacity 曲线（与副本不同时）。 */
  readonly copyText?: (progress: number) => number;
  /** 副本是否需要不透明底色（旧内容铺在新内容之上时）。 */
  readonly isOpaque?: boolean;
  /** 副本和入场元素跟随其 glide 的逐帧位移。 */
  readonly rideWith?: {
    readonly element: Element;
    readonly travel: LayoutRide;
    readonly isCopyMoved?: boolean;
  };
  /** swap 结束时调用一次。 */
  readonly onEnd?: () => void;
  /** 页面已渲染、随 swap 入场的新元素。 */
  readonly incoming?: ReadonlyArray<{
    readonly element: Element;
    readonly frames: (progress: number, ride: LayoutRide) => Keyframe;
  }>;
}

const NO_RIDE: LayoutRide = {x: 0, y: 0};

/**
 * 变化提交前：把 `element` 的旧内容存成一份不参与页面副本（FR8）。
 * 无 handle / 区域外 / Reduce Motion 立即 / 内容太大时为 null。
 */
export function holdLayoutSwap(
  handle: AnimatedLayout | null | undefined,
  element: HTMLElement,
  {isVisiblePart = false}: {isVisiblePart?: boolean} = {},
): LayoutSwap | null {
  const area = areaOf(handle, element);
  if (
    area == null ||
    typeof element.animate !== 'function' ||
    layoutMotion(area).kind === 'instant'
  ) {
    return null;
  }
  const rect = element.getBoundingClientRect();
  if (!isVisiblePart) {
    const copy = inertCopy(element);
    return copy == null ? null : {area, copy, rect};
  }
  const part = visiblePartCopy(element);
  return part == null ? null : {area, ...part};
}

/** Sample frames in elapsed time so the frame and its ride use the same clock. */
function playFrames(
  target: Element,
  frames: (elapsed: number) => Keyframe,
  durationMs: number,
  easing: string,
  start: number,
  endpointsOnly = false,
  fill: FillMode = 'both',
): Animation | null {
  if (typeof target.animate !== 'function') return null;
  const slices = endpointsOnly ? 1 : Math.max(1, Math.ceil(durationMs / (1000 / 60)));
  const keyframes = Array.from({length: slices + 1}, (_, index) => {
    const offset = index / slices;
    return {...frames(offset * durationMs), offset};
  });
  let animation: Animation | undefined;
  try {
    animation = target.animate(keyframes, {duration: durationMs, easing, fill});
    animation.startTime = start;
    return animation;
  } catch {
    animation?.cancel();
    return null;
  }
}

function animateParts(
  parts: NonNullable<LayoutSwapMotion['incoming']>,
  motion: Exclude<LayoutMotion, {kind: 'instant'}>,
  start: number,
  duration = motion.durationMs,
  rideAt: (elapsed: number) => LayoutRide = () => NO_RIDE,
): Animation[] {
  const fading = motion.kind === 'fade';
  return parts.flatMap(({element, frames}) => {
    const animation = playFrames(element, elapsed => {
      if (fading) {
        const opacity = frames(elapsed === 0 ? 0 : 1, NO_RIDE).opacity;
        return {opacity: opacity ?? (elapsed === 0 ? 0 : 1)};
      }
      return frames(1 - motion.remaining(elapsed), rideAt(elapsed));
    }, duration, fading ? motion.easing : 'linear', start, fading);
    return animation ? [animation] : [];
  });
}

/** Play companion frames over the same change and remove their effects at rest. */
export function playLayoutFrames(
  handle: AnimatedLayout | null | undefined,
  parts: LayoutSwapMotion['incoming'],
): () => void {
  const area = readAnimatedLayoutArea(handle);
  if (!area || !parts?.length) return () => {};
  const motion = layoutMotion(area);
  if (motion.kind === 'instant') return () => {};
  const animations = animateParts(parts, motion, layoutStartFor(area.ownerDocument));
  const end = () => { for (const animation of animations) animation.cancel(); };
  for (const animation of animations) void animation.finished.then(() => animation.cancel(), () => undefined);
  return end;
}

/** Swap the inert old copy and live content over a shared layout clock. */
export function playLayoutSwap(swap: LayoutSwap, how: LayoutSwapMotion): () => void {
  const motion = layoutMotion(swap.area);
  const {copy} = swap;
  const start = layoutStartFor(swap.area.ownerDocument);
  const animations: Animation[] = [];
  let done = false;
  const end = () => {
    if (done) return;
    done = true;
    for (const animation of animations) animation.cancel();
    copy.remove();
    how.onEnd?.();
  };
  if (motion.kind === 'instant') {
    end();
    return end;
  }
  placeOver(copy, how.host, swap.rect, how.copyBefore ?? null);
  if (how.isOpaque) {
    if (how.copyBefore == null) copy.style.zIndex = '1';
    copy.style.backgroundColor = paintedBackground(copy);
  }
  const text = how.copyText == null || motion.kind === 'fade' ? [] : wrapText(copy);
  const ride = how.rideWith;
  function play() {
    if (done || motion.kind === 'instant') return;
    const followed = motion.kind === 'glide' && ride ? glides.get(ride.element) : undefined;
    const started = followed?.start ?? start;
    const duration = followed?.durationMs ?? motion.durationMs;
    const rideAt = (elapsed: number): LayoutRide => {
      if (!ride || motion.kind === 'fade') return NO_RIDE;
      if (!followed) return {x: -ride.travel.x, y: -ride.travel.y};
      const offset = followed.offsetAt(started + elapsed);
      return {x: offset.x - followed.shownBefore.x, y: offset.y - followed.shownBefore.y};
    };
    const parts: NonNullable<LayoutSwapMotion['incoming']> = [
      {
        element: copy,
        frames(progress, offset) {
          if (motion.kind === 'fade') return {opacity: 1 - progress};
          const frame = how.copy?.(progress, offset) ?? {opacity: 1 - progress};
          return ride && ride.isCopyMoved !== false && frame.translate == null
            ? {...frame, translate: `${offset.x}px ${offset.y}px`}
            : frame;
        },
      },
      ...text.map(element => ({
        element,
        frames: (progress: number) => ({opacity: how.copyText?.(progress) ?? 1 - progress}),
      })),
      ...(how.incoming ?? []),
    ];
    animations.push(...animateParts(parts, motion, started, duration, rideAt));
    const first = animations[0];
    if (!first) end();
    else void first.finished.then(end, end);
  }
  if (ride && motion.kind === 'glide') queueMicrotask(play);
  else play();
  return end;
}

/** 一次 held edge：元素旧状态（FR9 两态展开）。 */
export interface LayoutEdgeHold {
  readonly element: HTMLElement;
  readonly rect: DOMRect;
  /** 沿 edge 轴展示的范围（视口 px）。 */
  readonly extent: number;
  /** 旧状态的不参与副本（不可复制时为 null）。 */
  readonly swap: LayoutSwap | null;
}

/** 一次运行中的两态边缘展开。 */
export interface LayoutEdgeMotion {
  end(): void;
  /** 现在展示的范围与进度（0→1）；落定后为 null。 */
  shown(): {readonly extent: number; readonly progress: number} | null;
  /** Extent at a time in the edge motion, independent of its playback clock. */
  sample(elapsedMs: number): number | null;
  readonly durationMs: number;
}

/** 调用方给两态展开加的自己的淡入淡出。 */
export interface LayoutEdgeParts {
  readonly copyOpacity?: (progress: number) => number;
  readonly copyText?: (progress: number) => number;
  readonly incoming?: ReadonlyArray<{
    readonly element: Element;
    readonly frames: (progress: number) => Keyframe;
  }>;
}

const SETTLED_EDGE: LayoutEdgeMotion = {end: () => {}, shown: () => null, sample: () => null, durationMs: 0};

/** 变化提交前：持有 `element` 的旧状态，供 FR9 的两态边缘展开。 */
export function holdLayoutEdge(
  handle: AnimatedLayout | null | undefined,
  element: HTMLElement | null,
  {
    edge = 'block-end',
    shown = null,
  }: {edge?: LayoutEdge; shown?: number | null} = {},
): LayoutEdgeHold | null {
  if (element == null) {
    return null;
  }
  const rect = element.getBoundingClientRect();
  return {
    element,
    rect,
    extent: shown ?? (edge.startsWith('inline') ? rect.width : rect.height),
    swap: holdLayoutSwap(handle, element),
  };
}

/**
 * 变化提交后：旧状态与新状态沿 `edge` 轴做两态展开/收起（FR9 的简化实现：
 * 用 clip-path 遮住较大状态的那条边，旧状态由 swap 副本承载；Reduce Motion
 * 时只做 opacity，无 WAAPI/立即落位）。
 */
export function playLayoutEdge(
  hold: LayoutEdgeHold,
  current: HTMLElement | null,
  handle: AnimatedLayout,
  {
    edge = 'block-end',
    rideWith = null,
    parts,
  }: {
    edge?: LayoutEdge;
    rideWith?: Element | null;
    parts?: (isConceal: boolean, element: HTMLElement) => LayoutEdgeParts;
  } = {},
): LayoutEdgeMotion {
  const element =
    current?.isConnected === true ? current : hold.element;
  if (!element.isConnected) {
    hold.swap?.copy.remove();
    return SETTLED_EDGE;
  }
  const area = areaOf(handle, element);
  const motion = area == null ? ({kind: 'instant'} as const) : layoutMotion(area);
  const next = element.getBoundingClientRect();
  const isInline = edge.startsWith('inline');
  const to = isInline ? next.width : next.height;
  const from = hold.extent;
  if (motion.kind === 'instant' || Math.abs(to - from) < 0.5) {
    hold.swap?.copy.remove();
    return SETTLED_EDGE;
  }
  const durationMs = motion.durationMs;
  const glideProgress = motion.kind === 'glide' ? motion.remaining : undefined;
  const isConceal = to < from;
  const rtl = isInline && isRtl(element);
  const isEnd = edge.endsWith('end');
  const sign = isEnd !== rtl ? 1 : -1;
  const host = rideWith?.parentElement?.contains(element) ? rideWith.parentElement : element.parentElement;
  const rides = hold.swap != null && rideWith != null && rideWith.parentElement === host;
  const rawExtent = (progress: number, ride: LayoutRide) => rides
    ? from + sign * (isInline ? ride.x : ride.y)
    : from + (to - from) * progress;
  const extentAt = (progress: number, ride: LayoutRide) =>
    Math.min(Math.max(from, to), Math.max(Math.min(from, to), rawExtent(progress, ride)));
  const clipping = (size: number, progress: number, ride: LayoutRide) =>
    pxClip(edge, Math.max(0, size - extentAt(progress, ride)), rtl);
  const custom = parts?.(isConceal, element);
  const travel = sign * (from - to);
  const ride = rides && rideWith ? {
    element: rideWith,
    travel: isInline ? {x: travel, y: 0} : {x: 0, y: travel},
    isCopyMoved: false,
  } : undefined;
  const incoming: NonNullable<LayoutSwapMotion['incoming']> = [
    ...(!isConceal || motion.kind === 'fade' ? [{
      element,
      frames: (progress: number, movement: LayoutRide) => motion.kind === 'fade'
        ? {opacity: progress} : {clipPath: clipping(to, progress, movement)},
    }] : []),
    ...(custom?.incoming ?? []),
  ];
  let cleanup: () => void;
  let done = false;
  const start = layoutStartFor(element.ownerDocument);
  if (hold.swap && host) {
    const previous = hold.rect;
    const anchored = new DOMRect(
      isInline && sign < 0 ? next.right - previous.width : next.left,
      !isInline && !isEnd ? next.bottom - previous.height : next.top,
      previous.width, previous.height,
    );
    let before: Element | null = element;
    while (before != null && before.parentElement !== host) before = before.parentElement;
    cleanup = playLayoutSwap({...hold.swap, rect: anchored}, {
      host,
      isOpaque: true,
      copyBefore: isConceal ? before : undefined,
      copy: (progress, movement) => ({
        ...(isConceal ? {clipPath: clipping(isInline ? previous.width : previous.height, progress, movement)} : {}),
        opacity: custom?.copyOpacity?.(progress) ?? 1,
      }),
      copyText: custom?.copyText,
      rideWith: ride,
      incoming,
      onEnd: () => { done = true; },
    });
  } else {
    cleanup = playLayoutFrames(handle, incoming);
  }
  function at(elapsed: number): {extent: number; progress: number} {
    const time = Math.min(durationMs, Math.max(0, elapsed));
    const progress = glideProgress ? 1 - glideProgress(time) : time / durationMs;
    const glide = ride ? glides.get(ride.element) : undefined;
    if (!ride || !glide) return {extent: from + (to - from) * progress, progress};
    const offset = glide.offsetAt(glide.start + time);
    return {extent: extentAt(progress, {
      x: offset.x - glide.shownBefore.x,
      y: offset.y - glide.shownBefore.y,
    }), progress};
  }
  return {
    durationMs,
    end() {
      done = true;
      cleanup();
    },
    sample(elapsedMs) {
      return done ? null : at(elapsedMs).extent;
    },
    shown() {
      if (done) return null;
      const now = Number(element.ownerDocument.timeline?.currentTime ?? motionNow());
      const glide = ride ? glides.get(ride.element) : undefined;
      const elapsed = Math.max(0, now - (glide?.start ?? start));
      return elapsed >= (glide?.durationMs ?? durationMs) ? null : at(elapsed);
    },
  };
}

/** 仅测试用：清空所有区域的未处理变化。 */
export function __resetAnimatedLayoutForTest(): void {
  // WeakMap 不可枚举；测试各自使用独立容器元素即可。
}

/** 仅供单测校验内联轴映射（不进入公共 API）。 */
export const __testPxClip = pxClip;
