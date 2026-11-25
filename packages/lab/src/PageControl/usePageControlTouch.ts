// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Lab PageControlTouch v0.7.17 (MIT).
import {onScopeDispose, watch, type Ref} from 'vue';
import {
  animatorFor, isRtlElement, LongPressGestureRecognizer, PanGestureRecognizer,
  reducedMotionFade, TapGestureRecognizer, useGestureRecognizer,
} from '@syntrofic/core/internal/touch';
import {
  BOX, PITCH, SWITCH, clampPage, croppedRowOffset, fadeOf, indicatorSize, jogInterval,
  pageControlLayout, renderedPages, scrubTarget, tapTarget, type ChangeKind,
} from './pageControlModel';
import {pageControl as metrics} from './pageControlTable';

interface Options {
  root: Readonly<Ref<HTMLDivElement | null>>;
  strip: Readonly<Ref<HTMLSpanElement | null>>;
  pages: Readonly<Ref<number>>;
  current: Readonly<Ref<number>>;
  windowStart: Readonly<Ref<number>>;
  isTouch: Readonly<Ref<boolean>>;
  interacting: Ref<boolean>;
  scrubbing: Ref<boolean>;
  onChange: (page: number) => void;
}

export function usePageControlTouch({
  root, strip, pages, current, windowStart, isTouch, interacting, scrubbing, onChange,
}: Options) {
  let owner: Window | null = null;
  let startX = 0;
  let lastX = 0;
  let geometry: ReturnType<typeof readGeometry> = null;
  let rowCenters: {page: number; x: number}[] = [];
  let interactTimer = 0;
  let jogTimer = 0;
  let jogFrom: number | null = null;
  let jogDue = 0;
  let requestTimer = 0;
  let pending: {page: number; kind: ChangeKind} | null = null;

  function view() {
    return root.value?.ownerDocument.defaultView ?? owner;
  }

  function dots() {
    return Array.from(strip.value?.children ?? []) as HTMLElement[];
  }

  function request(page: number, kind: ChangeKind) {
    if (page === current.value || page === pending?.page) return;
    pending = {page, kind};
    onChange(page + 1);
    const win = view();
    if (win) {
      win.clearTimeout(requestTimer);
      requestTimer = win.setTimeout(() => { pending = null; }, 0);
    }
  }

  function readGeometry() {
    const element = root.value;
    if (!element) return null;
    const rect = element.getBoundingClientRect();
    const rtl = isRtlElement(element);
    const rowWidth = pageControlLayout(pages.value).rowWidth;
    const firstCenter = (rect.width - rowWidth + metrics.indicatorSize) / 2;
    return {
      along: (x: number) => rtl ? rect.right - firstCenter - x : x - rect.left - firstCenter,
      past(x: number) {
        const start = rect.left + metrics.horizontalPadding;
        const end = rect.right - metrics.horizontalPadding;
        const beyond = x > end ? x - end : Math.min(0, x - start);
        return rtl ? -beyond : beyond;
      },
    };
  }

  function stopJog(win = view()) {
    win?.clearTimeout(jogTimer);
    jogTimer = 0;
    jogFrom = null;
  }

  function jog() {
    const win = view();
    const row = geometry;
    if (!win || !row || !scrubbing.value || !pageControlLayout(pages.value).isWindowed) {
      stopJog();
      return;
    }
    const beyond = row.past(lastX);
    const interval = 1000 * jogInterval(Math.abs(beyond), Math.sign(beyond));
    if (!Number.isFinite(interval)) {
      stopJog();
      return;
    }
    const now = win.performance.now();
    jogFrom ??= now;
    const due = jogFrom + interval;
    if (jogTimer && Math.abs(due - jogDue) < 1) return;
    win.clearTimeout(jogTimer);
    jogDue = due;
    jogTimer = win.setTimeout(() => {
      jogTimer = 0;
      const ranAt = win.performance.now();
      jogFrom = ranAt - due > interval ? ranAt : due;
      const direction = Math.sign(row.past(lastX));
      if (direction) request(clampPage((pending?.page ?? current.value) + direction, pages.value), 'other');
      jog();
    }, Math.max(0, due - now));
  }

  function scrub(x: number) {
    if (!isTouch.value) {
      let nearest: (typeof rowCenters)[number] | undefined;
      for (const center of rowCenters) {
        if (!nearest || Math.abs(center.x - x) < Math.abs(nearest.x - x)) nearest = center;
      }
      if (nearest) request(clampPage(nearest.page, pages.value), 'other');
      return;
    }
    if (!geometry) return;
    if (geometry.past(x) === 0 || !pageControlLayout(pages.value).isWindowed) {
      stopJog();
      request(scrubTarget(geometry.along(x), pages.value, windowStart.value), 'other');
    }
    jog();
  }

  function writeHeldFade(release: boolean) {
    const element = root.value;
    if (!isTouch.value || !element) return;
    const fade = reducedMotionFade(element);
    if (!fade) return;
    const transition = release && fade.duration > 0
      ? `opacity ${fade.duration / 1000}s ${fade.easing}`
      : 'none';
    element.style.setProperty('--_page-control-platter-transition', transition);
    for (const dot of dots()) dot.style.transition = transition;
  }

  function showHeld() {
    if (isTouch.value) {
      writeHeldFade(false);
      interacting.value = true;
    }
  }

  function finish(win = view()) {
    win?.clearTimeout(interactTimer);
    interactTimer = 0;
    stopJog(win);
    geometry = null;
    rowCenters = [];
    writeHeldFade(true);
    interacting.value = false;
    scrubbing.value = false;
  }

  function begin(x: number) {
    startX = lastX = x;
    scrubbing.value = false;
  }

  function track(x: number) {
    lastX = x;
    if (!scrubbing.value && Math.abs(x - startX) >= metrics.scrubStartDistance && pages.value > 1) {
      scrubbing.value = true;
      geometry = readGeometry();
      if (!isTouch.value) {
        rowCenters = dots().map(dot => {
          const rect = dot.getBoundingClientRect();
          return {page: Number(dot.dataset.page), x: rect.left + rect.width / 2};
        });
      }
      showHeld();
    }
    if (scrubbing.value) scrub(x);
  }

  function step(x: number) {
    const count = pages.value;
    const page = current.value;
    if (count < 2) return;
    if (!isTouch.value) {
      const dot = strip.value?.querySelector(`[data-page="${page}"]`);
      if (!dot) return;
      const rect = dot.getBoundingClientRect();
      request(tapTarget(x, rect.left + rect.width / 2, page, count, isRtlElement(root.value)), 'tap');
      return;
    }
    const row = readGeometry();
    if (row) {
      const slot = page - (pageControlLayout(count).isWindowed ? windowStart.value : 0);
      request(tapTarget(row.along(x), slot * PITCH, page, count, false), 'tap');
    }
  }

  function lift(x: number) {
    if (!scrubbing.value) step(x);
    finish();
  }

  useGestureRecognizer(root, () => new PanGestureRecognizer({direction: 'horizontal'}), pan => {
    const {x} = pan.location();
    switch (pan.state) {
      case 'began':
        begin(pan.trackedTouches[0]?.startX ?? x - pan.travelAtBegan.x);
        interactTimer = view()?.setTimeout(showHeld, metrics.interactionDelayMs) ?? 0;
        track(x);
        break;
      case 'changed': track(x); break;
      case 'ended': lift(x); break;
      case 'cancelled': finish(); break;
    }
  });
  useGestureRecognizer(root, () => new LongPressGestureRecognizer({
    minimumPressDuration: metrics.interactionDelayMs,
  }), hold => {
    const {x} = hold.location();
    switch (hold.state) {
      case 'began': begin(hold.trackedTouches[0]?.startX ?? x); showHeld(); break;
      case 'changed': track(x); break;
      case 'ended': lift(x); break;
      case 'cancelled': finish(); break;
    }
  });
  useGestureRecognizer(root, () => new TapGestureRecognizer(), tap => {
    if (tap.state === 'ended') step(tap.location().x);
  });

  watch(root, (node, previous) => {
    if (owner && previous && node !== previous) {
      owner.clearTimeout(requestTimer);
      finish(owner);
      pending = null;
    }
    owner = node?.ownerDocument.defaultView ?? null;
  }, {flush: 'post'});
  onScopeDispose(() => {
    owner?.clearTimeout(requestTimer);
    owner?.clearTimeout(interactTimer);
    owner?.clearTimeout(jogTimer);
  });

  watch(current, (page, previous) => {
    const kind = pending?.page === page ? pending.kind : 'other';
    pending = null;
    const element = root.value;
    if (!isTouch.value || !element) return;
    const reduced = reducedMotionFade(element) != null;
    const fade = fadeOf(kind === 'tap' ? metrics.tapFadeOutMs : metrics.fadeOutMs, metrics.fadeOutCurve);
    for (const dot of dots()) {
      const old = !reduced && Number(dot.dataset.page) === previous;
      dot.style.transition = old ? fade : reduced ? 'none' : SWITCH;
      if (old) {
        // Commit this transition before restoring the default switch duration.
        void view()?.getComputedStyle(dot).opacity;
        dot.style.transition = SWITCH;
      }
    }
  }, {flush: 'post'});

  watch([root, strip, current, pages, isTouch, scrubbing], ([element, track, page, count, touch, active]) => {
    if (!element || !track || touch || active) return;
    const direction = isRtlElement(element) ? 1 : -1;
    animatorFor(track).set({x: direction * croppedRowOffset(count, page)});
    for (const dot of dots()) animatorFor(dot).set({scale: metrics.indicatorSize / BOX});
  }, {flush: 'post'});

  let shown: {track: HTMLSpanElement; count: number; start: number} | undefined;
  watch([root, strip, windowStart, pages, isTouch], ([element, track, start, count, touch], _previous, onCleanup) => {
    if (!element || !track || !touch) {
      shown = undefined;
      return;
    }
    const direction = isRtlElement(element) ? 1 : -1;
    const offset = direction * start * PITCH;
    const dotElements = dots();
    const scale = (dot: HTMLElement, window: number) => indicatorSize(count, window, Number(dot.dataset.page)) / BOX;
    const before = shown;
    const controller = animatorFor(track);
    shown = {track, count, start};
    if (!before || before.track !== track || before.count !== count || before.start === start) {
      controller.set({x: offset});
      for (const dot of dotElements) animatorFor(dot).set({scale: scale(dot, start)});
      return;
    }
    const [first, last] = renderedPages(count, before.start);
    for (const dot of dotElements) {
      const page = Number(dot.dataset.page);
      if (page < first || page >= last) animatorFor(dot).set({scale: scale(dot, before.start)});
    }
    const win = view();
    if (!win) return;
    const at = win.performance.now() + metrics.windowSlideDelayMs;
    const curve = {spring: metrics.windowSlide};
    controller.animate({x: offset}, curve, {at});
    if (controller.reducedMotion() === 'off') {
      for (const dot of dotElements) animatorFor(dot).animate({scale: scale(dot, start)}, curve, {at});
    } else {
      const halfFade = (reducedMotionFade(element)?.duration ?? 0) / 2;
      const timer = win.setTimeout(() => {
        for (const dot of dotElements) animatorFor(dot).set({scale: scale(dot, start)});
      }, metrics.windowSlideDelayMs + halfFade);
      onCleanup(() => win.clearTimeout(timer));
    }
  }, {flush: 'post'});

  return {request};
}
