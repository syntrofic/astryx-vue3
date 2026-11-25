<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed} from 'vue';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import type {GeneratedFamily, GeneratedRamp, PaletteGenerationResult, PaletteMode} from './generator';
import PaletteContextPreview from './PaletteContextPreview.vue';
import PaletteRampDiagnostics from './PaletteRampDiagnostics.vue';
import PaletteGeneratorResultStrip from './PaletteGeneratorResultStrip.vue';

const props = defineProps<{result: PaletteGenerationResult; comparison?: PaletteGenerationResult}>();
const modes = ['light', 'dark'] as const;
const pairs = computed(() => {
  if (!props.comparison) return null;
  return props.result.request.algorithm === 'oklch-v1-experimental'
    ? {oklch: props.result, hct: props.comparison}
    : {oklch: props.comparison, hct: props.result};
});
const errors = computed(() => pairs.value ? [...pairs.value.oklch.errors, ...pairs.value.hct.errors] : props.result.errors);

function ramps(family: GeneratedFamily): Array<{mode: PaletteMode; ramp: GeneratedRamp}> {
  return modes.flatMap(mode => {
    const ramp = family[mode];
    return ramp ? [{mode, ramp}] : [];
  });
}
const comparableFamilies = computed(() => {
  const comparison = pairs.value;
  if (!comparison) return [];
  return comparison.oklch.request.families.flatMap(family => {
    const oklch = comparison.oklch.families.find(item => item.id === family.id);
    const hct = comparison.hct.families.find(item => item.id === family.id);
    const pairedRamps = modes.flatMap(mode => {
      const rows: Array<{label: string; ramp: GeneratedRamp}> = [];
      const first = oklch?.[mode];
      const second = hct?.[mode];
      if (first) rows.push({label: 'OKLCH', ramp: first});
      if (second) rows.push({label: 'HCT-like', ramp: second});
      return rows.length ? [{
        mode, rows,
        nextDrift: first && second && second.diagnostics.maximumHueDrift > first.diagnostics.maximumHueDrift + 8,
      }] : [];
    });
    return pairedRamps.length ? [{id: family.id, name: family.name, ramps: pairedRamps}] : [];
  });
});
</script>

<template>
  <VStack :gap="5" class="palette-generator-results">
    <VStack v-if="pairs" :gap="1">
      <Heading :level="3">Direct algorithm comparison</Heading>
      <Text type="supporting" color="secondary">
        Matching ramps share an edge so differences appear in the same visual position.
      </Text>
    </VStack>
    <HStack v-else v-align="center" justify="between" wrap="wrap">
      <Heading :level="3">
        {{ result.request.algorithm === 'oklch-v1-experimental' ? 'OKLCH experiment' : 'CIELAB / HCT-like experiment' }}
      </Heading>
      <Text type="supporting" color="secondary">
        vibrancy {{ result.request.vibrancy }} · {{ result.request.stops.length }} stops
      </Text>
    </HStack>

    <div v-for="(error, index) in errors" :key="`${error.familyId}-${index}`" class="palette-generator-results__error">
      <strong>{{ error.familyId }}</strong> · {{ error.message }}
    </div>

    <template v-if="pairs">
      <VStack v-for="family in comparableFamilies" :key="family.id" :gap="3">
        <Text weight="semibold">{{ family.name }}</Text>
        <VStack v-for="entry in family.ramps" :key="entry.mode" :gap="2">
          <Text type="supporting" weight="semibold">{{ entry.mode === 'light' ? 'Light' : 'Dark' }}</Text>
          <PaletteGeneratorResultStrip :family-name="family.name" :mode="entry.mode" :stops="pairs.oklch.request.stops" :rows="entry.rows" />
          <PaletteRampDiagnostics v-for="row in entry.rows" :key="`measurement-${row.label}`"
            :ramp="row.ramp" :label="row.label" part="measurement" compact />
          <PaletteRampDiagnostics v-for="row in entry.rows" :key="`warning-${row.label}`"
            :ramp="row.ramp" :label="row.label" part="warning" />
          <Text v-if="entry.nextDrift" type="supporting" class="palette-generator-results__warning">
            HCT-like has materially more hue drift in this ramp.
          </Text>
        </VStack>
      </VStack>

      <div class="palette-generator-results__comparison-contexts">
        <VStack :gap="2">
          <Text weight="semibold">OKLCH contexts</Text>
          <PaletteContextPreview :result="pairs.oklch" />
        </VStack>
        <VStack :gap="2">
          <Text weight="semibold">HCT-like contexts</Text>
          <PaletteContextPreview :result="pairs.hct" />
        </VStack>
      </div>
    </template>

    <template v-else>
      <VStack v-for="diagnostic in result.coordination" :key="diagnostic.mode" :gap="1" class="palette-generator-results__balance">
        <Text type="supporting" weight="semibold">
          {{ diagnostic.mode === 'light' ? 'Light' : 'Dark' }} family balance at stop {{ diagnostic.stop }}
        </Text>
        <div class="palette-generator-results__measurement">
          Closest pair:
          {{ diagnostic.closestFamilies
            ? `${diagnostic.closestFamilies.join(' / ')} (ΔE ${diagnostic.minimumFamilyDeltaE?.toFixed(1)})`
            : 'not enough chromatic families' }}
          · Strongest chroma: {{ diagnostic.strongestFamily ?? 'n/a' }}
          · Weakest chroma: {{ diagnostic.weakestFamily ?? 'n/a' }}
          {{ diagnostic.chromaRatio != null ? ` · ratio ${diagnostic.chromaRatio.toFixed(2)}×` : '' }}
        </div>
        <Text v-if="diagnostic.minimumFamilyDeltaE != null && diagnostic.minimumFamilyDeltaE < 8"
          type="supporting" class="palette-generator-results__warning">
          Review this pair in real components. Neighboring families may be too similar to reliably communicate different meanings.
        </Text>
        <Text v-if="diagnostic.chromaRatio != null && diagnostic.chromaRatio > 2"
          type="supporting" class="palette-generator-results__warning">
          Review visual weight. The strongest family is more than twice as chromatic as the weakest.
        </Text>
      </VStack>

      <VStack v-for="family in result.families" :key="family.id" :gap="2">
        <HStack v-align="center" justify="between" wrap="wrap">
          <Text weight="semibold">{{ family.name }}</Text>
          <Text type="supporting" color="secondary">seed {{ family.seed }}</Text>
        </HStack>
        <VStack v-for="{mode, ramp} in ramps(family)" :key="mode" :gap="1">
          <HStack v-align="center" justify="between" wrap="wrap">
            <Text type="supporting" weight="semibold">{{ mode === 'light' ? 'Light' : 'Dark' }}</Text>
            <PaletteRampDiagnostics :ramp="ramp" part="measurement" />
          </HStack>
          <PaletteGeneratorResultStrip :family-name="family.name" :mode="mode" :stops="result.request.stops" :rows="[{ramp}]" />
          <PaletteRampDiagnostics :ramp="ramp" part="warning" />
          <Text v-for="anchor in ramp.diagnostics.anchors" :key="`${anchor.mode}-${anchor.stop}`" type="supporting" color="secondary">
            {{ anchor.policy }} anchor · {{ mode }} {{ anchor.stop }} · requested {{ anchor.color }} ·
            produced {{ anchor.generatedColor }} · ΔE {{ anchor.deltaE.toFixed(2) }}
          </Text>
        </VStack>
      </VStack>
      <PaletteContextPreview :result="result" />
    </template>
  </VStack>
</template>

<style scoped>
.palette-generator-results { min-width: 0; padding: var(--spacing-4); border: 1px solid var(--color-border); border-radius: 12px; background: var(--color-background-card); }
.palette-generator-results__error, .palette-generator-results__balance { padding: 10px; border-radius: 8px; }
.palette-generator-results__error { color: var(--color-on-error-muted); background: var(--color-error-muted); }
.palette-generator-results__balance { background: var(--color-background-secondary, var(--color-background-muted)); }
.palette-generator-results__measurement { font: 10px var(--font-family-code, monospace); color: var(--color-text-secondary); }
.palette-generator-results__warning { color: var(--color-text-yellow, #7a5700); }
.palette-generator-results__comparison-contexts { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--spacing-3); }
@media (max-width: 760px) {
  .palette-generator-results__comparison-contexts { grid-template-columns: minmax(0, 1fr); }
}
</style>
