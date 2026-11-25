<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed, h} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Card} from '@syntrofic/core/Card';
import {CodeBlock} from '@syntrofic/core/CodeBlock';
import {VStack} from '@syntrofic/core/Stack';
import {Table, type TableColumn} from '@syntrofic/core/Table';
import {Heading, Text} from '@syntrofic/core/Text';

type GuidanceRow = {id: number; guidance: string; isDo: boolean; text: string};
type Content = {type: 'prose'; text: string} | {type: 'code'; code: string; lang: string; label?: string}
  | {type: 'list'; items: string[]; style: 'do' | 'dont' | 'ordered' | 'unordered'}
  | {type: 'table'; headers: string[]; rows: string[][]};
type VisibleContent = Content | {type: 'guidance'; rows: GuidanceRow[]};
const props = defineProps<{title: string; content: Content[]}>();
const guidanceColumns: TableColumn<GuidanceRow>[] = [
  {key: 'guidance', header: 'Guidance', renderCell: row =>
    h(Badge, {label: row.guidance, variant: row.isDo ? 'success' : 'error'})},
  {key: 'text', header: 'Practice'},
];

const blocks = computed<VisibleContent[]>(() => {
  const result: VisibleContent[] = [];
  let guidance: GuidanceRow[] = [];
  function flush() {
    if (guidance.length) result.push({type: 'guidance', rows: guidance});
    guidance = [];
  }
  for (const block of props.content) {
    if (block.type === 'list' && (block.style === 'do' || block.style === 'dont')) {
      const isDo = block.style === 'do';
      for (const text of block.items) guidance.push({id: guidance.length, guidance: isDo ? 'Do' : "Don't", isDo, text});
    } else {
      flush();
      result.push(block);
    }
  }
  flush();
  return result;
});
</script>

<template>
  <VStack :gap="4">
    <Heading :id="title.toLowerCase().replace(/\s+/g, '-')" :level="2" class="foundation-section__title">{{ title }}</Heading>
    <template v-for="(block, index) in blocks" :key="index">
      <Text v-if="block.type === 'prose'">{{ block.text }}</Text>
      <VStack v-else-if="block.type === 'code'" :gap="1">
        <Text v-if="block.label" type="supporting" color="secondary">{{ block.label }}</Text>
        <Card variant="muted" class="foundation-section__code">
          <CodeBlock :code="block.code" :language="block.lang" has-copy-button />
        </Card>
      </VStack>
      <div v-else-if="block.type === 'guidance'" class="foundation-section__scroller">
        <Table :data="block.rows" :columns="guidanceColumns" density="spacious" dividers="rows" />
      </div>
      <component :is="block.style === 'ordered' ? 'ol' : 'ul'" v-else-if="block.type === 'list'"
        class="foundation-section__list">
        <li v-for="item in block.items" :key="item"><Text>{{ item }}</Text></li>
      </component>
      <div v-else class="foundation-section__scroller">
        <Table :data="block.rows.map((row, index) => ({id: index,
            ...Object.fromEntries(block.headers.map((header, column) => [header, row[column] ?? '']))}))"
          :columns="block.headers.map(header => ({key: header, header}))" density="spacious" dividers="rows" has-hover />
      </div>
    </template>
  </VStack>
</template>

<style scoped>
.foundation-section__title { scroll-margin-block-start: 80px; }
.foundation-section__scroller { overflow-x: auto; }
.foundation-section__code { width: 100%; --color-syntax-background: transparent; }
.foundation-section__list { display: grid; gap: var(--spacing-1); margin: 0; padding-inline-start: var(--spacing-5); }
</style>
