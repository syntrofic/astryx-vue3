<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, onMounted, onUnmounted, ref, watch} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Text} from '@syntrofic/core/Text';
import {useMotionLab} from './motionLabStore';
import styles from './MotionLab.module.css';

withDefaults(defineProps<{mode: 'before' | 'after'; label: string; triggerLabel: string; trigger?: 'hover' | 'click'; origin?: string}>(), {
  trigger: 'hover', origin: 'top center',
});
const {scaledMs, isLooping, replayNonce} = useMotionLab();
const mounted = ref(false);
const open = ref(false);
const stage = ref<HTMLElement | null>(null);
const source = ref<HTMLElement | null>(null);
const layer = ref<HTMLElement | null>(null);
const entryMs = computed(() => scaledMs('--duration-enter'));
let timer: ReturnType<typeof setTimeout> | undefined;

function place(): void {
  if (!stage.value || !source.value || !layer.value) return;
  const base = stage.value.getBoundingClientRect();
  const target = source.value.getBoundingClientRect();
  const inlineStart = getComputedStyle(stage.value).direction === 'rtl' ? base.right - target.right : target.left - base.left;
  layer.value.style.insetInlineStart = `${inlineStart}px`;
  layer.value.style.insetBlockStart = `${target.bottom - base.top + 8}px`;
}
function show(): void {
  place();
  open.value = true;
}
function cycle(): void {
  clearTimeout(timer);
  show();
  timer = setTimeout(() => { open.value = false; }, Math.max(700, entryMs.value + 600));
}
watch([mounted, isLooping, entryMs, replayNonce], ([ready, loop, ms, replay], previous, cleanup) => {
  if (!ready || (!loop && replay === previous?.[3])) return;
  cycle();
  const interval = loop ? setInterval(cycle, Math.max(2200, ms * 2 + 2000)) : undefined;
  cleanup(() => { clearInterval(interval); clearTimeout(timer); open.value = false; });
}, {immediate: true, flush: 'post'});
onMounted(() => {
  place();
  mounted.value = true;
  window.addEventListener('resize', place);
});
onUnmounted(() => {
  clearTimeout(timer);
  window.removeEventListener('resize', place);
});
</script>

<template>
  <div ref="stage" :class="styles.stage">
    <div ref="source" @pointerenter="trigger === 'hover' && show()" @pointerleave="trigger === 'hover' && (open = false)"
      @focusin="trigger === 'hover' && show()" @focusout="trigger === 'hover' && (open = false)"
      @click="trigger === 'click' && (open ? (open = false) : show())">
      <Button variant="secondary" size="sm" :label="triggerLabel" />
    </div>
    <div ref="layer" :data-open="open" :style="{'--layer-origin': origin}" :class="[styles.layer, mode === 'after' ? styles.layerAfter : styles.layerBefore]">
      <slot><Text type="supporting">{{ label }}</Text></slot>
    </div>
  </div>
</template>
