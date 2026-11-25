<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, ref, useId, useTemplateRef, watch} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import {bezierAt, formatBezier, parseBezier, plotPath, type BezierPoints} from './spring';
import styles from './MotionLab.module.css';

const props = withDefaults(defineProps<{
  value: string; size?: number; presets?: readonly (readonly [string, string])[];
}>(), {size: 176});
const emit = defineEmits<{change: [value: string]}>();
const pad = 22;
const yMin = -0.35;
const yMax = 1.35;
const handles = [0, 2] as const;
const points = ref<BezierPoints>(parseBezier(props.value));
const svg = useTemplateRef<SVGSVGElement>('svg');
const titleId = useId();
let dragging: {handle: 0 | 2; pointerId: number} | undefined;
watch(() => props.value, value => { if (!dragging) points.value = parseBezier(value); });
const range = computed(() => props.size - 2 * pad);
const x = (value: number) => pad + value * range.value;
const y = (value: number) => props.size - pad - ((value - yMin) / (yMax - yMin)) * range.value;
const path = computed(() => plotPath(value => bezierAt(points.value, value), props.size, props.size, pad, yMin, yMax));

function commit(next: BezierPoints) {
  points.value = next;
  emit('change', formatBezier(next));
}

function moveHandle(handle: 0 | 2, px: number, py: number) {
  const next = [...points.value] as [number, number, number, number];
  next[handle] = Math.min(1, Math.max(0, px));
  next[handle + 1] = Math.min(yMax, Math.max(yMin, py));
  commit(next);
}

function pointerDown(handle: 0 | 2, event: PointerEvent) {
  dragging = {handle, pointerId: event.pointerId};
  svg.value?.setPointerCapture(event.pointerId);
}

function pointerMove(event: PointerEvent) {
  if (!svg.value || dragging?.pointerId !== event.pointerId) return;
  const rect = svg.value.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;
  const x = (event.clientX - rect.left) * props.size / rect.width;
  const y = (event.clientY - rect.top) * props.size / rect.height;
  moveHandle(dragging.handle, (x - pad) / range.value, yMax - ((y - pad) / range.value) * (yMax - yMin));
}

function pointerEnd(event: PointerEvent) {
  if (dragging?.pointerId === event.pointerId) dragging = undefined;
}

function nudge(handle: 0 | 2, event: KeyboardEvent) {
  const step = event.shiftKey ? 0.1 : 0.02;
  const keys: Record<string, [number, number]> = {ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step]};
  const delta = keys[event.key];
  if (!delta) return;
  event.preventDefault();
  moveHandle(handle, points.value[handle] + delta[0]!, points.value[handle + 1]! + delta[1]!);
}
</script>

<template>
  <VStack :gap="2">
    <svg ref="svg" :class="styles.curveCanvas" :width="size" :height="size" :viewBox="`0 0 ${size} ${size}`"
      role="img" :aria-labelledby="titleId" @pointermove="pointerMove" @pointerup="pointerEnd"
      @pointercancel="pointerEnd" @lostpointercapture="pointerEnd">
      <title :id="titleId">Easing curve {{ formatBezier(points) }}</title>
      <rect :x="x(0)" :y="y(1)" :width="range" :height="y(0) - y(1)" fill="none"
        stroke="var(--color-border)" stroke-dasharray="3 3" />
      <line :x1="x(0)" :y1="y(0)" :x2="x(points[0])" :y2="y(points[1])" stroke="var(--color-text-tertiary, #8a8a8a)" />
      <line :x1="x(1)" :y1="y(1)" :x2="x(points[2])" :y2="y(points[3])" stroke="var(--color-text-tertiary, #8a8a8a)" />
      <path :d="path" fill="none" stroke="var(--color-brand)" stroke-width="2" />
      <circle v-for="(handle, index) in handles" :key="handle" :class="styles.grabbable"
        :cx="x(points[handle])" :cy="y(points[handle === 0 ? 1 : 3])" :r="7"
        :fill="handle === 0 ? 'var(--color-brand)' : 'var(--color-background-success, #3f9a6b)'"
        tabindex="0" role="slider" :aria-label="`Control point ${index + 1}`"
        :aria-valuetext="`x ${points[handle].toFixed(2)}, y ${points[handle === 0 ? 1 : 3].toFixed(2)}`"
        @keydown="nudge(handle, $event)" @pointerdown.prevent="pointerDown(handle, $event)" />
    </svg>
    <Text color="secondary" style="font-family: var(--font-family-code); font-size: 12px">{{ formatBezier(points) }}</Text>
    <HStack v-if="presets?.length" :gap="1" style="width: 100%">
      <Badge v-for="[label, preset] in presets" :key="label">
        <button type="button" style="all: unset; cursor: pointer" @click="commit(parseBezier(preset))">{{ label }}</button>
      </Badge>
    </HStack>
  </VStack>
</template>
