<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, onBeforeUnmount, onMounted, ref, shallowRef, useTemplateRef, watchPostEffect} from 'vue';
import {Card, Stack} from '@syntrofic/core';
import {Heading, Text} from '@syntrofic/core/Text';
import {useTheme} from '@syntrofic/core/theme';
import {measureCssLength} from './chartThemingUtils';
import {quarterlyData} from './rechartsStoryData';
import type {mountRechartsPlot} from './rechartsPlot';

const props = withDefaults(defineProps<{
  highlightRevenue?: boolean;
  useThemeRadius?: boolean;
}>(), {highlightRevenue: false, useThemeRadius: true});

const chart = useTemplateRef<HTMLDivElement>('chart');
const theme = useTheme();
const themeRadius = ref(0);
const radius = computed(() => props.useThemeRadius ? themeRadius.value : 0);
const plot = shallowRef<ReturnType<typeof mountRechartsPlot>>();
let disposed = false;

onMounted(async () => {
  const {mountRechartsPlot} = await import('./rechartsPlot');
  if (!disposed && chart.value) plot.value = mountRechartsPlot(chart.value);
});

watchPostEffect(() => {
  const element = chart.value;
  if (element) themeRadius.value = measureCssLength(theme.token('--radius-element'), element.ownerDocument);
});

watchPostEffect(() => {
  plot.value?.render({barRadius: radius.value, highlightRevenue: props.highlightRevenue});
});

onBeforeUnmount(() => {
  disposed = true;
  plot.value?.unmount();
});
</script>

<template>
  <Card>
    <Stack direction="vertical" :gap="4">
      <Stack direction="vertical" :gap="1">
        <Heading :level="3">{{ useThemeRadius ? 'Quarterly performance' : 'Quarterly performance — square bars' }}</Heading>
        <Text type="supporting" color="secondary">
          {{ useThemeRadius
            ? 'Recharts uses the active Astryx theme for series, typography, hover, tooltip radius, and bar radius.'
            : 'This opt-out keeps the bars square while the rest of the chart continues to use the active Astryx theme.' }}
        </Text>
      </Stack>
      <div ref="chart" aria-label="Quarterly performance chart" role="group" class="themed-bar-story__chart" :data-bar-radius="radius" />
      <table class="themed-bar-story__table">
        <caption>Quarterly performance values</caption>
        <thead><tr><th scope="col">Quarter</th><th scope="col">Revenue</th><th scope="col">Costs</th></tr></thead>
        <tbody><tr v-for="row in quarterlyData" :key="row.quarter">
          <th scope="row">{{ row.quarter }}</th><td>{{ row.revenue }}</td><td>{{ row.costs }}</td>
        </tr></tbody>
      </table>
    </Stack>
  </Card>
</template>

<style scoped>
.themed-bar-story__chart { height: 320px; width: 100%; }
.themed-bar-story__chart :deep(.themed-bar-story__supporting) {
  color: var(--color-text-primary);
  font-family: var(--font-family-body);
  font-size: var(--text-supporting-size);
  font-weight: var(--text-supporting-weight);
  line-height: var(--text-supporting-leading);
}
.themed-bar-story__chart :deep(.themed-bar-story__series),
.themed-bar-story__chart :deep(.themed-bar-story__tooltip-row) {
  align-items: center;
  display: flex;
  gap: var(--spacing-1);
}
.themed-bar-story__chart :deep(.themed-bar-story__legend) {
  display: flex;
  gap: var(--spacing-3);
  justify-content: center;
  list-style: none;
  margin: 0;
  padding: 0;
}
.themed-bar-story__chart :deep(.themed-bar-story__tooltip) {
  background: var(--color-background-card);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-element);
  box-shadow: var(--shadow-med);
  color: var(--color-text-primary);
  font-family: var(--font-family-body);
  font-size: var(--text-supporting-size);
  padding: var(--spacing-2);
}
.themed-bar-story__chart :deep(.themed-bar-story__tooltip-row) { justify-content: space-between; }
.themed-bar-story__table { border-collapse: collapse; width: 100%; }
.themed-bar-story__table :is(th, td) {
  border-bottom: 1px solid var(--color-border);
  padding-block: var(--spacing-1);
  padding-inline: var(--spacing-2);
  text-align: start;
}
</style>
