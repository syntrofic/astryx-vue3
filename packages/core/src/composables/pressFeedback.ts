// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/utils/pressFeedback.ts（控制器核心子集）

/**
 * @file pressFeedback.ts
 * @output PRESSABLE_ATTRIBUTE / PRESSED_ATTRIBUTE / pressableProps /
 *   PRESS_GESTURE_MEMORY_MS / pressFadeMs / installPressFeedback / cancelPress
 * @position 触摸按压模型的 DOM 半边：每个 document 一个委托控制器，把
 *   `data-astryx-press` 写到最近的 pressable 表面上（虚拟列表上千行也只付一次
 *   属性写、不付 React/Vue 渲染）。
 *
 * 官方语义（保留）：
 * - 委托 + 属性写，不为每个元素挂监听或状态。
 * - `:active` 在 coarse pointer 下由样式表丢弃，控制器补画鼠标/触控板/空格键
 *   的按压；fine pointer 下鼠标按压交给 `:active`（除拥有控件盒的 press box，
 *   未移植）。
 * - 手指在滚动容器内要等内容的触摸延迟（防止变成滚动），在容器外立即绘制。
 * - 滚动、pointercancel、dragstart、visibilitychange 结束/取消手势。
 * - 按住时 `data-astryx-press="on"`，释放后 `"fading"`，淡出结束移除属性。
 * - `installPressFeedback` 按 holder 计数：第一个 pressable 挂载时安装监听，最后
 *   一个卸载时移除，并重置刹车时钟，避免下一次安装继承不存在的手势。
 *
 * 语义差异（未移植部分，均因依赖尚未移植的子系统；登记在
 * docs/parity/composables.md）：
 * - `utils/boxHold.ts` 的 press box 联动（check/radio 行、`pressBox.stylex`）未
 *   已接入。拥有控件盒的表面使用统一按压控制器和触摸长按交接。
 * - `privateAttributes/pressHeld`（swipe 行保持）未移植；对应判断在本文件
 *   中省略。`pressGroupItem` 与 `menuPressMarker` 已接入（菜单根内的表面
 *   不由控制器补画鼠标/空格按压，分组 tracker 的按压归分组）。
 * - `utils/inputAge.ts`（输入时钟）与 `utils/scrollView.ts` 的精确滚动容器判定
 *   以本地等价实现替代（见 isInsideScrollView）。
 * - 官方用 `sharedRealm` 让多份 Core 副本共享控制器；Vue 版为模块级单例。
 * - 释放动画结束判定保留（Web Animations 可用时等待动画结束，否则按令牌时长）。
 */

import {isTrackedByGroup} from '../utils/pressGroupItem';
import {MENU_PRESS_MARKER} from './menuPressMarker';
import {subscribeInput} from '../utils/inputStream';
import {ownsPressBox} from '../utils/pressBox';
import {isDisabledControl} from '../utils/pressDisabled';
import {isApplePlatform} from './platform';
import {
  isCoarsePointer,
  watchCoarsePointer,
} from './mediaQuery';
import {
  idlePressGesture,
  PRESS_FADE_MS,
  PRESS_FLASH_MS,
  PRESS_ONSET_MS,
  PRESS_SCROLL_BRAKE_MS,
  pressGestureStep,
  type PressGesture,
  type PressPaint,
  type PressStep,
} from './pressGesture';

/**
 * 控制器用 `closest()` 找的标记。每个绘制按压的组件把它放在绘制元素上；
 * 本地组件展开 {@link pressableProps}（或调用 usePressFeedback）即可加入，
 * 并在样式里读 {@link PRESSED_ATTRIBUTE}。
 */
export const PRESSABLE_ATTRIBUTE = 'data-astryx-pressable';
const PRESS_HELD_ATTRIBUTE = 'data-astryx-press-held';

export function setPressHeld(element: Element, held: boolean): void {
  element.toggleAttribute(PRESS_HELD_ATTRIBUTE, held);
}

/**
 * 按压被相信且手指（或 coarse pointer 下由控制器补画的鼠标键/空格）仍按住时
 * 为 `on`；释放的退出阶段为 `fading`。
 */
export const PRESSED_ATTRIBUTE = 'data-astryx-press';

/** 展开到绘制按压的元素上（Vue 模板：`v-bind="pressableProps"`）。 */
export const pressableProps: {readonly [PRESSABLE_ATTRIBUTE]: ''} = {
  [PRESSABLE_ATTRIBUTE]: '',
};

/**
 * 一次触摸之后多久内的滚动仍可能是它的惯性。iOS 惯性在抬手后持续一两秒；
 * 超过该窗口的滚动是程序在移动内容，而不是列表还在滑。
 */
export const PRESS_GESTURE_MEMORY_MS = 3000;


/**
 * 空格键能像按钮一样激活的 `<input>` 类型。浏览器在按住空格时保持
 * 这些 input 与 `<button>` 的 `:active`；链接或 role=button 上空格无效，
 * 因此也不在这里绘制。
 */
const SPACE_ACTIVATED_INPUT_TYPES: ReadonlySet<string> = new Set([
  'button',
  'image',
  'reset',
  'submit',
]);

interface LiveGesture {
  element: HTMLElement;
  gesture: PressGesture;
  /** 本次手势的指针；第二根手指被忽略。空格键按压为 null。 */
  pointerId: number | null;
  /** 取消当前阶段应到期的计时器，或等待的释放。 */
  timer: (() => void) | null;
}

interface Slot {
  live: LiveGesture | null;
}

const finger: Slot = {live: null};
interface BoxHold {
  start(surface: HTMLElement, target: EventTarget | null): ((isStillLift: boolean) => void) | null;
  endWaits(): void;
}

let boxHold: BoxHold | undefined;
let boxContact: {pointerId: number; press: LiveGesture | null; end: (isStillLift: boolean) => void} | undefined;

/** Controls with a native input register their touch hold with the controller. */
export function installBoxHold(hold: BoxHold): void {
  boxHold = hold;
}

function endBoxContact(isStillLift: boolean): void {
  const contact = boxContact;
  boxContact = undefined;
  contact?.end(isStillLift);
}

function isPrimaryClick(event: PointerEvent): boolean {
  return event.button === 0 && !(event.ctrlKey && isApplePlatform());
}

function releasesBoxAtOnce(element: HTMLElement): boolean {
  return ownsPressBox(element) && !isTouchPrimary() &&
    element.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches === true;
}

const button: Slot = {live: null};
/** 有多少调用方持有控制器；监听只在 > 0 时存在。 */
let holders = 0;
/** 手指刚刚驱动过的滚动：时间与滚动器。 */
let lastScrollAt = 0;
let lastScroller: Node | null = null;
/** 手指最后在玻璃上的时间与落点。 */
let lastTouchAt = 0;
let lastTouchTarget: Node | null = null;

const TIMER_MS: Record<NonNullable<PressStep['timer']>, number> = {
  fade: PRESS_FADE_MS,
  flash: PRESS_FLASH_MS,
  onset: PRESS_ONSET_MS,
};

/**
 * 元素上释放淡出的时长：读取其样式中释放动画使用的令牌
 * `--duration-exit` 的计算值。不是合法时间则用令牌默认值；Reduce Motion 下
 * 不超过 Reduce Motion 的淡出（200ms）。
 */
export function pressFadeMs(element: Element): number {
  let exit: number | null = null;
  try {
    if (typeof window !== 'undefined' && window.getComputedStyle) {
      const raw = window
        .getComputedStyle(element)
        .getPropertyValue('--duration-exit')
        .trim();
      const ms = /^([\d.]+)ms$/.exec(raw);
      if (ms?.[1] != null) {
        exit = Number.parseFloat(ms[1]);
      }
    }
  } catch {
    exit = null;
  }
  const base = exit != null && Number.isFinite(exit) ? exit : PRESS_FADE_MS;
  const reduced =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Reduce Motion 的交叉淡出是 200ms（motion/reducedMotion.stylex.ts）。
  return reduced ? Math.min(base, 200) : base;
}

/**
 * 元素上仍在运行的释放动画（Web Animations 不可用时为空列表）。只统计目标为
 * 元素本身、或其最近 press owner 是该元素的有限 CSS 动画。
 */
function releaseAnimationsOf(element: Element): Animation[] {
  const getAnimations = (
    element as Element & {getAnimations?: (options?: {subtree?: boolean}) => Animation[]}
  ).getAnimations;
  if (typeof getAnimations !== 'function') {
    return [];
  }
  return getAnimations.call(element, {subtree: true}).filter(animation => {
    const effect = animation.effect as KeyframeEffect | null;
    const target = effect?.target ?? null;
    if (
      effect == null ||
      target == null ||
      !('animationName' in animation) ||
      (target !== element &&
        target.closest(`[${PRESSABLE_ATTRIBUTE}]`) !== element)
    ) {
      return false;
    }
    if (!Number.isFinite(Number(effect.getComputedTiming().endTime))) {
      return false;
    }
    return animation.playState !== 'finished';
  });
}

/**
 * 释放动画结束时调用 `end`。繁忙主线程会推迟释放动画首帧，因此从 `fading`
 * 写入开始计时的时钟可能剪短释放；时钟到点后若仍有动画在跑/等首帧，就等它们
 * 结束或取消。没有释放动画时按时钟结束。返回取消函数。
 */
function endAfterRelease(
  element: Element,
  clockMs: number,
  end: () => void,
): () => void {
  let waiting = true;
  const timer = setTimeout(() => {
    const running = releaseAnimationsOf(element);
    if (running.length === 0) {
      end();
      return;
    }
    void Promise.allSettled(
      running.map(async animation => animation.finished),
    ).then(() => {
      if (waiting) {
        end();
      }
    });
  }, clockMs);
  return () => {
    waiting = false;
    clearTimeout(timer);
  };
}

const TIMER_EVENT = {
  fade: 'fadeEnd',
  flash: 'flashEnd',
  onset: 'onset',
} as const;

function paintElement(element: HTMLElement, paint: PressPaint): void {
  if (paint === 'none') {
    element.removeAttribute(PRESSED_ATTRIBUTE);
    return;
  }
  // 保持同一绘制值的 step 不写属性，元素每次绘制只看到一次变化。
  if (element.getAttribute(PRESSED_ATTRIBUTE) !== paint) {
    element.setAttribute(PRESSED_ATTRIBUTE, paint);
  }
}

function clearTimer(slot: Slot): void {
  const live = slot.live;
  if (live?.timer != null) {
    live.timer();
    live.timer = null;
  }
}

/**
 * 把一个事件跑过状态机，并让 DOM 说出答案。
 *
 * `timer: null` 且阶段未变化的 step 是透传：正在运行的阶段仍欠其迁移，因此
 * 不能每步都清计时器（否则会留下永久绘制的按压）。
 */
function apply(slot: Slot, step: PressStep, sinceEventMs = 0): void {
  const live = slot.live;
  if (live == null) {
    return;
  }
  const phaseMoved = step.gesture.phase !== live.gesture.phase;
  if (step.timer != null || phaseMoved) {
    clearTimer(slot);
  }
  live.gesture = step.gesture;
  paintElement(live.element, step.paint);
  if (step.gesture.phase === 'idle') {
    slot.live = null;
    return;
  }
  if (step.timer != null) {
    const kind = step.timer;
    const fire = (): void => {
      if (slot.live != null) {
        slot.live.timer = null;
      }
      apply(
        slot,
        pressGestureStep(slot.live?.gesture ?? idlePressGesture(), {
          kind: TIMER_EVENT[kind],
        }),
      );
    };
    if (kind === 'fade') {
      live.timer = endAfterRelease(live.element, pressFadeMs(live.element), fire);
    } else {
      // 用 setTimeout 而不是 requestAnimationFrame：iOS 在滚动时限制帧回调，
      // 帧驱动的延迟会晚到滚动之后，去绘制一个没人按的控件。onset 从触摸时间
      // 起算，因此监听器等待的时间要扣掉。
      const delay =
        kind === 'onset'
          ? Math.max(0, TIMER_MS.onset - sinceEventMs)
          : TIMER_MS[kind];
      const timer = setTimeout(fire, delay);
      live.timer = () => clearTimeout(timer);
    }
  }
}

/** 在触摸点找到最内层的 pressable 表面；没有则 null。 */
function surfaceAt(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof Element)) {
    return null;
  }
  const found = target.closest(`[${PRESSABLE_ATTRIBUTE}]`);
  if (!(found instanceof HTMLElement) || isDisabledControl(found) || found.hasAttribute(PRESS_HELD_ATTRIBUTE)) {
    return null;
  }
  return found;
}

/**
 * 这次触摸是否是「刹车」：在手指刚驱动过的滚动器上结束惯性，而不是按压。
 * 原生列表刹车不高亮；网页上刹车后不会再有 scroll 事件取消按压。
 */
function scrollerIsBraking(element: HTMLElement): boolean {
  if (Date.now() - lastScrollAt >= PRESS_SCROLL_BRAKE_MS) {
    return false;
  }
  return (
    lastScroller instanceof Node &&
    lastScroller.contains(element)
  );
}

/** 手势结束时释放槽位（变成滚动的 dead 手势只有 pointerup 才会结束）。 */
function releaseIfDead(slot: Slot): void {
  if (slot.live?.gesture.phase === 'dead') {
    clearTimer(slot);
    slot.live = null;
  }
}

/** 丢弃绘制并忘掉手势，不跑状态机。 */
function finish(slot: Slot): void {
  const live = slot.live;
  if (live == null) {
    return;
  }
  clearTimer(slot);
  live.element.removeAttribute(PRESSED_ATTRIBUTE);
  slot.live = null;
  if (slot === button) {
    holdKey(false);
  }
}

/**
 * 立即结束 `element` 上控制器跟随的按压及其绘制。可点击容器在内部交互元素
 * 上开始按压时调用（该按压不激活容器，因此容器不显示按压）。
 */
export function cancelPress(element: Element): void {
  if (finger.live?.element === element) {
    finish(finger);
  }
  if (button.live?.element === element) {
    finish(button);
  }
}

/** 新按压接管同一元素上的绘制：另一个槽位在该元素上的手势结束。 */
function takeOver(other: Slot, element: HTMLElement): void {
  if (other.live?.element === element) {
    finish(other);
  }
}

/**
 * 样式表是否在这种主指针下丢弃 `:active`（coarse pointer 下由控制器补画鼠标与
 * 空格键的按压）。与样式表读同一个 TOUCH_QUERY。
 */
function isTouchPrimary(): boolean {
  return typeof window !== 'undefined' && isCoarsePointer(window);
}

/** 鼠标键/空格按压要绘制到哪个表面（跳过菜单、跳过分组 tracker）。 */
function buttonSurfaceAt(
  target: EventTarget | null,
  pointerId: number | null,
): HTMLElement | null {
  const element = surfaceAt(target);
  // 菜单高亮独占自己的按压模型（useMenuPress）：菜单内的表面不由控制器
  // 补画鼠标/空格按压。
  if (element == null || element.closest(`[${MENU_PRESS_MARKER}]`) != null) {
    return null;
  }
  // 键的按压只绘制「本身就是表面的聚焦元素」，如同 `:active`。
  if (pointerId == null && element !== target) {
    return null;
  }
  return element;
}

/** 开始在表面上跟一个鼠标键/空格按压。 */
function pressButton(
  target: EventTarget | null,
  pointerId: number | null,
): void {
  // 别处仍在淡出的按压现在结束：新按压拥有槽位。
  finish(button);
  const element = buttonSurfaceAt(target, pointerId);
  if (element == null) {
    return;
  }
  takeOver(finger, element);
  button.live = {
    element,
    gesture: idlePressGesture(),
    pointerId,
    timer: null,
  };
  holdKey(pointerId == null);
  apply(button, pressGestureStep(button.live.gesture, {kind: 'buttonDown'}));
}

/** 鼠标键或按键抬起：与手指一样淡出。 */
function releaseButton(): void {
  holdKey(false);
  if (button.live == null) {
    return;
  }
  const kind = releasesBoxAtOnce(button.live.element) ? 'cancel' : 'up';
  apply(button, pressGestureStep(button.live.gesture, {kind}));
  releaseIfDead(button);
}

/** 平台夺走鼠标按压：绘制立即消失。 */
function cancelButton(): void {
  holdKey(false);
  if (button.live == null) {
    return;
  }
  apply(button, pressGestureStep(button.live.gesture, {kind: 'cancel'}));
  releaseIfDead(button);
}

function onPointerDown(event: PointerEvent): void {
  const target = event.target;
  if (target && (target as Node).nodeType === 1 && isTrackedByGroup(target as Element, event.pointerType)) return;
  if (event.pointerType === 'mouse') {
    const surface = surfaceAt(event.target);
    if (isTouchPrimary() ? event.button === 0 : surface && isPrimaryClick(event) && ownsPressBox(surface)) {
      pressButton(event.target, event.pointerId);
    }
    return;
  }
  const element = surfaceAt(event.target);
  const penOnBox = event.pointerType === 'pen' && element != null && ownsPressBox(element);
  if (penOnBox && !isPrimaryClick(event)) return;

  armTouchCancel();
  endBoxContact(false);
  if (finger.live != null) {
    const fingerIsUp =
      finger.live.gesture.phase === 'fading' ||
      finger.live.gesture.phase === 'flash';
    // 第一根手指仍按着 = 第二根手指：捏合/双指滚动不是按压，第一手势结束，
    // 第二根不绘制。
    if (!fingerIsUp) {
      finish(finger);
      return;
    }
    // 手指已抬起但上一次点击还在淡出：新触摸接管表面。
    finish(finger);
  }
  // 刹车：触摸只是在停住一个被这根手指驱动过的列表惯性，不按压、不绘制。
  const braking = element != null && !penOnBox && scrollerIsBraking(element);
  lastTouchAt = Date.now();
  lastTouchTarget = event.target instanceof Node ? event.target : null;
  if (element == null) return;
  const live: LiveGesture | null = braking ? null : {
    element,
    gesture: idlePressGesture(),
    pointerId: event.pointerId,
    timer: null,
  };
  const end = boxHold?.start(element, event.target);
  if (end) boxContact = {pointerId: event.pointerId, press: live, end};
  if (!live) return;
  takeOver(button, element);
  finger.live = live;
  apply(
    finger,
    pressGestureStep(live.gesture, {
      kind: 'down',
      x: event.clientX,
      y: event.clientY,
      delayed: !penOnBox && isInsideScrollView(element),
    }),
  );
}

function onPointerMove(event: PointerEvent): void {
  const live = finger.live;
  if (
    live == null ||
    (live.pointerId != null && event.pointerId !== live.pointerId)
  ) {
    return;
  }
  apply(
    finger,
    pressGestureStep(live.gesture, {
      kind: 'move',
      x: event.clientX,
      y: event.clientY,
    }),
  );
}

function onPointerUp(event: PointerEvent): void {
  if (event.pointerType === 'mouse') {
    if (button.live != null && button.live.pointerId === event.pointerId) {
      releaseButton();
    }
    return;
  }
  // 抬手是惯性开始，也是刹车最需要的时钟。
  lastTouchAt = Date.now();
  if (event.target instanceof Node) {
    lastTouchTarget = event.target;
  }
  if (boxContact && boxContact.pointerId === event.pointerId) {
    const press = boxContact.press;
    endBoxContact(press !== null && finger.live === press && press.gesture.phase !== 'dead');
  }
  const live = finger.live;
  if (
    live == null ||
    (live.pointerId != null && event.pointerId !== live.pointerId)
  ) {
    return;
  }
  const kind = event.pointerType === 'pen' && releasesBoxAtOnce(live.element) ? 'cancel' : 'up';
  apply(finger, pressGestureStep(live.gesture, {kind}));
  releaseIfDead(finger);
}

/** 滚动器夺走手势或平台取消。 */
function onCancel(event?: Event): void {
  const pointer = event as Partial<PointerEvent> | undefined;
  // 被取消的鼠标指针结束鼠标按压，不是手指的。
  if (pointer?.pointerType === 'mouse') {
    if (button.live != null && button.live.pointerId === pointer.pointerId) {
      cancelButton();
    }
    return;
  }
  if ((pointer?.pointerId != null && boxContact?.pointerId === pointer.pointerId) ||
    event?.type === 'touchcancel') {
    endBoxContact(false);
  }
  const live = finger.live;
  if (live == null) {
    return;
  }
  apply(finger, pressGestureStep(live.gesture, {kind: 'cancel'}));
  // 指针已经消失：被滚动夺走的手势不会再有 pointer 事件，只有这里能释放槽位。
  releaseIfDead(finger);
}

/**
 * `dragstart`（不是 `contextmenu`）：变成拖拽的按压已被拖拽拿走；右键是控制器
 * 从不跟踪的鼠标行为。
 */
function onDragStart(): void {
  onCancel();
  cancelButton();
}

/** 捕获阶段听到任意滚动器（scroll 不冒泡）。 */
function onScroll(event: Event): void {
  const scroller = event.target instanceof Node ? event.target : document;
  // 只有「刚刚在这根手指所在的滚动器里」的滚动才算手指驱动，程序滚动不武装刹车。
  const driven =
    Date.now() - lastTouchAt < PRESS_GESTURE_MEMORY_MS &&
    lastTouchTarget != null &&
    (scroller as Node).contains(lastTouchTarget);
  if (driven) {
    lastScrollAt = Date.now();
    lastScroller = scroller;
  }
  const live = finger.live;
  if (live == null) {
    return;
  }
  const reaches = scroller === document || (scroller as Node).contains(live.element);
  if (!reaches) {
    return;
  }
  onCancel();
}

/** 该元素上的空格键按压是否是浏览器会以 `:active` 绘制的激活。 */
function activatesOnSpace(target: EventTarget | null): boolean {
  if (target instanceof HTMLButtonElement) {
    return true;
  }
  return (
    target instanceof HTMLInputElement &&
    SPACE_ACTIVATED_INPUT_TYPES.has(target.type)
  );
}

/**
 * 空格在本身是 pressable 表面的聚焦按钮上按下。它在 BUBBLE 阶段监听，位于页面
 * 自己的处理之后：被页面取消（preventDefault）的按压不绘制，如同 `:active`。
 */
function onKeyDown(event: KeyboardEvent): void {
  if (
    event.key !== ' ' ||
    event.repeat ||
    event.isComposing ||
    event.defaultPrevented ||
    !activatesOnSpace(event.target) ||
    !isTouchPrimary()
  ) {
    return;
  }
  pressButton(event.target, null);
}

function onKeyUp(event: KeyboardEvent): void {
  if (
    event.key === ' ' &&
    button.live != null &&
    button.live.pointerId == null
  ) {
    releaseButton();
  }
}

/** 焦点离开被按住的按钮，或窗口失焦：按键的释放可能永远不来，立即结束。 */
function onBlur(): void {
  if (button.live != null && button.live.pointerId == null) {
    releaseButton();
  }
}

/** 兜底：绘制中的表面离开文档后不能再带着绘制回来。 */
function onVisibilityChange(): void {
  if (document.visibilityState === 'hidden') {
    endBoxContact(false);
    boxHold?.endWaits();
    finish(finger);
    finish(button);
  }
}

/** `element` 是否位于滚动容器内（官方 utils/scrollView.ts 的等价近似）。 */
function isInsideScrollView(element: Element): boolean {
  if (typeof window === 'undefined' || typeof window.getComputedStyle !== 'function') {
    return false;
  }
  let node: Element | null = element.parentElement;
  while (node != null && node !== document.documentElement) {
    try {
      const style = window.getComputedStyle(node);
      const overflow = `${style.overflowX} ${style.overflowY}`;
      if (/(auto|scroll|overlay)/.test(overflow)) {
        return true;
      }
    } catch {
      return false;
    }
    node = node.parentElement;
  }
  return false;
}

const PASSIVE_CAPTURE = {capture: true, passive: true} as const;
const PASSIVE = {passive: true} as const;

let unsubscribers: (() => void)[] = [];
let stopTouchCancel: (() => void) | null = null;
let stopWatchingPointer: (() => void) | null = null;

/** 触摸专用的 touchcancel 监听只在主指针 coarse 时挂载。 */
function hearTouchCancel(on: boolean): void {
  if (on === (stopTouchCancel != null)) {
    return;
  }
  if (on) {
    stopTouchCancel = subscribeInput(window, 'touchcancel', onCancel);
  } else {
    stopTouchCancel?.();
    stopTouchCancel = null;
  }
}

/** 第一次手指/笔落下时读取主指针，之后跟随它。 */
function armTouchCancel(): void {
  if (stopWatchingPointer != null) {
    return;
  }
  stopWatchingPointer = watchCoarsePointer(window, hearTouchCancel);
  hearTouchCancel(isCoarsePointer(window));
}

function addListeners(): void {
  unsubscribers = [
    subscribeInput(window, 'pointerdown', onPointerDown),
    subscribeInput(window, 'pointermove', onPointerMove),
    subscribeInput(window, 'pointerup', onPointerUp),
    subscribeInput(window, 'pointercancel', onCancel),
    subscribeInput(window, 'dragstart', onDragStart),
    subscribeInput(window, 'scroll', onScroll),
    subscribeInput(window, 'visibilitychange', onVisibilityChange),
  ];
  // 键盘路径在 window 的冒泡阶段；页面取消的 Space 按压不绘制。
  window.addEventListener('keydown', onKeyDown, PASSIVE);
}

function removeListeners(): void {
  endBoxContact(false);
  boxHold?.endWaits();
  for (const unsubscribe of unsubscribers.splice(0)) {
    unsubscribe();
  }
  stopWatchingPointer?.();
  stopWatchingPointer = null;
  hearTouchCancel(false);
  window.removeEventListener('keydown', onKeyDown);
  holdKey(false);
}

/** 按键的释放/失焦监听是否已挂载。 */
let keyHeld = false;

/** 空格按住按压期间挂上释放与失焦监听，结束即取下。 */
function holdKey(held: boolean): void {
  if (held === keyHeld) {
    return;
  }
  keyHeld = held;
  if (held) {
    window.addEventListener('keyup', onKeyUp, PASSIVE);
    window.addEventListener('blur', onBlur, PASSIVE_CAPTURE);
  } else {
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', onBlur, PASSIVE_CAPTURE);
  }
}

/**
 * 在该 document 上安装触摸按压控制器，只安装一次（按调用方计数）：监听在
 * 至少一个 holder 存在期间保留。
 *
 * 每个 Astryx pressable 都在挂载时通过 usePressFeedback 调用它，应用无需接线；
 * 页面只有自己的 pressable 表面时也可以在模块作用域直接调用。
 *
 * @returns release 函数。每个 install 调用一次；最后一个 holder 释放时监听移除，
 *   绘制与刹车时钟一并重置，后续 install 不会继承从未发生的手势。
 */
export function installPressFeedback(): () => void {
  if (typeof window === 'undefined') {
    return () => undefined;
  }
  if (holders === 0) {
    addListeners();
  }
  holders += 1;
  let released = false;
  return () => {
    if (released) {
      return;
    }
    released = true;
    holders -= 1;
    if (holders > 0) {
      return;
    }
    removeListeners();
    finish(finger);
    finish(button);
    lastScrollAt = 0;
    lastScroller = null;
    lastTouchAt = 0;
    lastTouchTarget = null;
  };
}
