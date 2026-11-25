// Copyright (c) Meta Platforms, Inc. and affiliates.

import {toValue, watch, watchPostEffect, type MaybeRefOrGetter} from 'vue';
import {UIKIT_CONTROL} from '../../motion/uikit/gestures';
import {getGestureHost} from './useGestureHost';
import {isSyncingGestures, syncingGestures, useIsUnmountedRef} from './gestureSync';
import {
  createPressTracker,
  vetoesSingleTap,
  type PressTracker,
  type PressTrackerOptions,
} from './PressTracker';

export type UsePressTrackerOptions = Omit<PressTrackerOptions, 'getBounds' | 'view'> & {
  /** @deprecated Attachments already consume each event's pointer type. */
  perEventPointer?: boolean;
};

export function usePressTracker(
  element: MaybeRefOrGetter<Element | null | undefined>,
  source: MaybeRefOrGetter<UsePressTrackerOptions> = {},
): PressTracker {
  const unmounted = useIsUnmountedRef();
  let options = toValue(source);
  let attached: Element | null = null;
  let isReleasing = false;
  let attachmentGeneration = 0;

  function deliver(callback: () => void) {
    if (isReleasing || unmounted.current) return;
    if (!isSyncingGestures()) {
      callback();
      return;
    }
    const generation = attachmentGeneration;
    queueMicrotask(() => {
      if (!unmounted.current && generation === attachmentGeneration) callback();
    });
  }

  const tracker = createPressTracker({
    getBounds: () => attached ? getGestureHost(attached.ownerDocument).presentedRect(attached) : null,
    get view() { return attached; },
    onControlEvent: (event, touch) => deliver(() => options.onControlEvent?.(event, touch)),
    onHighlightChange: isHighlighted => deliver(() => options.onHighlightChange?.(isHighlighted)),
    trackingExpansion: options.trackingExpansion,
    get highlightDelay() { return options.highlightDelay; },
    get cancelTravel() { return options.cancelTravel; },
    get quickTapFlash() { return options.quickTapFlash; },
    keepsTouch: options.keepsTouch,
    get selectionLock() { return options.selectionLock; },
    vetoesAncestorRecognizer: recognizer => (options.vetoesAncestorRecognizer ?? vetoesSingleTap)(recognizer),
    isEnabled: () => options.isEnabled?.() ?? true,
    holdsContextMenu: id => options.holdsContextMenu?.(id) === true,
    isBraking: touch => options.isBraking?.(touch) ??
      (attached !== null && getGestureHost(attached.ownerDocument).isScrollBraking(attached)),
  });

  watch(() => toValue(element), (target, _previous, onCleanup) => {
    if (!target) return;
    attached = target;
    const detach = getGestureHost(target.ownerDocument).attachConsumer(target, tracker);
    onCleanup(() => {
      attachmentGeneration++;
      isReleasing = true;
      try {
        syncingGestures(() => {
          detach();
          tracker.dispose();
        });
      } finally {
        attached = null;
        isReleasing = false;
      }
    });
  }, {immediate: true, flush: 'post'});

  watchPostEffect(() => {
    // Publish the options after Vue commits the rendered control.
    options = toValue(source);
    const enabled = options.isEnabled?.() ?? true;
    tracker.trackingExpansion = options.trackingExpansion ?? UIKIT_CONTROL.trackingExpansion.value;
    const target = toValue(element);
    isReleasing = true;
    try {
      syncingGestures(() => {
        if (tracker.isTracking && !enabled) tracker.dispose();
        if (target && target === attached) getGestureHost(target.ownerDocument).update(target);
      });
    } finally {
      isReleasing = false;
    }
  });

  return tracker;
}
