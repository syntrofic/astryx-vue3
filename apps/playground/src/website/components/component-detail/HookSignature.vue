<script setup lang="ts">
import {h} from 'vue';
import {Table, pixel} from '@syntrofic/core/Table';
import {Heading} from '@syntrofic/core/Text';
import type {HookParamDoc, HookReturnDoc, TypeDefinition} from '../../data/componentLibrary';
import MarkdownText from './MarkdownText.vue';
import TypeRefText from './TypeRefText.vue';

const props = defineProps<{
  params?: HookParamDoc[] | null;
  returns?: HookReturnDoc[] | null;
  typeDefs?: readonly TypeDefinition[];
}>();

function formatType(type: string, defaultValue?: string) {
  return defaultValue != null ? `${type} (default: ${defaultValue})` : type;
}

function tableFor(rows: Array<HookParamDoc | HookReturnDoc>, kind: 'param' | 'return') {
  const data = rows.map(row => ({...row, formattedType: formatType(row.type, row.default)})) as Record<string, unknown>[];
  const typeWidth = kind === 'param' ? 240 : 220;
  return [
    {key: 'name', header: 'Name', width: pixel(kind === 'param' ? 180 : 220)},
    {
      key: 'formattedType', header: 'Type', width: pixel(typeWidth),
      renderCell: (item: Record<string, unknown>) => h(TypeRefText, {
        text: String(item.formattedType),
        typeRefs: item.typeRefs as string[] | undefined,
        typeDefs: props.typeDefs,
      }),
    },
    {
      key: 'description', header: 'Description',
      renderCell: (item: Record<string, unknown>) => h(MarkdownText, {children: String(item.description ?? '')}),
    },
  ];
}
</script>

<template>
  <div class="cd-hook-signature">
    <template v-if="params?.length">
      <Heading :level="3">Parameters</Heading>
      <Table :data="params.map(row => ({...row, formattedType: formatType(row.type, row.default)})) as Record<string, unknown>[]" :columns="tableFor(params, 'param')" density="spacious" dividers="rows" vertical-align="top" />
    </template>
    <template v-if="returns?.length">
      <Heading :level="3">Returns</Heading>
      <Table :data="returns.map(row => ({...row, formattedType: formatType(row.type, row.default)})) as Record<string, unknown>[]" :columns="tableFor(returns, 'return')" density="spacious" dividers="rows" vertical-align="top" />
    </template>
  </div>
</template>

<style scoped>
.cd-hook-signature {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-3);
  width: 100%;
}

/* Official hides the Parameters/Returns tables below ~820px (headings stay).
   Without this, overflow-wrap on fixed-width columns inflates mobile pages
   by thousands of pixels. */
@media (max-width: 819px) {
  .cd-hook-signature :deep(.astryx-table) {
    display: none;
  }
}
</style>
