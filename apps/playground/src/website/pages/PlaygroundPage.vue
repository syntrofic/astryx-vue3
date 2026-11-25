<script setup lang="ts">
import {computed} from 'vue';
import {Selector} from '@syntrofic/core/Selector';
import {navigate} from '../router';
import {getPortedTemplate, PLAYGROUND_PATH, PORTED_TEMPLATES, templatePath} from '../data/portedTemplates';

const props = defineProps<{docSlug?: string}>();
const defaultId = 'settings';
const currentId = computed(() => props.docSlug || defaultId);
const currentTemplate = computed(() => getPortedTemplate(currentId.value));
const options = Object.entries(PORTED_TEMPLATES).flatMap(([value, entry]) =>
  entry == null ? [] : [{value, label: entry.label}],
);

function setTemplate(value: string | null): void {
  if (value != null && getPortedTemplate(value)) navigate(templatePath(value));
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
        <component :is="currentTemplate.component" :key="currentId" />
      </div>
      <p v-else class="s-playground__not-found">
        This template is unavailable in the Playground.
        <a class="s-text-link" :href="`#${PLAYGROUND_PATH}`">Open Settings</a>
      </p>
    </div>
  </div>
</template>
