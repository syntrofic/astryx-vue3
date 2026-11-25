// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Lab v0.7.17 (MIT).

import {computed, nextTick, onMounted, onScopeDispose, ref, toValue, watch, type ComputedRef, type MaybeRefOrGetter} from 'vue';
import {useAnnounce} from '@syntrofic/core';
import {useCommittedRef} from '@syntrofic/core/composables';
import {
  INITIAL_REFRESH_STATE,
  reduceRefresh,
  type RefreshEvent,
} from './refreshModel';
import {useRefreshTouchController} from './refreshTouchController';

export {REFRESH_REVEAL_VAR} from './refreshIndicator';

export interface UseRefreshControlOptions {
  /** Called by a pull or refresh(). A returned promise owns uncontrolled busy state. */
  onRefresh?: () => unknown;
  /** Controlled refresh state. Leave undefined to let onRefresh control duration. */
  isRefreshing?: MaybeRefOrGetter<boolean | undefined>;
  /** Disable new pulls. A refresh in progress keeps running. */
  isDisabled?: MaybeRefOrGetter<boolean>;
  /** Optional polite announcement when a refresh starts. */
  announce?: MaybeRefOrGetter<string | undefined>;
}

export interface UseRefreshControlResult {
  /** Callback ref for the wrapper inside the app's scrolling element. */
  contentRef: (element: HTMLElement | null) => void;
  /** Callback ref for the indicator band. Its progress is REFRESH_REVEAL_VAR. */
  indicatorRef: (element: HTMLElement | null) => void;
  isRefreshing: ComputedRef<boolean>;
  /** Starts a refresh without a gesture. */
  refresh: () => void;
}

export function useRefreshControl(
  options: MaybeRefOrGetter<UseRefreshControlOptions> = {},
): UseRefreshControlResult {
  const say = useAnnounce();
  const busy = ref(false);
  const controlled = () => toValue(toValue(options).isRefreshing);
  const latest = useCommittedRef(() => {
    const current = toValue(options);
    return {
      onRefresh: current.onRefresh,
      isControlled: toValue(current.isRefreshing) !== undefined,
      isDisabled: toValue(current.isDisabled),
      announcement: toValue(current.announce),
    };
  });
  const model = {current: INITIAL_REFRESH_STATE};
  let refreshToken = 0;

  const touch = useRefreshTouchController({
    isPullEnabled: () => !latest.value.isDisabled,
    model,
    dispatchRef: {current: dispatch},
  });

  function callHandler() {
    const token = ++refreshToken;
    const {isControlled, onRefresh} = latest.value;
    const settle = () => {
      if (token === refreshToken) dispatch({type: 'end'});
    };
    let result: unknown;
    try {
      result = onRefresh?.();
    } catch (error) {
      settle();
      throw error;
    }
    if (isControlled) {
      void Promise.resolve(result).catch(() => {});
      void nextTick(() => {
        if (controlled() === false) settle();
      });
      return;
    }
    void Promise.resolve(result).then(settle, settle);
  }

  function dispatch(event: RefreshEvent) {
    const next = reduceRefresh(model.current, event);
    model.current = next.state;
    for (const effect of next.effects) {
      switch (effect.type) {
        case 'trigger':
        case 'begin': {
          busy.value = true;
          const {announcement} = latest.value;
          if (effect.type === 'trigger') touch.trigger();
          if (announcement) say(announcement);
          if (effect.type === 'begin') touch.begin();
          if (effect.type === 'trigger' || effect.callHandler) callHandler();
          break;
        }
        case 'settle':
          touch.settle(effect.to);
          break;
        case 'end':
          busy.value = false;
          touch.end();
          break;
      }
    }
  }

  function syncControlled(value: boolean | undefined) {
    if (value !== undefined) dispatch(value ? {type: 'begin', source: 'program'} : {type: 'end'});
  }

  onMounted(() => syncControlled(controlled()));
  watch(controlled, syncControlled, {flush: 'post'});
  onScopeDispose(() => { refreshToken++; });

  return {
    contentRef: touch.contentRef,
    indicatorRef: touch.indicatorRef,
    isRefreshing: computed(() => controlled() ?? busy.value),
    refresh: () => dispatch({type: 'begin', source: 'user'}),
  };
}
