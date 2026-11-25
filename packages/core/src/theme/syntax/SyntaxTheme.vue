<template>
  <div :style="style" :data-astryx-syntax-theme="theme.name"><slot /></div>
</template>

<script setup lang="ts">
import {computed, provide} from 'vue';
import {devPropError} from '../../composables/devWarning';
import {syntaxThemeStyle, type SyntaxThemeDefinition} from './defineSyntaxTheme';
import {syntaxThemeKey} from './useSyntaxTheme';

defineOptions({name: 'AstryxSyntaxTheme', inheritAttrs: false});
const props = defineProps<{theme: SyntaxThemeDefinition}>();
const theme = computed(() => {
  if (props.theme == null) {
    throw devPropError(
      'SyntaxTheme',
      'theme',
      'is required: pass a theme from defineSyntaxTheme() to <SyntaxTheme :theme="myTheme">.',
    );
  }
  return props.theme;
});
provide(syntaxThemeKey, theme);
const style = computed(() => syntaxThemeStyle(theme.value));
</script>
