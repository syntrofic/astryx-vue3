<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed} from 'vue';
import {Text} from '@syntrofic/core/Text';
import type {GeneratedRamp} from './generator';

const props = defineProps<{ramp: GeneratedRamp; label?: string; part: 'measurement' | 'warning'; compact?: boolean}>();
const measures = computed(() => {
  const details = props.ramp.diagnostics;
  const low = details.minimumAdjacentDeltaE.toFixed(1);
  const high = details.maximumAdjacentDeltaE.toFixed(1);
  return props.compact
    ? `${props.label}: min/max adjacent ΔE ${low}/${high} · hue drift ${details.maximumHueDrift.toFixed(1)}° · mapped ${details.gamutMappedStops.length}`
    : `${details.monotonic ? 'monotonic' : 'not monotonic'} · min ΔE ${low} · max ΔE ${high} · max hue drift ${details.maximumHueDrift.toFixed(1)}° · mapped ${details.gamutMappedStops.length}`;
});
const warning = computed(() => {
  const risk = props.ramp.diagnostics.hueIdentityRisk;
  if (!risk) return '';
  const message = risk === 'blue-to-purple' ? 'blue may shift toward purple' : 'yellow may shift toward orange/brown';
  return `${props.label ? props.label + ': ' : ''}Review hue identity — ${message}.`;
});
</script>

<template>
  <span v-if="part === 'measurement'" class="palette-ramp-diagnostics__measurement">{{ measures }}</span>
  <Text v-else-if="warning" type="supporting" class="palette-ramp-diagnostics__warning">{{ warning }}</Text>
</template>

<style scoped>
.palette-ramp-diagnostics__measurement { font: 10px var(--font-family-code, monospace); color: var(--color-text-secondary); }
.palette-ramp-diagnostics__warning { color: var(--color-text-yellow, #7a5700); }
</style>
