<template>
  <div
    class="astryx-table__infinity-track"
    :style="vertical
      ? {inlineSize: 'var(--spacing-3)', blockSize: extent + 'px', alignSelf: 'end'}
      : {blockSize: 'var(--spacing-3)', gridColumn: 1}"
    @pointerdown.self="trackPress">
    <div
      ref="thumb"
      :class="['astryx-table__infinity-thumb', focusOutlineStyles.focusVisible]"
      :style="vertical
        ? {inlineSize: '100%', blockSize: thumbHeight + 'px', transform: 'translateY(var(--infinity-thumb-offset, 0px))'}
        : {blockSize: '100%', inlineSize: thumbHeight + 'px', transform: 'translateX(var(--infinity-thumb-offset, 0px))'}"
      role="scrollbar"
      tabindex="0"
      :aria-orientation="orientation"
      :aria-label="label"
      :aria-controls="controls"
      aria-valuemin="0"
      :aria-valuemax="logicalPosition(geometry, endPosition(geometry))"
      aria-valuenow="0"
      @keydown="onKeyDown"
      @pointerdown="start"
      @pointermove="moveThumb"
      @lostpointercapture="finish" />
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue port of Lab's keyboard and pointer scrollbar.
import {computed, onBeforeUnmount, shallowRef} from 'vue';
import {focusOutlineStyles} from '@syntrofic/core/utils';
import {
  endPosition, INITIAL_POSITION, logicalPosition, positionAtFraction,
  type ScrollGeometry, type ScrollPosition,
} from './scrollWindow';

const props = defineProps<{
  geometry: ScrollGeometry;
  controls: string;
  label: string;
  thumbHeight: number;
  orientation: 'vertical' | 'horizontal';
  readInlineSign: () => number;
  navigate: (next: ScrollPosition) => boolean;
  move: (delta: number) => boolean;
  step: (direction: 1 | -1) => boolean;
  onDragStart: () => void;
  onDrag: (next: ScrollPosition) => boolean;
  onDragEnd: () => void;
  readFraction: () => number;
}>();
const thumb = shallowRef<HTMLDivElement | null>(null);
defineExpose({thumb});
const extent = computed(() => props.geometry.viewportHeight);
const vertical = computed(() => props.orientation === 'vertical');
const travel = computed(() => extent.value - props.thumbHeight);
const axisSign = () => vertical.value ? 1 : props.readInlineSign();
let drag: {pointer: number; start: number; fraction: number; sign: number} | null = null;

function trackPress(event: PointerEvent) {
  if (event.button !== 0) return;
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
  const local = vertical.value ? event.clientY - rect.top
    : axisSign() === 1 ? event.clientX - rect.left : rect.right - event.clientX;
  props.navigate(positionAtFraction(props.geometry, local / extent.value));
}

function onKeyDown(event: KeyboardEvent) {
  if (event.altKey || event.ctrlKey || event.shiftKey || event.metaKey) return;
  switch (event.key) {
    case 'Home': props.navigate(INITIAL_POSITION); break;
    case 'End': props.navigate(endPosition(props.geometry)); break;
    case 'PageDown': props.move(extent.value); break;
    case 'PageUp': props.move(-extent.value); break;
    case vertical.value ? 'ArrowDown' : 'ArrowRight': props.step(axisSign() > 0 ? 1 : -1); break;
    case vertical.value ? 'ArrowUp' : 'ArrowLeft': props.step(axisSign() > 0 ? -1 : 1); break;
    default: return;
  }
  event.preventDefault();
}
function start(event: PointerEvent) {
  if (event.button !== 0 || travel.value <= 0 || drag || !thumb.value) return;
  event.preventDefault();
  thumb.value.focus({preventScroll: true});
  thumb.value.setPointerCapture(event.pointerId);
  drag = {pointer: event.pointerId, start: vertical.value ? event.clientY : event.clientX,
    sign: axisSign(), fraction: props.readFraction()};
  props.onDragStart();
}
function moveThumb(event: PointerEvent) {
  if (drag?.pointer !== event.pointerId || travel.value <= 0) return;
  const value = vertical.value ? event.clientY : event.clientX;
  props.onDrag(positionAtFraction(props.geometry, drag.fraction + drag.sign * (value - drag.start) / travel.value));
}
function finish(event?: PointerEvent) {
  if (!drag || (event && drag.pointer !== event.pointerId)) return;
  drag = null;
  props.onDragEnd();
}
onBeforeUnmount(() => finish());
</script>

<style>
@layer astryx-base {
  .astryx-table__infinity-track {
    position: relative;
    background-color: var(--color-background-surface);
  }
  .astryx-table__infinity-thumb {
    border-radius: var(--radius-element);
    position: absolute;
    inset-inline-start: 0;
    inset-block-start: 0;
    touch-action: none;
    cursor: grab;
    background-color: var(--color-text-secondary);
  }
  .astryx-table__infinity-thumb:is(:disabled,[aria-disabled="true"]) { cursor: default; }
  @media (forced-colors: active) {
    .astryx-table__infinity-thumb { forced-color-adjust: none; background-color: CanvasText; }
  }
}
</style>
