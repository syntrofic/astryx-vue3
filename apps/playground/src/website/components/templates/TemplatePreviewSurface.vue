<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue replication of apps/docsite/src/components/TemplatePreviewSurface.tsx.

/**
 * @file TemplatePreviewSurface.vue
 * @input Template slug, current site theme mode.
 * @output Renders one live page template in a viewport that fills its host.
 * @position Shared preview surface used by TemplatePreviewDialog.
 *
 * The viewport wrapper gives percentage-height templates a definite containing
 * block and normalizes viewport-sized template roots to the dialog preview
 * (see templatePreviewSurface.css, ported from the upstream module css).
 *
 * Emits `rendered` once the template chunk has loaded and the component has
 * committed — the dialog uses it to retire its navigation skeleton overlay.
 */
import {computed, nextTick, watch} from 'vue';
import {Theme} from '@syntrofic/core/theme';
import {Text} from '@syntrofic/core/Text';
import {neutralTheme} from '@syntrofic/theme-neutral/built';
import {getTemplateComponent, isTemplateLoaded, preloadTemplate} from './templateComponents';
import {useSiteMode} from './useSiteMode';
import './templatePreviewSurface.css';

const props = defineProps<{slug: string}>();

const emit = defineEmits<{
  /** The template component finished loading and committed its first render. */
  rendered: [slug: string];
}>();

const mode = useSiteMode();
const component = computed(() => getTemplateComponent(props.slug));
const loaded = computed(() => isTemplateLoaded(props.slug));

watch(
  [loaded, () => props.slug],
  async ([isLoaded, slug]) => {
    if (component.value == null) return;
    if (!isLoaded) {
      preloadTemplate(slug);
      return;
    }
    // The async wrapper flushes in the same cycle as the loader resolution;
    // one tick past it, the commit has landed.
    await nextTick();
    if (isTemplateLoaded(props.slug)) {
      emit('rendered', props.slug);
    }
  },
  {immediate: true, flush: 'post'},
);
</script>

<template>
  <div class="tpl-preview-frame">
    <Theme v-if="component" :theme="neutralTheme" :mode="mode">
      <div class="tpl-preview-viewport">
        <component :is="component" :key="slug" />
      </div>
    </Theme>
    <div v-else class="tpl-preview-empty">
      <Text type="body" color="secondary">
        A live preview isn&rsquo;t available for this template yet.
      </Text>
    </div>
  </div>
</template>

<style>
.tpl-preview-empty {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--spacing-8);
}
</style>
