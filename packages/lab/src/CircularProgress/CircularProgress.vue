<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts">
import {getTestId} from '../internal/testId';
import {computed, ref, useId, watch} from 'vue';
import {SPINNER_ARC_FRACTION, spinnerRotorStyles, syncRotationPhase} from '@syntrofic/core/internal/spinner-rotor';
import {themeProps, toStyle} from '@syntrofic/core/utils';
import {animateFill, fillTurns} from './circularProgressMotion';
import type {CircularProgressProps} from './CircularProgress.types';

const props = withDefaults(defineProps<CircularProgressProps>(), {
  value: 0,
  max: 100,
  isLabelHidden: true,
  hasValueLabel: false,
  formatValueLabel: (value: number, max: number) => `${max > 0 ? Math.round(value / max * 100) : 0}%`,
  size: 'md',
  variant: 'accent',
  isIndeterminate: false,
  isDisabled: false,
});

const sizes = {sm: [32, 3], md: [48, 4], lg: [64, 5]} as const;
const diameter = computed(() => sizes[props.size][0]);
const strokeWidth = computed(() => sizes[props.size][1]);
const center = computed(() => diameter.value / 2);
const radius = computed(() => (diameter.value - strokeWidth.value) / 2);
const circumference = computed(() => 2 * Math.PI * radius.value);
const bleed = 2;
const bleedSize = computed(() => diameter.value + 2 * bleed);
const bleedBox = computed(() => `${-bleed} ${-bleed} ${bleedSize.value} ${bleedSize.value}`);
const capPath = computed(() => `M ${center.value} ${strokeWidth.value / 2} h 0`);
const viewBox = computed(() => `0 0 ${diameter.value} ${diameter.value}`);
const indeterminateArc = computed(() =>
  `${circumference.value * SPINNER_ARC_FRACTION} ${circumference.value * (1 - SPINNER_ARC_FRACTION)}`);

const labelId = useId();
const safeMaximum = computed(() => Number.isFinite(props.max) ? Math.max(0, props.max) : 0);
const safeValue = computed(() =>
  Math.min(Math.max(0, Number.isFinite(props.value) ? props.value : 0), safeMaximum.value));
const percentage = computed(() => safeMaximum.value > 0 ? safeValue.value / safeMaximum.value : 0);
const valueText = computed(() => props.formatValueLabel(safeValue.value, safeMaximum.value));
const progressValues = computed(() => {
  const text = valueText.value;
  return props.isIndeterminate ? {} : {
    'aria-valuemin': 0,
    'aria-valuenow': safeValue.value,
    'aria-valuemax': safeMaximum.value,
    'aria-valuetext': text,
  };
});
const CenterContent = () => props.children;
const showValue = computed(() => props.hasValueLabel && !props.isIndeterminate);
const turns = computed(() => fillTurns(percentage.value));
const turnStyle = (degrees: number, opacity: number) => ({transform: `rotate(${degrees}deg)`, opacity});
const rootProps = computed(() => themeProps('circular-progress', {variant: props.variant, size: props.size}));
const fillProps = computed(() => themeProps('circular-progress-fill', {variant: props.isDisabled ? 'disabled' : props.variant}));
const trackProps = themeProps('circular-progress-track');

const root = ref<HTMLDivElement | null>(null);
const progress = ref<SVGSVGElement | null>(null);
const fill = ref<HTMLSpanElement | null>(null);
const right = ref<HTMLSpanElement | null>(null);
const left = ref<HTMLSpanElement | null>(null);
const cap = ref<HTMLSpanElement | null>(null);
const start = ref<SVGPathElement | null>(null);
let drawn: number | null = props.isIndeterminate ? null : percentage.value;
watch([percentage, () => props.isIndeterminate], ([next, indeterminate], _previous, cleanup) => {
  const from = drawn;
  drawn = indeterminate ? null : next;
  if (indeterminate || from === null || from === next || !fill.value || !right.value || !left.value || !cap.value || !start.value) return;
  const cancel = animateFill(fill.value, [right.value, left.value, cap.value, start.value], from, next, value => { drawn = value; });
  if (cancel) cleanup(cancel);
}, {flush: 'post'});
watch([progress, () => props.isIndeterminate], ([element, indeterminate], _previous, cleanup) => {
  if (!indeterminate) return;
  const cancel = syncRotationPhase(element);
  if (cancel) cleanup(cancel);
}, {flush: 'post'});

defineExpose({el: root});
</script>

<template>
  <div ref="root" v-bind="rootProps"
    :class="[className, {'astryx-circular-progress--with-label': !isLabelHidden}]"
    :style="[toStyle(xstyle), style]" :data-testid="getTestId($props)">
    <span :id="labelId" :class="{
      'astryx-circular-progress__label': !isLabelHidden,
      'astryx-circular-progress__label--disabled': !isLabelHidden && isDisabled,
      'astryx-circular-progress__hidden-label': isLabelHidden,
    }">{{ label }}</span>
    <div class="astryx-circular-progress__ring" :class="{'astryx-circular-progress__ring--disabled': isDisabled}">
      <svg ref="progress" role="progressbar" :aria-labelledby="labelId"
        v-bind="progressValues"
        :width="diameter" :height="diameter" :viewBox="viewBox"
        :class="['astryx-circular-progress__svg', isIndeterminate ? spinnerRotorStyles.turn : 'astryx-circular-progress__svg--determinate']">
        <circle v-bind="trackProps" :cx="center" :cy="center" :r="radius" :stroke-width="strokeWidth" />
        <circle v-if="isIndeterminate" v-bind="fillProps" class="astryx-circular-progress__arc"
          :cx="center" :cy="center" :r="radius" :stroke-width="strokeWidth"
          :stroke-dasharray="indeterminateArc" :transform="`rotate(-90 ${center} ${center})`" />
      </svg>

      <span v-if="!isIndeterminate" ref="fill" v-bind="fillProps" class="astryx-circular-progress__fill" aria-hidden="true">
        <span class="astryx-circular-progress__half astryx-circular-progress__half--right">
          <span ref="right" class="astryx-circular-progress__turn astryx-circular-progress__turn--right" :style="turnStyle(turns.right, turns.rightShown)">
            <svg :width="bleedSize" :height="bleedSize" :viewBox="bleedBox" class="astryx-circular-progress__shape">
              <circle :cx="center" :cy="center" :r="radius" :stroke-width="strokeWidth"
                :stroke-dasharray="`${circumference / 2} ${circumference}`" :transform="`rotate(90 ${center} ${center})`" />
            </svg>
          </span>
        </span>
        <span class="astryx-circular-progress__half astryx-circular-progress__half--left">
          <span ref="left" class="astryx-circular-progress__turn astryx-circular-progress__turn--left" :style="turnStyle(turns.left, turns.leftShown)">
            <svg :width="bleedSize" :height="bleedSize" :viewBox="bleedBox" class="astryx-circular-progress__shape">
              <circle :cx="center" :cy="center" :r="radius" :stroke-width="strokeWidth"
                :stroke-dasharray="`${circumference / 2} ${circumference}`" :transform="`rotate(90 ${center} ${center})`" />
            </svg>
          </span>
        </span>
        <svg :width="diameter" :height="diameter" :viewBox="viewBox" class="astryx-circular-progress__cap astryx-circular-progress__cap-shape">
          <path ref="start" :d="capPath" :stroke-width="strokeWidth" :style="{opacity: turns.caps}" />
        </svg>
        <span ref="cap" class="astryx-circular-progress__cap" :style="turnStyle(turns.cap, turns.caps)">
          <svg :width="bleedSize" :height="bleedSize" :viewBox="bleedBox" class="astryx-circular-progress__shape astryx-circular-progress__cap-shape">
            <path :d="capPath" :stroke-width="strokeWidth" />
          </svg>
        </span>
      </span>

      <div v-if="$slots.default || children != null || showValue" class="astryx-circular-progress__center">
        <slot>
          <CenterContent v-if="children != null" />
          <span v-else class="astryx-circular-progress__value" :class="{'astryx-circular-progress__label--disabled': isDisabled}">{{ valueText }}</span>
        </slot>
      </div>
    </div>
  </div>
</template>

<style>
@layer astryx-base {
  .astryx-circular-progress {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    position: relative;
    flex-shrink: 0;
  }
  .astryx-circular-progress--with-label {
    flex-direction: column;
    gap: var(--spacing-1);
  }
  .astryx-circular-progress__ring { position: relative; display: inline-flex; }
  .astryx-circular-progress__ring--disabled { opacity: 0.5; }
  .astryx-circular-progress__svg { display: block; }
  .astryx-circular-progress__svg--determinate { transform: rotate(-90deg); }
  .astryx-circular-progress-track { fill: none; stroke: var(--color-background-muted); }
  .astryx-circular-progress-fill { stroke: var(--color-accent); }
  .astryx-circular-progress-fill[data-variant='success'] { stroke: var(--color-text-success); }
  .astryx-circular-progress-fill[data-variant='warning'] { stroke: var(--color-text-warning); }
  .astryx-circular-progress-fill[data-variant='error'] { stroke: var(--color-text-error); }
  .astryx-circular-progress-fill:is([data-variant='neutral'], [data-variant='disabled']) { stroke: var(--color-text-secondary); }
  .astryx-circular-progress__arc { fill: none; stroke-linecap: round; }
  .astryx-circular-progress__fill {
    position: absolute;
    inset: 0;
    overflow: hidden;
    pointer-events: none;
    transition-property: none;
    transition-duration: var(--duration-medium);
    transition-timing-function: var(--ease-standard);
  }
  .astryx-circular-progress__half { position: absolute; top: 0; width: 50%; height: 100%; overflow: hidden; }
  .astryx-circular-progress__half--right { left: 50%; }
  .astryx-circular-progress__half--left { left: 0; }
  .astryx-circular-progress__turn { position: absolute; top: 0; width: 200%; height: 100%; will-change: transform, opacity; }
  .astryx-circular-progress__turn--right { left: -100%; }
  .astryx-circular-progress__turn--left { left: 0; }
  .astryx-circular-progress__cap { position: absolute; inset: 0; will-change: transform, opacity; }
  .astryx-circular-progress__shape { display: block; fill: none; margin: -2px; }
  .astryx-circular-progress__cap-shape { display: block; fill: none; stroke-linecap: round; }
  .astryx-circular-progress__center {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    pointer-events: none;
  }
  .astryx-circular-progress__label,
  .astryx-circular-progress__value {
    color: var(--color-text-secondary);
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
  }
  .astryx-circular-progress__label { font-weight: var(--font-weight-medium); }
  .astryx-circular-progress__value { font-weight: var(--font-weight-normal); }
  .astryx-circular-progress__label--disabled { color: var(--color-text-disabled); }
  .astryx-circular-progress__hidden-label {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border-width: 0;
  }
}
</style>
