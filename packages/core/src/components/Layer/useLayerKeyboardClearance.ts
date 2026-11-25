// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Layer/useLayerKeyboardClearance.ts

/**
 * @file useLayerKeyboardClearance.ts
 * @input 层是否打开、层元素（Vue ref），以及键盘模块的高度 / layout guide 时序
 * @output useLayerKeyboardClearance 及其结果类型、keyboardLiftStyle、
 *   LAYER_KEYBOARD_CAP_PROPERTY / LAYER_KEYBOARD_OVERFLOW_PROPERTY /
 *   LAYER_KEYBOARD_INSET_PROPERTY / LAYER_LIFT_PROPERTY
 * @position Layer runtime 的软键盘部分：视口 cap 的三变量与键盘 lift。
 *   由 useLayer.ts 调用（层打开期间）。
 *
 * 语义差异（Vue 版，登记 docs/parity/Layer.md）：
 * - 官方用 `flushSync` 在一次任务内「写 cap → 量盒 → 再写 lift」；Vue 的渲染是
 *   异步的，本实现用 `nextTick` 分隔每次写入与随后的测量（每次测量前刷新 DOM），
 *   逻辑顺序与官方一致，但跨了微任务。极端情况下首帧可能读到未 cap 的盒子，
 *   下一帧即稳定。
 * - 官方 guide 的 predicted/verify 时序未变（由 keyboardLayoutGuide 提供）。
 */

import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  toValue,
  watch,
  type MaybeRefOrGetter,
  type Ref,
} from 'vue';
import {KEYBOARD_EPSILON, getKeyboardHeight} from '../../composables/keyboardHeight';
import {getKeyboardLayoutGuide} from '../../composables/keyboardLayoutGuide';
import {layoutViewportHeight} from '../../composables/layoutViewport';
import {awaitBrowserClick} from '../../utils/browserClickWait';
import {subscribeInput} from '../../utils/inputStream';
import {
  LAYER_ANCHORED_ATTRIBUTE,
  LAYER_KEYBOARD_CLEARANCE_PX,
  keyboardClearanceCap,
} from './layerKeyboardClearance';

// 官方 useLayerKeyboardClearance 从 layerKeyboardClearance 再导出这些常量。
export {
  LAYER_ANCHORED_ATTRIBUTE,
  LAYER_KEYBOARD_CLEARANCE_PX,
  keyboardClearanceCap,
} from './layerKeyboardClearance';
import {LAYER_LIFT_PROPERTY} from './layerPositioning';
import {settledBox} from './settledBox';

/**
 * 每个层自身样式写入的自定义属性，保存 cap 住层时「不压到键盘」的最大 block
 * size；否则写入默认的不设限值。
 */
export const LAYER_KEYBOARD_CAP_PROPERTY = '--_layer-keyboard-max-block-size';

/**
 * cap 期间为 `auto`、否则 `visible`。自身 overflow 测量使内容成为滚动容器的
 * surface 读它作为 overflow，因此在 cap 的同一提交里即可滚动。
 */
export const LAYER_KEYBOARD_OVERFLOW_PROPERTY = '--_layer-keyboard-overflow';

/**
 * 键盘弹起后，anchor 层必须在布局视口底部之上结束的距离（键盘 + clearance）。
 * 层关闭前保留最大值；否则为 `initial`。
 */
export const LAYER_KEYBOARD_INSET_PROPERTY = '--_layer-keyboard-inset-block-end';

// 没有 guide 曲线时的键盘通知时长（官方 motion/uikit/timing.keyboardNotificationMs）。
const KEYBOARD_NOTIFICATION_MS = 383.3;

/** useLayerKeyboardClearance 交给 Layer runtime 的结果。 */
export interface LayerKeyboardClearance {
  /** 让层不压到键盘的 block size，或 null。 */
  readonly cap: Readonly<Ref<number | null>>;
  /**
   * cap 生效期间，层 block-start 边比 fallback 顺序给「更矮盒子」选的位置高出
   * 多少 px；runtime 用它写 `LAYER_LIFT_PROPERTY`。否则 null。
   */
  readonly lift: Readonly<Ref<number | null>>;
  /**
   * 键盘弹起后，布局视口底部与 anchor 层应当结束的那条线之间的布局 px。层关闭
   * 前保留最大值；否则 null。
   */
  readonly inset: Readonly<Ref<number | null>>;
  /** 层打开期间 runtime 替换层元素时调用：跟随新元素重新计算。 */
  readonly followLayerElement: () => void;
}

/** 把被 cap 的层向 block-start 移动 `lift` px 的样式；没有 lift 时为 null。 */
export function keyboardLiftStyle(lift: number | null): Record<string, string> | null {
  return lift == null ? null : {[LAYER_LIFT_PROPERTY]: `${lift}px`};
}

/** 让 `target` 在 `layer` 内滚动到最近的滚动容器可见处。 */
function keepInView(layer: HTMLElement, target: Element): void {
  const view = layer.ownerDocument.defaultView;
  for (
    let box: HTMLElement | null = target.parentElement;
    box != null;
    box = box === layer ? null : box.parentElement
  ) {
    const overflowY = view?.getComputedStyle(box).overflowY;
    if (box.scrollHeight > box.clientHeight + 1 && (overflowY === 'auto' || overflowY === 'scroll')) {
      const outer = box.getBoundingClientRect();
      const inner = target.getBoundingClientRect();
      if (inner.bottom > outer.bottom) {
        box.scrollTop += inner.bottom - outer.bottom;
      } else if (inner.top < outer.top) {
        box.scrollTop -= outer.top - inner.top;
      }
      return;
    }
  }
}

/**
 * 让打开的 anchor 定位层避开软键盘。键盘盖住视口底部时，会跑到键盘下面的
 * anchor 层保持自己的 block-start 边，block size 被 cap 到在键盘上方
 * `LAYER_KEYBOARD_CLEARANCE_PX` 处结束。调用方把 cap 应用到层元素
 * （useLayer.ts 的 layerStyle）。只有已提交元素带 `LAYER_ANCHORED_ATTRIBUTE`
 * 的层会被 cap；其它定位自己拥有几何。
 */
export function useLayerKeyboardClearance(
  isOpen: MaybeRefOrGetter<boolean>,
  layerRef: Readonly<Ref<HTMLElement | null>>,
): LayerKeyboardClearance {
  const capState = ref<number | null>(null);
  const liftState = ref<number | null>(null);
  const insetState = ref<number | null>(null);
  // 关闭态对外一律为 null。
  const cap = computed(() => (toValue(isOpen) ? capState.value : null));
  const lift = computed(() => (toValue(isOpen) ? liftState.value : null));
  const inset = computed(() => (toValue(isOpen) ? insetState.value : null));

  let detach: (() => void) | null = null;
  // 每次 async 计算的令牌：新的计算或 detach 让旧计算失效。
  let operation = 0;
  // attach 之前视为已 dispose：层关闭时 followLayerElement 等调用不计算。
  let disposed = true;
  let resync: (() => void) | null = null;
  let attachedView: Window | null = null;
  let personInputs = 0;

  async function commit(
    nextCap: number | null,
    nextInset: number | null,
    nextLift: number | null,
  ): Promise<void> {
    if (disposed) {
      return;
    }
    if (capState.value === nextCap && insetState.value === nextInset && liftState.value === nextLift) {
      return;
    }
    capState.value = nextCap;
    insetState.value = nextInset;
    liftState.value = nextLift;
    // Vue 的渲染在微任务里落地；量盒之前先等新样式上屏。
    await nextTick();
  }

  // 在层自身尺寸（fallback 顺序给它的位置）测量，返回层是否被 cap。
  async function capFor(insetPx: number, token: number): Promise<boolean> {
    const layer = layerRef.value;
    if (layer == null) {
      return false;
    }
    const win = layer.ownerDocument.defaultView;
    if (win == null) {
      return false;
    }
    // inset 在 cap 的同一次提交里发出，因此用 inset 定位的层在量盒之前已经移动。
    // 层打开期间 inset 只增不减；键盘落下后层停在它被放置的位置。
    const reported = insetPx > 0 ? insetPx + LAYER_KEYBOARD_CLEARANCE_PX : 0;
    const held = Math.max(reported, insetState.value ?? 0);
    await commit(null, held > 0 ? held : null, null);
    if (insetPx <= 0 || token !== operation || disposed || layerRef.value !== layer) {
      return false;
    }
    // 布局 px：盒子与键盘同一单位（WebKit 的 innerHeight 是缩放后视觉视口 px）。
    const viewport = layoutViewportHeight(win);
    const box = settledBox(layer);
    const height = keyboardClearanceCap(box, viewport, insetPx);
    if (height == null) {
      return false;
    }
    await commit(height, insetState.value, null);
    if (token !== operation || disposed || layerRef.value !== layer) {
      return false;
    }
    // 对触发点两侧空间都太高的层会压在触发点上方（视口适配把它移了）；变矮后它
    // 落在触发点下方，fallback 顺序把它往下移。把它抬回来，保持 cap 生效时的
    // block-start 边。保持 block-end 边的层只移动 top，不抬。
    const placed = settledBox(layer);
    if (placed.top > box.top + 1 && Math.abs(placed.bottom - box.bottom) > 1) {
      await commit(height, insetState.value, placed.top - box.top);
      if (token !== operation || disposed || layerRef.value !== layer) {
        return false;
      }
      // 不随 lift 移动的引擎会把它留在触发点下方：从那里再 cap 一次。
      const lifted = settledBox(layer);
      if (Math.abs(lifted.top - box.top) > 1) {
        await commit(height, insetState.value, null);
        if (token !== operation || disposed || layerRef.value !== layer) return false;
        const again = keyboardClearanceCap(placed, viewport, insetPx);
        if (again != null) {
          await commit(again, insetState.value, null);
        }
      }
    }
    // cap 保持 block-start 边：在触发点下方 top 不变、bottom 上收；在触发点上方
    // 的层保持 bottom，变矮无法抬起，保持原样。
    if (token !== operation || disposed || layerRef.value !== layer) return false;
    const limit = viewport - insetPx - LAYER_KEYBOARD_CLEARANCE_PX;
    if (settledBox(layer).bottom > limit + 1) {
      await commit(null, insetState.value, null);
      return false;
    }
    return true;
  }

  async function avoid(insetPx: number): Promise<void> {
    const token = ++operation;
    const layer = layerRef.value;
    if (layer == null) {
      return;
    }
    const win = layer.ownerDocument.defaultView;
    if (win == null) {
      return;
    }
    if (!layer.hasAttribute(LAYER_ANCHORED_ATTRIBUTE)) {
      await commit(null, null, null);
      return;
    }
    if (!(await capFor(insetPx, token))) {
      return;
    }
    // 组合组件在溢出后把 surface 变成滚动容器（下一帧，observer 上报更小盒子后）。
    // 此后把正在输入的控件留在视野内。此后如果有人按下 / 触摸 / 滚动层，说明
    // 内容已被放置，reveal 停止。组件自身的滚动（如列表保持 active 项可见）不会
    // 停止它；下一次 cap 会再次 reveal。
    const focused = layer.ownerDocument.activeElement;
    if (focused != null && focused !== layer && layer.contains(focused)) {
      const inputsAtCap = personInputs;
      const reveal = () => {
        if (token === operation && !disposed && personInputs === inputsAtCap) {
          keepInView(layer, focused);
        }
      };
      if (typeof win.requestAnimationFrame === 'function') {
        win.requestAnimationFrame(() => win.requestAnimationFrame(reveal));
      } else {
        win.setTimeout(reveal, 0);
      }
    }
  }

  function attach(initial: HTMLElement, win: Window): void {
    disposed = false;
    attachedView = win;
    let layer = initial;
    let pending: number | undefined;
    let swappedFrame: number | undefined;
    let deferred: (() => void) | undefined;
    let stopClickWait: (() => void) | undefined;
    let stopRelease: (() => void) | undefined;
    const pressed = new Set<number>();

    function notePersonInput(): void {
      personInputs += 1;
    }

    function clearPress(): void {
      stopClickWait?.();
      stopClickWait = undefined;
      stopRelease?.();
      stopRelease = undefined;
      pressed.clear();
    }

    function applyDeferred(): void {
      clearPress();
      const apply = deferred;
      deferred = undefined;
      apply?.();
    }

    function handleRelease(event: PointerEvent): void {
      if (!pressed.has(event.pointerId)) return;
      if (event.type === 'pointercancel') {
        applyDeferred();
        return;
      }
      stopClickWait ??= awaitBrowserClick(layer, {
        onClicked: applyDeferred,
        onNoClick: applyDeferred,
      });
    }

    function handlePress(event: PointerEvent): void {
      notePersonInput();
      if (pressed.size === 0) {
        const up = subscribeInput(win, 'pointerup', handleRelease);
        const cancel = subscribeInput(win, 'pointercancel', handleRelease);
        stopRelease = () => {
          up();
          cancel();
        };
      }
      pressed.add(event.pointerId);
    }

    function listen(element: HTMLElement): void {
      element.addEventListener('pointerdown', handlePress, true);
      element.addEventListener('touchstart', notePersonInput, {capture: true, passive: true});
      element.addEventListener('wheel', notePersonInput, {capture: true, passive: true});
    }

    function unlisten(element: HTMLElement): void {
      element.removeEventListener('pointerdown', handlePress, true);
      element.removeEventListener('touchstart', notePersonInput, true);
      element.removeEventListener('wheel', notePersonInput, true);
    }

    function afterPress(apply: () => void): void {
      if (pressed.size > 0) deferred = apply;
      else apply();
    }

    listen(layer);
    const guide = getKeyboardLayoutGuide(win);
    const unsubscribe = guide.subscribe(transition => {
      if (pending !== undefined) {
        win.clearTimeout(pending);
        pending = undefined;
      }
      deferred = undefined;
      if (transition.animated && transition.to > transition.from) {
        // 上升：键盘在上升过程中盖住差额。盒子的高度无法在合成器上变化，所以
        // cap 只在键盘到达时改变一次。Chrome 画 Gboard 的滑动；Safari 用 UIKit
        // 通知时长。
        const arrival =
          transition.start +
          (guide.profile === 'chromium' && transition.curve != null
            ? transition.curve.durationMs
            : KEYBOARD_NOTIFICATION_MS);
        pending = win.setTimeout(
          () => {
            pending = undefined;
            if (!disposed) {
              void avoid(transition.to);
            }
          },
          Math.max(0, arrival - win.performance.now()),
        );
        return;
      }
      // 等本层按压的 click，保持手指下方目标的位置。
      afterPress(() => { void avoid(transition.to); });
    });
    // 打开时键盘已在上：在打开它的同一任务里 cap，避免任何帧回调读到未 cap 的层。
    // Vue 已渲染层元素，这里直接读；量盒放到微任务里（不能在同一次提交内同步写）。
    if (getKeyboardHeight(win) > KEYBOARD_EPSILON) {
      win.queueMicrotask(() => {
        if (!disposed) {
          void avoid(getKeyboardHeight(win));
        }
      });
    }
    resync = () => {
      const next = layerRef.value;
      if (!next || next === layer || next.ownerDocument.defaultView !== win) return;
      unlisten(layer);
      layer = next;
      operation += 1;
      listen(layer);
      if (swappedFrame !== undefined || getKeyboardHeight(win) <= KEYBOARD_EPSILON) return;
      const sample = () => {
        swappedFrame = undefined;
        if (disposed || pending !== undefined) return;
        afterPress(() => { void avoid(getKeyboardHeight(win)); });
      };
      if (typeof win.requestAnimationFrame === 'function') swappedFrame = win.requestAnimationFrame(sample);
      else win.queueMicrotask(sample);
    };
    detach = () => {
      disposed = true;
      attachedView = null;
      resync = null;
      operation += 1;
      unsubscribe();
      if (pending !== undefined) win.clearTimeout(pending);
      if (swappedFrame !== undefined) win.cancelAnimationFrame(swappedFrame);
      clearPress();
      unlisten(layer);
      capState.value = null;
      liftState.value = null;
      insetState.value = null;
    };
  }

  const followLayerElement = (): void => {
    const layer = layerRef.value;
    const win = layer?.ownerDocument.defaultView ?? null;
    if (!toValue(isOpen)) {
      detach?.();
      detach = null;
      return;
    }
    if (!layer || !win) return;
    if (attachedView === win) {
      resync?.();
    } else {
      detach?.();
      attach(layer, win);
    }
  };

  watch(() => [toValue(isOpen), layerRef.value] as const, followLayerElement, {flush: 'post'});
  onMounted(followLayerElement);
  onBeforeUnmount(() => {
    detach?.();
    detach = null;
  });

  return {cap, lift, inset, followLayerElement};
}
