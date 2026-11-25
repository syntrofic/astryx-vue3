<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, onMounted, onScopeDispose, provide, ref, useTemplateRef, watchEffect} from 'vue';
import {useMediaQuery} from '@syntrofic/core';
import {threeDKey} from './ThreeDContext';
import {computeDomain, createProjection, normalize} from './projection';
import type {ThreeDChartProps} from './ThreeDChart.types';

const props = withDefaults(defineProps<ThreeDChartProps>(), {
  height: 400, azimuth: 35, elevation: 25, interactive: false, autoRotate: 0,
});
const el = useTemplateRef<HTMLDivElement>('el');
defineExpose({el});
const width = ref(0);
const hovered = ref(false);
const focused = ref(false);
const camera = ref({azimuth: props.azimuth, elevation: props.elevation});
const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');
let resize: ResizeObserver | undefined;
onMounted(() => {
  const node = el.value;
  if (!node) return;
  width.value = node.clientWidth;
  const Observer = node.ownerDocument.defaultView?.ResizeObserver;
  if (Observer) {
    resize = new Observer(entries => {if (entries[0]) width.value = entries[0].contentRect.width;});
    resize.observe(node);
  }
});
onScopeDispose(() => resize?.disconnect());
const xDomain = computed(() => props.xDomain ?? computeDomain(props.data, props.xKey));
const yDomain = computed(() => props.yDomain ?? computeDomain(props.data, props.yKey));
const zDomain = computed(() => props.zDomain ?? computeDomain(props.data, props.zKey));
const project = computed(() => createProjection(camera.value, width.value, props.height));
provide(threeDKey, {
  get width() {return width.value;}, get height() {return props.height;},
  get data() {return props.data;},
  get xKey() {return props.xKey;}, get yKey() {return props.yKey;}, get zKey() {return props.zKey;},
  get xDomain() {return xDomain.value;}, get yDomain() {return yDomain.value;}, get zDomain() {return zDomain.value;},
  get camera() {return camera.value;}, get project() {return project.value;}, normalize,
});

let drag: {id: number; x: number; y: number; azimuth: number; elevation: number} | undefined;
const clamp = (angle: number) => Math.max(-89, Math.min(89, angle));
function down(event: PointerEvent) {
  if (!props.interactive || drag || event.button !== 0) return;
  drag = {id: event.pointerId, x: event.clientX, y: event.clientY, ...camera.value};
  (event.currentTarget as SVGSVGElement).setPointerCapture?.(event.pointerId);
}
function move(event: PointerEvent) {
  if (drag?.id !== event.pointerId) return;
  camera.value = {
    azimuth: drag.azimuth + (event.clientX - drag.x) * 0.5,
    elevation: clamp(drag.elevation - (event.clientY - drag.y) * 0.5),
  };
}
function end(event: PointerEvent) {
  if (drag?.id === event.pointerId) drag = undefined;
}
function keyDown(event: KeyboardEvent) {
  if (!props.interactive) return;
  const deltas: Record<string, [number, number]> = {
    ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, 10], ArrowDown: [0, -10],
  };
  const delta = deltas[event.key];
  if (!delta) return;
  event.preventDefault();
  const [azimuth = 0, elevation = 0] = delta;
  camera.value = {azimuth: camera.value.azimuth + azimuth, elevation: clamp(camera.value.elevation + elevation)};
}
watchEffect(onCleanup => {
  const win = el.value?.ownerDocument.defaultView;
  const speed = props.autoRotate;
  if (!win || !speed || reduced.value || hovered.value || focused.value) return;
  let frame = 0;
  let previous = 0;
  function tick(now: number) {
    if (!drag && now - previous >= 50) {
      const elapsed = previous === 0 ? 50 : now - previous;
      previous = now;
      camera.value = {...camera.value, azimuth: camera.value.azimuth + speed * (elapsed / 16.67)};
    }
    frame = win!.requestAnimationFrame(tick);
  }
  frame = win.requestAnimationFrame(tick);
  onCleanup(() => win.cancelAnimationFrame(frame));
});
</script>

<template>
  <div ref="el" :style="{width: '100%', touchAction: interactive ? 'none' : undefined, userSelect: interactive ? 'none' : undefined}">
    <svg v-if="width > 0" role="img" :aria-label="label ?? `3D chart of ${yKey} by ${xKey} and ${zKey}`"
      :tabindex="interactive || autoRotate !== 0 ? 0 : undefined" :width="width" :height="height"
      :style="{cursor: interactive ? 'grab' : undefined, touchAction: interactive ? 'none' : undefined}"
      @keydown="keyDown" @focus="focused = true" @blur="focused = false"
      @mouseenter="hovered = true" @mouseleave="hovered = false"
      @pointerdown="down" @pointermove="move" @pointerup="end" @pointercancel="end" @lostpointercapture="end">
      <slot />
    </svg>
  </div>
</template>
