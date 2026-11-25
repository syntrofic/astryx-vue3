// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/keyboard/useMobileKeyboard.ts（核心子集）

/**
 * @file useMobileKeyboard.ts
 * @input 目标元素（BottomSheet 的面板）、它的滚动区（`[data-scroll-axis]`）、
 *   键盘模块的键盘高度以及 guide 的时序
 * @output useMobileKeyboard：把目标内聚焦控件留在软键盘之上，并返回键盘在滚动区
 *   内容末尾预留的 inset 与 dismiss
 * @position 键盘模块的 surface hook（官方由 BottomSheet 传入面板）。Vue 版
 *   以 composable 形式提供，供 BottomSheetPanel 等消费方接线；不影响桌面/SSR。
 *
 * 语义差异（Vue 版，登记 docs/parity/composables.md）：
 * - 官方 `useAttachment` 的 ref 回调语义改为 Vue `watch(targetRef)`；SSR 期间
 *   target 为 null，不装任何监听。
 * - 官方用 `flushSync` 把 inset 在 reveal 之前同步落到布局；Vue 的更新是异步的，
 *   因此 reveal 的滚动测量放到 `nextTick` 之后（首帧差异，见 parity）。
 * - 官方在粗指针 + Chrome 上用 guide 的 transition 骑 Gboard 滑动（rideKeyboard），
 *   并在没有 guide 的 iOS / Firefox 上用 UIKit 键盘弹簧（KEYBOARD_SPRING）。
 *   Vue 版已接线这两条路径。
 */

import {
  nextTick,
  onBeforeUnmount,
  ref,
  toValue,
  watch,
  type MaybeRefOrGetter,
  type Ref,
} from 'vue';
import {
  KEYBOARD_EPSILON,
  findTextEntryControl,
  getKeyboardHeight,
  isKeyboardMeasurable,
  isTextEntryControl,
  refuseFocusReveal,
  subscribeKeyboardHeight,
  watchRevealPan,
} from './keyboardHeight';
import {layoutViewportHeight} from './layoutViewport';
import {isCoarsePointer, watchCoarsePointer} from './mediaQuery';
import {distanceIntoBand} from './revealBand';
import {
  FIELD_OFFSET,
  drawnOffsetOf,
  followKeyboard,
  followsKeyboard,
  keepFieldAboveKeyboard,
  registerKeyboardTarget,
  type KeyboardMove,
} from './keyboardTarget';
import {bringsUpKeyboard, getKeyboardLayoutGuide, hidesField, keyboardProfileOf} from './keyboardLayoutGuide';
import type {KeyboardTransition} from './keyboardModel';
import {animatorFor, type Animator} from '../motion/animator';
import {KEYBOARD_SPRING} from '../motion/uikit/springs';
import {rideKeyboard} from './rideKeyboard';
import {observeResize} from '../utils/sharedResizeObserver';
import {observeMutations} from './sharedMutationObserver';
import {containsAlongFlatTree, deepActiveElement} from './flatTree';
import {isDocument, isHTMLElement, isNode} from './nodeType';
import {subscribeInput} from '../utils/inputStream';
import {sharedWeakSet} from '../utils/sharedRealm';

const requiresInstantReveal = sharedWeakSet<Window>('keyboard/use-mobile-keyboard/reveals-at-report', 1);

/** 目标如何把聚焦控件留在软键盘之上。 */
export interface MobileKeyboardOptions {
  /**
   * 目标如何移动控件。`'ride'` 让目标随键盘移动；配合 `inset` 时用滚动区
   * reveal 控件。`'reveal'` 在目标（滚动区）内滚动控件。缺省表示目标本身是
   * 输入控件，由它自己在获得焦点时决定位置。
   *
   * `inset` 路径下 ride 已接线：reveal 滚动让内容随键盘 slide 骑上去；隐藏时
   * 内容在 slide 期间骑下去，结束后一次性提交 inset/滚动（官方同款）。
   */
  move?: KeyboardMove;
  /** 在目标的滚动区（`useScrollableArea` 标记 `data-scroll-axis` 的第一个元素）末尾预留键盘 inset。 */
  inset?: boolean;
  /** 聚焦控件与键盘之间保留的间距，CSS px。 */
  offset?: number;
  /** 目标是否跟随键盘。 */
  isEnabled?: MaybeRefOrGetter<boolean>;
  /** 目标是否处于完整高度（此时才 reveal 控件）。 */
  isExpanded?: MaybeRefOrGetter<boolean>;
  /** 目标是否打开。焦点移向空时停放在目标上。 */
  isOpen?: MaybeRefOrGetter<boolean>;
  /** 页面滚动是否在目标下方被锁住。 */
  isPageScrollLocked?: MaybeRefOrGetter<boolean>;
}

/** useMobileKeyboard 的返回值。 */
export interface MobileKeyboard {
  /** 键盘在滚动区内容末尾预留的 inset，CSS px。 */
  readonly inset: Readonly<Ref<number>>;
  /** 收起键盘，并在键盘落下的过程中保留 inset。聚焦控件 blur，或把焦点交给 `focusTarget`。 */
  readonly dismiss: (focusTarget?: HTMLElement) => void;
}

/**
 * 把 `targetRef` 元素内聚焦的控件留在软键盘之上（见文件头）。传入 BottomSheet
 * 的面板时，hook 在面板滚动区末尾预留键盘 inset。返回键盘在滚动区内容末尾占用
 * 的 CSS px（无键盘为 0）与 dismiss。
 */
export function useMobileKeyboard(
  targetRef: Readonly<Ref<HTMLElement | null>>,
  options: MobileKeyboardOptions = {},
): MobileKeyboard {
  const keyboardInset = ref(0);
  // 目标关闭时键盘应落下：聚焦控件 blur。
  const isEnabledValue = (): boolean => toValue(options.isEnabled ?? true);
  const isOpenValue = (): boolean => toValue(options.isOpen ?? true);
  const isExpandedValue = (): boolean => toValue(options.isExpanded ?? true);
  const isTouch = ref(false);
  let retainLayout: (() => void) | null = null;
  let scheduleCurrentReveal: (() => void) | null = null;

  watch(targetRef, (target, _previous, onCleanup) => {
    const view = target?.ownerDocument.defaultView;
    isTouch.value = isCoarsePointer(view);
    onCleanup(watchCoarsePointer(view, coarse => { isTouch.value = coarse; }));
  }, {flush: 'post', immediate: true});

  const dismiss = (focusTarget?: HTMLElement): void => {
    const target = targetRef.value;
    const activeElement = deepActiveElement(target?.ownerDocument);
    if (
      !isEnabledValue() ||
      target == null ||
      !isHTMLElement(activeElement) ||
      activeElement === target ||
      !containsAlongFlatTree(target, activeElement)
    ) {
      return;
    }
    retainLayout?.();
    if (focusTarget == null) {
      activeElement.blur();
    } else {
      focusTarget.focus({preventScroll: true});
    }
  };

  let detach: (() => void) | null = null;

  /** 把目标内聚焦控件 reveal 到键盘之上；无键盘 / 非展开 / 无控件时清空 inset。 */
  function attach(): void {
    detach?.();
    detach = null;
    const target = targetRef.value;
    if (target == null || !isEnabledValue()) return;
    const win = target.ownerDocument.defaultView;
    if (win == null) return;
    if (options.inset !== true) {
      if (followsKeyboard(win)) {
        const {move, offset} = options;
        detach = move === undefined
          ? keepFieldAboveKeyboard(target, {offset})
          : followKeyboard(target, {move, offset: offset ?? FIELD_OFFSET});
      }
      return;
    }
    const body = target.querySelector<HTMLElement>('[data-scroll-axis]');
    if (body == null) {
      return;
    }

    const unregisterTarget = registerKeyboardTarget(target);
    let stopped = false;
    // 键盘弹起时，滚动区在键盘到来之前的滚动位置；键盘落下后回到这里。
    let bodyScrollTopAtKeyboard: number | null = null;
    let hasKeyboardLayout = false;
    let retainKeyboardLayout = false;
    let obstructionAtKeyboard: number | null = null;
    let bodyBottomAtKeyboard: number | null = null;
    let smoothTarget: number | null = null;
    let pendingReveal = 0;
    let laidOutInset = 0;
    let insetRange = 0;
    let insetRevision = 0;
    let hideGeneration = 0;
    retainLayout = () => { retainKeyboardLayout = hasKeyboardLayout; };
    const focusedControl = (): HTMLElement | null => {
      const active = deepActiveElement(win.document);
      return isTextEntryControl(active) && containsAlongFlatTree(body, active) ? active : null;
    };
    let documentPosition: {x: number; y: number} | null = null;
    // 键盘 slide 期间保持 inset（内容随 slide 骑下去，slide 结束后一次性提交）。
    let isHoldingHide = false;
    let unguidedHide = false;
    let holdTimer: ReturnType<typeof setTimeout> | null = null;
    // guide 只在粗指针 + Chrome（VirtualKeyboard API）上发布键盘自己的 slide。
    const touch = isTouch.value;
    const guide =
      touch && keyboardProfileOf(win) === 'chromium'
        ? getKeyboardLayoutGuide(win)
        : null;

    const isReducedMotion = (): boolean =>
      typeof win.matchMedia === 'function' &&
      win.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const contentAnimator = (): Animator | null => {
      const content = body.firstElementChild;
      return content instanceof win.HTMLElement ? animatorFor(content) : null;
    };

    const releaseHold = (): void => {
      hideGeneration += 1;
      isHoldingHide = false;
      unguidedHide = false;
      if (holdTimer != null) {
        clearTimeout(holdTimer);
        holdTimer = null;
      }
    };

    /** 正被键盘 slide 推动、且尚未结束的 show transition（没有则 null）。 */
    const showOnSlide = (atReport: boolean): KeyboardTransition | null => {
      const transition = guide?.transition;
      if (
        transition == null ||
        transition.kind !== 'show' ||
        !transition.animated ||
        transition.curve == null
      ) {
        return null;
      }
      const now = win.performance.now();
      return atReport || now < transition.start + transition.curve.durationMs
        ? transition
        : null;
    };

    /**
     * 滚动区立即落位、内容保留旧绘制位置再骑到新位置：有 guide 时用键盘自己的
     * slide（Gboard），没有时用 iOS 的 UIKit 键盘弹簧。返回 false 表示走
     * 普通滚动路径（细指针 / Reduce Motion / 无动画器）。
     */
    const rideScroll = (distance: number): boolean => {
      const animator = contentAnimator();
      if (animator == null || isReducedMotion()) {
        return false;
      }
      const slide = showOnSlide(false);
      if (slide == null && !touch) {
        return false;
      }
      const before = body.scrollTop;
      body.scrollTop = before + distance;
      const moved = body.scrollTop - before;
      if (moved === 0) {
        return true;
      }
      const from =
        (slide != null ? animator.get('y', slide.start) : animator.get('y')) +
        moved;
      animator.set({y: from});
      if (slide != null) {
        rideKeyboard(animator, {y: 0}, slide);
      } else {
        void animator.animate({y: 0}, {spring: KEYBOARD_SPRING});
      }
      return true;
    };

    const writeInset = (next: number): void => {
      if (keyboardInset.value === next) return;
      const before = body.scrollHeight;
      const revision = ++insetRevision;
      keyboardInset.value = next;
      void nextTick(() => {
        if (stopped || insetRevision !== revision) return;
        if (next === 0) insetRange = 0;
        else if (laidOutInset !== next) insetRange = Math.max(0, insetRange + body.scrollHeight - before);
        laidOutInset = next;
      });
    };

    const clearKeyboardLayout = (): void => {
      writeInset(0);
      if (bodyScrollTopAtKeyboard != null) {
        body.scrollTop = bodyScrollTopAtKeyboard;
        bodyScrollTopAtKeyboard = null;
      }
      hasKeyboardLayout = false;
      retainKeyboardLayout = false;
      obstructionAtKeyboard = null;
      bodyBottomAtKeyboard = null;
      documentPosition = null;
      smoothTarget = null;
    };

    const obstructionTop = (): number => layoutViewportHeight(win) - getKeyboardHeight(win);

    const rideOffset = (): number => {
      const content = body.firstElementChild;
      return content == null ? 0 : drawnOffsetOf(content);
    };
    const restingScrollTop = (): number => {
      const scrollTop = body.scrollTop;
      const maxAtRest = Math.max(0, body.scrollHeight - insetRange - body.clientHeight);
      const resting = Math.min(maxAtRest, bodyScrollTopAtKeyboard ?? scrollTop);
      const control = focusedControl();
      if (!isExpandedValue() || control == null) return resting;
      const bodyRect = body.getBoundingClientRect();
      const rect = control.getBoundingClientRect();
      const shift = scrollTop - resting - rideOffset();
      return Math.min(maxAtRest, Math.max(0, resting + distanceIntoBand(
        rect.top + shift, rect.bottom + shift, bodyRect.top, bodyRect.bottom,
      )));
    };
    const mayKeepKeyboard = (): boolean => {
      const active = deepActiveElement(win.document);
      return active != null && (bringsUpKeyboard(active) || hidesField(active));
    };
    const holdUnguidedHide = (): boolean => {
      if (guide != null || !touch || !isKeyboardMeasurable(win) || isReducedMotion()) return false;
      const animator = contentAnimator();
      const drop = body.scrollTop - restingScrollTop();
      if (animator == null || Math.abs(drop) <= 0.5) return false;
      isHoldingHide = true;
      unguidedHide = true;
      const generation = ++hideGeneration;
      const handle = animator.animate({y: drop}, {spring: KEYBOARD_SPRING});
      void handle.finished.then(() => {
        if (stopped || generation !== hideGeneration) return;
        if (getKeyboardHeight(win) <= KEYBOARD_EPSILON) revealFocusedControl();
      });
      return true;
    };
    const finishUnguidedHide = (): void => {
      const animator = contentAnimator();
      const y = animator?.get('y') ?? 0;
      const velocity = animator?.getVelocity('y') ?? 0;
      const before = body.scrollTop;
      const resting = restingScrollTop();
      releaseHold();
      clearKeyboardLayout();
      body.scrollTop = resting;
      const remaining = y - (before - body.scrollTop);
      if (animator == null) return;
      animator.set({y: Math.abs(remaining) < 0.5 ? 0 : remaining});
      if (Math.abs(remaining) >= 0.5) {
        void animator.animate({y: 0}, {spring: KEYBOARD_SPRING, velocity: {y: velocity}});
      }
    };
    const smoothDistanceLeft = (): number => {
      if (smoothTarget == null) return 0;
      const max = Math.max(0, body.scrollHeight - body.clientHeight);
      const remaining = Math.min(max, Math.max(0, smoothTarget)) - body.scrollTop;
      if (Math.abs(remaining) > KEYBOARD_EPSILON) return remaining;
      smoothTarget = null;
      return 0;
    };

    // 把 `control` 滚动进滚动区被键盘留下的可见带，每次读实时几何。
    const scrollControlIntoSafeArea = (
      control: HTMLElement,
      clearance: number,
      smoothly: boolean,
    ): void => {
      const measuredBodyRect = body.getBoundingClientRect();
      const measuredControlRect = control.getBoundingClientRect();
      const top = obstructionTop();
      const overlap = measuredBodyRect.bottom - top;
      const safeTop = measuredBodyRect.top;
      const safeBottom = Math.min(
        measuredBodyRect.bottom,
        top - (overlap > KEYBOARD_EPSILON ? clearance : 0),
      );
      const pending = smoothDistanceLeft() + rideOffset();
      const distance = distanceIntoBand(
        measuredControlRect.top - pending,
        measuredControlRect.bottom - pending,
        safeTop,
        safeBottom,
      );
      if (distance === 0) {
        return;
      }
      // 键盘 slide 期间：滚动区立即落位，内容骑键盘自己的曲线（Gboard / UIKit spring）。
      const distanceFromCurrent = distance + smoothDistanceLeft();
      if (overlap > KEYBOARD_EPSILON && rideScroll(distanceFromCurrent)) {
        smoothTarget = null;
        return;
      }
      if (typeof body.scrollBy !== 'function') {
        body.scrollTop += distanceFromCurrent;
        return;
      }
      const reduceMotion =
        typeof win.matchMedia === 'function' &&
        win.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const smooth = smoothly && !reduceMotion;
      smoothTarget = smooth ? body.scrollTop + distanceFromCurrent : null;
      body.scrollBy({
        top: distanceFromCurrent,
        // 不用 'auto'：消费者的 `scroll-behavior: smooth` 会把需要同帧落地的滚动做成动画。
        behavior: smooth ? 'smooth' : 'instant',
      });
    };

    /**
     * 键盘上报 / 焦点进入时 reveal 聚焦控件。`atReport` 表示当前在键盘上报的
     * 同一事件里（官方在该帧揭示一次，不排到下一帧）。
     */
    const revealFocusedControl = (atReport = false): void => {
      if (isHoldingHide) {
        if (!unguidedHide) return;
        if (getKeyboardHeight(win) <= KEYBOARD_EPSILON) {
          finishUnguidedHide();
          return;
        }
        const active = deepActiveElement(win.document);
        if (active == null || !containsAlongFlatTree(body, active) || !mayKeepKeyboard()) return;
        releaseHold();
        void contentAnimator()?.animate({y: 0}, {spring: KEYBOARD_SPRING});
      }
      const revision = ++pendingReveal;
      const top = obstructionTop();
      const control = focusedControl();
      const expanded = isExpandedValue();
      if (getKeyboardHeight(win) <= KEYBOARD_EPSILON) {
        clearKeyboardLayout();
        if (expanded && control) {
          void nextTick(() => {
            if (!stopped && pendingReveal === revision && focusedControl() === control) {
              scrollControlIntoSafeArea(control, 0, false);
            }
          });
        }
        return;
      }
      if (!expanded || control == null) {
        if (retainKeyboardLayout && bodyBottomAtKeyboard != null) {
          const overlap = bodyBottomAtKeyboard - top;
          if (overlap > KEYBOARD_EPSILON) {
            writeInset(overlap + (options.offset ?? FIELD_OFFSET));
            if (expanded && !mayKeepKeyboard()) holdUnguidedHide();
            return;
          }
        }
        clearKeyboardLayout();
        return;
      }
      retainKeyboardLayout = false;
      const bodyBottom = body.getBoundingClientRect().bottom;
      const overlap = bodyBottom - top;
      if (overlap <= KEYBOARD_EPSILON) {
        clearKeyboardLayout();
        void nextTick(() => {
          if (!stopped && pendingReveal === revision && focusedControl() === control) {
            scrollControlIntoSafeArea(control, 0, false);
          }
        });
        return;
      }
      if (!hasKeyboardLayout) {
        bodyScrollTopAtKeyboard = body.scrollTop;
        obstructionAtKeyboard = top;
        if (toValue(options.isPageScrollLocked ?? false)) {
          documentPosition = {x: win.scrollX, y: win.scrollY};
        }
      } else if (obstructionAtKeyboard != null && top > obstructionAtKeyboard + 0.5 && bodyScrollTopAtKeyboard != null) {
        // Unwind the original reveal when a dragged keyboard recedes to its accessory bar.
        smoothTarget = null;
        body.scrollTop = bodyScrollTopAtKeyboard;
        obstructionAtKeyboard = top;
      }
      hasKeyboardLayout = true;
      bodyBottomAtKeyboard = bodyBottom;
      const clearance = options.offset ?? FIELD_OFFSET;
      writeInset(overlap + clearance);
      void nextTick(() => {
        if (!stopped && pendingReveal === revision && hasKeyboardLayout && focusedControl() === control) {
          scrollControlIntoSafeArea(control, clearance, !atReport && !requiresInstantReveal.has(win));
        }
      });
    };

    const revealPan = touch ? watchRevealPan(win, {
      owns: field => hasKeyboardLayout && containsAlongFlatTree(body, field),
      onTouch: () => { smoothTarget = null; },
    }) : null;
    let lastHeight = getKeyboardHeight(win);

    const onViewport = (event: {type: string; height: number}): void => {
      if (event.type !== 'viewport') {
        return;
      }
      if (event.height !== lastHeight) {
        lastHeight = event.height;
        revealPan?.report();
        if (layoutFrame != null) {
          win.cancelAnimationFrame(layoutFrame);
          layoutFrame = null;
        }
      } else if (revealPan?.isRevealPan(event.height)) {
        requiresInstantReveal.add(win);
        if (layoutFrame != null) {
          win.cancelAnimationFrame(layoutFrame);
          layoutFrame = null;
        }
        const remaining = smoothDistanceLeft();
        if (remaining === 0) revealFocusedControl(true);
        void nextTick(() => {
          const control = focusedControl();
          const dialog = target.closest('dialog');
          if (stopped || dialog == null || control == null) return;
          if (control.getBoundingClientRect().bottom - rideOffset() - smoothDistanceLeft() <= obstructionTop()) {
            revealPan.putBack(dialog);
          }
        });
        return;
      }
      if (
        event.height <= KEYBOARD_EPSILON &&
        hasKeyboardLayout &&
        !isHoldingHide &&
        holdUnguidedHide()
      ) {
        // A browser may report only after the keyboard closed. Give that late
        // hide its spring before clearing the inset and restoring scroll.
        return;
      }
      revealFocusedControl(true);
    };
    let layoutFrame: number | null = null;
    function scheduleReveal(): void {
      if (stopped || layoutFrame != null) return;
      layoutFrame = win!.requestAnimationFrame(() => {
        layoutFrame = null;
        revealFocusedControl();
      });
    }

    scheduleCurrentReveal = scheduleReveal;
    const resizeTargets = new Map<Element, () => void>();
    function refreshObservedLayout(): void {
      const active = win!.document.activeElement;
      const targets = new Set<Element>([body!, target!, ...Array.from(body!.children)]);
      if (active && body!.contains(active)) {
        for (let node: Element | null = active; node && node !== body; node = node.parentElement) {
          targets.add(node);
        }
      }
      for (const [node, stop] of resizeTargets) {
        if (!targets.has(node)) {
          stop();
          resizeTargets.delete(node);
        }
      }
      for (const node of targets) {
        if (!resizeTargets.has(node)) resizeTargets.set(node, observeResize(node, scheduleReveal));
      }
    }

    function handleDocumentScroll(event: Event): void {
      if (isNode(event.target) && !isDocument(event.target)) return;
      if (documentPosition && (win!.scrollX !== documentPosition.x || win!.scrollY !== documentPosition.y)) {
        win!.scrollTo({left: documentPosition.x, top: documentPosition.y, behavior: 'instant'});
        scheduleReveal();
      }
    }

    function handleTransitionEnd(event: TransitionEvent): void {
      if (event.target === target && event.propertyName === 'transform') scheduleReveal();
    }

    const onFocusIn = (): void => {
      refreshObservedLayout();
      scheduleReveal();
    };
    const onFocusOut = (): void => {
      retainKeyboardLayout = hasKeyboardLayout;
      scheduleReveal();
    };
    const stopClaiming = touch && isKeyboardMeasurable(win)
      ? refuseFocusReveal(win.document, {
          isActive: isExpandedValue,
          claim: destination => findTextEntryControl(destination, body),
          park: origin => {
            if (isOpenValue() && findTextEntryControl(origin, body)) {
              target.focus({preventScroll: true});
            }
          },
        })
      : null;

    // guide 先订阅（键盘模块之后才上报）：slide 的 transition 先于 reveal 到达，
    // 隐藏时先置 isHoldingHide，reveal 便不会提前清 inset。
    let unsubscribeGuide: (() => void) | null = null;
    if (guide != null) {
      unsubscribeGuide = guide.subscribe(transition => {
        if (transition.curve == null) {
          return;
        }
        if (transition.kind === 'hide') {
          if (!hasKeyboardLayout || isReducedMotion()) {
            return;
          }
          isHoldingHide = true;
          // 键盘落下时内容骑回静止滚动位置；slide 结束后一次性提交 inset/滚动。
          const drop = body.scrollTop - restingScrollTop();
          const animator = contentAnimator();
          if (animator != null && Math.abs(drop) > 0.5) {
            rideKeyboard(animator, {y: drop}, transition);
          } else {
            animator?.set({y: 0});
          }
          const end = transition.start + transition.curve.durationMs;
          if (holdTimer != null) {
            clearTimeout(holdTimer);
          }
          holdTimer = setTimeout(
            () => {
              holdTimer = null;
              if (stopped) return;
              releaseHold();
              contentAnimator()?.set({y: 0});
              revealFocusedControl();
            },
            Math.min(60_000, Math.max(0, end - win.performance.now() + 16)),
          );
          return;
        }
        // 键盘在落下前又回来（焦点返回）：inset 从未离开，内容骑回原处。
        if (isHoldingHide) {
          releaseHold();
          const animator = contentAnimator();
          if (animator != null) {
            rideKeyboard(animator, {y: 0}, transition);
          }
        }
      });
    }

    const unsubscribe = subscribeKeyboardHeight(win, onViewport);
    body.addEventListener('focusin', onFocusIn);
    body.addEventListener('focusout', onFocusOut);
    target.addEventListener('transitionend', handleTransitionEnd);
    const stopPageScroll = subscribeInput(win, 'scroll', handleDocumentScroll);
    const stopMutations = observeMutations(
      body,
      {attributes: true, characterData: true, childList: true, subtree: true},
      records => {
        if (records.every(record => record.type === 'attributes' && record.target === body)) return;
        refreshObservedLayout();
        scheduleReveal();
      },
    );
    refreshObservedLayout();
    // 挂载时键盘已经在上（例如面板在键盘开启后打开）：立即取一次位置。
    scheduleReveal();

    detach = () => {
      stopped = true;
      releaseHold();
      unsubscribeGuide?.();
      unsubscribeGuide = null;
      unsubscribe();
      body.removeEventListener('focusin', onFocusIn);
      body.removeEventListener('focusout', onFocusOut);
      target.removeEventListener('transitionend', handleTransitionEnd);
      stopPageScroll();
      stopClaiming?.();
      retainLayout = null;
      scheduleCurrentReveal = null;
      stopMutations();
      for (const stop of resizeTargets.values()) stop();
      resizeTargets.clear();
      if (layoutFrame != null) win.cancelAnimationFrame(layoutFrame);
      revealPan?.stop();
      unregisterTarget();
      contentAnimator()?.set({y: 0});
      clearKeyboardLayout();
    };
  }

  watch(
    () => [
      targetRef.value,
      isEnabledValue(),
      isTouch.value,
      toValue(options.isPageScrollLocked ?? false),
      options.inset === true,
      options.move,
      options.offset,
    ] as const,
    attach,
    {flush: 'post', immediate: true},
  );
  watch(isExpandedValue, () => scheduleCurrentReveal?.(), {flush: 'post'});
  // 目标关闭时让键盘落下。
  watch(
    () => [isEnabledValue(), isOpenValue()] as const,
    ([enabled, open]) => {
      if (enabled && !open) {
        dismiss();
      }
    },
  );
  onBeforeUnmount(() => {
    detach?.();
    detach = null;
    keyboardInset.value = 0;
  });

  return {inset: keyboardInset, dismiss};
}
