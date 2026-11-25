// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Chat/useChatStreamScroll.ts

/**
 * @file useChatStreamScroll.ts
 * @output useChatStreamScroll —— AI 聊天滚动跟随（弹簧动画 + lock/unlock）
 * @position Chat 家族内部 hook；ChatLayout 消费，也可独立使用。
 *
 * 官方语义（逐条保留）：
 * - locked（默认）：内容增长时用 rAF 弹簧自动滚到底部；
 * - 任何来源的向上滚动立即解锁；scrollend 落在底部附近时重新锁定；
 * - 首次填充（挂载时已有内容或内容异步到达）直接定位，不播放动画；
 * - `scrollToBottom({behavior:'instant'})` 单帧跳转；
 * - `prefers-reduced-motion` 下所有弹簧路径退化为瞬时跳转；
 * - 弹簧位置按帧保留小数，避免浏览器取整后停在底部之前。
 *
 */

import {scrollEventTarget, scrollportTop} from '../../utils/pageScroller';
import {setScrollAnchoringOff} from '../../utils/scrollAnchoring';
import {onBeforeUnmount, readonly, ref, toValue, watch, type MaybeRefOrGetter, type Ref} from 'vue';
import {useMediaQuery} from '../../composables';
import {isHTMLElement} from '../../composables/nodeType';
import {subscribeInput} from '../../utils/inputStream';

export interface ChatScrollToBottomOptions {
  /**
   * `'instant'` jumps to the bottom in a single frame instead of running the
   * spring animation.
   * @default 'spring'
   */
  behavior?: 'instant' | 'spring';
}

export interface UseChatStreamScrollOptions {
  /** Ref to the scrollable container element. */
  scrollRef: Ref<HTMLElement | null>;
  /** Whether scroll behavior is enabled. @default true */
  enabled?: boolean;
  /** Distance from bottom (px) within which scrollend re-locks. @default 10 */
  lockThreshold?: number;
  /** Distance from bottom (px) beyond which the button becomes visible. @default 100 */
  buttonThreshold?: number;
  /** Spring damping. @default 0.7 */
  damping?: number;
  /** Spring stiffness. @default 0.05 */
  stiffness?: number;
  /** Spring mass. @default 1.25 */
  mass?: number;
}

export interface UseChatStreamScrollReturn {
  isScrolledUp: Readonly<Ref<boolean>>;
  isLocked: Readonly<Ref<boolean>>;
  scrollToBottom: (options?: ChatScrollToBottomOptions) => void;
  scrollToMessage: (el: HTMLElement) => void;
  lock: () => void;
  unlock: () => void;
  scrollIfLocked: () => void;
  scrollToLastMessage: () => void;
}

const SIXTY_FPS_MS = 1000 / 60;
export function useChatStreamScroll(
  input: MaybeRefOrGetter<UseChatStreamScrollOptions>,
): UseChatStreamScrollReturn {
  const options = () => toValue(input);
  const scroller = () => options().scrollRef.value;
  const enabled = () => options().enabled ?? true;
  const isScrolledUp = ref(false);
  const isLocked = ref(true);

  let locked = true;
  let initialFillPending = true;
  let velocity = 0;
  let springPosition: number | undefined = undefined;
  let animating = false;
  let lastTick: number | undefined = undefined;
  let raf = 0;
  let frameView: Window | null = null;
  let lastScrollTop = 0;
  let stopListeners: (() => void) | null = null;

  function stopSpring(): void {
    frameView?.cancelAnimationFrame(raf);
    frameView = null;
    animating = false;
    velocity = 0;
    lastTick = undefined;
  }

  function setLocked(next: boolean): void {
    locked = next;
    isLocked.value = next;
    const el = scroller();
    if (enabled() && el) setScrollAnchoringOff(el, next);
  }

  function animate(): void {
    const el = scroller();
    if (!el || !locked || !frameView) {
      stopSpring();
      return;
    }
    if (el.scrollHeight <= el.clientHeight) {
      animating = false;
      lastTick = undefined;
      velocity = 0;
      return;
    }
    const target = el.scrollHeight - el.clientHeight;
    const position = Math.max(0, Math.min(target, springPosition ?? el.scrollTop));
    const diff = target - position;
    if (Math.abs(diff) < 0.5 && Math.abs(velocity) < 0.1) {
      el.scrollTop = target;
      lastScrollTop = el.scrollTop;
      animating = false;
      lastTick = undefined;
      velocity = 0;
      return;
    }
    const now = frameView.performance.now();
    const tickDelta = lastTick ? (now - lastTick) / SIXTY_FPS_MS : 1;
    lastTick = now;
    velocity = ((options().damping ?? 0.7) * velocity + (options().stiffness ?? 0.05) * diff) / (options().mass ?? 1.25);
    springPosition = position + velocity * tickDelta;
    el.scrollTop = springPosition;
    lastScrollTop = el.scrollTop;
    raf = frameView.requestAnimationFrame(animate);
  }

  function jumpToBottom(): void {
    const el = scroller();
    if (!el) {
      return;
    }
    stopSpring();
    el.scrollTop = el.scrollHeight - el.clientHeight;
    lastScrollTop = el.scrollTop;
  }

  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)', false);

  function startAnimation(): void {
    const el = scroller();
    const view = el?.ownerDocument.defaultView;
    if (!locked || !el || !view) {
      return;
    }
    if (prefersReducedMotion.value) {
      jumpToBottom();
      return;
    }
    if (!animating) {
      animating = true;
      lastTick = undefined;
      springPosition = el.scrollTop;
      frameView = view;
      raf = view.requestAnimationFrame(animate);
    }
  }

  function scrollToBottom(options?: ChatScrollToBottomOptions): void {
    setLocked(true);
    isScrolledUp.value = false;
    initialFillPending = false;
    if (options?.behavior === 'instant') {
      jumpToBottom();
      return;
    }
    startAnimation();
  }

  function scrollToMessage(el: HTMLElement): void {
    const container = scroller();
    if (!container) {
      return;
    }
    const offset =
      el.getBoundingClientRect().top -
      scrollportTop(container) +
      container.scrollTop;
    container.scrollTo({top: offset, behavior: 'instant' as ScrollBehavior});
    lastScrollTop = container.scrollTop;
  }

  function scrollToLastMessage(): void {
    const container = scroller();
    if (!container) {
      return;
    }
    const messages = container.getElementsByClassName('astryx-chat-message');
    const last = messages[messages.length - 1];
    if (isHTMLElement(last)) {
      scrollToMessage(last);
    }
  }

  function lock(): void {
    setLocked(true);
    isScrolledUp.value = false;
    startAnimation();
  }

  function unlock(): void {
    setLocked(false);
    stopSpring();
  }

  function scrollIfLocked(): void {
    if (!enabled() || !locked) {
      return;
    }
    const el = scroller();
    if (initialFillPending && el && el.scrollHeight > el.clientHeight) {
      initialFillPending = false;
      jumpToBottom();
      return;
    }
    startAnimation();
  }

  function attach(): void {
    stopSpring();
    stopListeners?.();
    stopListeners = null;
    const el = scroller();
    if (!el || !enabled()) {
      return;
    }
    lastScrollTop = el.scrollTop;
    setScrollAnchoringOff(el, locked);
    const doc = el.ownerDocument;
    const isPage = scrollEventTarget(el) === doc;
    const shownHeight = () => (isPage ? el.clientHeight : el.offsetHeight);

    const onScroll = () => {
      const {scrollTop, scrollHeight} = el;
      const dist = scrollHeight - scrollTop - shownHeight();
      isScrolledUp.value = dist > (options().buttonThreshold ?? 100);
      const isScrollingUp = scrollTop < lastScrollTop;
      lastScrollTop = scrollTop;
      const landedAtBottom = scrollHeight - scrollTop - el.clientHeight < 1;
      if (isScrollingUp && !landedAtBottom && locked) {
        setLocked(false);
        stopSpring();
      }
    };
    const onScrollEnd = () => {
      const dist = el.scrollHeight - el.scrollTop - shownHeight();
      if (dist <= (options().lockThreshold ?? 10)) {
        setLocked(true);
      }
    };

    const view = isPage ? doc.defaultView : null;
    let stopScroll: () => void;
    if (view != null) {
      const stopMove = subscribeInput(view, 'scroll', event => {
        if (event.target === doc) onScroll();
      });
      const stopEnd = subscribeInput(view, 'scrollend', event => {
        if (event.target === doc) onScrollEnd();
      });
      stopScroll = () => { stopMove(); stopEnd(); };
    } else {
      el.addEventListener('scroll', onScroll, {passive: true});
      el.addEventListener('scrollend', onScrollEnd);
      stopScroll = () => {
        el.removeEventListener('scroll', onScroll);
        el.removeEventListener('scrollend', onScrollEnd);
      };
    }
    const frameView = doc.defaultView;
    const frame = frameView?.requestAnimationFrame(() => {
      if (el.scrollHeight > el.clientHeight) {
        el.scrollTop = el.scrollHeight - el.clientHeight;
        lastScrollTop = el.scrollTop;
        initialFillPending = false;
      }
    });
    stopListeners = () => {
      if (frame != null) frameView?.cancelAnimationFrame(frame);
      stopScroll();
      setScrollAnchoringOff(el, false);
    };
  }

  watch([scroller, enabled], attach, {flush: 'post', immediate: true});

  onBeforeUnmount(() => {
    stopSpring();
    stopListeners?.();
    stopListeners = null;
  });

  return {
    isScrolledUp: readonly(isScrolledUp) as Readonly<Ref<boolean>>,
    isLocked: readonly(isLocked) as Readonly<Ref<boolean>>,
    scrollToBottom,
    scrollToMessage,
    lock,
    unlock,
    scrollIfLocked,
    scrollToLastMessage,
  };
}
