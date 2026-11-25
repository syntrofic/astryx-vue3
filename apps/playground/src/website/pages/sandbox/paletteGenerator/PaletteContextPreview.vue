<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed} from 'vue';
import type {PaletteGenerationResult, PaletteMode} from './generator';

const props = defineProps<{result: PaletteGenerationResult}>();
const colorLabels = ['Blue', 'Yellow', 'Green'];
const examples = computed(() => {
  const {result} = props;
  function color(familyId: string, mode: PaletteMode, target: number, fallback: string): string {
    const ramp = result.families.find(family => family.id === familyId)?.[mode];
    const stop = result.request.stops.reduce<number | undefined>((closest, candidate) =>
      closest === undefined || Math.abs(candidate - target) < Math.abs(closest - target) ? candidate : closest,
    undefined);
    return stop === undefined ? fallback : ramp?.colors[stop] ?? fallback;
  }
  const contexts = [];
  if (result.request.modeStrategy !== 'dark-only') {
    contexts.push({
      mode: 'light', label: 'Light context',
      background: color('neutral', 'light', 95, '#f5f5f5'),
      text: color('neutral', 'light', 10, '#222222'),
      colors: [color('blue', 'light', 50, '#0064e0'), color('yellow', 'light', 80, '#e0b600'), color('green', 'light', 50, '#248a36')],
    });
  }
  if (result.request.modeStrategy !== 'light-only') {
    contexts.push({
      mode: 'dark', label: 'Dark context',
      background: color('neutral', 'dark', 10, '#1b1b1b'),
      text: color('neutral', 'dark', 90, '#ededed'),
      colors: [color('blue', 'dark', 70, '#70a0ff'), color('yellow', 'dark', 70, '#e8c94c'), color('green', 'dark', 70, '#75c47c')],
    });
  }
  return contexts;
});
</script>

<template>
  <div class="palette-context">
    <div v-for="example in examples" :key="example.mode" class="palette-context__sample"
      :style="{backgroundColor: example.background, color: example.text}">
      <div class="palette-context__label">{{ example.label }}</div>
      <p class="palette-context__hint">Review contrast in the components that will use these colors.</p>
      <p v-if="example.mode === 'dark'" class="palette-context__note">
        Body text uses the generated near-white neutral because pure white can feel harsh on a dark surface.
      </p>
      <div class="palette-context__colors">
        <span v-for="(color, index) in example.colors" :key="index" class="palette-context__chip"
          :style="{backgroundColor: color, color: index === 1 ? '#241b00' : example.background}">
          {{ colorLabels[index] }}
        </span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.palette-context { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr)); gap: var(--spacing-3); }
.palette-context__sample { padding: 18px; border-radius: 12px; border: 1px solid var(--color-border); }
.palette-context__label { margin-block-end: 6px; font-weight: 700; }
.palette-context__hint, .palette-context__note { margin: 0 0 14px; font-size: 12px; }
.palette-context__hint { opacity: 0.8; }
.palette-context__note { max-width: 460px; }
.palette-context__colors { display: flex; flex-wrap: wrap; gap: 8px; }
.palette-context__chip { padding: 8px 12px; border-radius: 999px; font-size: 12px; font-weight: 700; }
</style>
