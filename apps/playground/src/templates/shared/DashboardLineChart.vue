<script setup lang="ts">
import {computed, onMounted, onUnmounted, ref, useId, watchEffect} from 'vue';

const props = withDefaults(defineProps<{
  label: string;
  labels?: string[];
  series: {label: string; color: string; values: number[]; area?: boolean; dashed?: boolean}[];
  height?: number;
  unit?: string;
  axisUnit?: string;
  tooltipDigits?: number;
  prefix?: string;
  domain?: [number, number];
  ticks?: number[];
  compact?: boolean;
}>(), {height: 208, unit: '', prefix: ''});

const detailsId = useId();
const canvas = ref<HTMLCanvasElement>();
const palette = ref<HTMLSpanElement>();
const size = ref(0);
const cursor = ref(-1);
const count = computed(() => props.series[0]?.values.length ?? 0);
const active = computed(() => Math.min(cursor.value, count.value - 1));
let observer: ResizeObserver | undefined;
let themeObserver: MutationObserver | undefined;
const themeVersion = ref(0);

onMounted(() => {
  if (!canvas.value) return;
  size.value = canvas.value.clientWidth;
  if (typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(() => {
      size.value = canvas.value?.clientWidth ?? 0;
    });
    observer.observe(canvas.value);
  }
  themeObserver = new MutationObserver(() => { themeVersion.value++; });
  for (let ancestor = canvas.value.parentElement; ancestor; ancestor = ancestor.parentElement) {
    themeObserver.observe(ancestor, {attributes: true});
  }
});
onUnmounted(() => {
  observer?.disconnect();
  themeObserver?.disconnect();
});

const axisFormat = new Intl.NumberFormat('en-US', {notation: 'compact', maximumFractionDigits: 1});
const tooltipFormat = computed(() => new Intl.NumberFormat('en-US', {maximumFractionDigits: props.tooltipDigits ?? 2}));

function valueText(value: number, isAxis = false) {
  const format = isAxis ? axisFormat : tooltipFormat.value;
  return props.prefix + format.format(value) + (isAxis ? props.axisUnit ?? props.unit : props.unit);
}

watchEffect(() => {
  const el = canvas.value;
  const probe = palette.value;
  const width = size.value;
  const index = active.value;
  void themeVersion.value;
  if (!el || !probe || !width || !count.value) return;
  const ctx = el.getContext('2d');
  if (!ctx) return;
  const ratio = window.devicePixelRatio || 1;
  el.width = width * ratio;
  el.height = props.height * ratio;
  ctx.scale(ratio, ratio);
  const left = props.compact ? 2 : 48;
  const right = width - (props.compact ? 2 : 20);
  const top = props.compact ? 3 : 14;
  const bottom = props.height - (props.compact ? 3 : 26);
  const values = props.series.flatMap(line => line.values);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || Math.abs(max) || 1;
  const domainMin = props.domain?.[0] ?? (min === 0 ? min : min - range * .06);
  const domainMax = props.domain?.[1] ?? (max + range * .06);
  const x = (i: number) => left + (right - left) * i / Math.max(1, count.value - 1);
  const y = (value: number) => bottom - (bottom - top) * (value - domainMin) / (domainMax - domainMin);
  const color = (value: string) => {
    probe.style.color = value;
    return getComputedStyle(probe).color;
  };
  const axisInk = color('var(--color-text-secondary)');
  const gridInk = color('var(--color-border)');
  if (!props.compact) {
    ctx.font = '11px system-ui';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let i = 0; i <= 4; i++) {
      const tickY = bottom - (bottom - top) * i / 4;
      ctx.beginPath();
      ctx.strokeStyle = gridInk;
      ctx.moveTo(left, tickY);
      ctx.lineTo(right, tickY);
      ctx.stroke();
      ctx.fillStyle = axisInk;
      ctx.fillText(valueText(domainMin + (domainMax - domainMin) * i / 4, true), left - 6, tickY);
    }
    const ticks = props.ticks ?? Array.from({length: Math.min(5, count.value)}, (_, i) =>
      Math.round(i * (count.value - 1) / Math.max(1, Math.min(5, count.value) - 1)));
    ctx.textAlign = 'center';
    for (const tick of ticks) ctx.fillText(props.labels?.[tick] ?? '', x(tick), bottom + 16);
  }
  for (const line of props.series) {
    const ink = color(line.color);
    ctx.beginPath();
    line.values.forEach((value, i) => i === 0 ? ctx.moveTo(x(i), y(value)) : ctx.lineTo(x(i), y(value)));
    ctx.strokeStyle = ink;
    ctx.lineWidth = props.compact ? 1.5 : 2;
    ctx.setLineDash(line.dashed ? [4, 4] : []);
    ctx.stroke();
    if (line.area) {
      ctx.lineTo(x(line.values.length - 1), bottom);
      ctx.lineTo(left, bottom);
      ctx.closePath();
      const fill = ctx.createLinearGradient(0, top, 0, bottom);
      fill.addColorStop(0, ink);
      fill.addColorStop(1, 'transparent');
      ctx.globalAlpha = .2;
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
  if (!props.compact && index >= 0) {
    ctx.setLineDash([]);
    ctx.lineWidth = 1;
    ctx.strokeStyle = axisInk;
    ctx.beginPath();
    ctx.moveTo(x(index), top);
    ctx.lineTo(x(index), bottom);
    ctx.stroke();
    for (const line of props.series) {
      const value = line.values[index];
      if (value === undefined) continue;
      ctx.beginPath();
      ctx.arc(x(index), y(value), 4, 0, Math.PI * 2);
      ctx.fillStyle = color(line.color);
      ctx.fill();
    }
  }
});

function pointAt(event: PointerEvent) {
  if (props.compact) return;
  const position = (event.offsetX - 48) / Math.max(1, size.value - 68);
  cursor.value = Math.max(0, Math.min(count.value - 1, Math.round(position * (count.value - 1))));
}

function move(step: number) {
  cursor.value = active.value < 0
    ? 0
    : Math.max(0, Math.min(count.value - 1, active.value + step));
}
</script>

<template>
  <figure class="tpl-dashboard-chart">
    <canvas ref="canvas" role="img" :aria-label="label"
      :aria-describedby="compact ? undefined : detailsId"
      :tabindex="compact ? undefined : 0" :style="{height: height + 'px'}"
      @focus="move(0)"
      @pointermove="pointAt" @pointerleave="cursor = -1"
      @keydown.left.prevent="move(-1)" @keydown.right.prevent="move(1)"
      @keydown.home.prevent="cursor = 0" @keydown.end.prevent="cursor = count - 1" @keydown.esc="cursor = -1"
      @blur="cursor = -1" />
    <span ref="palette" aria-hidden="true" class="tpl-dashboard-chart__palette" />
    <figcaption v-if="!compact" class="tpl-dashboard-chart__legend">
      <span v-for="line in series" :key="line.label"><i :style="{background: line.color}" />{{ line.label }}</span>
    </figcaption>
    <div v-if="!compact" :id="detailsId" class="tpl-dashboard-chart__details"
      :hidden="active < 0" aria-live="polite">
      <strong>{{ labels?.[active] }}</strong>
      <span v-for="line in series" :key="line.label">
        {{ line.label }} · {{ valueText(line.values[active] ?? 0) }}
      </span>
    </div>
  </figure>
</template>

<style scoped>
.tpl-dashboard-chart {position: relative; min-width: 0; margin: 0; width: 100%;}
canvas {display: block; width: 100%;}
.tpl-dashboard-chart__palette {display: none;}
.tpl-dashboard-chart__legend {display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; color: var(--color-text-secondary); font-size: 12px;}
.tpl-dashboard-chart__legend i {display: inline-block; width: 8px; height: 8px; margin-inline-end: 6px; border-radius: 50%;}
.tpl-dashboard-chart__details {position: absolute; top: 8px; inset-inline-end: 8px; padding: 8px 12px; border-radius: 8px; background: var(--color-bg-surface, var(--color-bg-page)); border: 1px solid var(--color-border); font-size: 12px; pointer-events: none;}
.tpl-dashboard-chart__details span {display: block;}
</style>
