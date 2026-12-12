<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, onBeforeUpdate, shallowRef, useAttrs} from 'vue';
import {useCalendarSystem, useLocale} from '@syntrofic/core/i18n';
import {characterCount, truncateCharacters} from '@syntrofic/core/utils';
import {scaleExtent} from '@syntrofic/core/internal/chartScales';
import {useChart} from './ChartContext';
import {safeTickCount, scaleTicks} from './chartTicks';
import type {ChartAxisProps, LegacyChartAxisProps} from './chrome.types';
import {defaultValueText} from './valueText';

defineOptions({inheritAttrs: false});
const props = withDefaults(defineProps<ChartAxisProps>(), {tickCount: 5, animated: true, showAxisLine: undefined});
// The 0.7.17 alias can arrive as either a bound attribute or a VNode prop.
// Consume it here so a function never reaches the SVG as a DOM attribute.
const attrs = useAttrs();
function oldFormat() {
  const value = attrs.tickFormat ?? attrs['tick-format'];
  return typeof value === 'function' ? value as LegacyChartAxisProps['tickFormat'] : undefined;
}
function axisAttrs() {
  const {tickFormat, 'tick-format': kebabTickFormat, ...rest} = attrs;
  return rest;
}
const legacy = shallowRef(oldFormat());
onBeforeUpdate(() => { legacy.value = oldFormat(); });
const chart = useChart();
const locale = useLocale();
const calendar = useCalendarSystem(undefined, 'Chart');
const horizontal = computed(() => props.position === 'top' || props.position === 'bottom');
const axisLine = computed(() => props.showTicks || (props.showAxisLine ?? props.position === 'bottom'));
const sign = computed(() => props.position === 'top' || props.position === 'left' ? -1 : 1);
const origin = computed(() => {
  if (props.position === 'bottom') return `translate(0,${chart.height})`;
  if (props.position === 'right') return `translate(${chart.width},0)`;
  return undefined;
});
const zero = computed(() => {
  const [min, max] = scaleExtent(chart.yScale);
  return props.position === 'bottom' && !chart.yBandScale && min < 0 && max > 0
    ? chart.yScale(0) - chart.height : 0;
});

const ticks = computed(() => {
  const scale = horizontal.value ? chart.xScale : chart.yBandScale ?? chart.yScale;
  const count = safeTickCount(props.tickCount);
  const extent = horizontal.value ? chart.width : chart.height;
  const marks = scaleTicks(scale, count).map(({value, offset}) => {
    const label = (props.formatTick
      ? props.formatTick(value, locale.value, calendar.value)
      : legacy.value?.(value)) ?? defaultValueText(value);
    const truncated = props.truncate ? truncateCharacters(label, props.truncate, '') : label;
    return {
      value, label: truncated === label ? label : truncated + '…',
      position: `translate${horizontal.value ? 'X' : 'Y'}(${offset}px)`,
      visible: offset >= -10 && offset <= extent + 10,
    };
  });

  let cap = props.maxTicks;
  if (cap == null && marks.length > 1 && extent > 0) {
    const widest = horizontal.value ? marks.reduce((max, mark) => Math.max(max, characterCount(mark.label)), 1) : 0;
    cap = Math.max(1, Math.floor(extent / (horizontal.value ? widest * 7 + 16 : 18)));
  }
  if (!cap || marks.length <= cap) return marks;
  if (cap < 2) return marks.slice(0, Math.max(0, cap));
  const step = Math.ceil(marks.length / cap);
  const last = marks.length - 1;
  return [...marks.filter((_, index) => index % step === 0 && last - index >= step), marks[last]!];
});
</script>

<template>
  <g v-bind="axisAttrs()" :transform="origin" role="group" :aria-label="position + ' axis'">
    <line v-if="axisLine" x1="0" :x2="horizontal ? chart.width : 0" :y1="horizontal ? zero : 0"
      :y2="horizontal ? zero : chart.height" stroke="var(--color-text-primary)" stroke-width="1" />
    <g v-for="mark in ticks" :key="mark.value" :style="{transform: mark.position, opacity: mark.visible ? 1 : 0,
      transition: animated ? 'transform 150ms linear, opacity 150ms ease' : undefined}">
      <line v-if="showTicks" :x2="horizontal ? undefined : sign * 6" :y2="horizontal ? sign * 6 : undefined"
        stroke="var(--color-text-primary)" stroke-width="1" />
      <text :x="horizontal ? undefined : sign * 10" :y="horizontal ? (position === 'bottom' ? 18 : -10) : undefined"
        :dy="horizontal ? undefined : '0.32em'" :text-anchor="horizontal ? 'middle' : undefined"
        :class="horizontal ? undefined : 'astryx-charts__axis-' + position"
        fill="var(--color-text-secondary)" font-size="12">{{ mark.label }}</text>
    </g>
  </g>
</template>

<style>
/* A vertical label stays outside its physical edge, even inside an RTL chart. */
.astryx-charts__axis-left, .astryx-charts__axis-right:dir(rtl) { text-anchor: end; }
.astryx-charts__axis-right, .astryx-charts__axis-left:dir(rtl) { text-anchor: start; }
</style>
