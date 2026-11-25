<script setup lang="ts">
import {computed, inject, provide} from 'vue';
import {provideIconThemeSource} from '@syntrofic/core/Icon';
import {ThemeContextKey, tokenDefaults} from '@syntrofic/core/theme';
import {SystemSchemeContextKey, ThemeModeContextKey} from '../../../../../../packages/core/src/theme/useTheme';

const props = defineProps<{mode: 'light' | 'dark' | 'system'}>();
const colorScheme = computed(() => props.mode === 'system' ? 'light dark' : props.mode);
const parent = inject(ThemeContextKey, null);
const style = computed(() => {
  const themeTokens = Object.keys(parent?.value?.theme.tokens ?? {});
  const inheritedOnly = themeTokens.filter(name => !Object.hasOwn(tokenDefaults, name));
  const resets = Object.fromEntries(inheritedOnly.map(name => [name, 'initial']));
  return {...resets, colorScheme: colorScheme.value};
});

// Embedded canvases share the site's document. Stop the site's CSS theme and
// Vue theme lookup at the same boundary while leaving explicit story themes usable.
provide(ThemeContextKey, computed(() => null));
provide(ThemeModeContextKey, computed(() => ({mode: props.mode, themeless: true})));
provide(SystemSchemeContextKey, computed(() => 'preference' as const));
provideIconThemeSource(null);
</script>

<template>
  <div data-astryx-theme="" data-astryx-base-tokens class="storybook-base-tokens" :style="style">
    <slot />
  </div>
</template>

<style scoped>
.storybook-base-tokens {
  display: contents;
  color: CanvasText;
  font-family: var(--font-family-body);
  font-size: 1rem;
  font-weight: normal;
  line-height: 1.5;
}
</style>
