// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file mobileNavMotion.ts（MobileNav）
 * @input 原生 `<dialog>`、抽屉容器、当前侧（start/end）与打开状态的 getter
 * @output 原生过渡的关闭时机，以及不支持 CSS 过渡时的共享 animator
 * @position MobileNav 私有逻辑。浏览器使用 CSS 过渡，减弱动效时立即安排关闭。
 *
 * 实现要点：抽屉关闭态由 CSS 的 `transform: translateX(±100%)` 定位；动画期间
 * 用 animator 的独立 `translate` 通道（x）叠加位移：
 * - 入场：打开态 CSS `transform: 0`，`translate` 从 `±width` 归零（滑入）；
 * - 退场：先内联 `transform: none` 抵消关闭态类切换（避免瞬移），`translate`
 *   从当前值滑到 `±width`，落定后恢复内联样式。
 * `::backdrop` 不能直接被 animator 驱动，因此把透明度写到 dialog 上的私有
 * 自定义属性 `--astryx-mobile-nav-backdrop-opacity`（animator 的 `cssProperties`
 * 形态），由 CSS 的 `::backdrop { opacity: var(...) }` 消费（pseudo-element 从
 * 宿主继承自定义属性）。
 */

import {onBeforeUnmount} from 'vue';
import {
  animatorFor,
  createMotionEngine,
  type Animator,
  type MotionCurve,
  type MotionHandle,
} from '../../motion/animator';
import {readThemeTiming} from '../../motion/themeTiming';

// Match MobileNav.tsx and AppShellMobileContext.tsx. The modal must close
// before its discrete display transition ends, with headroom for a slow frame.
const MAX_CLOSE_DELAY_MS = 250;
const CLOSE_WITHIN_HOLD = 0.6;

export function mobileNavCloseDelay(duration: string, reducesMotion: boolean): number {
  if (reducesMotion) return 0;
  let shortest = Infinity;
  for (const part of duration.split(',')) {
    const value = part.trim();
    const amount = Number.parseFloat(value);
    if (!Number.isFinite(amount) || !value.endsWith('s')) continue;
    shortest = Math.min(shortest, value.endsWith('ms') ? amount : amount * 1000);
  }
  return Math.max(0, Math.min(MAX_CLOSE_DELAY_MS, shortest * CLOSE_WITHIN_HOLD));
}

/** 官方抽屉/遮罩 transition 用的两个主题令牌。 */
const DRAWER_TIMING = {
  duration: '--duration-medium',
  easing: '--ease-standard',
} as const;

/** dialog 上承载 `::backdrop` 透明度的私有属性（与 MobileNav.vue 的 CSS 对应）。 */
export const BACKDROP_OPACITY_PROPERTY =
  '--astryx-mobile-nav-backdrop-opacity';

/** 0→1 的官方主题曲线，映射到 `from`→`to` 的数值通道。 */
function moveCurve(
  element: HTMLElement,
  from: number,
  to: number,
): MotionCurve | null {
  const timing = readThemeTiming(element, DRAWER_TIMING);
  if (timing == null) {
    return null;
  }
  const span = to - from;
  return {
    duration: timing.duration,
    at: (t: number) => from + span * timing.at(t),
    velocity: (t: number) => span * timing.velocity(t),
  };
}

export interface UseMobileNavMotionOptions {
  /** 抽屉的 `<dialog>`（`::backdrop` 的宿主）。 */
  readonly dialog: () => HTMLDialogElement | null;
  /** 抽屉容器（承载 CSS transform 的 `.astryx-mobile-nav-drawer`）。 */
  readonly drawer: () => HTMLElement | null;
  /** 解析后的侧（`side='auto'` 打开瞬间解析）。 */
  readonly isStart: () => boolean;
}

/** 抽屉开合动画的外部接口；由 `MobileNav.vue` 在 `syncDialogOpen` 中调用。 */
export interface MobileNavMotion {
  /** 抽屉已在顶层（`showModal()` 之后）：播入场。 */
  enter(): MotionHandle | null;
  /** 抽屉正在关闭：把 CSS 关闭态 transform 换成 translate 退场。 */
  exit(): Promise<void> | null;
  /** 卸载：停动画并还原内联样式。 */
  dispose(): void;
}

/**
 * MobileNav 的共享 motion 接线。只能在组件 setup 中调用（注册 `onBeforeUnmount`）。
 */
export function useMobileNavMotion({
  dialog,
  drawer,
  isStart,
}: UseMobileNavMotionOptions): MobileNavMotion {
  let drawerElement: HTMLElement | null = null;
  let drawerAnimator: Animator | null = null;
  let backdropElement: HTMLDialogElement | null = null;
  let backdropAnimator: Animator | null = null;
  /** 抽屉是否处于「已呈现」状态（入场已开始、退场未开始）。 */
  let isShown = false;
  /** 退场动画是否在跑（连着再打开时从当前呈现值续播）。 */
  let isExiting = false;
  /** 每次 enter/exit 递增，用于丢弃被新一次开合取代的落定回调。 */
  let run = 0;

  function resolveDrawer(): {el: HTMLElement; animator: Animator} | null {
    const el = drawer();
    if (el == null) {
      return null;
    }
    if (el !== drawerElement) {
      drawerElement = el;
      drawerAnimator = animatorFor(el);
      isShown = false;
      isExiting = false;
    }
    return {el, animator: drawerAnimator as Animator};
  }

  function resolveBackdrop(): {el: HTMLDialogElement; animator: Animator} | null {
    const el = dialog();
    if (el == null) {
      return null;
    }
    if (el !== backdropElement) {
      backdropAnimator?.dispose();
      backdropElement = el;
      // animator 只写 CSS 自定义属性，`::backdrop` 的规则消费它。
      backdropAnimator = createMotionEngine(el, {
        cssProperties: {opacity: BACKDROP_OPACITY_PROPERTY},
      });
    }
    return {el, animator: backdropAnimator as Animator};
  }

  /** 关闭态的位移（px）：与 CSS 关闭态 transform 同向。 */
  function closedOffset(el: HTMLElement): number {
    const view = el.ownerDocument.defaultView;
    const isRtl = view?.getComputedStyle(el).direction === 'rtl';
    // LTR：start −100% / end +100%；RTL 镜像（与 MobileNav.vue 的 CSS 一致）。
    const sign = isStart() === isRtl ? 1 : -1;
    return sign * el.getBoundingClientRect().width;
  }

  /** 从当前呈现值播到 `to`；无主题曲线时立即落位。 */
  function playTo(
    animator: Animator,
    element: HTMLElement,
    property: 'x' | 'opacity',
    to: number,
  ): MotionHandle | null {
    const from = animator.get(property);
    if (Math.abs(to - from) < 0.01) {
      animator.set({[property]: to});
      return null;
    }
    const curve = moveCurve(element, from, to);
    if (curve == null) {
      animator.set({[property]: to});
      return null;
    }
    return animator.play({[property]: curve});
  }

  function finishExit(exitRun: number): void {
    if (exitRun !== run) {
      return;
    }
    isExiting = false;
    const drawerNow = drawerElement;
    if (drawerNow != null) {
      // 关闭态由 CSS transform 给出；先撤内联覆盖、再清 translate，两步都在
      // 同一帧内完成（此时抽屉已在视口外或被 display 收起）。
      drawerNow.style.removeProperty('transform');
      drawerAnimator?.set({x: 0});
    }
    backdropElement?.style.removeProperty(BACKDROP_OPACITY_PROPERTY);
  }

  function enter(): MotionHandle | null {
    const current = resolveDrawer();
    if (current == null) {
      return null;
    }
    const wasExiting = isExiting;
    run += 1;
    isExiting = false;
    // 打开态 CSS transform 为 0；清掉退场时留下的内联覆盖。
    current.el.style.removeProperty('transform');
    if (!wasExiting) {
      // 全新打开：先落到关闭态位置，再交给 animator 滑入。
      current.animator.stop(['x']);
      current.animator.set({x: closedOffset(current.el)});
    }
    const entrance = playTo(current.animator, current.el, 'x', 0);
    const backdrop = resolveBackdrop();
    if (backdrop != null) {
      if (!wasExiting) {
        backdrop.animator.stop(['opacity']);
        backdrop.animator.set({opacity: 0});
      }
      playTo(backdrop.animator, backdrop.el, 'opacity', 1);
    }
    isShown = true;
    return entrance;
  }

  function exit(): Promise<void> | null {
    const current = resolveDrawer();
    if (current == null || (!isShown && !isExiting)) {
      return null;
    }
    const exitRun = ++run;
    isShown = false;
    isExiting = true;
    // 退场期间关闭态的 CSS transform（±100%）会与 translate 叠加，先内联抵消；
    // 落定后再撤掉（抽屉已不可见）。
    current.el.style.transform = 'none';
    const handle = playTo(
      current.animator,
      current.el,
      'x',
      closedOffset(current.el),
    );
    const backdrop = resolveBackdrop();
    const backdropHandle =
      backdrop == null
        ? null
        : playTo(backdrop.animator, backdrop.el, 'opacity', 0);
    const animations = [handle, backdropHandle].filter(item => item != null);
    if (animations.length === 0) {
      finishExit(exitRun);
      return null;
    }
    return Promise.allSettled(animations.map(animation => animation.finished)).then(() => {
      finishExit(exitRun);
    });
  }

  function dispose(): void {
    run += 1;
    if (drawerElement != null) {
      drawerAnimator?.stop(['x']);
      drawerElement.style.removeProperty('transform');
      drawerAnimator?.set({x: 0});
      drawerElement = null;
      drawerAnimator = null;
    }
    if (backdropElement != null) {
      backdropAnimator?.dispose();
      backdropElement.style.removeProperty(BACKDROP_OPACITY_PROPERTY);
      backdropElement = null;
      backdropAnimator = null;
    }
    isShown = false;
    isExiting = false;
  }

  onBeforeUnmount(dispose);

  return {enter, exit, dispose};
}
