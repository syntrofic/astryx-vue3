<script setup lang="ts">
import {Icon} from '@syntrofic/core/Icon';
import {StopSolidIcon} from '../shared/templateIcons';
import {computed, onBeforeUnmount, onMounted, ref, watch} from 'vue';
import {Card} from '@syntrofic/core/Card';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import {VisuallyHidden} from '@syntrofic/core/VisuallyHidden';
import {activeUsersData, xAxisLabels, xAxisTicks} from './dashboardData';

const series = [
  {key: 'allUsers', label: 'All Users', color: 'var(--color-data-categorical-blue, #0171E3)'},
  {key: 'desktop', label: 'Desktop', color: 'var(--color-data-categorical-orange, #EB6E00)'},
  {key: 'mobile', label: 'Mobile', color: 'var(--color-data-categorical-purple, #6B1EFD)'},
] as const;
const chartHeight = 300;
const plotTop = 5;
const plotBottom = 265;
const plotLeft = 40;
const lastHour = activeUsersData.length - 1;
const yTicks = [0, 20, 40, 60, 80, 100, 120];

const chart = ref<HTMLElement>();
const tickMeasurements = ref<HTMLElement>();
const tooltip = ref<HTMLElement>();
const width = ref(0);
const labelWidths = ref<number[]>([]);
const yLabelHeights = ref<number[]>([]);
const tooltipSize = ref({width: 0, height: 0});
const hover = ref<{hour: number; y: number}>();
const keyboardActive = ref(false);
const keyboardIndex = ref<number>();
const activeHour = computed(() => hover.value?.hour ?? (keyboardActive.value ? keyboardIndex.value : undefined));
let observer: ResizeObserver | undefined;
let hoverFrame: number | undefined;

function measureLabels(): void {
  if (!tickMeasurements.value) return;
  const labels = tickMeasurements.value.children;
  const element = chart.value;
  const rect = element?.getBoundingClientRect();
  const scaleX = element?.offsetWidth && rect?.width ? rect.width / element.offsetWidth : 1;
  const scaleY = element?.offsetHeight && rect?.height ? rect.height / element.offsetHeight : 1;
  labelWidths.value = xAxisTicks.map((_, index) => (labels[index]?.getBoundingClientRect().width ?? 0) / scaleX);
  yLabelHeights.value = yTicks.map((_, index) => (labels[xAxisTicks.length + index]?.getBoundingClientRect().height ?? 0) / scaleY);
}

function measureTooltip(): void {
  if (!tooltip.value) return;
  const {offsetWidth, offsetHeight} = tooltip.value;
  tooltipSize.value = {width: offsetWidth, height: offsetHeight};
}

onMounted(() => {
  const element = chart.value;
  if (!element) return;
  width.value = element.clientWidth || width.value;
  measureLabels();
  if (typeof ResizeObserver === 'undefined') return;
  observer = new ResizeObserver(entries => {
    for (const entry of entries) {
      if (entry.target === element && entry.contentRect.width > 0) {
        width.value = Math.round(entry.contentRect.width);
      }
      if (entry.target === tooltip.value) measureTooltip();
    }
    measureLabels();
  });
  observer.observe(element);
  for (const label of Array.from(tickMeasurements.value?.children ?? [])) observer.observe(label);
});
watch(tooltip, (element, previous) => {
  if (previous) observer?.unobserve(previous);
  if (element) {
    measureTooltip();
    observer?.observe(element);
  }
}, {flush: 'post'});
onBeforeUnmount(() => {
  observer?.disconnect();
  cancelHoverFrame();
});

const plotRight = computed(() => Math.max(plotLeft + 1, width.value - 10));
const x = (hour: number) => plotLeft + hour / lastHour * (plotRight.value - plotLeft);
const y = (value: number) => plotBottom - value / 120 * (plotBottom - plotTop);

const ticks = computed(() => {
  let end = width.value;
  return [...xAxisTicks].reverse().flatMap((hour, reverseIndex) => {
    const index = xAxisTicks.length - 1 - reverseIndex;
    const halfWidth = (labelWidths.value[index] ?? 0) / 2;
    const coordinate = reverseIndex === 0 ? Math.min(x(hour), end - halfWidth) : x(hour);
    if (coordinate - halfWidth < 0 || coordinate + halfWidth > end) return [];
    end = coordinate - halfWidth - 5;
    return [{hour, coordinate}];
  }).reverse();
});
const verticalTicks = computed(() => {
  let top = 0;
  return [...yTicks].reverse().flatMap((value, index) => {
    const halfHeight = (yLabelHeights.value[yTicks.length - 1 - index] ?? 0) / 2;
    const coordinate = index === 0 ? Math.max(y(value), halfHeight) : y(value);
    if (coordinate - halfHeight < top || coordinate + halfHeight > chartHeight) return [];
    top = coordinate + halfHeight + 5;
    return [{value, coordinate}];
  }).reverse();
});
const horizontalGrid = computed(() => [...new Set([0, ...verticalTicks.value.map(tick => tick.value), 120])]);

const lines = computed(() => series.map(item => ({
  ...item,
  points: activeUsersData.map(point => `${x(point.hour)},${y(point[item.key])}`).join(' '),
})));
const activePoint = computed(() => activeHour.value == null ? undefined : activeUsersData[activeHour.value]);
const announcement = computed(() => {
  const point = activePoint.value;
  return point ? `${point.label}. ${series.map(item => `${item.label}: ${point[item.key]}`).join(', ')}` : '';
});

function fitTooltip(anchor: number, size: number, start: number, end: number): number {
  const offset = 10;
  const forward = anchor + offset;
  return Math.max(start, forward + size > end ? anchor - offset - size : forward);
}

const tooltipStyle = computed(() => {
  const point = activePoint.value;
  const size = tooltipSize.value;
  if (!point || !size.width || !size.height) return {visibility: 'hidden' as const};
  const left = fitTooltip(x(point.hour), size.width, plotLeft, plotRight.value);
  const top = fitTooltip(hover.value?.y ?? (plotTop + chartHeight) / 2, size.height, plotTop, plotBottom);
  return {transform: `translate(${left}px, ${top}px)`};
});

function pointAt(position: Pick<MouseEvent, 'clientX' | 'clientY'>, keepOutside = false): void {
  const bounds = chart.value?.getBoundingClientRect();
  if (!width.value || !bounds?.width || !bounds.height) return;
  const px = Math.round((position.clientX - bounds.left) / bounds.width * width.value);
  const py = Math.round((position.clientY - bounds.top) / bounds.height * chartHeight);
  if (px < plotLeft || px > plotRight.value || py < plotTop || py > plotBottom) {
    if (!keepOutside) hover.value = undefined;
    return;
  }
  const offset = (px - plotLeft) / (plotRight.value - plotLeft) * lastHour;
  hover.value = {hour: Math.ceil(offset - 0.5), y: py};
}

function cancelHoverFrame(): void {
  if (hoverFrame !== undefined) cancelAnimationFrame(hoverFrame);
  hoverFrame = undefined;
}

function schedulePoint(position: Pick<MouseEvent, 'clientX' | 'clientY'>, keepOutside = false): void {
  const {clientX, clientY} = position;
  cancelHoverFrame();
  hoverFrame = requestAnimationFrame(() => {
    hoverFrame = undefined;
    pointAt({clientX, clientY}, keepOutside);
  });
}

function handleTouchMove(event: TouchEvent): void {
  const touch = event.touches[0];
  if (touch) schedulePoint(touch, true);
}

function focusChart(): void {
  if (keyboardIndex.value !== undefined) return;
  keyboardIndex.value = 0;
  keyboardActive.value = true;
}

function moveSelection(event: KeyboardEvent): void {
  const current = keyboardIndex.value;
  let index: number;
  switch (event.key) {
    case 'ArrowLeft': index = current === undefined ? lastHour : current - 1; break;
    case 'ArrowRight': index = current === undefined ? 0 : current + 1; break;
    case 'Enter':
      if (current !== undefined) keyboardActive.value = !keyboardActive.value;
      event.preventDefault();
      return;
    default: return;
  }
  event.preventDefault();
  if (index < 0 || index > lastHour) return;
  keyboardIndex.value = index;
  keyboardActive.value = true;
}

function leaveChart(): void {
  cancelHoverFrame();
  hover.value = undefined;
}
</script>

<template>
  <VStack :gap="3">
    <div ref="chart" class="chart" tabindex="0" role="group"
      aria-label="Active users over 24 hours. Use the arrow keys to explore and Enter to toggle the tooltip."
      @focus="focusChart" @blur="keyboardActive = false"
      @keydown="moveSelection" @mouseenter="pointAt" @mousemove="schedulePoint" @mouseleave="leaveChart"
      @touchmove.passive="handleTouchMove">
      <div ref="tickMeasurements" class="chart__measure" aria-hidden="true">
        <span v-for="hour in xAxisTicks" :key="`x-${hour}`">{{ xAxisLabels[hour] }}</span>
        <span v-for="value in yTicks" :key="`y-${value}`">{{ value }}</span>
      </div>
      <svg v-if="width > 0" aria-hidden="true" class="chart__svg" :viewBox="`0 0 ${width} ${chartHeight}`">
        <line v-for="value in horizontalGrid" :key="value" class="chart__grid"
          :x1="plotLeft" :x2="plotRight" :y1="y(value)" :y2="y(value)" />
        <text v-for="tick in verticalTicks" :key="tick.value" class="chart__tick"
          :x="plotLeft - 8" :y="tick.coordinate" dy=".355em" text-anchor="end">{{ tick.value }}</text>
        <text v-for="tick in ticks" :key="tick.hour" class="chart__tick"
          :x="tick.coordinate" :y="plotBottom + 8" dy=".71em" text-anchor="middle">
          {{ xAxisLabels[tick.hour] }}
        </text>
        <line v-if="activePoint" class="chart__grid" :x1="x(activePoint.hour)" :x2="x(activePoint.hour)"
          :y1="plotTop" :y2="plotBottom" />
        <polyline v-for="line in lines" :key="line.key" class="chart__line"
          :points="line.points" :stroke="line.color" stroke-width="2" pathLength="1" fill="none" />
        <g v-if="activePoint">
          <circle v-for="line in series" :key="line.key" :cx="x(activePoint.hour)" :cy="y(activePoint[line.key])"
            r="4" :fill="line.color" stroke="#fff" stroke-width="2" />
        </g>
      </svg>
      <div v-if="activePoint" ref="tooltip" aria-hidden="true" class="chart__tooltip" :style="tooltipStyle">
        <Card :padding="3">
          <VStack :gap="1">
            <Text type="supporting" color="secondary">{{ activePoint.label }}</Text>
            <HStack v-for="item in series" :key="item.key" :gap="2" v-align="center">
              <Icon :icon="StopSolidIcon" size="xsm" :style="{color: item.color}" />
              <Text type="supporting">{{ item.label }}: {{ activePoint[item.key] }}</Text>
            </HStack>
          </VStack>
        </Card>
      </div>
      <VisuallyHidden as="span" aria-live="polite">{{ keyboardActive && !hover ? announcement : '' }}</VisuallyHidden>
    </div>
    <HStack :gap="6" v-align="center">
      <HStack v-for="item in series" :key="item.key" :gap="2" v-align="center">
        <Icon :icon="StopSolidIcon" size="xsm" :style="{color: item.color}" />
        <Text type="supporting" color="secondary">{{ item.label }}</Text>
      </HStack>
    </HStack>
  </VStack>
</template>

<style scoped>
.chart {
  position: relative;
  height: 300px;
  min-width: 0;
}

.chart__svg {
  display: block;
  width: 100%;
  height: 100%;
}

.chart__grid {
  stroke: var(--color-border, rgba(5, 54, 89, 0.1));
}

.chart__tick, .chart__measure {
  fill: var(--color-text-secondary, #445564);
  font-size: var(--font-size-sm, 12px);
}

.chart__measure {
  position: absolute;
  display: flex;
  align-items: start;
  width: max-content;
  height: 0;
  overflow: hidden;
  visibility: hidden;
  white-space: nowrap;
  line-height: normal;
}

.chart__tooltip {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 1;
  pointer-events: none;
  white-space: nowrap;
}

@media (prefers-reduced-motion: no-preference) {
  .chart__tooltip {
    transition: transform 400ms ease;
  }

  .chart__line {
    animation: chart-draw 1.5s ease;
  }

  @keyframes chart-draw {
    from { stroke-dasharray: 0 1; }
    to { stroke-dasharray: 1 1; }
  }
}
</style>
