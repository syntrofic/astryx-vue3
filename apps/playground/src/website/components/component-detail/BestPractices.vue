<script setup lang="ts">
import {h} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Card} from '@syntrofic/core/Card';
import {Section} from '@syntrofic/core/Section';
import {VStack} from '@syntrofic/core/Stack';
import {Table, pixel} from '@syntrofic/core/Table';
import {Heading} from '@syntrofic/core/Text';
import type {BestPractice} from '../../data/componentLibrary';
import MarkdownText from './MarkdownText.vue';

/**
 * Mirrors upstream `component-detail/BestPractices.tsx` over the shared
 * docs `BestPracticesBlock`: a carded Guidance/Practices table with Do/Don't
 * badges under its own display-3 heading.
 */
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
  <Section v-if="props.items.length > 0">
    <VStack :gap="4">
      <Heading :level="2" type="display-3">Best practices</Heading>
      <Card variant="default">
        <Table :data="data" :columns="columns" density="spacious" dividers="rows" />
      </Card>
    </VStack>
  </Section>
</template>
