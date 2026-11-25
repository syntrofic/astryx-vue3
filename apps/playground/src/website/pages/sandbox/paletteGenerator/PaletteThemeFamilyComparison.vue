<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts">
import {computed} from 'vue';
import {HStack, VStack} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';
import {FULL_21_STOPS, perceptualDelta, type PaletteGenerationResult} from './generator';
import type {ThemeReferenceFamily} from './themeCorpus';

const props = defineProps<{
  reference: ThemeReferenceFamily;
  results: readonly PaletteGenerationResult[];
}>();

const stops = FULL_21_STOPS.filter(stop => stop !== 0 && stop !== 100);
const modes = ['light', 'dark'] as const;

function differenceStats(reference: Record<number, string>, candidate: Record<number, string>) {
  const differences = stops.map(stop => ({
    stop,
    delta: perceptualDelta(reference[stop]!, candidate[stop]!),
  }));
  const highest = differences.reduce((largest, item) => item.delta > largest.delta ? item : largest);
  return {
    average: differences.reduce((sum, item) => sum + item.delta, 0) / differences.length,
    maximum: highest.delta,
    maximumStop: highest.stop,
  };
}

const comparisons = computed(() => modes.flatMap(mode => {
  const existing = props.reference[mode];
  if (!existing) return [];

  const candidates = props.results.flatMap(result => {
    const family = result.families.find(entry => entry.id === props.reference.id);
    const ramp = family?.[mode];
    if (!ramp) return [];
    return [{
      label: result.request.algorithm === 'oklch-v1-experimental' ? 'OKLCH' : 'HCT-like',
      colors: ramp.colors,
      stats: differenceStats(existing, ramp.colors),
    }];
  });
  const baseline = {
    label: props.reference.sharedAcrossModes ? 'Existing shared' : 'Existing',
    colors: existing,
  };
  const rows = candidates.length === 2
    ? [candidates[0]!, baseline, candidates[1]!]
    : [baseline, ...candidates];

  return [{mode, rows, candidates}];
}));
</script>

<template>
  <VStack :gap="3">
    <HStack v-align="center" class="comparison-heading">
      <Text weight="semibold">{{ reference.name }}</Text>
      <Text type="supporting" color="secondary">source {{ reference.seed }}</Text>
    </HStack>
    <VStack v-for="{mode, rows, candidates} in comparisons" :key="mode" :gap="2">
      <Text type="supporting" weight="semibold">
        {{ mode === 'light' ? 'Light' : 'Dark' }} candidate{{ reference.sharedAcrossModes ? ' vs shared reference' : '' }}
      </Text>
      <div>
        <div v-for="entry in rows" :key="entry.label" class="comparison-row">
          <div class="comparison-label">{{ entry.label }}</div>
          <div class="comparison-strip">
            <div
              v-for="stop in stops"
              :key="stop"
              :title="`${reference.name} ${entry.label} ${mode} ${stop}: ${entry.colors[stop]}`"
              :style="{backgroundColor: entry.colors[stop]}"
              class="comparison-swatch">
              <span class="comparison-stop">{{ stop }}</span>
            </div>
          </div>
        </div>
      </div>
      <div v-for="entry in candidates" :key="entry.label" class="comparison-diagnostic">
        {{ entry.label }} vs existing: average ΔE {{ entry.stats.average.toFixed(1) }} · maximum
        {{ entry.stats.maximum.toFixed(1) }} at stop {{ entry.stats.maximumStop }}
      </div>
    </VStack>
  </VStack>
</template>

<style scoped>
.comparison-heading {
  justify-content: space-between;
}
.comparison-row {
  display: grid;
  grid-template-columns: 96px minmax(0, 1fr);
  align-items: stretch;
}
.comparison-label,
.comparison-diagnostic,
.comparison-stop {
  font-family: 'JetBrains Mono', 'SF Mono', Menlo, monospace;
}
.comparison-label {
  display: flex;
  align-items: center;
  padding-inline-end: 8px;
  font-size: 10px;
  font-weight: 700;
}
.comparison-strip {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(28px, 1fr);
  overflow-x: auto;
  border-inline: 1px solid var(--color-border, #ddd);
}
.comparison-row:first-child .comparison-strip {
  border-block-start: 1px solid var(--color-border, #ddd);
  border-radius: 8px 8px 0 0;
}
.comparison-row:last-child .comparison-strip {
  border-block-end: 1px solid var(--color-border, #ddd);
}
.comparison-row:last-child:not(:first-child) .comparison-strip {
  border-radius: 0 0 8px 8px;
}
.comparison-swatch {
  min-width: 28px;
  height: 54px;
  position: relative;
}
.comparison-stop {
  position: absolute;
  inset-inline: 0;
  bottom: 3px;
  text-align: center;
  font-size: 8px;
  color: var(--color-text-primary, #111);
  mix-blend-mode: difference;
  filter: invert(1);
}
.comparison-diagnostic {
  font-size: 10px;
  color: var(--color-text-secondary, #666);
}
</style>
