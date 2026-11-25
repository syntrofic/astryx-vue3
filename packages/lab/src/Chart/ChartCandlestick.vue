<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed} from 'vue';
import type {ChartCandlestickProps} from './Chart.types';
import {isBandScale, useChart} from './ChartContext';
import {numberAt} from './chartPoints';

const props = withDefaults(defineProps<ChartCandlestickProps>(), {
  variant: 'default',
  upColor: 'var(--color-data-categorical-green)',
  downColor: 'var(--color-data-categorical-red)',
  bodyWidth: 0.6,
  strokeWidth: 1.5,
  radius: 2,
});
const chart = useChart();
const candles = computed(() => {
  const {data, xKey, xScale, yScale} = chart;
  if (!isBandScale(xScale)) return null;
  const bandWidth = xScale.bandwidth();
  const width = bandWidth * props.bodyWidth;

  return data.flatMap((row, index) => {
    const left = xScale(String(row[xKey]));
    if (left === undefined) return [];
    const open = numberAt(row, props.open);
    const close = numberAt(row, props.close);
    const yOpen = yScale(open);
    const yClose = yScale(close);
    const top = Math.min(yOpen, yClose);
    const bottom = Math.max(yOpen, yClose);
    const x = left + bandWidth / 2;

    return [{
      index, x, top, bottom, width, yOpen, yClose, tickLength: width * 0.4,
      yHigh: yScale(numberAt(row, props.high)),
      yLow: yScale(numberAt(row, props.low)),
      fill: props.color ?? (close >= open ? props.upColor : props.downColor),
    }];
  });
});
</script>

<template>
  <g v-if="candles">
    <g v-for="candle in candles" :key="candle.index">
      <template v-if="variant === 'bar'">
        <line :x1="candle.x" :x2="candle.x" :y1="candle.yHigh" :y2="candle.yLow"
          :stroke="candle.fill" :stroke-width="strokeWidth" />
        <line :x1="candle.x - candle.tickLength" :x2="candle.x" :y1="candle.yOpen" :y2="candle.yOpen"
          :stroke="candle.fill" :stroke-width="strokeWidth" />
        <line :x1="candle.x" :x2="candle.x + candle.tickLength" :y1="candle.yClose" :y2="candle.yClose"
          :stroke="candle.fill" :stroke-width="strokeWidth" />
      </template>
      <template v-else>
        <line :x1="candle.x" :x2="candle.x" :y1="candle.yHigh" :y2="candle.top"
          :stroke="candle.fill" :stroke-width="strokeWidth" />
        <line :x1="candle.x" :x2="candle.x" :y1="candle.bottom" :y2="candle.yLow"
          :stroke="candle.fill" :stroke-width="strokeWidth" />
        <rect :x="candle.x - candle.width / 2" :y="candle.top" :width="candle.width"
          :height="Math.max(1, candle.bottom - candle.top)" :fill="candle.fill" :rx="radius" :ry="radius" />
      </template>
    </g>
  </g>
</template>
