// Copyright (c) Meta Platforms, Inc. and affiliates.
import {watch, type Ref} from 'vue';
import {observeResize} from '@syntrofic/core';
import {animatorFor, getGestureHost, useFingerScroll, useTouchPresentation} from '@syntrofic/core/internal/touch';
import {bars} from './navigationMotion';

const BAR_HEIGHT = 44;
const PROMOTION = '--_scroll-edge-will-change';

export function useNavigationScrollEdge(
  viewport: Ref<HTMLElement | null>,
  sentinel: Readonly<Ref<HTMLElement | null>>,
  layer: Readonly<Ref<HTMLElement | null>>,
  enabled: () => boolean,
) {
  const touch = useTouchPresentation();
  const active = () => enabled() && touch.value.isTouch;
  let updatePromotion: (() => void) | undefined;
  const isFingerScroll = useFingerScroll(() => active() ? viewport.value : null, {
    onEnd: () => updatePromotion?.(),
  });

  watch([active, viewport, sentinel, layer], ([on, scroller, marker, veil], _, cleanup) => {
    if (!on || !scroller || !marker || !veil) return;
    const document = scroller.ownerDocument;
    const Observer = document.defaultView?.IntersectionObserver;
    if (!Observer) return;

    const animator = animatorFor(veil, {initial: {opacity: 0}});
    let shown: boolean | undefined;
    let rootOffset: number | undefined;
    let observer: IntersectionObserver;
    let stopWaiting: (() => void) | undefined;
    let disposed = false;

    const report = (entries: IntersectionObserverEntry[]) => {
      const entry = entries.at(-1);
      if (!entry || disposed) return;
      if (rootOffset === undefined) {
        if (scroller.clientHeight <= 0) {
          stopWaiting ??= observeResize(scroller, () => {
            if (scroller.clientHeight <= 0) return;
            stopWaiting?.();
            stopWaiting = undefined;
            observer.disconnect();
            observe();
          });
          return;
        }

        // WebKit reports the content edge; normalize it to the padding edge.
        const paddingEdge = scroller.getBoundingClientRect().top + scroller.clientTop;
        rootOffset = entry.rootBounds ? Math.round(entry.rootBounds.top - BAR_HEIGHT - paddingEdge) : 0;
        if (rootOffset !== 0) {
          observer.disconnect();
          observe();
          return;
        }
      }

      const next = !entry.isIntersecting;
      if (next === shown) return;
      const opacity = next ? 1 : 0;
      if (shown !== undefined && isFingerScroll(entry.time)) {
        animator.animate({opacity}, {spring: next ? bars.scrollEdgeEffect.appear : bars.scrollEdgeEffect.disappear});
      } else {
        animator.set({opacity}, {promote: false});
      }
      shown = next;
    };

    const observe = () => {
      observer = new Observer(report, {
        root: scroller,
        rootMargin: `${(rootOffset ?? 0) - BAR_HEIGHT}px 0px 0px 0px`,
        threshold: 0,
      });
      observer.observe(marker);
    };
    observe();

    const host = getGestureHost(document);
    const releaseHost = host.retain();
    updatePromotion = () => {
      if (host.isFingerDownIn(scroller) || isFingerScroll()) veil.style.setProperty(PROMOTION, 'opacity');
      else veil.style.removeProperty(PROMOTION);
    };
    const removeFingerListener = host.onFingersChange(updatePromotion);
    updatePromotion();
    cleanup(() => {
      disposed = true;
      observer.disconnect();
      stopWaiting?.();
      removeFingerListener();
      updatePromotion = undefined;
      releaseHost();
      veil.style.removeProperty(PROMOTION);
      animator.set({opacity: 0}, {promote: false});
    });
  }, {flush: 'post'});
}
