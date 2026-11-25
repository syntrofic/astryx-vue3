// Copyright (c) Meta Platforms, Inc. and affiliates.

import {computed, shallowRef, watch, type MaybeRefOrGetter, type Ref} from 'vue';
import {
  useAdaptivePresentation,
  type AdaptivePresentation,
  type ResolvedAdaptivePresentation,
} from '../../composables/useAdaptivePresentation';

/** Keep the opening's presentation until either the popover closes or the sheet exits. */
export function usePresentationHold(
  request: MaybeRefOrGetter<AdaptivePresentation>,
  open: Readonly<Ref<boolean>>,
) {
  const resolved = useAdaptivePresentation(request);
  const held = shallowRef<ResolvedAdaptivePresentation | null>(null);
  watch(open, next => {
    if (next) held.value = resolved.value;
    else if (held.value === 'popover') held.value = null;
  }, {immediate: true, flush: 'sync'});
  const usesSheet = computed(() => (held.value ?? resolved.value) === 'bottom-sheet');
  const isSheetPresented = computed(() => held.value === 'bottom-sheet');
  function releaseSheet(): void {
    if (!open.value) held.value = null;
  }
  return {usesSheet, isSheetPresented, releaseSheet};
}
