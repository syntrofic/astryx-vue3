// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapts DateInput's useScrollSettle and inline useOwnScrollGesture to Vue.

const SCROLL_QUIET_MS = 220;
const AXIS_LOCK_SLOP = 6;
const VERTICAL_DOMINANCE = 2;
const SWIPE_DISTANCE = 32;

interface MonthScrollObservers {
  onSettle: () => void;
  onTouchStart: () => void;
  onUserInput: () => void;
  onSwipe: (direction: 1 | -1) => void;
}

/** Watch native scrolling without taking over its momentum or snap. */
export function observeMonthScroll(
  element: HTMLElement,
  {onSettle, onTouchStart, onUserInput, onSwipe}: MonthScrollObservers,
): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let touching = false;
  let settled = false;
  let claimed: boolean | null = null;
  let startX = 0;
  let startY = 0;
  let lastX = 0;
  let offsetAtStart = 0;
  let didPan = false;

  function settle(): void {
    if (settled || touching) return;
    settled = true;
    clearTimeout(timer);
    onSettle();
  }

  function arm(): void {
    clearTimeout(timer);
    timer = setTimeout(settle, SCROLL_QUIET_MS);
  }

  function onScroll(): void {
    settled = false;
    arm();
  }

  function touchStart(event: TouchEvent): void {
    touching = true;
    settled = false;
    clearTimeout(timer);
    onUserInput();
    onTouchStart();
    const touch = event.touches[0];
    startX = touch?.clientX ?? 0;
    startY = touch?.clientY ?? 0;
    lastX = startX;
    offsetAtStart = element.scrollLeft;
    claimed = null;
    didPan = false;
  }

  function touchMove(event: TouchEvent): void {
    const touch = event.touches[0];
    if (touch == null || claimed === false) return;
    if (claimed == null) {
      const dx = Math.abs(touch.clientX - startX);
      const dy = Math.abs(touch.clientY - startY);
      if (Math.max(dx, dy) < AXIS_LOCK_SLOP) return;
      claimed = dy <= dx * VERTICAL_DOMINANCE;
      if (!claimed) return;
    }
    lastX = touch.clientX;
    didPan ||= Math.abs(element.scrollLeft - offsetAtStart) >= 1;
    event.stopPropagation();
  }

  function touchEnd(): void {
    if (claimed === true && !didPan && Math.abs(lastX - startX) >= SWIPE_DISTANCE) {
      onSwipe(lastX < startX ? 1 : -1);
    }
    claimed = null;
    touching = false;
    arm();
  }

  element.addEventListener('scroll', onScroll, {passive: true});
  element.addEventListener('scrollend', settle);
  element.addEventListener('touchstart', touchStart, {passive: true});
  element.addEventListener('touchmove', touchMove, {passive: true});
  element.addEventListener('touchend', touchEnd, {passive: true});
  element.addEventListener('touchcancel', touchEnd, {passive: true});
  element.addEventListener('wheel', onUserInput, {passive: true});
  element.addEventListener('pointerdown', onUserInput, {passive: true});
  element.addEventListener('keydown', onUserInput, {capture: true, passive: true});

  return () => {
    clearTimeout(timer);
    element.removeEventListener('scroll', onScroll);
    element.removeEventListener('scrollend', settle);
    element.removeEventListener('touchstart', touchStart);
    element.removeEventListener('touchmove', touchMove);
    element.removeEventListener('touchend', touchEnd);
    element.removeEventListener('touchcancel', touchEnd);
    element.removeEventListener('wheel', onUserInput);
    element.removeEventListener('pointerdown', onUserInput);
    element.removeEventListener('keydown', onUserInput, true);
  };
}
