<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed, onMounted, onUnmounted, ref} from 'vue';
import {VStack} from '@syntrofic/core/Stack';

const props = defineProps<{selector: string; useParent?: boolean; recommended?: boolean; show: boolean}>();
const root = ref<HTMLElement | null>(null);
const rect = ref<{x: number; y: number; width: number; height: number} | null>(null);
const minimum = 24;
let frame = 0;
let resize: ResizeObserver | undefined;
let mutation: MutationObserver | undefined;
let observedTarget: Element | null = null;

const box = computed(() => {
  if (!rect.value) return null;
  const {x, y, width, height} = rect.value;
  return {x, y, width: props.recommended ? Math.max(width, minimum) : width,
    height: props.recommended ? Math.max(height, minimum) : height};
});
const passes = computed(() => box.value != null && Math.min(box.value.width, box.value.height) >= minimum);

function measure(): void {
  if (!root.value) return;
  const target = root.value.querySelector(props.selector);
  const element = props.useParent ? target?.parentElement : target;
  if (observedTarget !== element) {
    if (observedTarget) resize?.unobserve(observedTarget);
    if (element) resize?.observe(element);
    observedTarget = element ?? null;
  }
  const bounds = element?.getBoundingClientRect();
  if (!bounds || !bounds.width || !bounds.height) {
    rect.value = null;
    return;
  }
  const origin = root.value.getBoundingClientRect();
  const next = {x: bounds.left - origin.left + bounds.width / 2, y: bounds.top - origin.top + bounds.height / 2,
    width: Math.round(bounds.width), height: Math.round(bounds.height)};
  if (!rect.value || Object.entries(next).some(([key, value]) => rect.value?.[key as keyof typeof next] !== value)) rect.value = next;
}

function schedule(): void {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(measure);
}

onMounted(() => {
  if (!root.value) return;
  if (typeof ResizeObserver !== 'undefined') {
    resize = new ResizeObserver(schedule);
    resize.observe(root.value);
  }
  mutation = new MutationObserver(schedule);
  mutation.observe(root.value, {childList: true, subtree: true, attributes: true});
  window.addEventListener('resize', schedule);
  schedule();
});
onUnmounted(() => {
  cancelAnimationFrame(frame);
  mutation?.disconnect();
  resize?.disconnect();
  window.removeEventListener('resize', schedule);
});
</script>

<template>
  <VStack :gap="1" align="center">
    <div ref="root" class="tap-target-overlay">
      <slot />
      <span v-if="show && box" aria-hidden="true" class="tap-target-overlay__box"
        :class="{'tap-target-overlay__box--passes': passes}"
        :style="{left: `${box.x}px`, top: `${box.y}px`, width: `${box.width}px`, height: `${box.height}px`}" />
    </div>
    <span class="tap-target-overlay__caption" :class="{'tap-target-overlay__caption--passes': passes}">
      {{ box ? `${box.width}×${box.height} — ${passes ? 'passes AA size' : 'under 24'}` : 'Target unavailable' }}
    </span>
  </VStack>
</template>

<style scoped>
.tap-target-overlay { position: relative; width: 100%; }
.tap-target-overlay__box { position: absolute; z-index: 5; pointer-events: none; transform: translate(-50%, -50%); border: 1.5px dashed rgb(248 81 73 / 90%); border-radius: 4px; background: rgb(248 81 73 / 16%); }
.tap-target-overlay__box--passes { border-color: rgb(46 160 67 / 90%); background: rgb(46 160 67 / 16%); }
.tap-target-overlay__caption { color: rgb(248 81 73 / 90%); font: 11px monospace; text-align: center; }
.tap-target-overlay__caption--passes { color: rgb(46 160 67 / 90%); }
</style>
