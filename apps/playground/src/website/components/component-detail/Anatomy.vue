<script setup lang="ts">
import {h} from 'vue';
import {Card} from '@syntrofic/core/Card';
import {Table, pixel} from '@syntrofic/core/Table';
import {Text} from '@syntrofic/core/Text';
import type {AnatomyElement} from '../../data/componentLibrary';
import MarkdownText from './MarkdownText.vue';

const props = defineProps<{elements: AnatomyElement[]}>();

function segmentName(name: string): string[] {
  return name.match(/[A-Z]?[a-z0-9]+|[A-Z]+(?![a-z])/g) ?? [name];
}
const data = props.elements.map(element => ({...element})) as Record<string, unknown>[];
const columns = [
  {
    key: 'name', header: 'Element', width: pixel(140),
    renderCell: (item: Record<string, unknown>) => h('span', {class: 'cd-anatomy-name'}, segmentName(String(item.name)).flatMap((part, index) => [
      h(Text, {type: 'code'}, () => part),
      index < segmentName(String(item.name)).length - 1 ? h('wbr') : null,
    ])),
  },
  {
    key: 'description', header: 'Description',
    renderCell: (item: Record<string, unknown>) => h(MarkdownText, {children: String(item.description)}),
  },
];
</script>

<template>
  <Card variant="default" :padding="0">
    <Table :data="data" :columns="columns" density="spacious" dividers="rows" />
  </Card>
</template>

<style scoped>
.cd-anatomy-name {
  overflow-wrap: anywhere;
}
</style>
