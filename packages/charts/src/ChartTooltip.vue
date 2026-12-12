<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, onScopeDispose, shallowRef, useTemplateRef, watch} from 'vue';
import {HStack} from '@syntrofic/core/HStack';
import {Text} from '@syntrofic/core/Text';
import {VStack} from '@syntrofic/core/VStack';
import {Layer} from '@syntrofic/core/Layer';
import {observeResize} from '@syntrofic/core/utils';
import type {ChartTooltipProps} from './chrome.types';
import ChartSwatch from './ChartSwatch.vue';
import {useChart, useChartValueText} from './ChartContext';
import {swatchVariantForType} from './swatch';
import {deriveTooltipSeriesValues, hasMultiplePrimarySeries, shouldRenderHoverDot} from './tooltip';
import {formatValueText} from './valueText';
import type {ChartPointerEvent} from './types';
import {isBandScale, xPixel} from './utils';

const props = withDefaults(defineProps<ChartTooltipProps>(), {
  series: () => [], hoverIndicator: true, showHoverDots: true, placement: 'auto',
});
const chart = useChart();
const textContext = useChartValueText();
const hoveredIndex = shallowRef<number | null>(null);
let nearest: ChartPointerEvent['nearest'] = null;
const coordinates = shallowRef({x: 0, y: 0});
const contentRef = useTemplateRef<HTMLDivElement>('content');
const portal = computed(() => chart.svgRef.value?.parentElement ?? null);
const datum = computed(() => hoveredIndex.value == null ? undefined : chart.data[hoveredIndex.value]);
const xValue = computed(() => datum.value?.[chart.xKey]);
const keys = computed(() => new Set(chart.resolved.keys()));
const rows = computed(() => deriveTooltipSeriesValues(props.series, datum.value, keys.value, textContext));
const labelRows = computed(() => hasMultiplePrimarySeries(props.series));
const xText = computed(() => datum.value && !props.render
  ? formatValueText(xValue.value, chart.formatXValue, textContext)
  : '');
const content = computed(() => datum.value && props.render ? props.render(xValue.value, rows.value) : null);
const showCard = computed(() => datum.value != null && (!props.render || content.value != null));
// 官方 cardContent 条件：仅有悬停 datum 时填充内容；render 返回 null 时内容为空（与官方一致）。
const hasContent = computed(() => hoveredIndex.value != null && datum.value != null);
const renderContent = () => content.value;

function positionCard() {
  const svg = chart.svgRef.value;
  const host = contentRef.value?.parentElement;
  const point = nearest;
  const win = svg?.ownerDocument.defaultView;
  if (!host || !svg || !win || !point) return;
  const rect = svg.getBoundingClientRect();
  const {offsetWidth: width, offsetHeight: height} = host;
  const gap = 8;
  const left = rect.left + chart.margin.left + point.px;
  let x = left + gap;
  let y = rect.top + chart.margin.top;
  if (props.placement === 'left' || (props.placement === 'auto' && x + width > win.innerWidth)) {
    x = left - width - gap;
  } else if (props.placement === 'top') {
    x = left - width / 2;
    y -= height + gap;
  }
  const next = {
    x: Math.max(gap, Math.min(x, win.innerWidth - width - gap)),
    y: Math.max(gap, Math.min(y, win.innerHeight - height - gap)),
  };
  if (next.x !== coordinates.value.x || next.y !== coordinates.value.y) coordinates.value = next;
}

onScopeDispose(chart.onPointer(({nearest: point}) => {
  nearest = point;
  hoveredIndex.value = point?.dataIndex ?? null;
  positionCard();
}));
watch(contentRef, (card, _previous, cleanup) => {
  if (card?.parentElement) cleanup(observeResize(card.parentElement, positionCard));
}, {flush: 'post'});
watch([hoveredIndex, showCard, xValue, rows, () => props.placement, () => chart.width, () => chart.margin],
  positionCard, {flush: 'post'});

const indicator = computed(() => {
  const {xScale, width, height, margin, xKey} = chart;
  if (!props.hoverIndicator || !datum.value || xValue.value == null) return null;
  if (isBandScale(xScale) && props.series.some(series => series.type === 'bar')) {
    const left = xScale(String(xValue.value)) ?? 0;
    const x = Math.max(0, left - 8);
    const top = Math.min(8, margin.top);
    return {kind: 'band' as const, x, y: -top, width: Math.min(width, left + xScale.bandwidth() + 8) - x, height: height + top};
  }
  const x = xPixel(datum.value, xKey, xScale);
  return Number.isFinite(x) ? {kind: 'line' as const, x} : null;
});
const dots = computed(() => {
  const index = hoveredIndex.value;
  if (!props.showHoverDots || index == null) return [];
  return props.series.flatMap(series => {
    if (series._uid === undefined || !shouldRenderHoverDot(series.type)) return [];
    const point = chart.resolved.get(series._uid)?.find(point => point.dataIndex === index);
    return point && Number.isFinite(point.px) && Number.isFinite(point.py)
      ? [{key: series._uid, x: point.px, y: point.py, color: series.color ?? series._resolvedColor ?? 'var(--color-border-emphasized)'}]
      : [];
  });
});
</script>

<template>
  <rect v-if="indicator?.kind === 'band'" :x="indicator.x" :y="indicator.y" :width="indicator.width"
    :height="indicator.height" fill="currentColor" opacity="0.06" rx="4" pointer-events="none" />
  <line v-if="indicator?.kind === 'line'" :x1="indicator.x" :x2="indicator.x" y1="0" :y2="chart.height"
    stroke="var(--color-text-primary)" stroke-width="1" pointer-events="none" />
  <circle v-for="dot in dots" :key="dot.key" :cx="dot.x" :cy="dot.y" r="4"
    fill="var(--color-background-surface)" :stroke="dot.color" stroke-width="2" pointer-events="none" />
  <!-- A Teleport retains its source namespace. The native popover needs HTML. -->
  <foreignObject v-if="portal" width="0" height="0" aria-hidden="true">
    <Layer :open="showCard" mode="fixed" :teleport-to="portal" keeps-mounted
      :x="coordinates.x" :y="coordinates.y" :dismiss-on-outside-press="false" :return-focus="false"
      class-name="astryx-charts__tooltip">
      <!-- 官方契约：role="tooltip" 卡片常驻 DOM（隐藏在 layer 内），只有内容随悬停出现/消失。 -->
      <div ref="content" role="tooltip">
        <template v-if="hasContent">
          <component :is="renderContent" v-if="render" />
          <VStack v-else :gap="1">
            <Text type="body" weight="semibold">{{ xText }}</Text>
            <Text v-if="rows.length === 1 && !labelRows" type="supporting">{{ rows[0]?.formattedValue }}</Text>
            <VStack v-else :gap="1">
              <HStack v-for="(row, index) in rows" :key="row.key + '-' + index" :gap="2" :vAlign="'center'">
                <ChartSwatch :color="row.color" :variant="swatchVariantForType(row.type)" />
                <Text type="supporting">{{ row.label }}</Text>
                <Text type="supporting" weight="semibold">{{ row.formattedValue }}</Text>
              </HStack>
            </VStack>
          </VStack>
        </template>
      </div>
    </Layer>
  </foreignObject>
</template>

<style>
.astryx-layer__root.astryx-charts__tooltip {
  background-color: var(--color-background-popover);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-container);
  padding-block-start: var(--spacing-2);
  padding-block-end: var(--spacing-2);
  padding-inline-start: var(--spacing-3);
  padding-inline-end: var(--spacing-3);
  box-shadow: var(--shadow-med);
  pointer-events: none;
  white-space: nowrap;
}
</style>
