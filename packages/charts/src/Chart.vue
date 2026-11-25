<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, defineComponent, h, ref, toRaw, useAttrs, useId, useTemplateRef, watch} from 'vue';
import {HStack} from '@syntrofic/core/HStack';
import {Text} from '@syntrofic/core/Text';
import {VStack} from '@syntrofic/core/VStack';
import {VisuallyHidden} from '@syntrofic/core/VisuallyHidden';
import {useLocale, useTranslator} from '@syntrofic/core/i18n';
import {cx, mergeRefs, toStyle, type ClassInput} from '@syntrofic/core/utils';
import {provideChart} from './ChartContext';
import ChartLegend from './ChartLegend.vue';
import ChartTooltip from './ChartTooltip.vue';
import type {ChartProps} from './Chart.types';
import {deriveLegendItems} from './legend';
import {computeLayout} from './layout';
import {useChartColors} from './useChartColors';
import {formatList} from './formatters';
import {isUtilityMarkType, type ChartMargin, type ChartPointerEvent, type SeriesContext} from './types';

defineOptions({inheritAttrs: false});
const props = withDefaults(defineProps<ChartProps>(), {height: 300, legend: false, tooltip: false});
const attrs = useAttrs();
const defaults: ChartMargin = {top: 24, right: 24, bottom: 32, left: 48};
const root = useTemplateRef<HTMLDivElement>('root');
const svgRef = useTemplateRef<SVGSVGElement>('svg');
defineExpose({el: root, svgRef});
const id = useId();
const clipId = 'plot-' + id.replaceAll(':', '');
const descriptionId = id + '-desc';
const locale = useLocale();
const t = useTranslator();
const colors = useChartColors();
const handlers = new Set<(event: ChartPointerEvent) => void>();
const containerWidth = ref(0);
const size = (value: number) => Number.isFinite(value) ? Math.max(0, value) : 0;
const chartHeight = computed(() => size(props.height));
const margin = computed(() => ({...defaults, ...props.margin}));
const width = computed(() => size(containerWidth.value - margin.value.left - margin.value.right));
const height = computed(() => size(chartHeight.value - margin.value.top - margin.value.bottom));
const tableCell = (value: unknown) => value == null ? '' : String(value);

watch(root, (element, _previous, cleanup) => {
  if (!element) {
    containerWidth.value = 0;
    return;
  }
  const Observer = element.ownerDocument.defaultView?.ResizeObserver ?? globalThis.ResizeObserver;
  if (!Observer) {
    containerWidth.value = size(element.clientWidth);
    return;
  }
  const observer = new Observer(([entry]) => {
    if (entry) containerWidth.value = size(entry.contentRect.width);
  });
  observer.observe(element);
  cleanup(() => observer.disconnect());
}, {flush: 'post'});

watch([root, () => props.containerRef], ([element, target], _previous, cleanup) => {
  if (!element || target == null) return;
  const detach = mergeRefs(target)(element);
  if (detach) cleanup(detach);
}, {flush: 'post'});

function rootAttrs() {
  const {class: callerClass, style, ...rest} = attrs;
  const placeholderStyle = containerWidth.value === 0 ? {height: `${chartHeight.value}px`} : undefined;
  return {
    ...rest,
    class: cx(props.className, callerClass as ClassInput) || undefined,
    style: [toStyle({width: '100%'}, props.xstyle, placeholderStyle), style],
  };
}

const layout = computed(() => computeLayout({
  data: props.data, xKey: props.xKey, series: props.series,
  width: width.value, height: height.value, yBaseline: props.yBaseline, yDomain: props.yDomain, xDomain: props.xDomain,
}));
const primary = computed(() => props.series.filter(series => !isUtilityMarkType(series.type)));
const tableKeys = computed(() => Array.from(new Set(primary.value.flatMap(series => series.dataKeys))));
const showTable = computed(() => props.data.length > 0 && tableKeys.value.length > 0 &&
  props.data.length * tableKeys.value.length <= 100);
const accessibleLabel = computed(() => props.title ?? (primary.value.length > 0
  ? t('@astryx.chart.labelWithSeries', {series: formatList(primary.value.map(s => s.label ?? s.key), locale.value), xKey: props.xKey})
  : t('@astryx.chart.label')));

const coloredSeries = computed(() => {
  const needsColor = primary.value.filter(series => series.color == null);
  const palette = colors.categorical(Math.max(needsColor.length, 1));
  needsColor.forEach((series, index) => { toRaw(series)._resolvedColor = palette[index]; });
  return props.series.slice();
});
const chartLegend = computed(() => {
  if (!props.legend) return null;
  const config = props.legend === true ? {} : props.legend;
  return {...config, items: config.items ?? deriveLegendItems(coloredSeries.value), position: config.position ?? 'bottom'};
});
const ChartLayout = defineComponent({
  setup(_props, {slots}) {
    return () => {
      const plot = slots.default?.() ?? [];
      const legend = chartLegend.value;
      if (!legend) return plot;
      const horizontal = legend.position === 'start' || legend.position === 'end';
      const before = legend.position === 'top' || legend.position === 'start';
      const chartArea = horizontal ? [h('div', {style: {flex: 1, minWidth: 0, overflow: 'clip'}}, plot)] : plot;
      const legendNode = h(ChartLegend, legend);
      return h(horizontal ? HStack : VStack, {gap: 4}, {
        default: () => before ? [legendNode, ...chartArea] : [...chartArea, legendNode],
      });
    };
  },
});
const tooltipConfig = computed(() => typeof props.tooltip === 'object' ? props.tooltip : {});

const seriesContext = computed<SeriesContext>(() => ({
  data: props.data, xKey: props.xKey, xScale: layout.value.xScale, yScale: layout.value.yScale,
  yBandScale: layout.value.yBandScale, width: width.value, height: height.value,
}));
const renderSeries = () => {
  const {resolved} = layout.value;
  return coloredSeries.value.map(series => {
    const points = series._uid === undefined ? undefined : resolved.get(series._uid);
    return points ? h('g', {key: series._uid}, [series.render(points, seriesContext.value)]) : null;
  });
};
const renderGrid = () => props.grid;
const renderAxes = () => props.axes;
const renderInteractions = () => props.interactions;
const renderChildren = () => props.children;
const dispatch = (event: ChartPointerEvent) => { handlers.forEach(handler => handler(event)); };

function pointerMove(event: PointerEvent) {
  if (!handlers.size) return;
  const node = event.currentTarget as SVGRectElement;
  const svg = node.ownerSVGElement;
  const transform = node.getScreenCTM()?.inverse();
  if (!svg || !transform) return;
  const cursor = svg.createSVGPoint();
  cursor.x = event.clientX;
  cursor.y = event.clientY;
  const {x, y} = cursor.matrixTransform(transform);
  let nearest: ChartPointerEvent['nearest'] = null;
  let minimum = Infinity;
  for (const [seriesKey, points] of layout.value.resolved) {
    for (const point of points) {
      const distance = Math.abs(point.px - x);
      if (distance < minimum) {
        minimum = distance;
        nearest = {...point, seriesKey};
      }
    }
  }
  dispatch({x, y, nearest, active: event.buttons > 0});
}

function pointerLeave() {
  if (!handlers.size) return;
  dispatch({x: -1, y: -1, nearest: null, active: false});
}

provideChart({
  get width() { return width.value; },
  get height() { return height.value; },
  get margin() { return margin.value; },
  get data() { return props.data; },
  get xKey() { return props.xKey; },
  get xScale() { return layout.value.xScale; },
  get yScale() { return layout.value.yScale; },
  get yBandScale() { return layout.value.yBandScale; },
  get resolved() { return layout.value.resolved; },
  onPointer(handler) {
    handlers.add(handler);
    return () => { handlers.delete(handler); };
  },
  svgRef,
});
</script>

<template>
  <div ref="root" v-bind="rootAttrs()">
    <template v-if="containerWidth > 0">
      <div v-if="title || subtitle" style="margin-block-end: var(--spacing-4)">
        <Text v-if="title" type="body" weight="semibold" display="block">{{ title }}</Text>
        <Text v-if="subtitle" type="supporting" display="block">{{ subtitle }}</Text>
      </div>
      <ChartLayout>
        <svg ref="svg" width="100%" :height="chartHeight" role="img"
          :aria-label="accessibleLabel" :aria-describedby="subtitle ? descriptionId : undefined">
          <title v-if="title">{{ title }}</title>
          <desc v-if="subtitle" :id="descriptionId">{{ subtitle }}</desc>
          <defs><clipPath :id="clipId"><rect x="0" y="0" :width="width" :height="height" /></clipPath></defs>
          <g :transform="`translate(${margin.left},${margin.top})`">
            <slot name="grid"><component :is="renderGrid" v-if="grid" /></slot>
            <g :clip-path="`url(#${clipId})`"><component :is="renderSeries" /></g>
            <slot name="axes"><component :is="renderAxes" v-if="axes" /></slot>
            <rect x="0" y="0" :width="width" :height="height" fill="transparent"
              @pointermove="pointerMove" @pointerleave="pointerLeave" @pointercancel="pointerLeave" />
            <slot name="interactions"><component :is="renderInteractions" v-if="interactions" /></slot>
            <ChartTooltip v-if="tooltip" v-bind="tooltipConfig" :series="coloredSeries" />
            <slot><component :is="renderChildren" v-if="children" /></slot>
          </g>
        </svg>
      </ChartLayout>
      <VisuallyHidden v-if="showTable" as="div">
        <table>
          <caption>{{ t('@astryx.chart.dataTableCaption', {label: accessibleLabel}) }}</caption>
          <thead><tr><th scope="col">{{ xKey }}</th><th v-for="key in tableKeys" :key="key" scope="col">{{ key }}</th></tr></thead>
          <tbody><tr v-for="(datum, index) in data" :key="index">
            <th scope="row">{{ tableCell(datum[xKey]) }}</th>
            <td v-for="key in tableKeys" :key="key">{{ tableCell(datum[key]) }}</td>
          </tr></tbody>
        </table>
      </VisuallyHidden>
    </template>
  </div>
</template>
