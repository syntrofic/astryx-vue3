<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Lab SankeyChart v0.7.17 (MIT).
import {computed, useTemplateRef} from 'vue';
import {VisuallyHidden} from '@syntrofic/core/VisuallyHidden';
import {useChartContainerWidth} from '../Chart/useChartContainerWidth';
import type {SankeyChartProps} from './Sankey.types';
import {provideSankey} from './SankeyContext';
import {computeLayout, resolveColumns} from './layout';

const props = withDefaults(defineProps<SankeyChartProps>(), {
  height: 320, nodeWidth: 20, nodeGap: 14, minColumnWidth: 160, label: 'Sankey chart',
});
const el = useTemplateRef<HTMLDivElement>('root');
defineExpose({el});

const containerWidth = useChartContainerWidth(el);
const columns = computed(() => resolveColumns(props.nodes, props.links, props.columns));
const chartWidth = computed(() => Math.max(containerWidth.value, columns.value.length * props.minColumnWidth));
const needsScroll = computed(() => containerWidth.value > 0 && chartWidth.value > containerWidth.value);
const nodeLabels = computed(() => new Map(props.nodes.map(node => [node.id, node.label || node.id])));
const body = () => props.children;

provideSankey(computed(() => {
  const {height, nodeWidth, nodeGap, nodeColor} = props;
  const width = chartWidth.value;
  const layout = computeLayout(props.nodes, props.links, {width, height, nodeWidth, nodeGap, columns: columns.value});
  return {...layout, width, height, nodeWidth, nodeColor};
}));
</script>

<template>
  <div ref="root" :style="{width: '100%'}">
    <div v-if="containerWidth > 0" :role="needsScroll ? 'group' : undefined"
      :aria-label="needsScroll ? label : undefined" :tabindex="needsScroll ? 0 : undefined"
      :style="needsScroll ? {overflowX: 'auto', overflowY: 'hidden'} : undefined">
      <svg role="img" :aria-label="label" :width="chartWidth" :height="height"
        style="overflow: visible; display: block">
        <slot><component :is="body" /></slot>
      </svg>
    </div>
    <VisuallyHidden v-if="links.length && links.length <= 100" as="div">
      <table>
        <caption>{{ label }} data</caption>
        <thead><tr><th scope="col">From</th><th scope="col">To</th><th scope="col">Value</th></tr></thead>
        <tbody>
          <tr v-for="(link, index) in links" :key="index">
            <th scope="row">{{ nodeLabels.get(link.source) ?? link.source }}</th>
            <td>{{ nodeLabels.get(link.target) ?? link.target }}</td>
            <td>{{ String(link.value) }}</td>
          </tr>
        </tbody>
      </table>
    </VisuallyHidden>
  </div>
</template>
