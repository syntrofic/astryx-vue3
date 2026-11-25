// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/utils/touchHitArea.ts（220 行）

/**
 * @file useTouchHitArea.ts
 * @input 元素是否接受轻点、它怎么扩张、共享的触摸命中区（hitArea.ts）以及
 *   围绕元素的 Web Animations
 * @output `useTouchHitArea`，保持元素命中 insets 存活（供它不可见命中层
 *   `touchHitAreaStyles.layer` 读取）的函数式 ref
 * @position 仅 coarse 指针下 44 px 目标的 Core 内部 hook。List 行、InfoTip、
 *   CheckboxInput、RadioListItem、SegmentedControl 段与按压跟踪组使用它；
 *   任何「手指下目标会超出自身盒子」的控件也可以。
 *
 * 官方语义逐条保留：
 * - 只在主指针 coarse 时测量；fine 时 insets 恒 0（但 watch 本身仍登记，切换
 *   指针时立即生效）。
 * - 只在元素静止时取 insets：测量到达时若父级（含元素自身）有有限动画在跑或
 *   被保持，丢弃这次测量并等它们结束后重新观察；任何一帧 compositor-only
 *   运动都不会为它布局/绘制。
 * - 同一元素的多个 holder（合并 ref 变更时一commit内 detach/attach）共享一个
 *   watch：最后一次 release 等一个微任务，期间重新 attach 保留 watch 与 insets。
 * - 停止一个写过 insets 的 watch 会把 insets 清零；从未写过的（如 mouse 下）
 *   不写。（官方 `hasWritten`。）
 * - options 按模块常量传入并保持稳定（MUST：元素的第一个 holder 决定它）。
 *
 * Vue ↔ React 差异：
 * - 官方返回 React callback ref（cleanup 在 detach 时由 React 调用）。Vue 函数式
 *   ref 卸载时以 `null` 再调用一次、没有 cleanup 返回值。本实现用内部的
 *   `shallowRef` 记录元素 + `watchEffect` 同步 attach/detach；返回的函数身份稳定。
 * - `enabled` 接受 `MaybeRefOrGetter<boolean>`（Vue 的 computed/getter），官方为
 *   boolean。值变化时自动 detach/attach（等价于官方 useCallback 依赖变化导致
 *   React 重新调用 ref）。
 * - 另提供 `useHitAreaWatch` / `useRawHitAreaWatch`：元素只能经由组件实例
 *   （如 `Item` 暴露的 `el`）或模板 ref 拿到时，直接按元素 ref 接线；语义分别
 *   等价于官方的 `useTouchHitArea` 与直接 `watchHitArea`（Switch 用后者）。
 */

import {
  getCurrentScope,
  onScopeDispose,
  shallowRef,
  toValue,
  watchEffect,
  type ComponentPublicInstance,
  type MaybeRefOrGetter,
} from 'vue';
import {
  MIN_TOUCH_TARGET,
  NO_HIT_INSETS,
  settlingAnimations,
  watchHitArea,
  whenSettled,
  writeHitInsets,
  type HitInsets,
  type HitRect,
  type WatchHitAreaOptions,
} from './hitArea';
import {isHTMLElement} from './nodeType';

/** 拥有自己规则的 owner 的元素如何扩张。 */
export interface TouchHitAreaOptions {
  /**
   * 在任何邻居阻止前元素各边扩张多少，按 `watchHitArea` 的 `growth` 读取。
   * 它也会拿到元素。组传它成员的 `groupGrowth`。
   * @default 每轴向 44 px 居中扩张
   */
  readonly growth?: (
    target: HitRect,
    toLayout: (rect: HitRect) => HitRect,
    element: HTMLElement,
  ) => HitInsets;
  /**
   * 手指落在元素上的按下是否拿全页交互元素重新测量它。按下开始时就读取自己
   * 目标的 owner 关掉它。
   * @default true
   */
  readonly checkAtPress?: boolean;
  /**
   * 浏览器 hit-test 到后代上的按下是否归元素，无论邻居多近，按
   * `watchHitArea` 的 `ownsDescendantTouches` 读取。把命中带画在后代上、内容
   * 永不画出盒子的 owner 关掉它，这样更近邻居的带内按下不是元素的。
   * @default true
   */
  readonly ownsDescendantTouches?: boolean;
}

const NO_OPTIONS: TouchHitAreaOptions = {};

/**
 * 观察 `element`，只在静止时取它的 insets。返回 stop。
 *
 * coarse 主指针下共享工具测量元素命中区能扩多远而不碰到邻居间隙的一半。这些
 * insets 写到元素上，由它的命中层读取。fine 指针下共享工具不启动任何 observer。
 *
 * 元素按 transform 移动：更新中的列表行滑动、swipe，或从旁边滑过的邻居。共享
 * 测量把它们读作一帧里的样子。因此父级有有限动画在跑或被保持时到达的测量会被
 * 丢弃。那些动画结束时元素被重新观察，insets 在静止时取，compositor-only 运动
 * 的任何一帧都不会为它布局或绘制。
 */
function watchAtRest(
  element: HTMLElement,
  minSize: number,
  {growth, checkAtPress, ownsDescendantTouches = true}: TouchHitAreaOptions,
): () => void {
  let stopWatch = (): void => {};
  let isStopped = false;
  let isWaiting = false;
  let hasWritten = false;
  // 停止的 watch 会清掉它写的 insets。新 watch 跳过与起点（0）相等的测量，
  // 否则旧的 insets 会留下。没写过任何东西的 watch（如 mouse 下）不写。
  const stop = (): void => {
    stopWatch();
    if (hasWritten) {
      hasWritten = false;
      writeHitInsets(element, NO_HIT_INSETS);
    }
  };
  const watch = (): void => {
    stopWatch = watchHitArea(
      element,
      insets => {
        // 元素的父级（含元素自身）里的有限动画：行自己的运动与邻居的。
        const moving = settlingAnimations(element.parentElement ?? element);
        if (moving.length === 0) {
          hasWritten = true;
          writeHitInsets(element, insets);
          return;
        }
        if (isWaiting) {
          return;
        }
        isWaiting = true;
        whenSettled(moving, () => {
          isWaiting = false;
          if (!isStopped) {
            stop();
            watch();
          }
        });
      },
      // 默认层是宿主自己的 `::after`，因此落在宿主内容上的触摸是宿主的，哪怕
      // 内容画到盒子外。
      {
        minSize,
        ownsDescendantTouches,
        growth:
          growth == null
            ? undefined
            : (target, toLayout) => growth(target, toLayout, element),
        checkAtPress,
      },
    );
  };
  watch();
  return () => {
    isStopped = true;
    stop();
  };
}

/** 元素上的 watch，以及持有它的 attached ref 数量。 */
interface HeldWatch {
  readonly stop: () => void;
  holders: number;
}

const heldWatches = new WeakMap<HTMLElement, HeldWatch>();

/**
 * 持有元素的 watch，在第一次持有时启动。返回 release。合并调用方内联 ref 时，
 * 一个 ref 变化会在同一个 commit 里 detach 再 attach。因此最后一次 release 等
 * 一个微任务，期间若重新 attach 就保留 watch 与 insets。
 */
function holdWatch(
  element: HTMLElement,
  options: TouchHitAreaOptions,
): () => void {
  let held = heldWatches.get(element);
  if (held == null) {
    held = {
      stop: watchAtRest(element, MIN_TOUCH_TARGET, options),
      holders: 0,
    };
    heldWatches.set(element, held);
  }
  held.holders += 1;
  const entry = held;
  let isReleased = false;
  return () => {
    if (isReleased) {
      return;
    }
    isReleased = true;
    entry.holders -= 1;
    queueMicrotask(() => {
      if (entry.holders === 0 && heldWatches.get(element) === entry) {
        heldWatches.delete(element);
        entry.stop();
      }
    });
  };
}

/**
 * `useTouchHitArea` 返回的函数式 ref：Vue 模板 `:ref` 可直接绑定。参数放宽为
 * Vue 模板 ref 可能传入的值（Element / 组件实例 / 空），与 `useMergedRefs` 的
 * `MergedRefValue` 同形（React 的 `RefCallback<HTMLElement>` 只收元素）。
 */
export type TouchHitAreaRef = (
  element: HTMLElement | Element | ComponentPublicInstance | null,
) => void;

/** 把模板 ref 收到的值解析成 HTMLElement（组件实例取 `$el`）。 */
function resolveElement(node: unknown): HTMLElement | null {
  if (isHTMLElement(node)) {
    return node;
  }
  if (node != null && typeof node === 'object' && '$el' in node) {
    const inner = (node as {$el?: unknown}).$el;
    return isHTMLElement(inner) ? inner : null;
  }
  return null;
}

/**
 * 一个回调 ref，在 `enabled` 时保持它的元素命中 insets 存活：元素接受轻点，
 * 因此可交互且不是禁用/只读。合并进元素的 ref，并在同一元素上配命中层，或在
 * 后代上配命中层时关掉 `ownsDescendantTouches`。watch 与 attached 元素同寿，被
 * 替换的元素启动自己的。重渲染给同一元素新的合并 ref 时保留它的 watch。
 * `options` 决定元素如何扩张。保持稳定（模块常量）。元素的第一个 holder 设定
 * 它们。
 *
 * @example
 * ```
 * const hitAreaRef = useTouchHitArea(() => isInteractive.value && !isDisabled.value)
 * <li :ref="hitAreaRef" :class="{'astryx-list-item--hit-area': isInteractive}" />
 * ```
 */
export function useTouchHitArea(
  enabled: MaybeRefOrGetter<boolean>,
  options: TouchHitAreaOptions = NO_OPTIONS,
): TouchHitAreaRef {
  const element = shallowRef<HTMLElement | null>(null);
  let held: HTMLElement | null = null;
  let release: (() => void) | null = null;
  let isDisposed = false;

  const apply = (): void => {
    if (isDisposed) {
      return;
    }
    const next = toValue(enabled) ? element.value : null;
    if (next === held) {
      return;
    }
    if (held != null) {
      const stop = release;
      held = null;
      release = null;
      stop?.();
    }
    if (next != null) {
      held = next;
      release = holdWatch(next, options);
    }
  };

  watchEffect(apply);
  if (getCurrentScope() != null) {
    onScopeDispose(() => {
      isDisposed = true;
      const stop = release;
      release = null;
      held = null;
      element.value = null;
      stop?.();
    });
  }

  return (node): void => {
    element.value = resolveElement(node);
  };
}

/**
 * 元素 ref 版的 `useTouchHitArea`：元素由 `MaybeRefOrGetter` 提供（模板 ref、
 * 组件暴露的 `el`），`enabled` 为真时持有它的 watch。语义与
 * `useTouchHitArea`（官方 useTouchHitArea）一致：静止时才写 insets、holder
 * 计数、停止时清零。
 *
 * 供元素不是直接 `:ref` 的消费方使用（如 `RadioListItem` 经 `Item` 暴露的
 * `el`、`ListItem` 的根元素）。
 */
export function useHitAreaWatch(
  element: MaybeRefOrGetter<HTMLElement | null>,
  enabled: MaybeRefOrGetter<boolean>,
  options: TouchHitAreaOptions = NO_OPTIONS,
): void {
  let held: HTMLElement | null = null;
  let release: (() => void) | null = null;
  let isDisposed = false;

  const apply = (): void => {
    if (isDisposed) {
      return;
    }
    const next = toValue(enabled) ? toValue(element) : null;
    if (next === held) {
      return;
    }
    if (held != null) {
      const stop = release;
      held = null;
      release = null;
      stop?.();
    }
    if (next != null) {
      held = next;
      release = holdWatch(next, options);
    }
  };

  watchEffect(apply);
  if (getCurrentScope() != null) {
    onScopeDispose(() => {
      isDisposed = true;
      const stop = release;
      release = null;
      held = null;
      stop?.();
    });
  }
}

/**
 * 元素 ref 版的裸 `watchHitArea`：直接读共享测量并把 insets 写到元素上，没有
 * 「静止时才取」的等待。对应官方直接调用 `watchHitArea(surface, insets =>
 * writeHitInsets(surface, insets))` 的消费方（Switch）。
 */
export function useRawHitAreaWatch(
  element: MaybeRefOrGetter<HTMLElement | null>,
  enabled: MaybeRefOrGetter<boolean>,
  options: WatchHitAreaOptions = {},
): void {
  let held: HTMLElement | null = null;
  let release: (() => void) | null = null;
  let isDisposed = false;

  const apply = (): void => {
    if (isDisposed) {
      return;
    }
    const next = toValue(enabled) ? toValue(element) : null;
    if (next === held) {
      return;
    }
    if (held != null) {
      const stop = release;
      held = null;
      release = null;
      stop?.();
    }
    if (next != null) {
      held = next;
      release = watchHitArea(next, insets => writeHitInsets(next, insets), options);
    }
  };

  watchEffect(apply);
  if (getCurrentScope() != null) {
    onScopeDispose(() => {
      isDisposed = true;
      const stop = release;
      release = null;
      held = null;
      stop?.();
    });
  }
}
