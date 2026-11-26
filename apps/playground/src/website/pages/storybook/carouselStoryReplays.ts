// Copyright (c) Meta Platforms, Inc. and affiliates.
// Browser interactions adapted from the pinned Carousel Storybook specifications.
import type {Fixture} from './storyCatalog';
import {waitForStoryElement} from './storyInteractions';

type Replay = NonNullable<Fixture['play']>;
function carouselScroller(canvas: HTMLElement, signal: AbortSignal) {
  return waitForStoryElement(canvas, signal,
    () => canvas.querySelector<HTMLElement>('[role="region"] > .astryx-carousel-scroller[role="group"]'));
}
function carouselNext(canvas: HTMLElement, signal: AbortSignal) {
  return waitForStoryElement(canvas, signal,
    () => canvas.querySelector<HTMLButtonElement>('button[aria-label="Scroll right"]:not(:disabled):not([aria-disabled="true"])'));
}
function viewOf(canvas: HTMLElement) {
  const view = canvas.ownerDocument.defaultView;
  if (!view) throw new Error('The Carousel replay requires a browser window');
  return view;
}
function visible(element: Element) {
  return element.getClientRects().length > 0 && !element.closest('[hidden], [aria-hidden="true"], [inert]');
}

export const replayShiftWheel: Replay = async (canvas, signal) => {
  const row = await carouselScroller(canvas, signal);
  await waitForStoryElement(canvas, signal, () => row.tabIndex === 0 ? row : undefined);
  const view = viewOf(canvas);
  const direction = view.getComputedStyle(row).direction === 'rtl' ? -1 : 1;
  const start = direction * row.scrollLeft;
  const notch = 100;
  const wheel = new view.WheelEvent('wheel', {deltaY: direction * notch, shiftKey: true, bubbles: true, cancelable: true});
  row.dispatchEvent(wheel);
  if (!wheel.defaultPrevented) throw new Error('Shift-wheel left native scrolling enabled');
  const deadline = view.performance.now() + 2500;
  let previous = start;
  let lastMovement = view.performance.now();
  while (true) {
    signal.throwIfAborted();
    const now = view.performance.now();
    const current = direction * row.scrollLeft;
    if (current !== previous) {
      previous = current;
      lastMovement = now;
    } else if (current > start && now - lastMovement >= 200) {
      if (Math.abs(current - start - notch) >= 0.5) throw new Error('Shift-wheel did not scroll the row by one notch');
      return;
    }
    if (now >= deadline) throw new Error('Shift-wheel scrolling never settled');
    await new Promise<void>(resolve => view.requestAnimationFrame(() => resolve()));
  }
};

export const replaySnapPaging: Replay = async (canvas, signal) => {
  const row = await carouselScroller(canvas, signal);
  const next = await carouselNext(canvas, signal);
  const view = viewOf(canvas);
  const items = Array.from(row.children) as HTMLElement[];
  const rtl = view.getComputedStyle(row).direction === 'rtl';
  const start = row.getBoundingClientRect();
  const end = row.scrollWidth - row.clientWidth;
  const stops = items.map(item => {
    const box = item.getBoundingClientRect();
    const offset = rtl ? start.right - box.right : box.left - start.left;
    return Math.min(offset + Math.abs(row.scrollLeft), end);
  });
  const usesPaging = row.closest('[data-carousel-paging-mode]')?.getAttribute('data-carousel-paging-mode') !== 'snap';
  next.click();
  let animated = false;
  let composited = false;
  const began = view.performance.now();
  while (true) {
    signal.throwIfAborted();
    // Web Animations can set translate without writing to the inline style.
    const held = items.some(item => view.getComputedStyle(item).translate !== 'none');
    const layered = items.some(item => item.style.willChange !== '');
    animated ||= held;
    composited ||= held && layered;
    const elapsed = view.performance.now() - began;
    if (elapsed >= 700 && !held) {
      const current = Math.abs(row.scrollLeft);
      if (usesPaging && !view.matchMedia('(prefers-reduced-motion: reduce)').matches && (!animated || !composited)) {
        throw new Error('Scroll right did not use the paging animation');
      }
      if (current <= 0.5 || !stops.some(stop => Math.abs(stop - current) < 0.5)) {
        throw new Error('The paging animation did not hand back at a snap stop');
      }
      if (!layered) return;
    }
    if (elapsed >= 2700) throw new Error('The paging animation did not release its item layers');
    await new Promise<void>(resolve => view.requestAnimationFrame(() => resolve()));
  }
};

export const replayExposedOffscreenSlide: Replay = async (canvas, signal) => {
  const row = await carouselScroller(canvas, signal);
  const slide = await waitForStoryElement(canvas, signal,
    () => row.querySelector<HTMLElement>('[role="group"][aria-label="Slide 4 of 4"]'));
  const rtl = viewOf(canvas).getComputedStyle(row).direction === 'rtl';
  const slideBox = slide.getBoundingClientRect();
  const rowBox = row.getBoundingClientRect();
  const isBeyondEnd = rtl ? slideBox.right <= rowBox.left : slideBox.left >= rowBox.right;
  if (!visible(slide) || !isBeyondEnd) {
    throw new Error('The fourth slide must remain exposed beyond the scroll viewport');
  }
};

export const replayNextControlFocus: Replay = async (canvas, signal) => {
  const row = await carouselScroller(canvas, signal);
  const next = await carouselNext(canvas, signal);
  const before = row.scrollLeft;
  next.focus();
  next.click();
  await waitForStoryElement(canvas, signal, () => row.scrollLeft !== before ? row : undefined);
  if (canvas.ownerDocument.activeElement !== next || next.matches(':disabled, [aria-disabled="true"]')) {
    throw new Error('The next control must stay enabled and retain focus after scrolling');
  }
};
