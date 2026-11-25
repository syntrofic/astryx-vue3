// Copyright (c) Meta Platforms, Inc. and affiliates.
import {nextTick, onScopeDispose, watch} from 'vue';
import type {GestureTouch} from '../../composables/gestures/types';
import {solveAnimatedPageScroll} from '../../motion/paging';
import {paging} from '../../motion/uikit/paging';
import {scroll} from '../../motion/uikit/scroll';
import {zoomMedia} from '../../motion/uikit/zoomMedia';
import {createPager} from '../../composables/pagerController';

export {pageForRelease} from '../../composables/pagerController';
export {pagingSettleVelocity, solvePaging, type PagingCurve} from '../../motion/paging';
export {rubberBand, rubberBandClamp} from '../../motion/rubberBand';

export const PAGE_GAP = zoomMedia.viewer.pageGap;
export const PAGING = {...paging, rubberBandCoefficient: scroll.rubberBand.coefficient};

export function animatedPageScrollCurve(from: number, to: number, durationMs: number = PAGING.animatedScroll.durationMs) {
  return solveAnimatedPageScroll({from, to, durationMs: Math.max(1, durationMs)});
}

export interface LightboxPagerOptions {
  viewport: () => HTMLElement | null;
  track: () => HTMLElement | null;
  count: () => number;
  index: () => number;
  isEnabled: () => boolean;
  isAnimatedControlledChange: () => boolean;
  isZoomed: () => boolean;
  isAtEdge: (direction: 'left' | 'right') => boolean;
  onIndexChange: (next: number) => void;
  onSettle: (settled: number) => void;
  onTakeOverFromZoom?: () => void;
}

export interface LightboxPager {
  /** Document's painted content offset, increasing towards later pages. */
  contentOffset(): number;
  reset(): void;
}

const VIDEO_CONTROLS_BAND = 48;

/** Connect the gallery's keyed Vue pages to the shared gesture and motion runtime. */
export function useLightboxPager(options: LightboxPagerOptions): LightboxPager {
  let disposed = false;
  let revision = 0;

  function startsOnVideoControls(touch: GestureTouch | undefined): boolean {
    if (!touch) return false;
    const video = options.track()?.querySelector('[data-current] video[controls]');
    if (!video) return false;
    const {left, right, bottom} = video.getBoundingClientRect();
    return touch.startX >= left && touch.startX <= right &&
      touch.startY <= bottom && touch.startY >= bottom - VIDEO_CONTROLS_BAND;
  }

  const pager = createPager({
    defaultIndex: options.index(),
    count: options.count(),
    gap: PAGE_GAP,
    panOptions: {
      allowedPointerTypes: ['touch', 'pen', 'mouse'],
      maximumNumberOfTouches: 1,
      shouldBegin: pan => {
        const touch = pan.trackedTouches[0];
        const target = touch?.target;
        return !(target instanceof Element && target.closest('[data-lightbox-caption]')) &&
          !startsOnVideoControls(touch);
      },
    },
    shouldBeginPan: direction => !options.isZoomed() || options.isAtEdge(direction),
    onIndexChange(index, reason) {
      if (reason !== 'drag' || disposed) return;
      const report = ++revision;
      options.onIndexChange(index);
      void nextTick(() => {
        if (disposed || report !== revision || pager.index === options.index()) return;
        // A controlled caller that kept its page takes the released drag back.
        pager.goTo(options.index(), {reason: 'controlled', animated: true});
      });
    },
    onSettle(index) {
      if (!disposed) options.onSettle(index);
    },
  });

  const removeZoomHandoff = pager.pan.addListener(recognizer => {
    if (recognizer.state === 'began' && options.isZoomed()) {
      options.onTakeOverFromZoom?.();
    }
  });

  watch(options.count, count => pager.setOptions({count}), {flush: 'post'});
  watch(options.isEnabled, enabled => pager.setPanEnabled(enabled), {flush: 'post', immediate: true});
  watch(
    [options.viewport, () => options.count() > 1 ? options.track() : null],
    ([viewport, track], _previous, onCleanup) => {
      if (!viewport || !track) return;
      if (pager.index !== options.index()) {
        pager.goTo(options.index(), {reason: 'controlled', animated: false});
      }
      onCleanup(pager.attach(viewport, track));
    },
    {flush: 'post', immediate: true},
  );
  watch(options.index, index => {
    revision += 1;
    if (pager.index !== index) {
      pager.goTo(index, {
        reason: 'controlled',
        animated: options.isEnabled() && options.isAnimatedControlledChange(),
      });
    }
  }, {flush: 'post'});

  onScopeDispose(() => {
    disposed = true;
    removeZoomHandoff();
    pager.dispose();
  });

  return {
    contentOffset: pager.presentation,
    reset: () => pager.goTo(options.index(), {reason: 'controlled', animated: false}),
  };
}
