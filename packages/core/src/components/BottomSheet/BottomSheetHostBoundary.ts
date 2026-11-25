// Copyright (c) Meta Platforms, Inc. and affiliates.
// Ported from @astryxdesign/core@0.7.17 src/BottomSheet/BottomSheetHostContext.ts.

import {computed, defineComponent, provide, type ComputedRef} from 'vue';
import {createSharedContext} from '../../utils/sharedContext';
import {BottomSheetEscapeContext} from './bottomSheetEscape';

export const BottomSheetHostContext = createSharedContext<ComputedRef<boolean> | null>(
  'BottomSheetHostContext', 1, null,
);

export const BottomSheetHostBoundary = defineComponent({
  name: 'AstryxBottomSheetHostBoundary',
  props: {isOpen: Boolean},
  setup(props, {slots}) {
    BottomSheetHostContext.provide(computed(() => props.isOpen));
    provide(BottomSheetEscapeContext, true);
    return () => slots.default?.();
  },
});
