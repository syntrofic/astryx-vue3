// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/animator.ts（5209 行）的 API 子集

/**
 * @file animator.ts
 * @input 元素（或伪元素的自定义属性）、spring / 曲线、目标值、Reduce Motion 与主题 tempo
 * @output `createMotionEngine` / `animatorFor`、`Animator` / `MotionHandle` /
 *   `MotionCurve` / `SpringTransition` 类型、`SETTLE_THRESHOLD`、`motionNow`、
 *   `defaultPrefersReducedMotion`、`defaultIsCoarsePointer`
 * @position motion 内核的播放层：全库共享的「一个元素一个 animator」。
 *
 * 语义（与官方一致）：
 * - 驱动 `x`/`y`/`rotate`/`scaleX`/`scaleY`/`opacity`，写元素的独立 CSS 属性
 *   `translate` / `rotate` / `scale` / `opacity`（元素自己的 `transform` 不动）；
 * - `animate` 从呈现值（presentation value）与呈现速度开始，重定向因此连续；
 * - 交给 animator 的每个 spring 都经 `resolveMotion` 按**主题 tempo** 解析；
 * - `set` 是拖拽的每帧写；`rebase` 把运行中的曲线整体平移；`atRest` 等全部落定；
 * - Reduce Motion（`prefers-reduced-motion: reduce`，或主题 `data-astryx-reduced-motion`）：
 *   不移动、不缩放、不弹；粗主指针或 `touchRelease` 时变成 200ms 的 opacity-only
 *   交叉淡化（进入先落位再淡入、退场先淡出再落位、其他移动先淡出→落位→淡入），
 *   其他指针立即落位；`{crossfadeAs:'entrance'|'exit'}` 给不命名 opacity 的位移定方向。
 *
 * WAAPI 合成器、提交帧和伪元素的差异见 docs/parity/motion.md。
 */

import {cubicBezier} from './bezier';
import {LATE_START_MS} from './frameBlock';
import {createMotionPromotion} from './motionPromotion';
import {clearPresentedResolve, registerPresentedOffset, writePresentedResolve} from './presentation';
import {resolveMotion} from './resolveMotion';
import {SETTLING_EPSILON, solveSpring, toSpring, type SpringDescription} from './spring';
import {themeReducesMotion} from './themeReducesMotion';
import {
  planReducedMotion,
  type FadePoint,
  type ReducedMotionView,
} from './reducedMotionPlan';
import {
  bakeSamples,
  CHANNEL_OF,
  CHANNEL_PROPERTIES,
  SAMPLE_TOLERANCE,
  supportsWebAnimations,
  type Channel,
} from './waapi';
import {
  reducedMotionCrossFade,
  registerReducedMotionCrossFade,
} from './uikit/timing';

/** animator 能驱动的属性。 */
export type MotionProperty =
  | 'x'
  | 'y'
  | 'rotate'
  | 'scaleX'
  | 'scaleY'
  | 'opacity';

/** 按属性给值；`scale` 同时设置 scaleX 与 scaleY。 */
export type MotionValues = Partial<Record<MotionProperty | 'scale', number>>;

/** spring 与它携带的初速度。 */
export interface SpringTransition {
  /** 任意 vocabulary 的 spring（交给 animator 时按主题 tempo 解析）。 */
  spring: SpringDescription;
  /** 初速度，单位/秒；缺省沿用屏幕上已有的速度。 */
  velocity?: MotionValues;
}

/** `animate` / `play` / `decay` 的选项。 */
export interface AnimateOptions {
  /** 起始时刻（document timeline，ms）。缺省为现在。 */
  at?: number;
  /** 调用由触摸拖拽释放发起：Reduce Motion 下任何指针都交叉淡化。 */
  touchRelease?: boolean;
  /** 调用不命名 opacity 时，交叉淡化的方向。 */
  crossfadeAs?: 'entrance' | 'exit';
  /** 以浏览器提交、已绘制静止态，或下一帧为起点。显式 at 优先。 */
  start?: 'commit' | 'presented' | 'next-frame';
  /** 保留正在播放的曲线，并叠加目标差的曲线。 */
  additive?: boolean;
}

/** 任意闭式曲线（秒）：值、速度（单位/秒）。 */
export interface MotionCurve {
  /** 时长，秒。 */
  readonly duration: number;
  at(t: number): number;
  velocity(t: number): number;
  /** 松手发起的过渡曲线（coast 的回弹）：Reduce Motion 下走交叉淡化。 */
  readonly isTransition?: boolean;
  /** Replan a bounded coast at its shifted value, retaining its velocity. */
  rebased?(from: number, velocity: number): MotionCurve;
}

/** `set` 的选项。 */
export interface SetOptions {
  /** 是否为直接操作把该通道提升为合成层，默认为 true。 */
  promote?: boolean;
}

interface MotionCustomProperty {
  name: string;
  syntax: '<length>' | '<number>';
  companion?: {
    name: string;
    syntax: '<length>' | '<number>';
    map: (x: number) => number;
  };
}

function registerMotionProperty(
  element: HTMLElement | null,
  property: Pick<MotionCustomProperty, 'name' | 'syntax'>,
): boolean {
  const view = element?.ownerDocument.defaultView as (Window & typeof globalThis) | null;
  if (typeof view?.CSS?.registerProperty !== 'function') return false;
  try {
    view.CSS.registerProperty({
      name: property.name,
      syntax: property.syntax,
      inherits: true,
      initialValue: property.syntax === '<length>' ? '0px' : '0',
    });
    return true;
  } catch (error) {
    return error instanceof view.DOMException && error.name === 'InvalidModificationError';
  }
}

/** `createMotionEngine` 的选项。 */
export interface AnimatorOptions {
  /** A typed x channel whose companion follows the same presentation clock. */
  customProperty?: MotionCustomProperty;
  /** 伪元素的 WAAPI 目标，例如 ::backdrop。 */
  pseudoElement?: string;
  /** 伪元素样式表在静止时提供的值。 */
  base?: MotionValues;
  /** 起始值；默认恒等。从不读 DOM。 */
  initial?: MotionValues;
  /** 时钟（ms）；测试可注入。 */
  now?: () => number;
  /** 下一帧调度，可传入帧时间戳。 */
  requestFrame?: (callback: (frame?: number) => void) => void;
}

export interface ConfiguredAnimatorOptions extends AnimatorOptions {
  /** 0.7.23 shift keeps the spring's target. Existing Core gestures translate the whole path. */
  readonly keepsSpringTarget?: boolean;
  /** 伪元素：值写到宿主上的 CSS 自定义属性供回退规则使用。 */
  readonly cssProperties?: Partial<Record<MotionProperty | 'scale', string>>;
  /** 取消帧调度；默认 cancelAnimationFrame。 */
  readonly cancelFrame?: (handle: number) => void;
  /**
   * 是否使用 Web Animations 合成器播放曲线。缺省为「浏览器支持且未注入自定义
   * requestFrame 时使用」；`false` 强制 rAF（测试/退化路径），`true` 强制 WAAPI。
   */
  readonly waapi?: boolean;
}

/** 一次 `animate` / `play` / `decay` 调用的句柄。 */
export interface MotionHandle {
  /** 本次调用驱动的属性。 */
  readonly properties: ReadonlyArray<MotionProperty>;
  /** 所有属性都到达本次调用曲线的终点时为 true；被重定向/停止/`set` 打断则 false。 */
  readonly finished: Promise<boolean>;
  /** 运动在 document timeline 上的起始时刻（ms）。 */
  readonly started: Promise<number>;
  /** 属性在 `time`（默认现在）的呈现值。 */
  value(property: MotionProperty, time?: number): number;
  /** 属性在 `time` 的呈现速度，单位/秒。 */
  velocity(property: MotionProperty, time?: number): number;
  /** 本次调用在该属性上启动的曲线（`scale` 读 scaleX）。 */
  curve(property: MotionProperty | 'scale'): MotionCurve | null;
  /** 给本次调用的属性换目标，保留速度。 */
  retarget(
    to: MotionValues,
    transition?: SpringTransition,
    options?: AnimateOptions,
  ): MotionHandle;
  /** 把本次调用的属性冻结在呈现值。 */
  stop(): void;
}

/** 绑定到一个元素的动画器。 */
export interface Animator {
  /** 此刻 Reduce Motion 把一次调用变成什么：`'off'` / `'crossfade'` / `'instant'`。 */
  reducedMotion(options?: {
    touchRelease?: boolean;
  }): 'off' | 'crossfade' | 'instant';
  readonly element: HTMLElement | null;
  attach(element: HTMLElement | null): void;
  get(property: MotionProperty | 'scale', time?: number): number;
  getVelocity(property: MotionProperty | 'scale', time?: number): number;
  set(values: MotionValues, options?: SetOptions): void;
  animate(
    to: MotionValues,
    transition: SpringTransition,
    options?: AnimateOptions,
  ): MotionHandle;
  play(
    curves: Partial<Record<MotionProperty | 'scale', MotionCurve>>,
    options?: AnimateOptions,
  ): MotionHandle;
  decay(
    curves: Partial<Record<'x' | 'y', MotionCurve>>,
    options?: Pick<AnimateOptions, 'at' | 'touchRelease'>,
  ): MotionHandle;
  rebase(deltas: MotionValues, options?: {at?: number; towards?: MotionValues}): void;
  stop(properties?: ReadonlyArray<MotionProperty | 'scale'>): void;
  atRest(properties?: ReadonlyArray<MotionProperty | 'scale'>): Promise<void>;
  dispose(): void;
}

const PROPERTIES: ReadonlyArray<MotionProperty> = [
  'x',
  'y',
  'rotate',
  'scaleX',
  'scaleY',
  'opacity',
];

const TRAVEL_PROPERTIES: ReadonlyArray<MotionProperty> = [
  'x',
  'y',
  'rotate',
  'scaleX',
  'scaleY',
];

const IDENTITY: Record<MotionProperty, number> = {
  x: 0,
  y: 0,
  rotate: 0,
  scaleX: 1,
  scaleY: 1,
  opacity: 1,
};

/** 曲线在属性自己的单位内到此距离即算结束。 */
export const SETTLE_THRESHOLD: Record<MotionProperty, number> = {
  x: 0.05,
  y: 0.05,
  rotate: 0.01,
  scaleX: 0.0001,
  scaleY: 0.0001,
  opacity: 0.001,
};

/** 一个未落定的 spring 最多播这么久，之后直接落到目标。 */
const MAX_DURATION_MS = 30_000;
/** 目标与当前值差小于此视为同一个值。 */
const SAME_VALUE = 1e-6;

function round(value: number, digits: number): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

/** document timeline 的毫秒时钟（`performance.now()`）。 */
export function motionNow(): number {
  return typeof performance === 'undefined' ? Date.now() : performance.now();
}

/** 用户是否要求 Reduce Motion（`prefers-reduced-motion: reduce`）。SSR 为 false。 */
export function defaultPrefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/** 主指针是否粗糙（`pointer: coarse`）。 */
export function defaultIsCoarsePointer(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches
  );
}

interface Segment {
  spring?: SpringDescription | null;
  curve?: MotionCurve | null;
  /** document timeline 上的起始时刻，ms。 */
  start: number;
  awaitingCommit?: boolean;
  /** 时长，ms。 */
  duration: number;
  /** 结束后的值。 */
  target: number;
  /** t（ms after start）时的值。 */
  at(t: number): number;
  /** t 时的速度，单位/秒。 */
  speed(t: number): number;
  /** 该段属于哪次调用（用于 `finished`）。 */
  call: CallState | null;
}

interface CallState {
  readonly properties: Set<MotionProperty>;
  pending: number;
  readonly resolve: (finished: boolean) => void;
  readonly curves: Map<MotionProperty, MotionCurve>;
  interrupted: boolean;
}

interface Landing {
  at: number;
  call: CallState | null;
  apply: () => void;
}

interface SegmentInput {
  property: MotionProperty;
  from: number;
  to: number;
  /** 毫秒。 */
  duration: number;
  /** t 毫秒后的值。 */
  at(t: number): number;
  /** t 毫秒后的速度，单位/秒。 */
  speed(t: number): number;
  curve: MotionCurve | null;
  spring: SpringDescription | null;
}

function aliasOf(property: MotionProperty | 'scale'): MotionProperty {
  return property === 'scale' ? 'scaleX' : property;
}

function expand(
  values: MotionValues,
): Partial<Record<MotionProperty, number>> {
  const out: Partial<Record<MotionProperty, number>> = {};
  for (const [key, value] of Object.entries(values) as [
    MotionProperty | 'scale',
    number | undefined,
  ][]) {
    if (value == null || !Number.isFinite(value)) {
      continue;
    }
    if (key === 'scale') {
      out.scaleX = value;
      out.scaleY = value;
    } else {
      out[key] = value;
    }
  }
  return out;
}

function identityCurve(value: number): MotionCurve {
  return {duration: 0, at: () => value, velocity: () => 0};
}

/**
 * 创建一个运动内核（官方 `createMotionEngine`）。
 *
 * @example
 * ```ts
 * const animator = createMotionEngine(sheetEl);
 * animator.set({y: offset});                       // 拖拽：每帧写一次
 * const handle = animator.animate({y: 0}, {spring: springs.sheetDetent});
 * await handle.finished;
 * ```
 */
export function createMotionEngine(
  element: HTMLElement | null,
  options: ConfiguredAnimatorOptions = {},
): Animator {
  let target: HTMLElement | null = null;
  const pseudoElement = options.pseudoElement;
  const customProperty = options.customProperty;
  const companion = customProperty?.companion;
  let customOpacity: {element: HTMLElement; value: string; priority: string} | null = null;

  const propertyText = (value: number, syntax: MotionCustomProperty['syntax']): string =>
    syntax === '<length>' ? `${round(value, 3)}px` : String(round(value, 5));

  function releaseCustomOpacity(): void {
    if (!customOpacity) return;
    const {element, value, priority} = customOpacity;
    if (value) element.style.setProperty('opacity', value, priority);
    else element.style.removeProperty('opacity');
    customOpacity = null;
  }
  const base = {...IDENTITY, ...expand(options.base ?? {})};
  const current: Record<MotionProperty, number> = {...base};
  const segments = new Map<MotionProperty, Segment>();
  const landings: Landing[] = [];
  const restWaiters: Array<{
    properties: ReadonlyArray<MotionProperty>;
    resolve: () => void;
  }> = [];
  let frame: {handle: number | void} | null = null;
  let disposed = false;
  let unpresent: (() => void) | undefined;
  let presentedTarget: HTMLElement | null = null;
  let hitX = 0;
  let hitY = 0;
  let defaultSpring: SpringDescription = {duration: 0.5, bounce: 0};
  const usesCustomClock = options.now != null;
  const clock = options.now ?? (() => target?.ownerDocument.defaultView?.performance.now() ?? motionNow());
  const promotion = createMotionPromotion(pseudoElement, () => {
    const now = clock();
    let end = now;
    for (const segment of segments.values()) end = Math.max(end, segment.start + segment.duration);
    return end - now;
  });
  const requestFrame =
    options.requestFrame ??
    (typeof requestAnimationFrame === 'function'
      ? (callback: (frame?: number) => void) => requestAnimationFrame(callback)
      : null);
  const cancelFrame =
    options.cancelFrame ??
    (typeof cancelAnimationFrame === 'function'
      ? (handle: number) => cancelAnimationFrame(handle)
      : null);

  if (options.initial != null) {
    const expanded = expand(options.initial);
    for (const [property, value] of Object.entries(expanded) as [
      MotionProperty,
      number | undefined,
    ][]) {
      if (value != null) {
        current[property] = value;
      }
    }
  }

  // ---- 写样式 -------------------------------------------------------------

  const write = (): void => {
    const el = target;
    if (el == null) return;
    if (pseudoElement != null) {
      writePseudoRest();
      return;
    }
    const css = options.cssProperties;
    const tx = round(current.x, 3);
    const ty = round(current.y, 3);
    const sx = round(current.scaleX, 5);
    const sy = round(current.scaleY, 5);
    const rotate = round(current.rotate, 3);
    const opacity = round(current.opacity, 4);
    if (customProperty) {
      const writeProperty = (name: string, value: string) => {
        if (el.style.getPropertyValue(name) !== value) el.style.setProperty(name, value);
      };
      writeProperty(customProperty.name, propertyText(current.x, customProperty.syntax));
      if (companion) writeProperty(companion.name, propertyText(companion.map(current.x), companion.syntax));
      // The reduced-motion dip owns opacity temporarily. Keep author opacity
      // and unrelated inline transforms intact outside the dip.
      if (opacity !== 1 || segments.has('opacity')) {
        customOpacity ??= {element: el, value: el.style.opacity, priority: el.style.getPropertyPriority('opacity')};
        el.style.opacity = String(opacity);
      } else {
        releaseCustomOpacity();
      }
      return;
    }
    if (css == null) {
      if (Math.abs(tx) < 0.01 && Math.abs(ty) < 0.01) {
        el.style.removeProperty('translate');
      } else {
        el.style.translate = `${tx}px ${ty}px`;
      }
      if (Math.abs(rotate) < 0.01) {
        el.style.removeProperty('rotate');
      } else {
        el.style.rotate = `${rotate}deg`;
      }
      if (Math.abs(sx - 1) < 0.0005 && Math.abs(sy - 1) < 0.0005) {
        el.style.removeProperty('scale');
      } else {
        el.style.scale = `${sx} ${sy}`;
      }
      if (Math.abs(opacity - 1) < 0.0005) {
        el.style.removeProperty('opacity');
      } else {
        el.style.opacity = String(opacity);
      }
      return;
    }
    const setVar = (name: string | undefined, value: string) => {
      if (name != null) {
        el.style.setProperty(name, value);
      }
    };
    setVar(css.x, `${tx}px`);
    setVar(css.y, `${ty}px`);
    setVar(css.rotate, `${rotate}deg`);
    setVar(css.scale ?? css.scaleX, String(sx));
    setVar(css.scale ?? css.scaleY, String(sy));
    setVar(css.opacity, String(opacity));
  };

  // ---- 时间 ---------------------------------------------------------------

  const valueAt = (property: MotionProperty, time: number): number => {
    const segment = segments.get(property);
    if (segment == null) {
      return current[property];
    }
    const elapsed = segment.awaitingCommit ? 0 : Math.max(0, time - segment.start);
    return elapsed >= segment.duration ? segment.target : segment.at(elapsed);
  };

  const velocityAt = (property: MotionProperty, time: number): number => {
    const segment = segments.get(property);
    if (segment == null || segment.awaitingCommit || time < segment.start) {
      return 0;
    }
    const elapsed = Math.max(0, time - segment.start);
    return elapsed >= segment.duration ? 0 : segment.speed(elapsed);
  };

  const resolveProperties = (
    requested?: ReadonlyArray<MotionProperty | 'scale'>,
  ): MotionProperty[] => {
    if (requested == null) {
      return [...PROPERTIES];
    }
    const out: MotionProperty[] = [];
    for (const property of requested) {
      if (property === 'scale') {
        out.push('scaleX', 'scaleY');
      } else {
        out.push(property);
      }
    }
    return out;
  };

  /** 打断这些属性上的旧调用（`preserve` 为自身重定向，不打断自己的 `finished`）。 */
  const interrupt = (
    properties: ReadonlyArray<MotionProperty>,
    preserve?: CallState | null,
  ): void => {
    const time = clock();
    for (const property of properties) {
      const segment = segments.get(property);
      if (segment == null) continue;
      current[property] = valueAt(property, time);
      const owner = segment.call;
      segments.delete(property);
      if (owner != null) {
        if (owner === preserve) {
          owner.pending = Math.max(0, owner.pending - 1);
        } else {
          interruptCall(owner);
        }
      }
    }
    for (const channel of new Set(properties.map(property => CHANNEL_OF[property]))) {
      cancelChannelAnimation(channel, false);
    }
    for (const landing of [...landings]) {
      if (
        landing.call != null &&
        properties.some(property => landing.call?.properties.has(property))
      ) {
        landings.splice(landings.indexOf(landing), 1);
        if (landing.call === preserve) {
          landing.call.pending = Math.max(0, landing.call.pending - 1);
        } else {
          interruptCall(landing.call);
        }
      }
    }
  };

  const interruptCall = (call: CallState): void => {
    call.interrupted = true;
    call.pending = 0;
    call.resolve(false);
  };

  const flushRest = (): void => {
    for (const waiter of [...restWaiters]) {
      if (!waiter.properties.some(property => segments.has(property))) {
        restWaiters.splice(restWaiters.indexOf(waiter), 1);
        waiter.resolve();
      }
    }
  };

  const tick = (): void => {
    if (disposed) {
      return;
    }
    const time = clock();
    for (const [property, segment] of [...segments]) {
      if (channelAnimations.has(CHANNEL_OF[property])) continue;
      const elapsed = time - segment.start;
      if (elapsed >= segment.duration) {
        current[property] = segment.target;
        segments.delete(property);
        if (segment.call != null) {
          segment.call.pending = Math.max(0, segment.call.pending - 1);
          if (segment.call.pending === 0) {
            segment.call.resolve(!segment.call.interrupted);
          }
        }
        continue;
      }
      current[property] = segment.at(Math.max(0, elapsed));
    }
    for (const landing of [...landings]) {
      if (time >= landing.at) {
        landings.splice(landings.indexOf(landing), 1);
        landing.apply();
        if (landing.call != null) {
          landing.call.pending = Math.max(0, landing.call.pending - 1);
          if (landing.call.pending === 0) {
            landing.call.resolve(!landing.call.interrupted);
          }
        }
      }
    }
    write();
    flushRest();
    if (rafMode && segments.size > 0 || landings.length > 0) {
      ensureFrame();
    }
  };

  const ensureFrame = (): void => {
    if (frame == null && requestFrame != null && !disposed) {
      // A scheduler can queue a frame without returning a cancellable handle.
      const pending: {handle: number | void} = {handle: undefined};
      frame = pending;
      pending.handle = requestFrame(() => {
        if (frame !== pending) return;
        frame = null;
        tick();
      });
    }
  };

  const pushSegments = (
    call: CallState | null,
    entries: ReadonlyArray<SegmentInput>,
    start: number,
    awaitingCommit = false,
  ): void => {
    for (const entry of entries) {
      current[entry.property] = entry.at(0);
      if (call != null) {
        call.properties.add(entry.property);
        if (entry.curve != null) {
          call.curves.set(entry.property, entry.curve);
        }
      }
      if (
        Math.abs(entry.to - entry.from) < SAME_VALUE &&
        entry.duration <= 0
      ) {
        current[entry.property] = entry.to;
        segments.delete(entry.property);
        if (entry.curve != null && call != null) {
          call.curves.set(entry.property, identityCurve(entry.to));
        }
        continue;
      }
      const duration = Math.max(
        0,
        Math.min(MAX_DURATION_MS, entry.duration),
      );
      segments.set(entry.property, {
        start,
        awaitingCommit,
        spring: entry.spring,
        curve: entry.curve,
        duration,
        target: entry.to,
        at: t => entry.at(t),
        speed: t => entry.speed(t),
        call,
      });
      if (call != null) {
        call.pending += 1;
      }
    }
    write();
    flushRest();
    if ((rafMode || landings.length > 0) && (segments.size > 0 || landings.length > 0)) {
      ensureFrame();
    }
  };

  // ---- Web Animations（合成器播放）----------------------------------------

  /**
   * 是否走合成器。注入自定义 `requestFrame`（测试）时强制 rAF；`waapi: false`
   * 也强制 rAF。开始任何 WAAPI 调用后若被打断/重定向/rebase，切回 rAF 继续
   *（正确性优先，失去合成器只影响剩余段）。
   */
  const canComposite = (element: HTMLElement | null) => options.waapi !== false &&
    (options.waapi === true || options.requestFrame == null) &&
    options.cssProperties == null && supportsWebAnimations(element) &&
    (!customProperty || (registerMotionProperty(element, customProperty) &&
      (!companion || registerMotionProperty(element, companion))));

  let rafMode = !canComposite(element);

  /** 每通道一条 WAAPI 动画（translate / rotate / scale / opacity）。 */
  const channelAnimations = new Map<
    Channel,
    {animation: Animation; properties: MotionProperty[]}
  >();

  const pseudoRest = new Map<Channel, {animation: Animation; value: string}>();

  const present = (): void => {
    const element = !rafMode && channelAnimations.has('translate') && pseudoElement == null ? target : null;
    if (element === presentedTarget) return;
    unpresent?.();
    if (presentedTarget) clearPresentedResolve(presentedTarget);
    presentedTarget = element;
    unpresent = undefined;
    if (element) {
      hitX = current.x;
      hitY = current.y;
      unpresent = registerPresentedOffset(element, {
        offset: (time = clock()) => ({
          x: valueAt('x', time) - hitX,
          y: valueAt('y', time) - hitY,
        }),
        resolve() {
          writePresentedResolve(element);
          hitX = valueAt('x', clock());
          hitY = valueAt('y', clock());
        },
      });
    }
  };

  const cancelChannelAnimation = (channel: Channel, updatePresentation = true): void => {
    const entry = channelAnimations.get(channel);
    if (entry == null) return;
    channelAnimations.delete(channel);
    entry.animation.cancel();
    if (updatePresentation) present();
  };

  const fallBackToRaf = (): void => {
    const time = clock();
    for (const property of segments.keys()) current[property] = valueAt(property, time);
    rafMode = true;
    for (const channel of [...channelAnimations.keys()]) cancelChannelAnimation(channel);
    for (const segment of segments.values()) {
      if (segment.awaitingCommit) {
        segment.awaitingCommit = false;
        segment.start = time;
      }
    }
    write();
    ensureFrame();
  };

  function retirePseudoRest(channel: Channel): void {
    const rest = pseudoRest.get(channel);
    if (rest == null) return;
    pseudoRest.delete(channel);
    rest.animation.cancel();
  }

  function writePseudoRest(): void {
    if (target == null || pseudoElement == null || typeof target.animate !== 'function') return;
    for (const channel of Object.keys(CHANNEL_PROPERTIES) as Channel[]) {
      const properties = CHANNEL_PROPERTIES[channel];
      if (!rafMode && properties.some(property => segments.has(property))) continue;
      if (properties.every(property => current[property] === base[property])) {
        retirePseudoRest(channel);
        continue;
      }
      const values = properties.map(property => current[property]);
      const value = values.join(' ');
      const previous = pseudoRest.get(channel);
      if (previous?.value === value && previous.animation.playState !== 'idle') continue;
      const keyframe = channelKeyframe(channel, values);
      try {
        const animation = target.animate([keyframe, keyframe], {duration: 1, fill: 'both', pseudoElement});
        animation.currentTime = 1;
        retirePseudoRest(channel);
        pseudoRest.set(channel, {animation, value});
        void animation.finished.catch(() => undefined);
      } catch {
        // Unsupported pseudo-elements have no inline style to update.
      }
    }
  }

  const channelSampleAt = (channel: Channel, start: number) => (t: number): number[] => {
    const values = CHANNEL_PROPERTIES[channel].map(property => {
      const segment = segments.get(property);
      if (!segment) return current[property];
      const elapsed = Math.max(0, start + t - segment.start);
      return elapsed >= segment.duration ? segment.target : segment.at(elapsed);
    });
    if (channel === 'translate' && companion) values.push(companion.map(values[0] ?? 0));
    return values;
  };

  const channelKeyframe = (
    channel: Channel,
    values: ReadonlyArray<number>,
  ): Keyframe => {
    if (channel === 'translate') {
      if (customProperty) {
        const x = values[0] ?? 0;
        return {
          [customProperty.name]: propertyText(x, customProperty.syntax),
          ...(companion ? {[companion.name]: propertyText(values[2] ?? companion.map(x), companion.syntax)} : {}),
        };
      }
      return {translate: `${round(values[0] ?? 0, 3)}px ${round(values[1] ?? 0, 3)}px`};
    }
    if (channel === 'rotate') {
      return {rotate: `${round(values[0] ?? 0, 3)}deg`};
    }
    if (channel === 'scale') {
      return {scale: `${round(values[0] ?? 1, 5)} ${round(values[1] ?? 1, 5)}`};
    }
    return {opacity: String(round(values[0] ?? 1, 4))};
  };

  /** 段模型跑完后把内联终值写回并退掉 WAAPI（保留 end-state、释放图层）。 */
  const retireChannel = (
    channel: Channel,
    animation: Animation,
  ): void => {
    const entry = channelAnimations.get(channel);
    if (entry == null || entry.animation !== animation) {
      return;
    }
    channelAnimations.delete(channel);
    for (const property of CHANNEL_PROPERTIES[channel]) {
      const segment = segments.get(property);
      if (segment != null) {
        current[property] = segment.target;
        segments.delete(property);
        if (segment.call != null) {
          segment.call.pending = Math.max(0, segment.call.pending - 1);
          if (segment.call.pending === 0) {
            segment.call.resolve(!segment.call.interrupted);
          }
        }
      }
    }
    write();
    try {
      animation.cancel();
    } catch {
      // 已取消。
    }
    present();
    flushRest();
  };

  /** 把已开始的段烘焙成关键帧，交给合成器播放。 */
  const startChannelAnimations = (start: number, properties: ReadonlyArray<MotionProperty>): Promise<number> => {
    if (rafMode || target == null || !supportsWebAnimations(target)) {
      rafMode = true;
      ensureFrame();
      return Promise.resolve(start);
    }
    const started: Promise<number>[] = [];
    for (const channel of new Set(properties.map(property => CHANNEL_OF[property]))) {
      const channelProperties = CHANNEL_PROPERTIES[channel];
      const channelSegments = channelProperties.flatMap(property => {
        const segment = segments.get(property);
        return segment == null ? [] : [segment];
      });
      cancelChannelAnimation(channel, false);
      const commit = channelSegments.every(segment => segment.awaitingCommit);
      if (!commit) {
        for (const segment of channelSegments) {
          if (!segment.awaitingCommit) continue;
          segment.awaitingCommit = false;
          segment.start = start;
        }
      }
      const duration = Math.max(0, ...channelSegments.map(segment => segment.start + segment.duration - start));
      if (!(duration > 0)) {
        for (const property of channelProperties) {
          const segment = segments.get(property);
          if (!segment) continue;
          current[property] = segment.target;
          segments.delete(property);
          if (segment.call && --segment.call.pending === 0) {
            segment.call.resolve(!segment.call.interrupted);
          }
        }
        write();
        continue;
      }
      if (channel !== 'translate' || !customProperty) promotion.promote(target, [channel]);
      const sampleAt = channelSampleAt(channel, start);
      const tolerances = channelProperties.map(property => SAMPLE_TOLERANCE[property]);
      if (channel === 'translate' && companion) tolerances.push(companion.syntax === '<length>' ? 0.25 : 0.002);
      const keyframes = bakeSamples(duration, sampleAt, tolerances).map(sample => ({
        ...channelKeyframe(channel, sample.values),
        offset: sample.offset,
      }));
      let animation: Animation;
      try {
        animation = target.animate(keyframes, {
          duration,
          easing: 'linear',
          fill: pseudoElement == null ? 'forwards' : 'both',
          ...(pseudoElement == null ? {} : {pseudoElement}),
        });
        if (!commit) animation.startTime = start;
      } catch {
        fallBackToRaf();
        return Promise.resolve(start);
      }
      retirePseudoRest(channel);
      channelAnimations.set(channel, {animation, properties: channelProperties});
      let taskEnded = start;
      if (commit) queueMicrotask(() => { taskEnded = clock(); });
      const mounted = Promise.resolve(animation.ready).then(() => {
        const owns = channelAnimations.get(channel)?.animation === animation;
        let actual = owns && typeof animation.startTime === 'number' ? animation.startTime : start;
        if (owns && commit && taskEnded - start >= LATE_START_MS && actual < taskEnded) {
          const frameTime = target?.ownerDocument.timeline?.currentTime;
          actual = Math.max(taskEnded, typeof frameTime === 'number' ? frameTime : clock());
          animation.startTime = actual;
        }

        if (commit) {
          for (const segment of channelSegments) {
            if (!segment.awaitingCommit) continue;
            segment.start += actual - start;
            segment.awaitingCommit = false;
          }
        }
        return actual;
      }, () => start);
      started.push(commit ? mounted : Promise.resolve(start));
      void animation.finished.then(() => retireChannel(channel, animation), () => undefined);
    }
    present();
    return Promise.all(started).then(times => times.length ? Math.min(...times) : start);
  };

  /** A pending browser commit counts as rest; a settled tail does too. */
  const isMoving = (property: MotionProperty, time: number): boolean => {
    const segment = segments.get(property);
    return segment != null && !segment.awaitingCommit && time < segment.start + segment.duration &&
      (Math.abs(valueAt(property, time) - segment.target) > SETTLE_THRESHOLD[property] ||
        Math.abs(velocityAt(property, time)) > SETTLE_THRESHOLD[property]);
  };

  const usesBrowserStart = (
    properties: ReadonlyArray<MotionProperty>, options: AnimateOptions, time: number,
  ) => !rafMode && target != null && options.at == null &&
    (options.start === 'commit' || !usesCustomClock && !properties.some(property => isMoving(property, time)));

  const delayFrames = (
    properties: ReadonlyArray<MotionProperty>,
    options: AnimateOptions,
    play: (options: AnimateOptions) => MotionHandle,
  ): MotionHandle => {
    const moving = properties.some(property => isMoving(property, clock()));
    const committing = moving && options.start === 'commit' && !rafMode;
    const delay = committing || !moving && options.start === 'next-frame' ? 1
      : !moving && options.start === 'presented' ? 2 : 0;
    if (delay === 0 || !requestFrame || options.at != null || engine.reducedMotion(options) !== 'off') {
      return play(options);
    }

    let handle: MotionHandle | undefined;
    let once: number | void;
    let resolveStarted: (time: number) => void = () => {};
    let resolveFinished: (success: boolean) => void = () => {};
    const started = new Promise<number>(resolve => { resolveStarted = resolve; });
    const finished = new Promise<boolean>(resolve => { resolveFinished = resolve; });
    const begin = (time?: number) => {
      pendingStarts.delete(pending);
      if (once != null) cancelFrame?.(once);
      handle = play({...options, start: 'commit', ...(time == null ? {} : {at: time})});
      void handle.started.then(resolveStarted);
      void handle.finished.then(resolveFinished);
    };
    const pending = {
      properties,
      begin,
      cancel() {
        pendingStarts.delete(pending);
        if (once != null) cancelFrame?.(once);
        resolveStarted(clock());
        resolveFinished(false);
      },
    };
    pendingStarts.add(pending);
    once = requestFrame(() => {
      once = undefined;
      if (!pendingStarts.has(pending)) return;
      if (delay === 1) {
        const time = target?.ownerDocument.timeline?.currentTime;
        begin(!usesCustomClock && typeof time === 'number' ? time : clock());
      }
      else once = requestFrame(() => {
        once = undefined;
        if (pendingStarts.has(pending)) begin();
      });
    });
    return {
      properties, started, finished,
      value: (property, time) => valueAt(aliasOf(property), time ?? clock()),
      velocity: (property, time) => velocityAt(aliasOf(property), time ?? clock()),
      curve: property => handle?.curve(property) ?? null,
      retarget(to, transition, nextOptions) {
        if (!handle && pendingStarts.has(pending)) begin();
        return handle?.retarget(to, transition, nextOptions) ?? engine.animate(to, transition ?? {spring: defaultSpring}, nextOptions);
      },
      stop() {
        if (handle) handle.stop();
        else pending.cancel();
      },
    };
  };

  const pendingStarts = new Set<{
    properties: ReadonlyArray<MotionProperty>;
    begin(): void;
    cancel(): void;
  }>();

  function flushPendingStarts(): void {
    for (const pending of [...pendingStarts]) {
      if (pendingStarts.has(pending)) pending.begin();
    }
  }

  function addedCurve(
    old: Segment,
    start: number,
    target: number,
    change: MotionCurve,
  ): MotionCurve {
    const oldEnd = old.start + old.duration;
    const oldOffset = Math.max(0, start - old.start);
    const duration = Math.min(MAX_DURATION_MS / 1000, Math.max((oldEnd - start) / 1000, change.duration));
    return {
      duration,
      at(t) {
        if (t >= duration) return target;
        const time = oldOffset + t * 1000;
        const baseValue = time >= old.duration ? old.target : old.at(time);
        return baseValue + change.at(Math.min(t, change.duration));
      },
      velocity(t) {
        const time = oldOffset + t * 1000;
        return (time >= old.duration ? 0 : old.speed(time)) +
          (t >= change.duration ? 0 : change.velocity(t));
      },
    };
  }

  // ---- Reduce Motion ------------------------------------------------------

  const crossFade = (
    from: number,
    to: number,
    durationMs: number,
    delayMs: number,
  ): MotionCurve => {
    const ease = cubicBezier(
      reducedMotionCrossFade.curve as unknown as [
        number,
        number,
        number,
        number,
      ],
    );
    const durationS = durationMs / 1000;
    return {
      duration: durationS,
      at: t => {
        const local = t - delayMs / 1000;
        if (local <= 0) {
          return from;
        }
        if (local >= durationS) {
          return to;
        }
        return from + (to - from) * ease(local / durationS);
      },
      velocity: () => 0,
    };
  };

  // ---- Reduce Motion 规划器的状态（官方 reducedMotionPlan 的 view）--------

  let ownsOpacity = false;
  let borrowedOpacity: number | null = null;
  let pendingLandingAt: number | null = null;
  let dipFadeInAt: number | null = null;
  let dipEndsAt: number | null = null;

  const reducedView = (time: number): ReducedMotionView => ({
    valueAt: (property, at) => valueAt(property, at),
    opacityHeading: () => {
      const segment = segments.get('opacity');
      return segment == null ? current.opacity : segment.target;
    },
    ownOpacity: () => {
      const el = target;
      const view = el?.ownerDocument.defaultView;
      if (el == null || view == null) {
        return 1;
      }
      const value = Number.parseFloat(view.getComputedStyle(el).opacity);
      return Number.isFinite(value) ? value : 1;
    },
    writesOwnOpacity: () => ownsOpacity,
    get borrowedOpacity() {
      return borrowedOpacity;
    },
    get hasOpacityCurve() {
      return segments.has('opacity');
    },
    get restingOpacity() {
      return current.opacity;
    },
    get hasPendingLanding() {
      return pendingLandingAt != null;
    },
    get hasWaitingDip() {
      return dipFadeInAt != null;
    },
  });

  /**
   * Reduce Motion 的替代播放：交给纯规划器（`planReducedMotion`）决定
   * atOnce / holds / opacity 淡化 / 透明时落位 / 借用样式表 opacity，然后应用。
   */
  const playReducedMotion = (
    values: Partial<Record<MotionProperty, number>>,
    properties: MotionProperty[],
    options: AnimateOptions,
    call: CallState,
    start: number,
  ): void => {
    const fade = engine.reducedMotion(options) === 'crossfade';
    const plan = planReducedMotion(
      reducedView(start),
      start,
      values,
      properties,
      fade,
      options.crossfadeAs,
    );
    const setValue = (property: MotionProperty, value: number): void => {
      current[property] = value;
      segments.delete(property);
      call.properties.add(property);
      call.curves.set(property, identityCurve(value));
    };
    for (const property of plan.atOnce) {
      const value = values[property];
      if (value != null) {
        setValue(property, value);
      }
    }
    if (plan.borrowed != null) {
      borrowedOpacity = plan.borrowed;
      ownsOpacity = false;
    }
    for (const [property, held] of Object.entries(plan.holds) as [
      MotionProperty,
      number | undefined,
    ][]) {
      if (held != null) {
        current[property] = held;
        segments.delete(property);
      }
    }
    const fadePoints = plan.opacityFade;
    if (fadePoints != null && fadePoints.length > 0) {
      const first = fadePoints[0] as FadePoint;
      const last = fadePoints[fadePoints.length - 1] as FadePoint;
      const duration = Math.max(0, last.at - first.at);
      const from = first.value;
      const to = last.value;
      if (duration <= 0) {
        setValue('opacity', to);
      } else {
        const curve: MotionCurve = {
          duration: duration / 1000,
          at: t => {
            const local = t * 1000;
            if (local <= 0) {
              return from;
            }
            if (local >= duration) {
              return to;
            }
            let previous = first;
            for (let index = 1; index < fadePoints.length; index++) {
              const next = fadePoints[index] as FadePoint;
              if (local <= next.at) {
                const span = next.at - previous.at;
                return span <= 0
                  ? next.value
                  : previous.value +
                      ((next.value - previous.value) * (local - previous.at)) /
                        span;
              }
              previous = next;
            }
            return to;
          },
          velocity: () => 0,
        };
        pushSegments(
          call,
          [
            {
              property: 'opacity',
              from,
              to,
              duration,
              at: t => curve.at(t / 1000),
              speed: () => 0,
              curve,
              spring: null,
            },
          ],
          start + first.at,
        );
        ownsOpacity = true;
      }
    }
    if (plan.landing != null) {
      const landing = plan.landing;
      pendingLandingAt = start + landing.at;
      dipEndsAt = start + landing.at + (landing.fadeIn?.ms ?? 0);
      dipFadeInAt = landing.fadeIn != null ? start + landing.at : null;
      call.pending += 1;
      landings.push({
        at: start + landing.at,
        call,
        apply: () => {
          pendingLandingAt = null;
          for (const [property, value] of landing.values) {
            setValue(property, value);
          }
          if (landing.restore != null) {
            current.opacity = landing.restore;
            segments.delete('opacity');
            if (landing.restoreIsBorrowed === true) {
              borrowedOpacity = null;
              ownsOpacity = false;
            } else {
              ownsOpacity = true;
            }
          }
          if (landing.fadeIn != null) {
            const fadeIn = landing.fadeIn;
            const fromOpacity = current.opacity;
            const fadeDuration = Math.max(0, fadeIn.ms);
            if (fadeDuration <= 0) {
              setValue('opacity', fadeIn.to);
              borrowedOpacity = null;
              dipFadeInAt = null;
            } else {
              const curve = crossFade(fromOpacity, fadeIn.to, fadeDuration, 0);
              pushSegments(
                call,
                [
                  {
                    property: 'opacity',
                    from: fromOpacity,
                    to: fadeIn.to,
                    duration: fadeDuration,
                    at: t => curve.at(t / 1000),
                    speed: () => 0,
                    curve,
                    spring: null,
                  },
                ],
                start + landing.at,
              );
              ownsOpacity = fadeIn.isBorrowed !== true;
              landings.push({
                at: start + landing.at + fadeDuration,
                call: null,
                apply: () => {
                  if (fadeIn.isBorrowed === true) {
                    borrowedOpacity = null;
                    ownsOpacity = false;
                  }
                  dipFadeInAt = null;
                  write();
                },
              });
            }
          } else {
            borrowedOpacity = null;
            dipFadeInAt = null;
          }
          write();
        },
      });
      ensureFrame();
    } else if (plan.borrowed != null) {
      const end =
        start +
        (fadePoints?.[fadePoints.length - 1]?.at ??
          reducedMotionCrossFade.durationMs);
      landings.push({
        at: end,
        call: null,
        apply: () => {
          borrowedOpacity = null;
          ownsOpacity = false;
          dipFadeInAt = null;
        },
      });
      ensureFrame();
    }
    if (plan.joins === true) {
      call.pending += 1;
      const at = dipEndsAt ?? start + reducedMotionCrossFade.durationMs;
      landings.push({
        at,
        call,
        apply: () => {
          dipEndsAt = null;
        },
      });
      ensureFrame();
    }
    write();
  };

  // ---- 句柄 ---------------------------------------------------------------

  const makeHandle = (
    call: CallState,
    finished: Promise<boolean>,
    started: number | Promise<number>,
  ): MotionHandle => {
    const handle: MotionHandle = {
      properties: [...call.properties],
      finished,
      started: Promise.resolve(started),
      value: (property, time) => valueAt(aliasOf(property), time ?? clock()),
      velocity: (property, time) =>
        velocityAt(aliasOf(property), time ?? clock()),
      curve: property => call.curves.get(aliasOf(property)) ?? null,
      retarget: (to, transition, retargetOptions) => {
        const spring = transition?.spring ?? defaultSpring;
        startAnimate(
          to,
          {spring, velocity: transition?.velocity},
          retargetOptions ?? {},
          call,
        );
        return handle;
      },
      stop: () => {
        const properties = [...call.properties].filter(property => segments.get(property)?.call === call);
        const time = clock();
        interrupt(properties);
        for (const landing of [...landings]) {
          if (landing.call === call) landings.splice(landings.indexOf(landing), 1);
        }
        interruptCall(call);
        write();
        void startChannelAnimations(time, properties);
        flushRest();
      },
    };
    return handle;
  };

  const createCall = (properties: MotionProperty[]): {
    call: CallState;
    finished: Promise<boolean>;
  } => {
    let resolveFn: (finished: boolean) => void = () => {};
    const finished = new Promise<boolean>(resolve => {
      resolveFn = resolve;
    });
    return {
      call: {
        properties: new Set(properties),
        pending: 0,
        resolve: resolveFn,
        curves: new Map(),
        interrupted: false,
      },
      finished,
    };
  };

  // ---- 调用：spring -------------------------------------------------------

  const startAnimate = (
    to: MotionValues,
    transition: SpringTransition,
    animateOptions: AnimateOptions,
    existing?: CallState,
  ): MotionHandle => {
    const start = animateOptions.at ?? clock();
    const values = expand(to);
    const properties = Object.keys(values) as MotionProperty[];
    const align = usesBrowserStart(properties, animateOptions, start);
    const previous = new Map(properties.map(property => [property, {
      from: valueAt(property, start), velocity: velocityAt(property, start),
      segment: isMoving(property, start) ? segments.get(property) : undefined,
    }]));
    interrupt(properties, existing ?? null);
    const {call, finished} =
      existing == null ? createCall(properties) : {call: existing, finished: Promise.resolve(false)};
    const reduced = engine.reducedMotion(animateOptions);
    if (reduced !== 'off') {
      if (reduced === 'instant') {
        for (const property of properties) {
          const value = values[property];
          if (value != null) {
            current[property] = value;
            call.properties.add(property);
            call.curves.set(property, identityCurve(value));
          }
        }
        write();
        void startChannelAnimations(start, properties);
        call.resolve(!call.interrupted);
        return makeHandle(call, finished, start);
      }
      fallBackToRaf();
      playReducedMotion(values, properties, animateOptions, call, start);
      if (call.pending === 0) {
        call.resolve(!call.interrupted);
      }
      write();
      return makeHandle(call, finished, start);
    }
    const spring = resolveMotion(target, transition.spring);
    defaultSpring = transition.spring;
    const springCurve = toSpring(spring);
    const entries: SegmentInput[] = [];
    for (const property of properties) {
      const value = values[property];
      if (value == null) {
        continue;
      }
      const prior = previous.get(property);
      const from = prior?.from ?? current[property];
      const supplied = transition.velocity?.[property] ??
        (property === 'scaleX' || property === 'scaleY' ? transition.velocity?.scale : undefined);
      const velocity = supplied ?? prior?.velocity ?? 0;
      if (animateOptions.additive && supplied == null && prior?.segment) {
        const old = prior.segment;
        const difference = value - old.target;
        const delta = solveSpring(springCurve, {from: 0, to: difference, velocity: 0});
        const duration = Math.min(MAX_DURATION_MS, delta.settleTime(SETTLE_THRESHOLD[property]) * 1000) / 1000;
        const curve = addedCurve(old, start, value, {
          duration,
          at: t => t >= duration ? difference : delta.value(t),
          velocity: t => delta.velocity(t),
        });
        entries.push({property, from, to: value, duration: curve.duration * 1000,
          at: t => curve.at(t / 1000), speed: t => curve.velocity(t / 1000), curve, spring: transition.spring});
        continue;
      }
      if (
        Math.abs(value - from) < SAME_VALUE &&
        Math.abs(velocity) < SETTLE_THRESHOLD[property]
      ) {
        current[property] = value;
        segments.delete(property);
        call.properties.add(property);
        call.curves.set(property, identityCurve(value));
        continue;
      }
      const curve = solveSpring(springCurve, {from, to: value, velocity});
      const duration =
        curve.settleTime(SETTLE_THRESHOLD[property]) * 1000;
      const motionCurve: MotionCurve = {
        duration: Math.min(MAX_DURATION_MS, duration) / 1000,
        at: t => curve.value(t),
        velocity: t => curve.velocity(t),
      };
      entries.push({
        property,
        from,
        to: value,
        duration,
        at: t => curve.value(t / 1000),
        speed: t => curve.velocity(t / 1000),
        curve: motionCurve,
        spring: transition.spring,
      });
    }
    pushSegments(call, entries, start, align);
    const started = startChannelAnimations(start, properties);
    if (call.pending === 0) call.resolve(!call.interrupted);
    return makeHandle(call, finished, started);
  };

  // ---- 调用：曲线 ---------------------------------------------------------

  const startPlay = (
    curves: Partial<Record<MotionProperty | 'scale', MotionCurve>>,
    playOptions: AnimateOptions,
  ): MotionHandle => {
    const start = playOptions.at ?? clock();
    const values: Partial<Record<MotionProperty, number>> = {};
    const properties: MotionProperty[] = [];
    const entries: SegmentInput[] = [];
    for (const [key, curve] of Object.entries(curves) as [
      MotionProperty | 'scale',
      MotionCurve | undefined,
    ][]) {
      if (curve == null) {
        continue;
      }
      const targets: MotionProperty[] =
        key === 'scale' ? ['scaleX', 'scaleY'] : [key];
      for (const property of targets) {
        const to = curve.at(curve.duration);
        const old = isMoving(property, start) ? segments.get(property) : undefined;
        const fromCurve = curve.at(0);
        const factor = (to - (old?.target ?? to)) / (to - fromCurve);
        const played = playOptions.additive && old && Number.isFinite(factor)
          ? addedCurve(old, start, to, {
              duration: curve.duration,
              at: t => (curve.at(t) - fromCurve) * factor,
              velocity: t => curve.velocity(t) * factor,
            })
          : curve;
        values[property] = to;
        properties.push(property);
        entries.push({
          property,
          from: valueAt(property, start),
          to,
          duration: played.duration * 1000,
          at: t => played.at(t / 1000),
          speed: t => played.velocity(t / 1000),
          curve: played,
          spring: null,
        });
      }
    }
    const align = usesBrowserStart(properties, playOptions, start);
    interrupt(properties);
    const {call, finished} = createCall(properties);
    const reduced = engine.reducedMotion(playOptions);
    if (reduced !== 'off') {
      if (reduced === 'instant') {
        for (const property of properties) {
          const value = values[property];
          if (value != null) {
            current[property] = value;
            call.curves.set(property, identityCurve(value));
          }
        }
        write();
        void startChannelAnimations(start, properties);
        call.resolve(!call.interrupted);
        return makeHandle(call, finished, start);
      }
      fallBackToRaf();
      playReducedMotion(values, properties, playOptions, call, start);
      if (call.pending === 0) {
        call.resolve(!call.interrupted);
      }
      write();
      return makeHandle(call, finished, start);
    }
    pushSegments(call, entries, start, align);
    const started = startChannelAnimations(start, properties);
    if (call.pending === 0) call.resolve(!call.interrupted);
    return makeHandle(call, finished, started);
  };

  // ---- Animator -----------------------------------------------------------

  const engine: Animator = {
    get element() {
      return target;
    },
    attach(next: HTMLElement | null) {
      if (target !== next) {
        promotion.release();
        for (const pending of [...pendingStarts]) pending.cancel();
        interrupt([...segments.keys()]);
        for (const channel of [...pseudoRest.keys()]) retirePseudoRest(channel);
        releaseCustomOpacity();
        target = next;
        rafMode = !canComposite(next);
        present();
        flushRest();
      }
      write();
    },
    reducedMotion(reducedOptions = {}) {
      if (!defaultPrefersReducedMotion() && !themeReducesMotion(target)) {
        return 'off';
      }
      return reducedOptions.touchRelease === true || defaultIsCoarsePointer()
        ? 'crossfade'
        : 'instant';
    },
    get(property, time) {
      return valueAt(aliasOf(property), time ?? clock());
    },
    getVelocity(property, time) {
      return velocityAt(aliasOf(property), time ?? clock());
    },
    set(values, setOptions = {}) {
      flushPendingStarts();
      const expanded = expand(values);
      const properties = Object.keys(expanded) as MotionProperty[];
      interrupt(properties);
      for (const property of properties) {
        const value = expanded[property];
        if (value != null) {
          current[property] = value;
        }
      }
      if (target && setOptions.promote !== false) {
        const channels = properties.map(property => CHANNEL_OF[property]);
        promotion.promote(target, customProperty ? channels.filter(channel => channel !== 'translate') : channels);
      }
      write();
      void startChannelAnimations(clock(), properties);
      flushRest();
    },
    animate(to, transition, animateOptions = {}) {
      flushPendingStarts();
      const properties = Object.keys(expand(to)) as MotionProperty[];
      return delayFrames(properties, animateOptions, options => startAnimate(to, transition, options));
    },
    play(curves, playOptions = {}) {
      flushPendingStarts();
      const properties = resolveProperties(Object.keys(curves) as (MotionProperty | 'scale')[]);
      return delayFrames(properties, playOptions, options => startPlay(curves, options));
    },
    decay(curves, decayOptions = {}) {
      flushPendingStarts();
      const start = decayOptions.at ?? clock();
      const properties: MotionProperty[] = [];
      const entries: SegmentInput[] = [];
      for (const [property, curve] of Object.entries(curves) as [
        'x' | 'y',
        MotionCurve | undefined,
      ][]) {
        if (curve == null) {
          continue;
        }
        // 动量保持运动（DR2/DEC-2）；只有 isTransition 的曲线走 Reduce Motion。
        if (
          curve.isTransition &&
          engine.reducedMotion(decayOptions) !== 'off'
        ) {
          return startPlay({[property]: curve}, decayOptions);
        }
        properties.push(property);
        entries.push({
          property,
          from: valueAt(property, start),
          to: curve.at(curve.duration),
          duration: curve.duration * 1000,
          at: t => curve.at(t / 1000),
          speed: t => curve.velocity(t / 1000),
          curve,
          spring: null,
        });
      }
      interrupt(properties);
      const {call, finished} = createCall(properties);
      pushSegments(call, entries, start);
      const started = startChannelAnimations(start, properties);
      if (call.pending === 0) call.resolve(true);
      return makeHandle(call, finished, started);
    },
    rebase(deltas, rebaseOptions = {}) {
      flushPendingStarts();
      const expanded = expand(deltas);
      const towards = expand(rebaseOptions.towards ?? {});
      const at = rebaseOptions.at ?? clock();
      for (const [property, delta] of Object.entries(expanded) as [
        MotionProperty,
        number | undefined,
      ][]) {
        if (delta == null || delta === 0) {
          continue;
        }
        current[property] += delta;
        if (property === 'opacity') current[property] = Math.max(0, Math.min(1, current[property]));
        const segment = segments.get(property);
        if (segment != null) {
          const elapsed = Math.max(0, at - segment.start);
          const base = segment.at;
          const baseSpeed = segment.speed;
          const valueNow = base(elapsed) + delta;
          const heading = towards[property];
          // Keep the segment's call and pending count. A layout shift must
          // neither interrupt the handle nor resolve the current animation.
          if (segment.spring != null && (options.keepsSpringTarget || heading != null) &&
              (heading == null || Math.abs(segment.target + delta - heading) > SAME_VALUE)) {
            const spring = solveSpring(toSpring(resolveMotion(target, segment.spring)), {
              from: valueNow, to: segment.target, velocity: baseSpeed(elapsed),
            });
            segment.start = at;
            segment.duration = Math.min(MAX_DURATION_MS, spring.settleTime(SETTLE_THRESHOLD[property]) * 1000);
            segment.at = time => spring.value(time / 1000);
            segment.speed = time => spring.velocity(time / 1000);
            current[property] = valueNow;
            continue;
          }
          if (segment.curve?.rebased) {
            const curve = segment.curve.rebased(valueNow, baseSpeed(elapsed));
            segment.curve = curve;
            segment.target = curve.at(curve.duration);
            segment.start = at;
            segment.duration = Math.min(MAX_DURATION_MS, curve.duration * 1000);
            segment.at = time => curve.at(time / 1000);
            segment.speed = time => curve.velocity(time / 1000);
            current[property] = curve.at(0);
            continue;
          }
          // 保持原曲线的形状：新起点从「已走过的点」继续，目标整体平移。
          segment.at = t => base(elapsed + t) + delta;
          segment.speed = t => baseSpeed(elapsed + t);
          segment.target += delta;
          segment.start = at;
          segment.duration = Math.max(0, segment.duration - elapsed);
          current[property] = valueNow;
        }
      }
      write();
      void startChannelAnimations(at, Object.keys(expanded) as MotionProperty[]);
    },
    stop(requested) {
      flushPendingStarts();
      const stopped = resolveProperties(requested);
      interrupt(stopped);
      promotion.refresh();
      write();
      void startChannelAnimations(clock(), stopped);
      flushRest();
    },
    atRest(requested) {
      flushPendingStarts();
      const properties = resolveProperties(requested);
      if (!properties.some(property => segments.has(property))) {
        return Promise.resolve();
      }
      return new Promise<void>(resolve => {
        restWaiters.push({properties, resolve});
      });
    },
    dispose() {
      disposed = true;
      promotion.release();
      releaseCustomOpacity();
      for (const pending of [...pendingStarts]) pending.cancel();
      interrupt([...segments.keys()]);
      for (const channel of [...channelAnimations.keys()]) cancelChannelAnimation(channel);
      for (const channel of [...pseudoRest.keys()]) retirePseudoRest(channel);
      present();
      segments.clear();
      landings.length = 0;
      if (frame?.handle != null) cancelFrame?.(frame.handle);
      frame = null;
      flushRest();
    },
  };

  engine.attach(element);
  write();
  return engine;
}

/** 一个元素一个 animator（官方 `animatorFor`）。 */
const animators = new WeakMap<HTMLElement, Map<string, Animator>>();

/** 返回元素的唯一 animator，让多处（x 上的滑动、y 上的移除）落在一条轨道上。 */
export function animatorFor(
  element: HTMLElement,
  options: ConfiguredAnimatorOptions = {},
): Animator {
  let channels = animators.get(element);
  if (!channels) {
    channels = new Map();
    animators.set(element, channels);
  }
  const key = options.pseudoElement ?? '';
  let animator = channels.get(key);
  if (!animator) {
    animator = createMotionEngine(element, options);
    channels.set(key, animator);
  }

  return animator;
}

/** 官方 `SETTLING_EPSILON` 的再导出。 */
export {SETTLING_EPSILON};
