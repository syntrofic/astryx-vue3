<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {onBeforeUnmount, provide, ref, useTemplateRef, watch} from 'vue';
import {tourContext} from './TourContext';
import type {LegacyTourProps} from './Tour.types';

const props = defineProps<LegacyTourProps>();
const owner = useTemplateRef<HTMLElement>('owner');
const steps = ref<string[]>([]);
const index = ref(0);
let opener: HTMLElement | null = null;
let isMounted = true;

watch([() => props.isActive, owner], ([active, marker]) => {
  if (!active) index.value = 0;
  if (active && marker) {
    const doc = marker.ownerDocument;
    const focused = doc.activeElement;
    const Element = doc.defaultView?.HTMLElement;
    opener = Element && focused instanceof Element && focused !== doc.body ? focused : null;
  }
}, {flush: 'sync'});

onBeforeUnmount(() => { isMounted = false; });

provide(tourContext, {
  registerStep(id) {
    if (!steps.value.includes(id)) steps.value = [...steps.value, id];
    return () => { steps.value = steps.value.filter(step => step !== id); };
  },
  get activeStepId() { return isMounted && props.isActive ? steps.value[index.value] ?? null : null; },
  get activeStepIndex() { return index.value; },
  get stepCount() { return steps.value.length; },
  get isStepCountShown() { return props.isStepCountShown ?? false; },
  get hasBackdrop() { return props.hasBackdrop ?? false; },
  next() {
    if (index.value < steps.value.length - 1) index.value += 1;
    else props.onDismiss('complete');
  },
  previous() { if (index.value > 0) index.value -= 1; },
  dismiss(source) { props.onDismiss(source); },
  getOpener: () => opener,
});
</script>

<template>
  <span ref="owner" hidden />
  <slot />
</template>
