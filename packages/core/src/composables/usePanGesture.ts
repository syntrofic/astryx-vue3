// Copyright (c) Meta Platforms, Inc. and affiliates.
import {getCurrentInstance, onMounted, shallowRef, toValue, watch, type MaybeRefOrGetter} from 'vue';
import {createPanGesture, type PanGestureOptions} from './gestures/createPanGesture';
import {useCommittedRef} from './useCommittedRef';

/** Report drag samples without scheduling a component render. */
export function usePanGesture(
  element: MaybeRefOrGetter<Element | null | undefined>,
  options: MaybeRefOrGetter<PanGestureOptions>,
): void {
  const onPan = useCommittedRef(() => toValue(options).onPan);
  const mounted = shallowRef(getCurrentInstance() == null);
  if (!mounted.value) {
    onMounted(() => { mounted.value = true; });
  }
  watch(
    [mounted, () => toValue(element), () => toValue(options).axis],
    ([isMounted, target, axis], _previous, onCleanup) => {
      if (!isMounted || !target) return;
      let active = true;
      const gesture = createPanGesture(target, {
        axis,
        onPan: event => {
          if (active) onPan.value(event);
        },
      });
      onCleanup(() => {
        active = false;
        gesture.destroy();
      });
    },
    {immediate: true, flush: 'post'},
  );
}
