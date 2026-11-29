<script setup lang="ts">
import {h} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Card} from '@syntrofic/core/Card';
import {Table, pixel} from '@syntrofic/core/Table';
import type {BestPractice} from '../../data/componentLibrary';
import MarkdownText from './MarkdownText.vue';

const props = defineProps<{items: BestPractice[]}>();
const data = props.items.map(item => ({guidance: item.guidance, description: item.description})) as Record<string, unknown>[];
const columns = [
  {
    key: 'guidance', header: 'Guidance', width: pixel(100),
    renderCell: (item: Record<string, unknown>) => h(Badge, {
      label: item.guidance ? 'Do' : "Don't",
      variant: item.guidance ? 'success' : 'error',
    }),
  },
  {
    key: 'description', header: 'Practices',
    renderCell: (item: Record<string, unknown>) => h(MarkdownText, {children: String(item.description)}),
  },
];
</script>

<template>
  <Card variant="default">
    <Table :data="data" :columns="columns" density="spacious" dividers="rows" />
  </Card>
</template>
