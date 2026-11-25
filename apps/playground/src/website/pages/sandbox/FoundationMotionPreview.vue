<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed, onMounted, onUnmounted, ref} from 'vue';
import {HStack} from '@syntrofic/core/Stack';

const props = defineProps<{kind: 'duration' | 'easing'; value: string}>();
const animate = ref(false);
const progress = ref(0);
let interval: ReturnType<typeof setInterval> | undefined;
let animationFrame = 0;
let startedAt: number | undefined;
let motionPreference: MediaQueryList | undefined;
const points = computed(() => props.value.match(/^cubic-bezier\(\s*([\d.]+)\s*,\s*([-\d.]+)\s*,\s*([\d.]+)\s*,\s*([-\d.]+)\s*\)$/)?.slice(1).map(Number));
const curve = computed(() => {
  if (!points.value) return '';
  const [x1 = 0, y1 = 0, x2 = 1, y2 = 1] = points.value;
  return `M 0 1 C ${x1} ${1 - y1}, ${x2} ${1 - y2}, 1 0`;
});
const eased = computed(() => {
  if (!points.value) return progress.value;
  const [x1 = 0, y1 = 0, x2 = 1, y2 = 1] = points.value;
  const sample = (s: number, p1: number, p2: number) => 3 * (1 - s) ** 2 * s * p1 + 3 * (1 - s) * s ** 2 * p2 + s ** 3;
  let low = 0;
  let high = 1;
  for (let index = 0; index < 16; index++) {
    const mid = (low + high) / 2;
    if (sample(mid, x1, x2) < progress.value) low = mid;
    else high = mid;
  }
  return sample((low + high) / 2, y1, y2);
});

function tick(timestamp: number): void {
  startedAt ??= timestamp;
  progress.value = Math.min((timestamp - startedAt) % 2000 / 1200, 1);
  animationFrame = requestAnimationFrame(tick);
}
function stop(): void {
  if (interval !== undefined) clearInterval(interval);
  cancelAnimationFrame(animationFrame);
  interval = undefined;
  startedAt = undefined;
}
function syncMotion(): void {
  stop();
  if (motionPreference?.matches) {
    animate.value = true;
    progress.value = 1;
  } else if (props.kind === 'duration') {
    animate.value = false;
    interval = setInterval(() => { animate.value = !animate.value; }, 2000);
  } else if (points.value) {
    progress.value = 0;
    animationFrame = requestAnimationFrame(tick);
  }
}

onMounted(() => {
  motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  motionPreference.addEventListener('change', syncMotion);
  syncMotion();
});
onUnmounted(() => {
  stop();
  motionPreference?.removeEventListener('change', syncMotion);
});
</script>

<template>
  <div v-if="kind === 'duration'" class="foundation-motion__track foundation-motion__track--duration" aria-hidden="true">
    <div class="foundation-motion__fill" :style="{width: animate ? '100%' : '0%', transitionDuration: value}" />
  </div>
  <HStack v-else-if="curve" :gap="2" align="center" aria-hidden="true">
    <svg width="32" height="24" viewBox="-0.12 -0.12 1.24 1.24" class="foundation-motion__curve">
      <path :d="curve" fill="none" stroke="var(--color-neutral)" :stroke-width="0.04" />
      <path :d="curve" fill="none" stroke="var(--color-accent)" :stroke-width="0.06" stroke-dasharray="1"
        :stroke-dashoffset="1 - progress" :path-length="1" />
      <circle :cx="progress" :cy="1 - eased" :r="0.06" fill="var(--color-accent)" />
    </svg>
    <div class="foundation-motion__track">
      <div class="foundation-motion__dot" :style="{left: `${eased * 100}%`}" />
    </div>
  </HStack>
</template>

<style scoped>
.foundation-motion__track { position: relative; flex-shrink: 0; width: 40px; height: 8px; border-radius: var(--radius-element); background: var(--color-neutral); }
.foundation-motion__track--duration { overflow: hidden; }
.foundation-motion__fill { height: 100%; border-radius: var(--radius-element); background: var(--color-accent); transition-property: width; transition-timing-function: ease; }
.foundation-motion__curve { flex-shrink: 0; }
.foundation-motion__dot { position: absolute; top: 0; width: 8px; height: 8px; border-radius: var(--radius-full); background: var(--color-accent); transform: translateX(-50%); }
@media (prefers-reduced-motion: reduce) {
  .foundation-motion__fill { transition-property: none; }
}
</style>
