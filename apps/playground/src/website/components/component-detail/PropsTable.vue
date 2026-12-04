<script setup lang="ts">
import {h} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Section} from '@syntrofic/core/Section';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Table, pixel, proportional} from '@syntrofic/core/Table';
import {Heading, Text} from '@syntrofic/core/Text';
import type {PropDoc} from '../../data/componentLibrary';
import MarkdownText from './MarkdownText.vue';

const props = defineProps<{props: PropDoc[]; heading?: string}>();

const sorted = [...props.props.filter(prop => prop.required), ...props.props.filter(prop => !prop.required)];
const data = sorted.map(prop => ({
  name: prop.name,
  required: prop.required,
  type: prop.default != null ? `${prop.type} (default: ${prop.default})` : prop.type,
  description: prop.description ?? '',
})) as Record<string, unknown>[];

const columns = [
  {
    key: 'name', header: 'Prop', width: pixel(180),
    renderCell: (item: Record<string, unknown>) => h(HStack, {gap: 1, vAlign: 'center'}, () => [
      h(Text, {type: 'code', weight: 'semibold'}, () => String(item.name)),
      item.required ? h(Badge, {label: 'required', variant: 'info'}) : null,
    ]),
  },
  {
    key: 'type', header: 'Type', width: pixel(240),
    renderCell: (item: Record<string, unknown>) => h(Text, {type: 'code', color: 'secondary'}, () => String(item.type)),
  },
  {
    key: 'description', header: 'Description', width: proportional(1, {minWidth: 240}),
    renderCell: (item: Record<string, unknown>) => h(MarkdownText, {children: String(item.description)}),
  },
];
</script>

<template>
  <!-- Official Props Section uses padding 6 so the table bleeds 24px
       past the article and lands at 960px (description 540), matching
       HookSignature. Without it the table stays at 912px and long
       descriptions wrap extra lines. -->
  <Section v-if="props.props.length > 0" :padding="6" class="cd-table-section">
    <VStack :gap="2">
      <Heading v-if="heading" :level="3">{{ heading }}</Heading>
      <Table :data="data" :columns="columns" density="spacious" dividers="rows" vertical-align="top" />
    </VStack>
  </Section>
</template>

<style scoped>
/* Do not set width:100% on the Section: official padding-6 sections
   size their auto width to 960px via negative container-padding
   margins (912 + 24 + 24). width:100% pins the border box at 912
   and the description column stays 48px narrow. */
</style>
