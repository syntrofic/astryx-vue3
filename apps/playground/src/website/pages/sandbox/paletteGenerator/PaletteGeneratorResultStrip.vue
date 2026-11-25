<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import type {GeneratedRamp, PaletteMode} from './generator';

defineProps<{familyName: string; mode: PaletteMode; stops: number[];
  rows: ReadonlyArray<{label?: string; ramp: GeneratedRamp}>}>();
</script>

<template>
  <div class="palette-ramp" :class="{'palette-ramp--labelled': rows.some(row => row.label)}">
    <div v-if="rows.some(row => row.label)" class="palette-ramp__labels" aria-hidden="true">
      <div v-for="row in rows" :key="row.label">{{ row.label }}</div>
    </div>
    <div class="palette-ramp__scroller" tabindex="0" role="region" :aria-label="`${familyName} ${mode} color stops`">
      <div v-for="(row, index) in rows" :key="row.label ?? index" class="palette-ramp__strip"
        :style="{gridTemplateColumns: `repeat(${stops.length}, minmax(28px, 1fr))`}">
        <div v-for="stop in stops" :key="stop" class="palette-ramp__swatch" role="img"
          :style="{backgroundColor: row.ramp.colors[stop]}"
          :title="`${familyName} ${row.label ? row.label + ' ' : ''}${mode} ${stop}: ${row.ramp.colors[stop]}`"
          :aria-label="`${familyName} ${row.label ? row.label + ' ' : ''}${mode} ${stop}: ${row.ramp.colors[stop]}`">
          <span aria-hidden="true">{{ stop }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.palette-ramp { min-width: 0; }
.palette-ramp--labelled { display: grid; grid-template-columns: 72px minmax(0, 1fr); }
.palette-ramp__labels { display: grid; grid-auto-rows: 54px; font: 700 10px var(--font-family-code, monospace); }
.palette-ramp__labels > div { display: flex; align-items: center; padding-inline-end: 8px; }
.palette-ramp__scroller { overflow-x: auto; border: 1px solid var(--color-border); border-radius: 8px; }
.palette-ramp__strip { display: grid; min-inline-size: max-content; }
.palette-ramp__swatch { position: relative; min-inline-size: 28px; block-size: 54px; }
.palette-ramp__swatch > span {
  position: absolute; inset-inline: 0; inset-block-end: 3px; text-align: center;
  font: 8px var(--font-family-code, monospace); color: var(--color-text-primary);
  mix-blend-mode: difference; filter: invert(1);
}
</style>
