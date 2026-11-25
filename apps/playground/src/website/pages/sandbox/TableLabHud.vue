<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed, type ShallowRef} from 'vue';
import {Card} from '@syntrofic/core/Card';
import {Divider} from '@syntrofic/core/Divider';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import type {RenderStats, ScrollStats} from './useTableLabMetrics';

const props = defineProps<{renderStats: ShallowRef<RenderStats>; scroll: ScrollStats; renderedRows: number}>();
const metrics = computed(() => {
  const {fps, drops, frames} = props.scroll;
  const {count, lastMs, totalMs} = props.renderStats.value;
  return [
    [{label: 'Scroll FPS', value: fps ?? '—', tone: fps == null ? undefined : fps >= 55 ? 'good' : fps >= 30 ? 'warn' : 'bad'},
      {label: 'Frame drops', value: fps != null ? drops : '—', tone: fps == null ? undefined : drops === 0 ? 'good' : drops < 5 ? 'warn' : 'bad'},
      {label: 'Frames sampled', value: frames || '—', tone: undefined}],
    [{label: 'Table updates', value: count, tone: undefined},
      {label: 'Last update', value: lastMs == null ? '—' : `${lastMs.toFixed(1)}ms`, tone: undefined},
      {label: 'Total update', value: totalMs ? `${totalMs.toFixed(0)}ms` : '—', tone: undefined}],
    [{label: 'Rendered rows', value: props.renderedRows, tone: undefined}],
  ];
});
</script>

<template>
  <Card>
    <HStack :gap="2" wrap="wrap" class="table-lab-hud">
      <template v-for="(group, index) in metrics" :key="index">
        <Divider v-if="index" orientation="vertical" />
        <VStack v-for="metric in group" :key="metric.label" :gap="4" class="table-lab-hud__metric">
          <Text type="supporting" color="secondary">{{ metric.label }}</Text>
          <span class="table-lab-hud__value" :data-tone="metric.tone">{{ metric.value }}</span>
        </VStack>
      </template>
    </HStack>
  </Card>
</template>

<style scoped>
.table-lab-hud { align-items: center; padding: var(--spacing-4); }
.table-lab-hud__metric { min-width: 90px; }
.table-lab-hud__value { font-size: 22px; font-weight: 700; font-variant-numeric: tabular-nums; color: var(--color-text-primary); }
.table-lab-hud__value[data-tone='good'] { color: var(--color-text-green); }
.table-lab-hud__value[data-tone='warn'] { color: var(--color-text-orange); }
.table-lab-hud__value[data-tone='bad'] { color: var(--color-text-red); }
</style>
