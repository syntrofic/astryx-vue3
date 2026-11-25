<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed, onMounted, ref, watch} from 'vue';
import {Divider} from '@syntrofic/core/Divider';
import {Selector} from '@syntrofic/core/Selector';
import {HStack} from '@syntrofic/core/Stack';
import {Heading} from '@syntrofic/core/Text';
import {Theme, type DefinedTheme} from '@syntrofic/core/theme';
import {SITE_THEMES} from '../../data/themes';
import CardExamplesAccounts from './CardExamplesAccounts.vue';
import CardExamplesComponents from './CardExamplesComponents.vue';
import CardExamplesFinance from './CardExamplesFinance.vue';
import CardExamplesStudio from './CardExamplesStudio.vue';

const selectedTheme = ref('neutral');
const preferredMode = ref<'light' | 'dark'>('light');
const hydrated = ref(false);
const themeOptions = [
  {label: 'Neutral', value: 'neutral'},
  {label: 'Meta', value: 'meta', description: 'Uses Neutral in this release'},
  {label: 'WhatsApp', value: 'whatsapp', description: 'Uses Neutral in this release'},
  {label: 'Stone', value: 'stone'},
  {label: 'Gothic', value: 'gothic'},
  {label: 'Chocolate', value: 'chocolate'},
];
const resolvedTheme = computed(() => SITE_THEMES.find(candidate => candidate.name === selectedTheme.value) ?? SITE_THEMES[0]!);
const theme = computed<DefinedTheme>(() => ({name: resolvedTheme.value.name, __built: true, tokens: {}}));
const colorModes = computed(() => resolvedTheme.value.colorModes);
const mode = computed(() => colorModes.value.includes(preferredMode.value) ? preferredMode.value
  : colorModes.value[0] === 'dark' ? 'dark' : 'light');
const modeOptions = computed(() => colorModes.value.map(value => ({label: value === 'dark' ? 'Dark' : 'Light', value})));
onMounted(() => {
  try {
    const savedTheme = window.localStorage.getItem('astryx-sandbox-theme');
    const savedMode = window.localStorage.getItem('astryx-sandbox-mode');
    if (savedTheme && themeOptions.some(option => option.value === savedTheme && SITE_THEMES.some(item => item.name === savedTheme))) {
      selectedTheme.value = savedTheme;
    }
    if (savedMode === 'light' || savedMode === 'dark') preferredMode.value = savedMode;
  } catch {
    // Use the local defaults when browser storage is unavailable.
  }
  hydrated.value = true;
});
watch([selectedTheme, preferredMode, hydrated], ([nextTheme, nextMode, isHydrated]) => {
  if (!isHydrated) return;
  try {
    window.localStorage.setItem('astryx-sandbox-theme', nextTheme);
    window.localStorage.setItem('astryx-sandbox-mode', nextMode);
  } catch {
    // Theme selection still applies for the current view.
  }
});
</script>

<template>
  <Theme :theme="theme" :mode="mode">
    <div class="card-examples">
      <HStack :gap="2" v-align="center" justify="between" wrap="wrap" class="card-examples__toolbar">
        <Heading :level="3">{{ themeOptions.find(option => option.value === selectedTheme)?.label }}</Heading>
        <HStack :gap="2" wrap="wrap">
          <Selector label="Theme" size="sm" :options="themeOptions" :value="selectedTheme"
            @update:value="value => { if (value) selectedTheme = value; }" />
          <Selector label="Mode" size="sm" :options="modeOptions" :value="mode"
            @update:value="value => { preferredMode = value === 'dark' ? 'dark' : 'light'; }" />
        </HStack>
      </HStack>
      <Divider />
      <div class="card-examples__gallery">
        <CardExamplesFinance />
        <CardExamplesStudio />
        <CardExamplesAccounts />
        <CardExamplesComponents />
      </div>
    </div>
  </Theme>
</template>

<style>
.card-examples__toolbar { padding: var(--spacing-3) var(--spacing-4); }
.card-examples__gallery {
  columns: 4 250px;
  column-gap: var(--spacing-6);
  padding: var(--spacing-6);
  background: var(--color-background-muted);
}
.card-examples__specimen { break-inside: avoid; margin-block-end: var(--spacing-6); }
.card-examples__row { display: flex; align-items: center; justify-content: space-between; gap: var(--spacing-1); }
.card-examples__full-width { width: 100%; }
.card-examples__cover { width: 100%; height: 160px; object-fit: cover; border-radius: 8px; }
.card-examples__chart, .card-examples__sparkline { display: flex; align-items: flex-end; }
.card-examples__chart { gap: 4px; height: 80px; }
.card-examples__bar, .card-examples__bar-muted, .card-examples__bar-purple {
  flex: 1;
  min-width: 0;
  border-radius: 3px;
  background: var(--color-accent, #0066ff);
}
.card-examples__bar-muted { opacity: 0.3; }
.card-examples__bar-purple { background: #a855f7; }
.card-examples__section-container {
  padding: 14px;
  border-radius: 12px;
  background: var(--color-surface-secondary, #f5f5f5);
}
.card-examples__dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--color-text-success, #00a67e);
}
.card-examples__placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 120px;
  border-radius: 8px;
  background: var(--color-surface-secondary, #f5f5f5);
}
.card-examples__sparkline { gap: 2px; }
.card-examples__sparkline span { width: 4px; border-radius: 2px; background: var(--color-accent, #0066ff); }
</style>
