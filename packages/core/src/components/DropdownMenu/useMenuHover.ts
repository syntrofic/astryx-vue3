// Copyright (c) Meta Platforms, Inc. and affiliates.

import {nextTick, onScopeDispose, shallowRef, toValue, watch, type MaybeRefOrGetter, type Ref, type ShallowRef} from 'vue';
import {containsAlongFlatTree, deepActiveElementFor} from '../../composables/flatTree';
import {useMediaQuery} from '../../composables/useMediaQuery';
import {focusForLastInput} from '../../utils/focusReturn';
import {useMenuKeyboard} from './useMenuKeyboard';

const DEFAULT_CLICK_GUARD_MS = 500;

/**
 * How long after a close a mouseenter on the trigger is ignored. A panel over
 * its own trigger puts the trigger back under a still pointer when it closes,
 * and the browser fires a new mouseenter. A time limit, not a one-shot flag,
 * lets a later re-hover open the menu. A real mouseleave clears it early.
 */
const REOPEN_SUPPRESS_MS = 300;

/**
 * Slack added to the flyout's near edge when building the safe triangle, so a
 * pointer skimming the edge's corners still counts as heading for the flyout.
 */
const SAFE_TRIANGLE_PADDING_PX = 8;

interface Point {
  x: number;
  y: number;
}

interface EdgeRect {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

function sign(p1: Point, p2: Point, p3: Point): number {
  return (p1.x - p3.x) * (p2.y - p3.y) - (p2.x - p3.x) * (p1.y - p3.y);
}

function isPointInTriangle(p: Point, a: Point, b: Point, c: Point): boolean {
  const d1 = sign(p, a, b);
  const d2 = sign(p, b, c);
  const d3 = sign(p, c, a);
  const hasNegative = d1 < 0 || d2 < 0 || d3 < 0;
  const hasPositive = d1 > 0 || d2 > 0 || d3 > 0;
  return !(hasNegative && hasPositive);
}

/**
 * Whether `point` lies inside the safe triangle from `origin` (where the
 * pointer left the trigger row) to the flyout's NEAR edge — the edge of
 * `flyout` facing the origin. A pointer travelling inside it is heading for
 * the flyout, so the flyout must stay open. Exported for unit tests.
 */
export function isPointInSafeTriangle(
  point: Point,
  origin: Point,
  flyout: EdgeRect,
): boolean {
  const pad = SAFE_TRIANGLE_PADDING_PX;
  let edgeStart: Point;
  let edgeEnd: Point;
  if (origin.x <= flyout.left) {
    edgeStart = {x: flyout.left, y: flyout.top - pad};
    edgeEnd = {x: flyout.left, y: flyout.bottom + pad};
  } else if (origin.x >= flyout.right) {
    edgeStart = {x: flyout.right, y: flyout.top - pad};
    edgeEnd = {x: flyout.right, y: flyout.bottom + pad};
  } else if (origin.y <= flyout.top) {
    edgeStart = {x: flyout.left - pad, y: flyout.top};
    edgeEnd = {x: flyout.right + pad, y: flyout.top};
  } else if (origin.y >= flyout.bottom) {
    edgeStart = {x: flyout.left - pad, y: flyout.bottom};
    edgeEnd = {x: flyout.right + pad, y: flyout.bottom};
  } else {
    // The origin is over the flyout itself: nothing to travel toward.
    return false;
  }
  return isPointInTriangle(point, origin, edgeStart, edgeEnd);
}

export interface UseMenuHoverOptions {
  show: (options?: {skipAutoFocus?: boolean}) => void;
  hide: () => void;
  isOpen: boolean;
  isEnabled: boolean;
  showDelay?: number;
  hideDelay?: number;
  clickGuardMs?: number;
  itemSelector?: string;
  popoverId?: string;
  ownsFocus?: boolean;
  flyoutRef?: Readonly<Ref<HTMLElement | null>>;
}

export function useMenuHover<T extends HTMLElement = HTMLElement>(
  input: MaybeRefOrGetter<UseMenuHoverOptions>,
) {
  const hasHover = useMediaQuery('(hover: hover)');
  // 显式标注：shallowRef 的条件返回类型对未解析的泛型 T 退化为 any，
  // 泛型元素上的 querySelector<HTMLElement> 因此报 TS2347。
  const menuRef: ShallowRef<T | null> = shallowRef(null);
  const trigger = shallowRef<HTMLElement | null>(null);
  let showTimer: ReturnType<typeof setTimeout> | undefined;
  let hideTimer: ReturnType<typeof setTimeout> | undefined;
  let cleanupPointer: (() => void) | undefined;
  let hoverMode = false;
  let openedAt = 0;
  let closedAt = 0;
  const options = () => toValue(input);
  const keyboard = useMenuKeyboard({
    container: menuRef,
    rowSelector: options().itemSelector ?? '[role="menuitem"]',
    onEscape: close,
  });

  function clear(): void {
    clearTimeout(showTimer);
    clearTimeout(hideTimer);
    showTimer = undefined;
    hideTimer = undefined;
    cleanupPointer?.();
    cleanupPointer = undefined;
  }

  function focusFirst(): boolean {
    if (keyboard.focusFirst()) return true;
    const selector = options().itemSelector;
    if (!selector || menuRef.value?.matches('[role="menu"]')) return false;
    const first = menuRef.value?.querySelector<HTMLElement>(selector);
    first?.focus({preventScroll: true});
    return first != null;
  }

  function focusMenu(): void {
    if (!focusFirst()) menuRef.value?.focus({preventScroll: true});
  }

  function close(): void {
    clear();
    const menu = menuRef.value ?? options().flyoutRef?.value;
    const focusWasInside = containsAlongFlatTree(menu ?? null, deepActiveElementFor(menu));
    options().hide();
    if (focusWasInside && trigger.value) focusForLastInput(trigger.value, {preventScroll: true});
  }

  function confirmHoverOpen(): boolean {
    const guard = options().clickGuardMs ?? DEFAULT_CLICK_GUARD_MS;
    if (guard <= 0 || openedAt === 0 || Date.now() - openedAt >= guard) return false;
    hoverMode = false;
    openedAt = 0;
    clear();
    return true;
  }

  function click(event?: MouseEvent): void {
    const state = options();
    if (!state.isEnabled) return;
    if (state.popoverId) event?.preventDefault();
    clear();
    const fromKeyboard = event?.detail === 0;
    if (!state.isOpen || fromKeyboard || confirmHoverOpen()) {
      hoverMode = false;
      openedAt = closedAt = 0;
      const ownsFocus = state.ownsFocus !== false;
      if (!state.isOpen) state.show(ownsFocus ? {skipAutoFocus: true} : undefined);
      if (ownsFocus) void nextTick(focusMenu);
    } else {
      close();
    }
  }

  function enterTrigger(): void {
    const state = options();
    if (!state.isEnabled || !hasHover.value) return;
    if (closedAt > 0 && Date.now() - closedAt < REOPEN_SUPPRESS_MS) return;
    clear();
    if (state.isOpen) return;
    hoverMode = true;
    const openByHover = () => {
      if (!options().isEnabled || options().isOpen) return;
      openedAt = Date.now();
      options().show({skipAutoFocus: true});
    };
    const delay = state.showDelay ?? 150;
    if (delay > 0) showTimer = setTimeout(openByHover, delay);
    else openByHover();
  }

  function leave(event?: MouseEvent): void {
    closedAt = 0;
    if (!hoverMode) return;
    clear();
    const state = options();
    const menu = state.flyoutRef?.value ?? menuRef.value;
    const rect = menu?.getBoundingClientRect();
    const apex = event ? {x: event.clientX, y: event.clientY} : null;
    let last = apex;
    let tracking = Boolean(apex && rect && rect.width > 0 && rect.height > 0 && state.isOpen);
    const inside = (point: Point) => apex != null && rect != null && isPointInSafeTriangle(point, apex, rect);

    function scheduleHide(): void {
      clearTimeout(hideTimer);
      hideTimer = setTimeout(() => {
        if (tracking && last && inside(last)) {
          scheduleHide();
          return;
        }
        clear();
        options().hide();
      }, state.hideDelay ?? 200);
    }
    scheduleHide();

    if (tracking && menu) {
      const doc = menu.ownerDocument;
      const move = (event: PointerEvent) => {
        last = {x: event.clientX, y: event.clientY};
        if (inside(last)) {
          scheduleHide();
        } else {
          tracking = false;
          cleanupPointer?.();
          cleanupPointer = undefined;
        }
      };
      doc.addEventListener('pointermove', move, true);
      cleanupPointer = () => doc.removeEventListener('pointermove', move, true);
    }
  }

  watch(() => options().isEnabled, enabled => { if (!enabled) clear(); }, {flush: 'sync'});
  watch(() => options().isOpen, open => {
    if (open) return;
    clear();
    hoverMode = false;
    openedAt = 0;
    closedAt = Date.now();
  }, {flush: 'sync'});
  onScopeDispose(clear);

  return {
    triggerProps: {
      onClick: click,
      onMouseEnter: enterTrigger,
      onMouseLeave: leave,
      get popoverTarget() { return options().isEnabled ? options().popoverId : undefined; },
    },
    contentProps: {
      onMouseEnter: clear,
      onMouseLeave: leave,
      onKeyDown: (event: KeyboardEvent) => {
        if (options().isEnabled && !event.defaultPrevented) keyboard.onKeyDown(event);
      },
    },
    menuRef,
    focusFirst,
    focusMenu,
    confirmHoverOpen,
    close,
    setTriggerEl: (element: HTMLElement | null) => { trigger.value = element; },
    cancel: clear,
  };
}
