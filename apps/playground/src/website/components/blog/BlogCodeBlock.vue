<script setup lang="ts">
import {computed} from 'vue';
import {CodeBlock} from '@syntrofic/core/CodeBlock';

const props = defineProps<{code: string; language?: string}>();
const live = computed(() => (props.language ?? '').split(/\s+/).includes('live') || props.language === 'tsx-live');
const language = computed(() => (props.language ?? '').replace(/\s*live\s*/g, '').replace('tsx-live', 'tsx') || undefined);
</script>

<template>
  <figure v-if="live" class="blog-live-example">
    <div class="blog-live-example__chrome"><span>Live example</span></div>
    <div class="blog-live-example__preview">Interactive preview is unavailable in this static replication.</div>
    <CodeBlock :code="code" :language="language" container="section" width="100%" />
  </figure>
  <CodeBlock v-else :code="code" :language="language" container="section" width="100%" />
</template>

<style scoped>
.blog-live-example { margin-block: var(--spacing-4); border: 1px solid var(--color-border); border-radius: var(--radius-container); overflow: hidden; background: var(--color-background-card); }
.blog-live-example__chrome { padding: var(--spacing-2) var(--spacing-3); border-bottom: 1px solid var(--color-border); color: var(--color-text-secondary); font-size: var(--text-supporting-size); }
.blog-live-example__preview { padding: var(--spacing-6); color: var(--color-text-secondary); font-size: var(--text-supporting-size); border-bottom: 1px solid var(--color-border); }
</style>
