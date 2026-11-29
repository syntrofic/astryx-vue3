<script setup lang="ts">
/**
 * 内容块分发渲染 —— 移植上游 apps/docsite/src/components/docs/ContentBlockRenderer.tsx。
 * heading 块走到这里说明它不在大纲里（罕见），按普通 Heading 渲染；
 * do/dont 合并与 heading 锚点在 ReferenceDocView 里先行拦截，与上游一致。
 */
import {computed} from 'vue';
import {Heading} from '@syntrofic/core/Text';
import ProseBlock from './ProseBlock.vue';
import DocsCodeBlock from './DocsCodeBlock.vue';
import TableBlock from './TableBlock.vue';
import ListBlock from './ListBlock.vue';

export interface DocsContentBlock {
  type: string;
  text?: string;
  code?: string;
  lang?: string;
  label?: string;
  level?: number;
  headers?: string[];
  rows?: string[][];
  items?: string[];
  style?: string;
  [key: string]: unknown;
}

const props = defineProps<{block: DocsContentBlock}>();
const headingLevel = computed(() => {
  const level = props.block.level;
  return level === 4 || level === 5 || level === 6 ? level : 3;
});
</script>

<template>
  <ProseBlock v-if="block.type === 'prose'" :text="block.text ?? ''" />
  <Heading v-else-if="block.type === 'heading'" :level="headingLevel">
    {{ block.text ?? '' }}
  </Heading>
  <DocsCodeBlock
    v-else-if="block.type === 'code'"
    :lang="block.lang ?? 'text'"
    :code="block.code ?? ''"
    :label="block.label" />
  <TableBlock
    v-else-if="block.type === 'table'"
    :headers="block.headers ?? []"
    :rows="block.rows ?? []" />
  <ListBlock
    v-else-if="block.type === 'list'"
    :items="block.items ?? []"
    :list-style="block.style" />
</template>
