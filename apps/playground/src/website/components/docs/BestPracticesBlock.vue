<script setup lang="ts">
/**
 * Do/Don't 实践表格 —— 逐条移植上游 apps/docsite/src/components/docs/BestPracticesBlock.tsx。
 * Card > Table：guidance 徽标列 pixel(100) + Practices MarkdownText。
 */
import {h} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Card} from '@syntrofic/core/Card';
import {Table, pixel} from '@syntrofic/core/Table';
import MarkdownText from './MarkdownText.vue';

const props = defineProps<{items: {guidance: boolean; description: string}[]}>();

const data = () => props.items.map(item => ({
  guidance: item.guidance as unknown,
  description: item.description as unknown,
}));

const columns = [
  {
    key: 'guidance',
    header: 'Guidance',
    width: pixel(100),
    renderCell: (item: Record<string, unknown>) =>
      h(Badge, {
        label: item.guidance ? 'Do' : "Don't",
        variant: item.guidance ? 'success' : 'error',
      }),
  },
  {
    key: 'description',
    header: 'Practices',
    renderCell: (item: Record<string, unknown>) =>
      h(MarkdownText, {type: 'body', children: item.description as string}),
  },
];
</script>

<template>
  <Card variant="default" class="docs-best-practices">
    <Table
      :data="data()"
      :columns="columns"
      density="spacious"
      dividers="rows" />
  </Card>
</template>
