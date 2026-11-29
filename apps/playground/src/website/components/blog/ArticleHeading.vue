<script setup lang="ts">
import {computed} from 'vue';

const props = defineProps<{level?: number; id?: string}>();
const tag = computed(() => `h${Math.min(6, Math.max(1, props.level ?? 2))}`);
</script>

<template>
  <component :is="tag" :id="id" class="article-heading">
    <a v-if="id" :href="`#${id}`" class="article-heading__anchor" aria-label="Link to this section">#</a>
    <slot />
  </component>
</template>

<style scoped>
.article-heading { position: relative; scroll-margin-top: calc(var(--appshell-header-height, 64px) + var(--spacing-4)); margin: 0; }
.article-heading__anchor { position: absolute; inset-inline-start: -1.2em; color: var(--color-text-secondary); opacity: 0; text-decoration: none; font-weight: 400; }
.article-heading:hover .article-heading__anchor,
.article-heading__anchor:focus-visible { opacity: 1; }
@media (max-width: 900px) { .article-heading__anchor { position: static; margin-inline-end: var(--spacing-1); opacity: .5; } }
</style>
