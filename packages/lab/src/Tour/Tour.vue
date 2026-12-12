<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, shallowRef, useAttrs} from 'vue';
import type {LegacyTourProps, TourProps} from './Tour.types';
import ControlledTour from './ControlledTour.vue';
import LegacyTour from './LegacyTour.vue';

defineOptions({inheritAttrs: false});
// Only the data-driven API contributes props to the Tour surface. The
// compatibility path accepts the slot controller through fallthrough attrs.
const props = withDefaults(defineProps<Partial<TourProps>>(), {hasScrollIntoView: true});
const attrs = useAttrs();
const controlled = computed(() => props.steps != null ? props as TourProps : null);
// Preserve fallthrough listeners and data attributes on every parent render.
// The public style prop has already been separated from Vue's fallthrough style.
function tourBindings(value: TourProps): TourProps {
  return {...attrs, ...value, style: value.style};
}
const legacy = computed(() => {
  const isActive = attrs.isActive ?? attrs['is-active'];
  const counter = attrs.isStepCountShown ?? attrs['is-step-count-shown'];
  return {
    isActive: isActive === '' || Boolean(isActive),
    isStepCountShown: counter === '' || Boolean(counter),
    hasBackdrop: props.hasBackdrop,
    onDismiss: attrs.onDismiss as LegacyTourProps['onDismiss'],
  };
});
const handle = shallowRef<InstanceType<typeof ControlledTour> | null>(null);
defineExpose({el: computed(() => handle.value?.el ?? null)});
</script>

<template>
  <ControlledTour v-if="controlled" ref="handle" v-bind="tourBindings(controlled)" />
  <LegacyTour v-else v-bind="legacy"><slot /></LegacyTour>
</template>
