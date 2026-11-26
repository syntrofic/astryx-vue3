<script setup lang="ts">
import {computed} from 'vue';
import {Selector} from '@syntrofic/core/Selector';
import {Theme, type DefinedTheme} from '@syntrofic/core/theme';
import {navigate} from '../router';
import {getPortedTemplate, PLAYGROUND_PATH, PORTED_TEMPLATES, templatePath} from '../data/portedTemplates';
import {SITE_THEMES} from '../data/themes';

const props = defineProps<{docSlug?: string}>();
const defaultId = 'settings';
const currentId = computed(() => props.docSlug?.split('?', 1)[0] || defaultId);
const selectedTheme = computed<DefinedTheme | undefined>(() => {
  const query = new URLSearchParams(props.docSlug?.split('?', 2)[1]);
  const theme = SITE_THEMES.find(entry => entry.name === query.get('theme'));
  return theme ? {name: theme.name, __built: true, tokens: {}} : undefined;
});
const currentTemplate = computed(() => getPortedTemplate(currentId.value));
const options = Object.entries(PORTED_TEMPLATES).flatMap(([value, entry]) =>
  entry == null ? [] : [{value, label: entry.label}],
);

function setTemplate(value: string | null): void {
  if (value == null || !getPortedTemplate(value)) return;
  const name = selectedTheme.value?.name;
  const query = name ? `?${new URLSearchParams({theme: name})}` : '';
  navigate(templatePath(value) + query);
}
</script>

<template>
  <div class="s-page s-playground">
    <div class="s-page__head">
      <h1 class="s-page__title">Playground</h1>
      <p class="s-page__subtitle">
        Explore {{ options.length }} official page templates ported to Vue 3.
      </p>
      <div class="s-playground__picker">
        <Selector
          label="Template"
          is-label-hidden
          :options="options"
          :value="currentTemplate == null ? null : currentId"
          @update:value="setTemplate" />
      </div>
    </div>
    <div class="site-container">
      <div v-if="currentTemplate" class="s-playground__frame">
        <Theme v-if="selectedTheme" :theme="selectedTheme">
          <component :is="currentTemplate.component" :key="currentId" />
        </Theme>
        <component v-else :is="currentTemplate.component" :key="currentId" />
      </div>
      <p v-else class="s-playground__not-found">
        This template is unavailable in the Playground.
        <a class="s-text-link" :href="`#${PLAYGROUND_PATH}`">Open Settings</a>
      </p>
    </div>
  </div>
</template>
