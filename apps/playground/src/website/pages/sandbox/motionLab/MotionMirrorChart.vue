<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.

import {onBeforeUnmount, onMounted, useTemplateRef, watch} from 'vue';
import {useMotionLab} from './motionLabStore';
import {bezierAt, parseBezier} from './spring';

const props = defineProps<{mode: 'before' | 'after'}>();
const {rawToken, reducedMotion, scaledMs, replayNonce, isLooping} = useMotionLab();
const canvas = useTemplateRef<HTMLCanvasElement>('canvas');
const datasets: readonly (readonly number[])[] = [
  [0.42, 0.66, 0.28, 0.81, 0.55, 0.35, 0.72],
  [0.68, 0.31, 0.74, 0.44, 0.86, 0.52, 0.29],
  [0.24, 0.58, 0.9, 0.36, 0.61, 0.79, 0.47],
];
let current = datasets[0]!;
let datasetIndex = 1;
let frame = 0;
const height = 132;

function draw(values: readonly number[]) {
  const element = canvas.value;
  const view = element?.ownerDocument.defaultView;
  if (!element || !view) return;
  const ratio = view.devicePixelRatio || 1;
  const width = element.clientWidth || 280;
  const pixelWidth = Math.round(width * ratio);
  const pixelHeight = Math.round(height * ratio);
  if (element.width !== pixelWidth || element.height !== pixelHeight) {
    element.width = pixelWidth;
    element.height = pixelHeight;
  }
  const context = element.getContext('2d');
  if (!context) return;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, width, height);
  context.fillStyle = view.getComputedStyle(element).color;
  const gap = 8;
  const barWidth = (width - gap * (values.length - 1)) / values.length;
  values.forEach((value, index) => {
    const barHeight = Math.max(2, value * (height - 6));
    context.fillRect(index * (barWidth + gap), height - barHeight, barWidth, barHeight);
  });
}

function advance() {
  const next = datasets[datasetIndex++ % datasets.length]!;
  const from = current;
  window.cancelAnimationFrame(frame);
  if (props.mode === 'before' || reducedMotion.value !== 'off') {
    current = next;
    draw(next);
    return;
  }
  const ms = Math.max(1, scaledMs('--duration-reveal'));
  const curve = parseBezier(rawToken('--ease-move'));
  const startedAt = performance.now();
  function step(now: number) {
    const progress = Math.min(1, (now - startedAt) / ms);
    const eased = bezierAt(curve, progress);
    draw(next.map((target, index) => {
      const start = from[index] ?? target;
      return start + (target - start) * eased;
    }));
    if (progress < 1) frame = window.requestAnimationFrame(step);
    else current = next;
  }
  frame = window.requestAnimationFrame(step);
}

onMounted(() => watch(
  [replayNonce, isLooping, reducedMotion, () => scaledMs('--duration-reveal')],
  (_, __, onCleanup) => {
    advance();
    if (!isLooping.value) return;
    const period = Math.max(700, scaledMs('--duration-reveal') + 1300);
    const timer = window.setInterval(advance, period);
    onCleanup(() => window.clearInterval(timer));
  },
  {immediate: true},
));
onBeforeUnmount(() => window.cancelAnimationFrame(frame));
</script>

<template>
  <canvas ref="canvas" class="motion-mirror-chart" role="img"
    :aria-label="mode === 'before' ? 'Bar chart whose values change instantly' : 'Bar chart whose values interpolate over the reveal duration'" />
</template>

<style scoped>
.motion-mirror-chart { display: block; width: 100%; height: 132px; color: var(--color-brand); }
</style>
