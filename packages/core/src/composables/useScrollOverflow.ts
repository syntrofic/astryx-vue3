// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, onScopeDispose, shallowRef, type ComputedRef} from 'vue';
import {observeResizeAfterLayout} from '../utils/sharedResizeObserver';

/**
 * Where the content is shown while something other than scrolling moves it:
 * its offset toward the end, and how far it travels.
 */
export interface ShownPosition {
  readonly offset: number;
  readonly travel: number;
}

export interface ScrollOverflowState {
  /** Content overflows the start (left in LTR, right in RTL) */
  overflowStart: boolean;
  /** Content overflows the end (right in LTR, left in RTL) */
  overflowEnd: boolean;
  /** Whether the container has any overflow at all */
  hasOverflow: boolean;
}

/**
 * Whether the browser is rendering `el`, so a layout read on it answers for a
 * real box. `checkVisibility()` is false under a `display: none` ancestor and
 * inside a `content-visibility: hidden` subtree, and it answers without
 * rendering that subtree. Not `contentVisibilityAuto`: a freshly inserted,
 * on-screen `content-visibility: auto` section counts as skipped until the
 * next rendering update, and a strip mounted into one would paint its first
 * frame unmeasured. A browser without `checkVisibility` measures as before.
 */
function isRendered(el: HTMLElement): boolean {
  return typeof el.checkVisibility !== 'function' || el.checkVisibility();
}

/**
 * Observes what changes `el`'s overflow besides its scroll: its own size,
 * each child's size, the children added or removed, and its class or style.
 * Returns the teardown, which ends every observation.
 */
function observeContent(
  el: HTMLElement,
  measure: () => void,
  measureFirst: () => void,
): () => void {
  let active = true;
  let laidOut = false;
  let firstPending = false;
  // Wait for all callbacks in this delivery, including any initial scroll
  // to a selected tab. The edges still commit before the browser paints.
  const unobserveContainer = observeResizeAfterLayout(el, () => {
    if (laidOut) {
      measure();
      return;
    }
    if (firstPending) return;
    firstPending = true;
    queueMicrotask(() => {
      firstPending = false;
      if (!active) return;
      laidOut = true;
      measureFirst();
    });
  });
  const unobserveChildren = new Map<Element, () => void>();
  const followChildren = () => {
    const children = new Set(el.children);
    for (const [child, unobserve] of unobserveChildren) {
      if (!children.has(child)) {
        unobserve();
        unobserveChildren.delete(child);
      }
    }
    for (const child of children) {
      if (!unobserveChildren.has(child)) {
        const unsubscribe = observeResizeAfterLayout(child, entry => {
          if (entry != null && !firstPending) measure();
        });
        if (unsubscribe) unobserveChildren.set(child, unsubscribe);
      }
    }
  };
  followChildren();
  if (!unobserveContainer) measure();
  const Observer = el.ownerDocument.defaultView?.MutationObserver;
  const mutations =
    Observer
      ? new Observer(() => {
          followChildren();
          measure();
        })
      : null;
  mutations?.observe(el, {
    childList: true,
    attributes: true,
    attributeFilter: ['class', 'style'],
  });
  return () => {
    active = false;
    mutations?.disconnect();
    for (const unobserve of unobserveChildren.values()) {
      unobserve();
    }
    unobserveChildren.clear();
    unobserveContainer?.();
  };
}


/** Track the horizontal start and end edges of a scrolling container. */
export function useScrollOverflow(): {
  scrollRef: (element: HTMLElement | null) => void;
  overflowStart: ComputedRef<boolean>;
  overflowEnd: ComputedRef<boolean>;
  hasOverflow: ComputedRef<boolean>;
} {
  const {scrollRef, overflowStart, overflowEnd, hasOverflow} = useShownScrollOverflow();
  return {scrollRef, overflowStart, overflowEnd, hasOverflow};
}

export function useShownScrollOverflow() {
  const state = shallowRef<ScrollOverflowState & {isFirstMeasurement: boolean}>({
    overflowStart: false,
    overflowEnd: false,
    hasOverflow: false,
    isFirstMeasurement: false,
  });
  let target: HTMLElement | null = null;
  let unobserve: (() => void) | undefined;
  let shown: ShownPosition | null = null;
  let releaseFrame: number | undefined;

  function cancelRelease() {
    if (releaseFrame != null) {
      target?.ownerDocument.defaultView?.cancelAnimationFrame(releaseFrame);
      releaseFrame = undefined;
    }
  }

  function measure(isFirstMeasurement = false) {
    if (!target) return;
    const offset = shown?.offset ?? Math.abs(target.scrollLeft);
    const travel = shown?.travel ?? target.scrollWidth - target.clientWidth;
    const next = {
      overflowStart: offset > 1,
      overflowEnd: offset < travel - 1,
      hasOverflow: travel > 1,
      isFirstMeasurement,
    };
    const previous = state.value;
    if (next.overflowStart !== previous.overflowStart ||
        next.overflowEnd !== previous.overflowEnd ||
        next.hasOverflow !== previous.hasOverflow) {
      state.value = next;
    }
  }

  function measureOnScroll() {
    measure();
  }

  function measureVisible(first = false) {
    if (target && (shown || isRendered(target))) measure(first);
  }

  function followShown(position: ShownPosition | null) {
    cancelRelease();
    if (position || !shown || !target) {
      shown = position;
      if (position) measure();
      return;
    }
    const release = () => {
      releaseFrame = undefined;
      shown = null;
      measureVisible();
    };
    const view = target.ownerDocument.defaultView;
    if (view && typeof view.requestAnimationFrame === 'function') {
      releaseFrame = view.requestAnimationFrame(release);
    } else {
      release();
    }
  }

  function scrollRef(element: HTMLElement | null) {
    if (element === target) return;
    cancelRelease();
    unobserve?.();
    unobserve = undefined;
    target?.removeEventListener('scroll', measureOnScroll);
    if (target) shown = null;
    target = element;
    if (element) {
      element.addEventListener('scroll', measureOnScroll, {passive: true});
      unobserve = observeContent(element, measureVisible, () => measureVisible(true));
    }
  }

  onScopeDispose(() => scrollRef(null));

  return {
    scrollRef,
    followShown,
    overflowStart: computed(() => state.value.overflowStart),
    overflowEnd: computed(() => state.value.overflowEnd),
    hasOverflow: computed(() => state.value.hasOverflow),
    isFirstMeasurement: computed(() => state.value.isFirstMeasurement),
  };
}
