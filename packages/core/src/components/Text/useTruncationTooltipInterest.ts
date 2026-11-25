// Copyright (c) Meta Platforms, Inc. and affiliates.

import {onScopeDispose, readonly, ref, shallowRef, toValue, watch, type MaybeRefOrGetter, type Ref} from 'vue';
import {isElement, isHTMLElement} from '../../composables/nodeType';
import type {TooltipPresentInterest, TooltipPresentInterestState} from '../Tooltip/tooltipPresentInterest';

type TooltipInterestKind = NonNullable<TooltipPresentInterest>;

type TooltipComponent = typeof import('../Tooltip/Tooltip.vue')['default'];
let loadedTooltip: TooltipComponent | null = null;
let loadingTooltip: Promise<TooltipComponent> | undefined;
function loadTooltip(): Promise<TooltipComponent> {
  loadingTooltip ??= import('../Tooltip/Tooltip.vue').then(({default: component}) => {
    loadedTooltip = component;
    return component;
  }, (error: unknown) => {
    loadingTooltip = undefined;
    throw error;
  });
  return loadingTooltip;
}

export interface TruncationTooltipInterest {
  readonly isWanted: Readonly<Ref<boolean>>;
  readonly tooltip: Readonly<Ref<TooltipComponent | null>>;
  readonly interestRef: {current: TooltipPresentInterestState};
  readonly onPointerEnter: (event: PointerEvent) => void;
  readonly onPointerLeave: (event: PointerEvent) => void;
  readonly onPointerDown: (event: PointerEvent) => void;
  readonly onFocus: (event: FocusEvent) => void;
  readonly onBlur: (event: FocusEvent) => void;
}

/** Keep the first interaction until the tooltip attaches its own listeners. */
export function useTruncationTooltipInterest(enabled: MaybeRefOrGetter<boolean>): TruncationTooltipInterest {
  const isEnabled = () => toValue(enabled);
  const isWanted = ref(false);
  const tooltip = shallowRef(loadedTooltip);
  const interestRef = {current: {interest: null, tapEvent: null, isRead: false} as TooltipPresentInterestState};
  let endPress: (() => void) | undefined;

  function want(interest: TooltipInterestKind, tapEvent: Event | null = null): void {
    const state = interestRef.current;
    if (!isEnabled() || state.isRead) return;
    state.interest = interest;
    state.tapEvent = tapEvent;
    isWanted.value = true;
    if (!tooltip.value) {
      void loadTooltip().then(component => { tooltip.value = component; }, () => {});
    }
  }

  function forget(interest: TooltipInterestKind): void {
    const state = interestRef.current;
    if (!state.isRead && state.interest === interest) state.interest = null;
  }

  function onPointerDown(event: PointerEvent): void {
    endPress?.();
    if (!isEnabled() || interestRef.current.isRead) return;
    if (event.pointerType !== 'touch' && event.pointerType !== 'pen') {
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

  watch(isEnabled, enabled => { if (!enabled) endPress?.(); });
  onScopeDispose(() => endPress?.());

  return {
    isWanted: readonly(isWanted),
    tooltip,
    interestRef,
    onPointerEnter(event) {
      if (event.pointerType !== 'touch') want('hover');
    },
    onPointerLeave: () => forget('hover'),
    onPointerDown,
    onFocus(event) {
      if (!endPress && isElement(event.target) && event.target.matches(':focus-visible')) {
        want('focus');
      }
    },
    onBlur: () => forget('focus'),
  };
}
