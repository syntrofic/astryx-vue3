<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed, onMounted, ref, shallowRef, watch, type ComponentPublicInstance} from 'vue';
import {AppShell} from '@syntrofic/core/AppShell';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {useAnimatedLayout} from '@syntrofic/core/composables';
import {Grid} from '@syntrofic/core/Grid';
import {ScrollableArea} from '@syntrofic/core/ScrollableArea';
import {Section} from '@syntrofic/core/Section';
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core/SegmentedControl';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import AnimatedLayoutPerfMiddle from './AnimatedLayoutPerfMiddle.vue';
import {formatBenchmarkChange, formatCount, formatDuration} from './perfReadings';
import {ROW_HEIGHT, TOGGLES, VIEWPORT_HEIGHT, useAnimatedLayoutPerf, type LayoutMetrics} from './useAnimatedLayoutPerf';

const storageKey = 'syntrofic-sandbox:animated-layout-perf:baselines';
const rowCount = ref('5000');
const rendering = ref('full');
const glide = ref('on');
const scrollTop = ref(0);
const viewportComponent = shallowRef<InstanceType<typeof ScrollableArea> | null>(null);
const viewport = computed(() => viewportComponent.value?.el ?? null);
const middleItem = shallowRef<InstanceType<typeof AnimatedLayoutPerfMiddle> | null>(null);
const animatedLayout = useAnimatedLayout({containerRef: viewport});
const {metrics, running, measure, stop, reset} = useAnimatedLayoutPerf();
const baselines = shallowRef<Record<string, LayoutMetrics>>({});
const count = computed(() => Number(rowCount.value));
const middle = computed(() => Math.floor(count.value / 2));
const workload = computed(() => `${rowCount.value}:${rendering.value}:${glide.value}`);
const baseline = computed(() => baselines.value[workload.value]);
const presets = ['1000', '5000', '10000'];
const virtualized = computed(() => rendering.value === 'virtualized');
const range = computed(() => {
  if (!virtualized.value) return {start: 0, end: count.value};
  const start = Math.min(Math.max(0, Math.floor(scrollTop.value / ROW_HEIGHT) - 8), Math.max(0, count.value - 1));
  return {start, end: Math.min(count.value, start + Math.ceil(VIEWPORT_HEIGHT / ROW_HEIGHT) + 16)};
});
const rows = computed(() => Array.from({length: range.value.end - range.value.start}, (_, offset) => range.value.start + offset));

watch(workload, reset);
watch([viewport, virtualized], ([element, enabled], _previous, onCleanup) => {
  if (!element || !enabled) return;
  const update = () => { scrollTop.value = element.scrollTop; };
  update();
  element.addEventListener('scroll', update, {passive: true});
  onCleanup(() => element.removeEventListener('scroll', update));
}, {flush: 'post'});

onMounted(() => {
  try {
    const saved = JSON.parse(window.localStorage.getItem(storageKey) ?? '{}') as Record<string, LayoutMetrics> | null;
    if (saved) baselines.value = saved;
  } catch {
    // Measurements work with session-only baselines when storage is unavailable.
  }
});

function start(): void {
  if (!viewport.value) return;
  void measure(viewport.value, middle.value, next => {
    if (!middleItem.value) return false;
    middleItem.value.toggle(next);
    return true;
  }, top => { scrollTop.value = top; });
}
function captureMiddle(value: Element | ComponentPublicInstance | null): void {
  middleItem.value = value as InstanceType<typeof AnimatedLayoutPerfMiddle> | null;
}
function save(): void {
  baselines.value = {...baselines.value, [workload.value]: metrics.value};
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(baselines.value));
  } catch {
    // The in-memory comparison is still available.
  }
}

const readings = [
  ['Commit + walk', formatDuration, 'walkMs'], ['Rectangles read', formatCount, 'rectsRead'],
  ['Elements animated', formatCount, 'animated'], ['Time to first frame', formatDuration, 'firstFrameMs'],
  ['Long tasks', formatCount, 'longTasks'], ['Long task time', formatDuration, 'longTaskMs'],
  ['Frames', formatCount, 'frames'], ['Dropped frames', formatCount, 'droppedFrames'],
] as const;
const comparison = {noBaseline: 'no baseline', noValue: 'baseline saved'};
</script>

<template>
  <div class="sandbox-animated-perf">
    <AppShell :content-padding="4" height="fill">
      <VStack :gap="4">
        <VStack :gap="1">
          <Heading :level="2">Animated Layout Performance</Heading>
          <Text type="body" color="secondary">
            Expand and collapse an item in the middle of a long list through useAnimatedLayout, and measure the layout walk,
            the rectangles it reads, the elements it animates, long tasks and dropped frames.
          </Text>
        </VStack>
        <Section variant="muted" :padding="3" :dividers="['bottom']">
          <HStack :gap="4" v-align="center" wrap="wrap">
            <SegmentedControl v-model:value="rowCount" label="Rows" size="sm" :is-disabled="running"
              disabled-message="Stop the active run before changing the list.">
              <SegmentedControlItem v-for="value in presets" :key="value" :value="value" :label="Number(value).toLocaleString()" />
            </SegmentedControl>
            <SegmentedControl v-model:value="rendering" label="Rendering" size="sm" :is-disabled="running"
              disabled-message="Stop the active run before changing rendering.">
              <SegmentedControlItem value="full" label="Every row" />
              <SegmentedControlItem value="virtualized" label="Virtualized" />
            </SegmentedControl>
            <SegmentedControl v-model:value="glide" label="Glide" size="sm" :is-disabled="running"
              disabled-message="Stop the active run before changing the glide.">
              <SegmentedControlItem value="on" label="With handle" />
              <SegmentedControlItem value="off" label="No handle" />
            </SegmentedControl>
            <Button :label="running ? 'Running…' : 'Run benchmark'" :on-click="start" :is-disabled="running" />
            <Button label="Stop" variant="secondary" :is-disabled="!running" :on-click="stop" />
            <Button label="Save as baseline" variant="secondary" :is-disabled="running || metrics.walkMs === null" :on-click="save" />
          </HStack>
        </Section>
        <Grid :columns="{minWidth: 360, max: 2}" :gap="4">
          <Card :padding="3">
            <VStack :gap="3">
              <Heading :level="3">Run metrics</Heading>
              <HStack :gap="2" wrap="wrap">
                <Badge :label="`${count.toLocaleString()} rows`" />
                <Badge :label="virtualized ? 'Virtualized' : 'Every row'" />
                <Badge :label="glide === 'on' ? 'With handle' : 'No handle'" />
                <Badge :label="`${TOGGLES} toggles`" />
              </HStack>
              <Grid :columns="2" :gap="3">
                <VStack v-for="[label, format, field] in readings" :key="field" :gap="0.5">
                  <Text type="label">{{ label }}</Text>
                  <Text type="code">{{ format(metrics[field]) }} · {{ formatBenchmarkChange(metrics[field], baseline?.[field] ?? null, comparison) }}</Text>
                </VStack>
              </Grid>
              <Text type="body" color="secondary">
                Commit + walk, rectangle reads, elements animated and first frame are medians across six toggles. The other metrics
                are totals. Commit + walk measures the Vue update and layout before the next frame. Choose No handle for the
                cost of the browser layout alone. A frame gap over 20 ms counts as a drop. Saved baselines persist across reloads.
              </Text>
            </VStack>
          </Card>
          <Card :padding="0">
            <ScrollableArea ref="viewportComponent" :height="VIEWPORT_HEIGHT" label="Long list">
              <VStack>
                <div v-if="virtualized" :style="{height: `${range.start * ROW_HEIGHT}px`}" aria-hidden="true" />
                <template v-for="index in rows" :key="index">
                  <AnimatedLayoutPerfMiddle v-if="index === middle" :ref="captureMiddle"
                    :index="index" :layout="glide === 'on' ? animatedLayout : undefined" />
                  <HStack v-else v-align="center" class="sandbox-animated-perf__row">
                    <Text type="supporting">Row {{ index + 1 }}</Text>
                  </HStack>
                </template>
                <div v-if="virtualized" :style="{height: `${(count - range.end) * ROW_HEIGHT}px`}" aria-hidden="true" />
              </VStack>
            </ScrollableArea>
          </Card>
        </Grid>
      </VStack>
    </AppShell>
  </div>
</template>

<style scoped>
.sandbox-animated-perf { block-size: 100dvh; }
.sandbox-animated-perf__row { height: 36px; padding-inline: 12px; border-bottom: 1px solid var(--color-border); box-sizing: border-box; }
</style>
