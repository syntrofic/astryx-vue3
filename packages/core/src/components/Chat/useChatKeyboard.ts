// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Chat/useChatKeyboard.ts（499 行，lift + ride 子集）

/**
 * @file useChatKeyboard.ts
 * @input ChatLayout 的根元素 / 滚动容器 / dock 元素 ref、是否 self-scrolling、
 *   键盘模块与键盘布局 guide
 * @output useChatKeyboard：ChatLayout 的 dock 与消息区需要抬起的 lift（CSS px），
 *   以及 dock / 消息区随键盘 slide 的 ride 动画
 * @position ChatLayout 的键盘行为（官方 Chat/ChatLayout.tsx）。
 *
 * 官方 lift 公式（README「Riding the keyboard」）：
 * `lift = height > 0 ? max(0, restingBottom − (innerHeight − height)) : 0`。
 * - self-scrolling（dock sticky 在 root 底部）：restingBottom 是 root 的底边；
 * - 外部滚动容器（dock fixed）：restingBottom 是布局视口底边，lift 即键盘高度。
 *
 * ride（本次接线）：
 * - 粗指针 + Chrome（VirtualKeyboard API）时订阅 `getKeyboardLayoutGuide`，每次
 *   transition 让 dock（以及「跟随最新消息」时的消息区）骑 Gboard 自己的 slide
 *   曲线（`rideKeyboard`）；ride 期间布局保持旧 lift，结束时一次性提交 lift，
 *   并把 translate 交给布局（`set({y: target + moved})`，屏幕上不跳）。
 * - 没有 guide 的浏览器（iOS Safari / Firefox for Android）继续「布局跟随高度」。
 *
 */

import {
  onBeforeUnmount,
  ref,
  toValue,
  watch,
  type MaybeRefOrGetter,
  type Ref,
} from 'vue';
import {
  findTextEntryControl,
  getKeyboardHeight,
  isTextEntryControl,
  refuseFocusReveal,
  subscribeKeyboardHeight,
} from '../../composables/keyboardHeight';
import {layoutViewportHeight} from '../../composables/layoutViewport';
import {getKeyboardLayoutGuide, keyboardProfileOf} from '../../composables/keyboardLayoutGuide';
import {isCoarsePointer, watchCoarsePointer} from '../../composables/mediaQuery';
import {claimTapFocus, deliverTap, followsKeyboard, registerKeyboardTarget, watchPans} from '../../composables/keyboardTarget';
import {subscribeInput} from '../../utils/inputStream';
import type {KeyboardTransition} from '../../composables/keyboardModel';
import {rideKeyboard} from '../../composables/rideKeyboard';
import {animatorFor} from '../../motion/animator';
import type {UseChatStreamScrollReturn} from './useChatStreamScroll';

// Controls inside the composer's text (a token's button or link, an island
// that is not editable) keep their own taps, as ChatComposer's click-to-focus
// leaves them.
const OWN_TAPS =
  '[contenteditable="false"], button, a, [role="button"], [data-astryx-token]';

/**
 * The composer's text a touch landed in, when that tap would bring up the
 * keyboard and the text has no focus yet. It is contenteditable text, or a
 * text control passed as the composer's input. The browser would reveal
 * either by scrolling the page. Exported for its tests.
 */
export function editableToClaim(target: unknown): HTMLElement | null {
  let node = target as Node | null;
  if (node != null && node.nodeType !== 1) {
    node = node.parentNode;
  }
  const element = node as Element | null;
  if (element == null || typeof element.closest !== 'function') {
    return null;
  }
  const editable = isTextEntryControl(element)
    ? element
    : element.closest<HTMLElement>(
        '[contenteditable]:not([contenteditable="false"])',
      );
  if (editable == null || !isTextEntryControl(editable)) {
    return null;
  }
  const own = element.closest(OWN_TAPS);
  if (own != null && editable.contains(own)) {
    return null;
  }
  const active = editable.ownerDocument.activeElement;
  return active === editable || editable.contains(active) ? null : editable;
}

export interface UseChatKeyboardOptions {
  /** ChatLayout 的根元素。 */
  rootRef: Readonly<Ref<HTMLElement | null>>;
  /** 滚动 transcript 的元素（root 本身，或外层滚动容器）。 */
  scrollRef: Readonly<Ref<HTMLElement | null>>;
  /**
   * root 是否自己滚动（底部 sticky dock），而不是外层滚动容器（布局视口底部的
   * fixed dock）。
   */
  isSelfScrolling: MaybeRefOrGetter<boolean>;
  /** dock 容器元素（ride 的 translate 目标）。 */
  dockRef?: Readonly<Ref<HTMLElement | null>>;
  /** 消息区元素（键盘抬起时跟随最新消息一起 ride）。 */
  messagesRef?: Readonly<Ref<HTMLElement | null>>;
  composerRef?: Readonly<Ref<HTMLElement | null>>;
  isLocked: Readonly<Ref<boolean>>;
  scrollToBottom: UseChatStreamScrollReturn['scrollToBottom'];
}

export interface UseChatKeyboardResult {
  /**
   * 键盘盖住 dock 的部分，CSS px：dock 距其静止底边的偏移 + 消息区末尾
   * padding 留出的空间。
   */
  lift: Readonly<Ref<number>>;
}

/**
 * 让 ChatLayout 的 composer 停在软键盘之上（见文件头）。
 *
 * @example
 * ```ts
 * const keyboard = useChatKeyboard({rootRef, scrollRef, isSelfScrolling, dockRef, messagesRef});
 * // <div :class="{'--lifted': keyboard.lift.value > 0}" ...>
 * ```
 */
export function useChatKeyboard({
  rootRef,
  scrollRef,
  isSelfScrolling,
  dockRef,
  messagesRef,
  composerRef,
  isLocked,
  scrollToBottom,
}: UseChatKeyboardOptions): UseChatKeyboardResult {
  const lift = ref(0);
  let detach: (() => void) | null = null;
  let frame = 0;
  let takeLayout: ((moved: number) => void) | undefined;
  watch(lift, (next, previous) => takeLayout?.(next - previous), {flush: 'post'});
  const isTouch = ref(false);
  watch(rootRef, (root, _previous, onCleanup) => {
    const view = root?.ownerDocument.defaultView;
    isTouch.value = isCoarsePointer(view);
    onCleanup(watchCoarsePointer(view, coarse => { isTouch.value = coarse; }));
  }, {flush: 'sync', immediate: true});

  // 布局只跟随高度（官方：layout follows the height），ride 动画是可选润色。
  const liftFor = (inset: number): number => {
    if (inset <= 0) {
      return 0;
    }
    const root = rootRef.value;
    const win = root?.ownerDocument.defaultView ?? null;
    if (root == null || win == null) {
      return 0;
    }
    // 布局 px：root rect 与键盘高度同一单位（捏合缩放时也是）。
    const viewportBottom = layoutViewportHeight(win);
    const bottom = toValue(isSelfScrolling)
      ? root.getBoundingClientRect().bottom
      : viewportBottom;
    return Math.max(0, bottom - (viewportBottom - inset));
  };

  function attach(): void {
    detach?.();
    detach = null;
    const root = rootRef.value;
    const win = root?.ownerDocument.defaultView ?? null;
    if (root == null || win == null) {
      return;
    }

    const dock =
      dockRef?.value == null ? null : animatorFor(dockRef.value);
    const messages =
      messagesRef?.value == null ? null : animatorFor(messagesRef.value);

    const guide =
      isTouch.value && keyboardProfileOf(win) === 'chromium'
        ? getKeyboardLayoutGuide(win)
        : null;

    let riding = false;
    let rideId = 0;
    // ride 把 translate 留在元素上，布局提交新 lift 时把 translate 交给布局。
    let dockTarget: number | null = null;
    let messagesTarget: number | null = null;

    let wasAtEnd = false;
    let scrollBefore = 0;
    const commit = (): void => {
      if (riding) return;
      const next = liftFor(getKeyboardHeight(win));
      if (Math.abs(next - lift.value) < 0.5) return;
      wasAtEnd = isLocked.value;
      scrollBefore = scrollRef.value?.scrollTop ?? 0;
      lift.value = next;
    };

    takeLayout = moved => {
      if (dock != null && dockTarget != null) dock.set({y: dockTarget + moved});
      dockTarget = null;
      const scroller = scrollRef.value;
      if (scroller == null) return;
      const target = messagesTarget;
      messagesTarget = null;
      if (target != null) messages?.set({y: 0});
      if (wasAtEnd) scrollToBottom({behavior: 'instant'});
      const shifted = scroller.scrollTop - scrollBefore;
      if (target != null && Math.abs(target + shifted) >= 0.5) {
        messages?.set({y: target + shifted});
      }
    };

    // 官方在帧回调里让 ride 落地；Vue 的样式更新本身是异步的，上报当帧提交即可。
    const scheduleCommit = (): void => {
      if (win.requestAnimationFrame === undefined) {
        commit();
        return;
      }
      if (frame !== 0) {
        win.cancelAnimationFrame(frame);
      }
      frame = win.requestAnimationFrame(() => {
        frame = 0;
        commit();
      });
    };

    // 键盘自己的 slide：dock 与（跟随最新消息时的）消息区播放它。这些是值、
    // 不是 motion role：系统按它们移动键盘，页面用别的曲线就会脱节。
    const follow = (transition: KeyboardTransition): void => {
      if (dock == null) {
        return;
      }
      const target = lift.value - liftFor(transition.to);
      const atEnd = isLocked.value;
      dockTarget = target;
      messagesTarget = atEnd ? target : null;
      if (!transition.animated) {
        rideId += 1;
        riding = false;
        dock.set({y: target});
        messages?.set({y: atEnd ? target : 0});
        commit();
        return;
      }
      riding = true;
      rideId += 1;
      const ride = rideId;
      const rides = [
        rideKeyboard(dock, {y: target}, transition)?.finished ??
          Promise.resolve(true),
      ];
      if (atEnd && messages != null) {
        rides.push(
          rideKeyboard(messages, {y: target}, transition)?.finished ??
            Promise.resolve(true),
        );
      }
      void Promise.all(rides)
        .then(async done => {
          if (!done.every(Boolean) || ride !== rideId) return;
          await Promise.all((dock.element?.getAnimations?.() ?? []).map(animation =>
            animation.finished.catch(() => undefined)));
          if (ride === rideId) {
            riding = false;
            commit();
          }
        })
        .catch(() => undefined);
    };

    const unsubscribeGuide = guide?.subscribe(transition => follow(transition));
    const unsubscribe = subscribeKeyboardHeight(win, event => {
      if (event.type === 'viewport') {
        scheduleCommit();
      }
    });
    // 挂载时键盘已经在上：立即取一次位置。
    commit();

    detach = () => {
      rideId += 1;
      takeLayout = undefined;
      riding = false;
      dockTarget = null;
      messagesTarget = null;
      unsubscribeGuide?.();
      unsubscribe();
      if (frame !== 0 && typeof win.cancelAnimationFrame === 'function') {
        win.cancelAnimationFrame(frame);
        frame = 0;
      }
      // 卸载时把 ride 的 translate 交还给布局。
      dock?.set({y: 0});
      messages?.set({y: 0});
    };
  }

  // dock / messages 的 ref 只在挂载时读取一次：把它们放进 watch 依赖会让
  // 模板 ref 赋值后的重新 attach 打断正在进行的 ride。
  // 单一 attach 入口：`immediate` 的 post watch 同时覆盖挂载与 ref 变化，
  // 避免 onMounted + watch 双跑（第二次 detach 会打断进行中的 ride）。
  watch(
    () => [rootRef.value, scrollRef.value, toValue(isSelfScrolling), isTouch.value] as const,
    attach,
    {flush: 'post', immediate: true},
  );
  onBeforeUnmount(() => {
    detach?.();
    detach = null;
    lift.value = 0;
  });

  watch(
    () => [composerRef?.value, isTouch.value] as const,
    ([composer, coarse], _previous, onCleanup) => {
      const view = composer?.ownerDocument.defaultView ?? null;
      if (!coarse || composer == null || !followsKeyboard(view)) return;
      const unregisterTarget = registerKeyboardTarget(composer);
      const stopTap = claimTapFocus(composer, {claim: editableToClaim, deliver: deliverTap});
      const pans = watchPans(view, focused => composer.contains(focused));
      const stopReports = subscribeKeyboardHeight(view, event => {
        if (event.type === 'viewport') pans.report(event.height);
      });
      let keyboardFocus = false;
      const stopKeys = subscribeInput(view, 'keydown', () => { keyboardFocus = true; });
      const stopPointers = subscribeInput(view, 'pointerdown', () => { keyboardFocus = false; });
      const stopTouch = subscribeInput(view, 'touchstart', () => { keyboardFocus = false; });
      let releasePark: (() => void) | undefined;
      const park = () => {
        releasePark?.();
        const previousTabIndex = composer.getAttribute('tabindex');
        const previousOutline = composer.style.getPropertyValue('outline');
        const outlinePriority = composer.style.getPropertyPriority('outline');
        if (!keyboardFocus) composer.style.setProperty('outline', 'none');
        composer.setAttribute('tabindex', '-1');
        const release = () => {
          composer.removeEventListener('blur', release);
          if (previousTabIndex == null) composer.removeAttribute('tabindex');
          else composer.setAttribute('tabindex', previousTabIndex);
          if (previousOutline === '') composer.style.removeProperty('outline');
          else composer.style.setProperty('outline', previousOutline, outlinePriority);
          releasePark = undefined;
        };
        releasePark = release;
        composer.addEventListener('blur', release, {once: true});
        composer.focus({preventScroll: true});
        if (composer.ownerDocument.activeElement !== composer) release();
      };
      composer.setAttribute('role', 'group');
      const stopFocus = refuseFocusReveal(composer.ownerDocument, {
        isActive: () => isCoarsePointer(view),
        claim: destination => findTextEntryControl(destination, composer),
        park: origin => {
          if (findTextEntryControl(origin, composer) != null) park();
        },
      });
      onCleanup(() => {
        stopFocus();
        stopKeys();
        stopPointers();
        stopTouch();
        stopReports();
        pans.stop();
        stopTap();
        unregisterTarget();
        releasePark?.();
        composer.removeAttribute('role');
      });
    },
    {flush: 'post', immediate: true},
  );

  return {lift};
}
