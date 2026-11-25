<template>
  <PickerWheel
    v-if="isTouch"
    ref="pickerEl"
    :label="label"
    :options="options"
    :value="value"
    :is-active="isActive"
    :is-looping="isLooping"
    :on-change="commitValue" />
  <div v-else class="astryx-date-input__wheel-column">
    <div aria-hidden="true" class="astryx-date-input__wheel-band" />
    <div
      ref="scrollerEl"
      role="listbox"
      :aria-label="label"
      :aria-activedescendant="activeOptionId"
      class="astryx-date-input__wheel-scroller"
      tabindex="0"
      @scroll.passive="handleScroll"
      @scrollend.passive="settle"
      @keydown="handleKeyDown"
      @pointerdown="startPointerDrag"
      @touchstart.passive="holdTouch"
      @touchmove.passive="keepGesture"
      @touchend.passive="releaseTouch"
      @touchcancel.passive="releaseTouch"
      @wheel="handleNativeWheel">
      <div
        v-for="(option, index) in options"
        :id="optionId(index)"
        :key="String(option.value)"
        role="option"
        :aria-selected="option.value === value"
        :aria-disabled="option.isDisabled || undefined"
        :data-value="String(option.value)"
        class="astryx-date-input__wheel-item"
        :class="[
          index !== activeIndex && !option.isDisabled
            ? 'astryx-date-input__wheel-item--fade'
            : null,
          index === activeIndex ? 'astryx-date-input__wheel-item--active' : null,
          option.isDisabled ? 'astryx-date-input__wheel-item--disabled' : null,
        ]"
        @click="handleClick($event, index)">
        <span class="astryx-date-input__wheel-item-inner">{{ option.label }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/DateInput/Wheel.tsx（710 行）

import {computed, onBeforeUnmount, ref, useId, watch} from 'vue';
import {TOUCH_QUERY, useMediaQuery} from '../../composables';
import {playReducedMotionDip, reducedMotionFade, type ReducedMotionDip} from '../../motion/reducedMotion';
import {canSpinTo, endIndex, handleWheelKey, nearestEnabledIndex, steppedIndex} from './wheelOptions';
import type {WheelOption} from './DateInput.monthModel';
import PickerWheel from './PickerWheel.vue';

const props = withDefaults(defineProps<{
  label: string;
  options: ReadonlyArray<WheelOption<number | string>>;
  value: number | string;
  isActive?: boolean;
  isLooping?: boolean;
  onChange: (value: number | string) => void;
}>(), {isActive: true, isLooping: false});

const isTouch = useMediaQuery(TOUCH_QUERY, false);
const baseId = useId();
const optionId = (index: number) => `${baseId}-option-${index}`;
const pickerEl = ref<InstanceType<typeof PickerWheel> | null>(null);
const scrollerEl = ref<HTMLElement | null>(null);
const selectedIndex = computed(() => Math.max(0, props.options.findIndex(option => option.value === props.value)));
const activeIndex = ref(selectedIndex.value);
const activeOptionId = computed(() => props.options.length ? optionId(activeIndex.value) : undefined);
let targetIndex: number | null = null;
let attempts = 0;
let lastAimTop: number | undefined;
let pendingLanding: {top: number} | null = null;
let dip: ReducedMotionDip | null = null;
let releaseSnap: (() => void) | null = null;
let lastPointerType = '';
let atRest = true;
let touchHeld = false;
let settleTimer: ReturnType<typeof setTimeout> | undefined;
let frame: number | undefined;
let pointer: {
  scroller: HTMLElement;
  id: number;
  y: number;
  top: number;
  dragged: boolean;
} | null = null;
let suppressClick = false;

function commitValue(value: number | string): void {
  props.onChange(value);
}

function commit(index: number): void {
  const option = props.options[index];
  if (option != null && !option.isDisabled && option.value !== props.value) commitValue(option.value);
}

function rowSize(): number {
  return (scrollerEl.value?.firstElementChild as HTMLElement | null)?.offsetHeight ?? 0;
}

function readIndex(): number {
  const size = rowSize();
  if (size <= 0 || scrollerEl.value == null) return selectedIndex.value;
  return Math.min(props.options.length - 1, Math.max(0, Math.round(scrollerEl.value.scrollTop / size)));
}

function scrollToIndex(index: number, behavior: ScrollBehavior = 'auto', touchRelease = false): void {
  const scroller = scrollerEl.value;
  const size = rowSize();
  if (scroller == null || size <= 0) return;
  const top = index * size;
  const fade = behavior === 'smooth' ? reducedMotionFade(scroller, {touchRelease}) : null;
  const scroll = (next: number, motion: ScrollBehavior) => {
    if (typeof scroller.scrollTo === 'function') scroller.scrollTo({top: next, behavior: motion});
    else scroller.scrollTop = next;
  };
  if (fade == null || fade.duration === 0 || typeof scroller.animate !== 'function') {
    pendingLanding = null;
    scroll(top, fade == null ? behavior : 'auto');
  } else if (pendingLanding != null) {
    pendingLanding.top = top;
  } else {
    const opacity = Number.parseFloat(scroller.ownerDocument.defaultView?.getComputedStyle(scroller).opacity ?? '');
    dip?.cancel();
    const landing = {top};
    pendingLanding = landing;
    dip = playReducedMotionDip(scroller, fade, () => {
      if (pendingLanding !== landing) return;
      pendingLanding = null;
      scroll(landing.top, 'auto');
      scheduleSettle();
    }, Number.isFinite(opacity) ? opacity : 1);
  }
}

function aim(index: number, touchRelease = false): void {
  targetIndex = index;
  attempts = 0;
  lastAimTop = undefined;
  scrollToIndex(index, 'smooth', touchRelease);
  scheduleSettle();
}

function activate(index: number): void {
  if (!props.isActive || !canSpinTo(props.options, index)) return;
  commit(index);
  aim(index);
}

function handleClick(event: MouseEvent, index: number): void {
  if (suppressClick && event.detail !== 0) {
    suppressClick = false;
    return;
  }
  activate(index);
}

function handleKeyDown(event: KeyboardEvent): void {
  if (!props.isActive) return;
  handleWheelKey(event, delta => {
    const next = steppedIndex(props.options, activeIndex.value, delta);
    if (next != null) activate(next);
  }, edge => {
    const next = endIndex(props.options, edge);
    if (next != null) activate(next);
  });
}

function scheduleSettle(): void {
  clearTimeout(settleTimer);
  settleTimer = setTimeout(settle, 220);
}

function handleScroll(): void {
  if (!props.isActive) return;
  atRest = false;
  scheduleSettle();
  const view = scrollerEl.value?.ownerDocument.defaultView;
  if (frame != null || view == null) return;
  frame = view.requestAnimationFrame(() => {
    frame = undefined;
    activeIndex.value = readIndex();
  });
}

function settle(): void {
  clearTimeout(settleTimer);
  const scroller = scrollerEl.value;
  const size = rowSize();
  if (!props.isActive || touchHeld || pointer != null || pendingLanding != null || scroller == null || size <= 0) return;
  atRest = true;
  const index = readIndex();
  activeIndex.value = index;
  if (targetIndex != null) {
    const top = scroller.scrollTop;
    if (Math.abs(top - targetIndex * size) >= 1 && attempts < 3
        && (lastAimTop == null || Math.abs(top - lastAimTop) >= 1)) {
      attempts += 1;
      lastAimTop = top;
      scrollToIndex(targetIndex, 'smooth');
      scheduleSettle();
      return;
    }
    targetIndex = null;
  }
  if (index === selectedIndex.value) return;
  const target = nearestEnabledIndex(props.options, index, selectedIndex.value);
  if (target !== index) {
    aim(target, lastPointerType === 'touch');
    return;
  }
  commit(target);
}

function cancelAim(): void {
  targetIndex = null;
  pendingLanding = null;
  dip?.cancel();
  dip = null;
}

function handleNativeWheel(): void {
  lastPointerType = 'wheel';
  cancelAim();
}

function keepGesture(event: Event): void {
  if (props.isActive) event.stopPropagation();
}

function holdTouch(event: TouchEvent): void {
  if (!props.isActive || event.touches.length !== 1) return;
  touchHeld = true;
  lastPointerType = 'touch';
  cancelAim();
  keepGesture(event);
}

function releaseTouch(event: TouchEvent): void {
  touchHeld = event.touches.length > 0;
  if (!touchHeld) scheduleSettle();
}

function startPointerDrag(event: PointerEvent): void {
  const scroller = scrollerEl.value;
  if (!props.isActive || scroller == null || event.pointerType !== 'mouse' || event.button !== 0) return;
  event.stopPropagation();
  cancelAim();
  releaseSnap?.();
  lastPointerType = event.pointerType;
  suppressClick = false;
  pointer = {scroller, id: event.pointerId, y: event.clientY, top: scroller.scrollTop, dragged: false};
  const view = scroller.ownerDocument.defaultView;
  view?.addEventListener('pointermove', movePointer);
  view?.addEventListener('pointerup', endPointer);
  view?.addEventListener('pointercancel', endPointer);
}

function movePointer(event: PointerEvent): void {
  if (pointer == null || pointer.id !== event.pointerId) return;
  const distance = event.clientY - pointer.y;
  if (!pointer.dragged && Math.abs(distance) < 4) return;
  if (!pointer.dragged) {
    pointer.dragged = true;
    pointer.scroller.setPointerCapture?.(event.pointerId);
    pointer.scroller.style.scrollSnapType = 'none';
    pointer.scroller.style.userSelect = 'none';
  }
  pointer.scroller.scrollTop = pointer.top - distance;
  event.preventDefault();
}

function clearPointer(restoreSnap = true): void {
  if (pointer == null) return;
  const {scroller} = pointer;
  const view = scroller.ownerDocument.defaultView;
  pointer = null;
  if (restoreSnap) scroller.style.removeProperty('scroll-snap-type');
  scroller.style.removeProperty('user-select');
  view?.removeEventListener('pointermove', movePointer);
  view?.removeEventListener('pointerup', endPointer);
  view?.removeEventListener('pointercancel', endPointer);
}

function endPointer(event: PointerEvent): void {
  if (pointer?.id !== event.pointerId) return;
  const {scroller, dragged} = pointer;
  suppressClick = dragged;
  clearPointer(!dragged);
  if (dragged) {
    if (scroller.hasPointerCapture?.(event.pointerId)) scroller.releasePointerCapture(event.pointerId);
    const restoreSnap = () => {
      clearTimeout(fallback);
      scroller.removeEventListener('scrollend', restoreSnap);
      scroller.style.removeProperty('scroll-snap-type');
      releaseSnap = null;
    };
    const fallback = setTimeout(restoreSnap, 260);
    releaseSnap = restoreSnap;
    scroller.addEventListener('scrollend', restoreSnap);
    scrollToIndex(readIndex(), reducedMotionFade(scroller) == null ? 'smooth' : 'auto');
  }
  scheduleSettle();
}

watch([scrollerEl, () => props.isActive], ([scroller, active], [previous]) => {
  clearPointer();
  releaseSnap?.();
  cancelAim();
  atRest = true;
  touchHeld = false;
  clearTimeout(settleTimer);
  if (frame != null) previous?.ownerDocument.defaultView?.cancelAnimationFrame(frame);
  frame = undefined;
  if (scroller != null && active) {
    activeIndex.value = selectedIndex.value;
    scrollToIndex(selectedIndex.value);
  }
}, {flush: 'post'});

watch(selectedIndex, index => {
  if (props.isActive && scrollerEl.value != null && !touchHeld && pointer == null
      && atRest && index !== targetIndex && index !== readIndex()) aim(index);
}, {flush: 'post'});

onBeforeUnmount(() => {
  clearPointer();
  releaseSnap?.();
  cancelAim();
  clearTimeout(settleTimer);
  if (frame != null) scrollerEl.value?.ownerDocument.defaultView?.cancelAnimationFrame(frame);
});

function spinTo(index: number): Promise<boolean> {
  if (isTouch.value) return pickerEl.value?.spinTo(index) ?? Promise.resolve(false);
  if (!props.isActive || !canSpinTo(props.options, index)) return Promise.resolve(false);
  activate(index);
  return Promise.resolve(true);
}
defineExpose({scrollToIndex, spinTo});
</script>

<style>
@layer astryx-base {
  @keyframes astryx-date-input-wheel-tip {
    0% { transform: rotateX(52deg) scale(0.86); }
    50% { transform: rotateX(0deg) scale(1); }
    100% { transform: rotateX(-52deg) scale(0.86); }
  }
  @keyframes astryx-date-input-wheel-fade {
    0%, 100% { color: color-mix(in oklab, var(--color-text-primary), var(--color-text-secondary)); }
    50% { color: var(--color-text-primary); }
  }
  @keyframes astryx-date-input-wheel-dim {
    0%, 100% { opacity: 0.3; }
    50% { opacity: 1; }
  }
  @keyframes astryx-date-input-wheel-tip-and-dim {
    0% { opacity: 0.3; transform: rotateX(52deg) scale(0.86); }
    50% { opacity: 1; transform: rotateX(0deg) scale(1); }
    100% { opacity: 0.3; transform: rotateX(-52deg) scale(0.86); }
  }
  @supports (animation-timeline: view()) {
    .astryx-date-input__wheel-item-inner { animation-name: astryx-date-input-wheel-tip; }
    .astryx-date-input__wheel-item--disabled .astryx-date-input__wheel-item-inner {
      animation-name: astryx-date-input-wheel-tip-and-dim;
    }
    .astryx-date-input__wheel-item--fade { animation-name: astryx-date-input-wheel-fade; }
    @media (prefers-reduced-motion: reduce) {
      .astryx-date-input__wheel-item-inner { animation-name: none; }
      .astryx-date-input__wheel-item--disabled .astryx-date-input__wheel-item-inner {
        animation-name: astryx-date-input-wheel-dim;
      }
    }
  }
  /* 官方 Wheel.tsx styles.column */
  .astryx-date-input__wheel-column {
    position: relative;
    flex: 1 1 0;
    min-width: 0;
  }

  /* 官方 Wheel.tsx styles.scroller */
  .astryx-date-input__wheel-scroller {
    block-size: calc(6 * 44px);
    box-sizing: border-box;
    overflow-y: auto;
    overflow-x: hidden;
    scroll-snap-type: y mandatory;
    overscroll-behavior: contain;
    padding-block: calc((6 * 44px - 28px) / 2);
    perspective: 520px;
    transform-style: preserve-3d;
    scrollbar-width: none;
    outline: none;
    touch-action: pan-y pinch-zoom;
  }

  .astryx-date-input__wheel-scroller:focus-visible {
    outline-width: var(--focus-outline-width);
    outline-style: var(--focus-outline-style);
    outline-color: var(--focus-outline-color);
    outline-offset: var(--focus-outline-offset);
  }

  /* 官方 Wheel.tsx styles.item */
  .astryx-date-input__wheel-item {
    display: flex;
    align-items: center;
    justify-content: center;
    block-size: 28px;
    padding-inline: var(--spacing-2);
    scroll-snap-align: center;
    border-width: 0;
    border-style: none;
    background-color: transparent;
    font-size: var(--text-large-size);
    line-height: var(--text-large-leading);
    font-weight: var(--font-weight-normal);
    color: var(--color-text-primary);
    white-space: nowrap;
    cursor: pointer;
    user-select: none;
    transition-property: color, font-weight;
    transition-duration: var(--duration-fast);
  }

  .astryx-date-input__wheel-item[aria-disabled='true'] {
    cursor: default;
  }

  /* 官方 Wheel.tsx styles.itemInner */
  .astryx-date-input__wheel-item-inner {
    display: flex;
    align-items: center;
    justify-content: center;
    inline-size: 100%;
    block-size: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    animation-timeline: view(y);
    animation-range: cover 0% cover 100%;
    animation-fill-mode: both;
    animation-duration: auto;
    animation-timing-function: linear;
    backface-visibility: hidden;
  }

  /* 官方 Wheel.tsx itemFade */
  .astryx-date-input__wheel-item--fade {
    animation-timeline: view(y);
    animation-range: cover 0% cover 100%;
    animation-fill-mode: both;
    animation-duration: auto;
    animation-timing-function: linear;
  }

  /* 官方 Wheel.tsx itemActive */
  .astryx-date-input__wheel-item--active {
    color: var(--color-text-accent);
    font-weight: var(--font-weight-semibold);
  }

  /* 官方 Wheel.tsx itemDisabled */
  .astryx-date-input__wheel-item--disabled {
    color: var(--color-text-disabled);
    cursor: default;
  }

  /* 官方 Wheel.tsx styles.band */
  .astryx-date-input__wheel-band {
    position: absolute;
    inset-inline: 0;
    inset-block-start: calc(50% - (28px / 2));
    block-size: 28px;
    border-radius: var(--radius-element);
    background-color: var(--color-neutral);
    pointer-events: none;
  }
}
</style>
