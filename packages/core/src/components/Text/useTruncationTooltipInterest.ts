// Copyright (c) Meta Platforms, Inc. and affiliates.

import {onScopeDispose, readonly, ref, shallowRef, toValue, watch, watchPostEffect, type MaybeRefOrGetter, type Ref} from 'vue';
import {isElement, isHTMLElement} from '../../composables/nodeType';
import {holdMouseMoves, isMouseMove} from '../../utils/inputStream';
import {createModuleLoader} from '../../utils/moduleLoader';
import type {TooltipPresentInterest, TooltipPresentInterestState} from '../Tooltip/tooltipPresentInterest';

type TooltipInterestKind = NonNullable<TooltipPresentInterest>;

type TooltipComponent = typeof import('./TruncationTooltipSurface.vue')['default'];
const tooltipModule = createModuleLoader(async () => (await import('./TruncationTooltipSurface.vue')).default);
const afterPaint = createModuleLoader(async () => {
  if (typeof requestAnimationFrame === 'function') {
    await new Promise<void>(resolve => requestAnimationFrame(() => setTimeout(resolve, 0)));
  }
  return tooltipModule.load();
});

export interface TruncationTooltipInterest {
  readonly isWanted: Readonly<Ref<boolean>>;
  readonly tooltip: Readonly<Ref<TooltipComponent | null>>;
  readonly interestRef: {current: TooltipPresentInterestState};
  readonly onPointerEnter: (event: PointerEvent) => void;
  readonly onPointerMove: (event: PointerEvent) => void;
  readonly onPointerLeave: (event: PointerEvent) => void;
  readonly onPointerDown: (event: PointerEvent) => void;
  readonly onFocus: (event: FocusEvent) => void;
  readonly onBlur: (event: FocusEvent) => void;
}

/** Keep the first interaction until the tooltip attaches its own listeners. */
export function useTruncationTooltipInterest(
  enabled: MaybeRefOrGetter<boolean>,
  measure?: () => boolean,
  elementRef?: Ref<HTMLElement | null> | {current: HTMLElement | null},
): TruncationTooltipInterest {
  const isEnabled = () => toValue(enabled);
  const isWanted = ref(false);
  const tooltip = shallowRef(tooltipModule.loaded());
  const interestRef = {current: {interest: null, tapEvent: null, isRead: false} as TooltipPresentInterestState};
  let endPress: (() => void) | undefined;
  let hoverStarted = false;
  let hoverEnded = false;

  watchPostEffect(cleanup => {
    if (!isEnabled() && !measure) return;
    const element = elementRef && ('current' in elementRef ? elementRef.current : elementRef.value);
    const release = holdMouseMoves(element?.ownerDocument.defaultView);
    let current = true;
    if (!tooltip.value) {
      void (measure ? afterPaint : tooltipModule).load().then(loaded => {
        if (current) tooltip.value = loaded;
      }, () => {});
    }
    cleanup(() => { current = false; release(); });
  });

  function measureInterest(): boolean {
    if (!measure) return isEnabled();
    const truncated = measure();
    if (truncated && !isEnabled()) interestRef.current.isRead = false;
    return truncated;
  }

  function want(interest: TooltipInterestKind, tapEvent: Event | null = null): void {
    const state = interestRef.current;
    if (!measureInterest() || state.isRead) return;
    state.interest = interest;
    state.tapEvent = tapEvent;
    isWanted.value = true;
    if (!tooltip.value) {
      void tooltipModule.load().then(component => { tooltip.value = component; }, () => {});
    }
  }

  function forget(interest: TooltipInterestKind): void {
    const state = interestRef.current;
    if (!state.isRead && state.interest === interest) state.interest = null;
  }

  function onPointerDown(event: PointerEvent): void {
    endPress?.();
    if (!measureInterest() || interestRef.current.isRead) return;
    if (event.pointerType !== 'touch' && event.pointerType !== 'pen') {
      hoverEnded = true;
      forget('hover');
      return;
    }
    const trigger = event.currentTarget;
    if (!isHTMLElement(trigger) || event.isPrimary === false || event.button !== 0) return;
    const anchor = trigger;
    const document = anchor.ownerDocument;
    let finishTimer: ReturnType<typeof setTimeout> | undefined;
    function clear(): void {
      clearTimeout(finishTimer);
      anchor.removeEventListener('click', click, true);
      document.removeEventListener('pointercancel', cancel, true);
      document.removeEventListener('pointerup', release, true);
      endPress = undefined;
    }
    function click(tap: MouseEvent): void {
      if (tap.detail === 0) return;
      clear();
      want('tap', tap);
    }
    function cancel(pointer: PointerEvent): void {
      if (pointer.pointerId === event.pointerId) clear();
    }
    function release(pointer: PointerEvent): void {
      if (pointer.pointerId !== event.pointerId) return;
      finishTimer = setTimeout(clear, 400);
    }
    anchor.addEventListener('click', click, true);
    document.addEventListener('pointercancel', cancel, true);
    document.addEventListener('pointerup', release, true);
    endPress = clear;
  }

  watch(isEnabled, enabled => { if (!enabled && !measure) endPress?.(); });
  onScopeDispose(() => endPress?.());

  return {
    isWanted: readonly(isWanted),
    tooltip,
    interestRef,
    onPointerEnter(event) {
      // Existing 0.7.17 Text and LineClamp call this older spelling.
      if (!measure && !hoverEnded && event.pointerType !== 'touch') want('hover');
    },
    onPointerMove(event) {
      if (event.pointerType === 'touch' || hoverEnded || hoverStarted || !isMouseMove(event)) return;
      hoverStarted = true;
      want('hover');
    },
    onPointerLeave() {
      hoverEnded = false;
      hoverStarted = false;
      forget('hover');
    },
    onPointerDown,
    onFocus(event) {
      if (!endPress && isElement(event.target) && event.target.matches(':focus-visible')) {
        want('focus');
      }
    },
    onBlur: () => forget('focus'),
  };
}
