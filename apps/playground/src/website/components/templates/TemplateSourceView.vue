<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file TemplateSourceView.vue
 * @input Template slug.
 * @output The template's post-processed upstream source in a scrollable code
 *   view with a copy button (CodeBlock's own), inside the same framed surface
 *   the live preview uses.
 * @position Source half of the template preview dialog's preview/code toggle.
 *
 * Upstream shows this source only inside the playground editor (seeded through
 * `?template=<slug>`); the dialog itself has no code view upstream. This panel
 * is a replication-additive convenience — it renders the byte-exact
 * post-processed source from the pinned registry snapshot with the design
 * system's own CodeBlock, so the visual language stays upstream. Documented
 * in the WS5 report.
 */
import {onBeforeUnmount, ref, watch} from 'vue';
import {CodeBlock} from '@syntrofic/core/CodeBlock';
import {Skeleton} from '@syntrofic/core/Skeleton';
import {Text} from '@syntrofic/core/Text';
import {loadTemplateSource} from './templateComponents';

const props = defineProps<{slug: string}>();

const source = ref<string | null>(null);
const state = ref<'loading' | 'ready' | 'missing'>('loading');
let generation = 0;

watch(
  () => props.slug,
  slug => {
    const ticket = ++generation;
    state.value = 'loading';
    source.value = null;
    loadTemplateSource(slug).then(
      text => {
        if (ticket !== generation) return;
        source.value = text;
        state.value = text != null ? 'ready' : 'missing';
      },
      () => {
        if (ticket !== generation) return;
        state.value = 'missing';
      },
    );
  },
  {immediate: true},
);

onBeforeUnmount(() => {
  generation += 1;
});
</script>

<template>
  <div class="tpl-preview-frame tpl-source-frame">
    <div v-if="state === 'ready' && source != null" class="tpl-source-frame__scroll">
      <CodeBlock
        :code="source"
        language="tsx"
        :title="`${slug}/page.tsx`"
        width="100%"
        container="section" />
    </div>
    <div v-else-if="state === 'loading'" class="tpl-source-frame__skeleton">
      <Skeleton width="100%" height="100%" />
    </div>
    <div v-else class="tpl-preview-empty">
      <Text type="body" color="secondary">
        The source isn&rsquo;t available for this template yet.
      </Text>
    </div>
  </div>
</template>

<style>
.tpl-source-frame {
  display: flex;
  flex-direction: column;
}
.tpl-source-frame__scroll {
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
  padding: var(--spacing-4);
}
.tpl-source-frame__skeleton {
  flex: 1 1 auto;
  min-height: 0;
  padding: var(--spacing-4);
  box-sizing: border-box;
}
</style>
