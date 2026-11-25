<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {nextTick, shallowRef, watch} from 'vue';
import {BottomSheet} from '../BottomSheet';
import {Heading} from '../Heading';
import {Section} from '../Section';

const props = defineProps<{
  open: boolean;
  label: string;
  finalFocusRef: {current: HTMLElement | null};
  initialFocusRef: {current: HTMLElement | null};
}>();
const emit = defineEmits<{
  openChange: [open: boolean];
  settled: [];
}>();

const sheet = shallowRef<InstanceType<typeof BottomSheet> | null>(null);
watch(() => props.open, (open, _previous, onCleanup) => {
  if (typeof window === 'undefined') return;
  if (open) {
    let frame: number | undefined;
    let cancelled = false;
    void nextTick(() => {
      if (cancelled) return;
      frame = requestAnimationFrame(() => props.initialFocusRef.current?.focus({preventScroll: true}));
    });
    onCleanup(() => {
      cancelled = true;
      if (frame !== undefined) cancelAnimationFrame(frame);
    });
    return;
  }
  const dialog = sheet.value?.dialogEl;
  const settled = () => {
    if (!props.open) emit('settled');
  };
  if (dialog?.open) {
    dialog.addEventListener('close', settled, {once: true});
    onCleanup(() => dialog.removeEventListener('close', settled));
  } else {
    settled();
  }
}, {immediate: true, flush: 'post'});
</script>

<template>
  <BottomSheet
    ref="sheet"
    :is-open="open"
    :label="label"
    :final-focus-ref="finalFocusRef"
    height="hug"
    purpose="info"
    @open-change="emit('openChange', $event)">
    <Section :padding-block-start="4" :padding-block-end="0" :padding-inline="1">
      <div class="astryx-selector__sheet-content">
        <Heading :level="3" class="astryx-selector__sheet-heading">{{ label }}</Heading>
        <slot />
      </div>
    </Section>
  </BottomSheet>
</template>

<style>
@layer astryx-base {
  .astryx-selector__sheet-content {
    width: 100%;
  }

  .astryx-selector__sheet-heading {
    margin-block-end: var(--spacing-2);
    margin-inline: var(--spacing-3);
  }
}
</style>
