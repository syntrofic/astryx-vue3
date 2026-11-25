<script setup lang="ts">
// Astryx 0.7.17 theme-edit/_preview.mjs, colorsPageSource.
import {computed} from 'vue';
import type {ThemePreviewColors} from './themePreviewColors';

const props = defineProps<{slug: string; colors?: ThemePreviewColors}>();
const modes = ['light', 'dark'] as const;
const families = computed(() => Object.entries(props.colors?.palette ?? {}).map(([name, ramps]) => ({
  name,
  seed: props.colors?.seeds[name],
  ramps: modes.flatMap(mode => {
    const shades = ramps[mode];
    if (!shades) return [];
    const uses = props.colors?.uses[name]?.[mode];
    return [{mode, shades: Object.entries(shades).map(([shade, hex]) => ({shade, hex, tokens: uses?.[shade] ?? []}))}];
  }),
})));
</script>

<template>
  <div class="editor-colors">
    <p v-if="!families.length" class="editor-colors__empty">
      This theme sets no color yet. Set one in the settings for {{ slug }} and sync the theme to see its shades here.
    </p>
    <template v-else>
      <header>
        <h1>Colors</h1>
        <p>Each color is generated from one seed, light and dark. An outlined shade is one a token uses.</p>
      </header>
      <section v-for="family in families" :key="family.name" class="editor-colors__family">
        <h2>{{ family.name }}<span v-if="family.seed">from {{ family.seed }}</span></h2>
        <div v-for="ramp in family.ramps" :key="ramp.mode" class="editor-colors__ramp">
          <h3>{{ ramp.mode }}</h3>
          <div class="editor-colors__shades">
            <div v-for="{shade, hex, tokens} in ramp.shades" :key="shade" class="editor-colors__shade"
              :class="{'editor-colors__shade--used': tokens.length}" :title="tokens.length ? tokens.join(', ') : undefined">
              <div class="editor-colors__chip" aria-hidden="true" :style="{background: hex}"></div>
              <div class="editor-colors__detail">
                <div><strong>{{ shade }}</strong> {{ hex }}</div>
                <div v-for="token in tokens" :key="token" class="editor-colors__token">{{ token }}</div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </template>
  </div>
</template>

<style scoped>
.editor-colors {display: grid; gap: 32px; padding: 32px; font-family: var(--font-family-body); color: var(--color-text-primary);}
.editor-colors__empty {margin: 0;}
.editor-colors h1 {margin: 0; font-size: 28px;}
.editor-colors header p {margin: 8px 0 0; color: var(--color-text-secondary);}
.editor-colors__family {display: grid; gap: 12px;}
.editor-colors h2 {margin: 0; font-size: 20px; text-transform: capitalize;}
.editor-colors h2 span {margin-inline-start: 8px; font-size: 14px; font-weight: 400; text-transform: none; color: var(--color-text-secondary);}
.editor-colors__ramp {display: grid; gap: 6px;}
.editor-colors h3 {margin: 0; font-size: 13px; font-weight: 600; text-transform: capitalize;}
.editor-colors__shades {display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 8px;}
.editor-colors__shade {overflow: hidden; border: 1px solid var(--color-border); border-radius: 8px; background: var(--color-background-card);}
.editor-colors__shade--used {border: 2px solid var(--color-text-primary);}
.editor-colors__chip {height: 48px;}
.editor-colors__detail {padding: 6px; font: 11px/1.4 ui-monospace, monospace;}
.editor-colors__token {color: var(--color-text-secondary); overflow-wrap: anywhere;}
</style>
