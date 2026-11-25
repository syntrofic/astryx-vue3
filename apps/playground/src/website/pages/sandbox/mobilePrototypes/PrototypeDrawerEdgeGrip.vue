<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Sandbox 0.7.17 (MIT).
const props = withDefaults(defineProps<{side?: 'start' | 'end'}>(), {side: 'start'});
const emit = defineEmits<{open: []}>();
let pointer = -1;
let origin = 0;
function down(event: PointerEvent) {
  if (pointer !== -1 || event.button > 0) return;
  pointer = event.pointerId;
  origin = event.clientX;
  (event.currentTarget as HTMLElement).setPointerCapture?.(pointer);
}
function move(event: PointerEvent) {
  if (pointer !== event.pointerId) return;
  if ((event.clientX - origin) * (props.side === 'start' ? 1 : -1) > 12) {
    pointer = -1;
    emit('open');
  }
}
function end(event: PointerEvent) {
  if (pointer === event.pointerId) pointer = -1;
}
</script>

<template>
  <div class="prototype-edge-grip" :class="{'prototype-edge-grip--end': side === 'end'}" aria-hidden="true" @pointerdown="down" @pointermove="move" @pointerup="end" @pointercancel="end"><span /></div>
</template>

<style scoped>
.prototype-edge-grip { position: absolute; inset: 44px auto 28px 0; width: 20px; z-index: 9; display: flex; align-items: center; justify-content: flex-start; touch-action: pan-y; }
.prototype-edge-grip--end { left: auto; right: 0; justify-content: flex-end; }
.prototype-edge-grip span { width: 4px; height: 48px; margin: 3px; border-radius: 999px; background: var(--color-border-emphasized); opacity: .6; }
</style>
