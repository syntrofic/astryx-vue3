<script setup lang="ts">
/**
 * 文档表格块 —— 移植上游 apps/docsite/src/components/docs/TableBlock.tsx。
 * Card > Table；`Name` 列宽 pixel(220)，其余 proportional(1)；
 * Name 列命中图标名时渲染 Icon + code 文本（与上游一致）。
 */
import {h} from 'vue';
import {Table, pixel, proportional} from '@syntrofic/core/Table';
import {Card} from '@syntrofic/core/Card';
import {HStack} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';
import {Icon, getIconRegistry} from '@syntrofic/core/Icon';
import {InlineMarkdown} from './InlineMarkdown';

const props = withDefaults(defineProps<{
  headers: string[];
  rows: string[][];
}>(), {headers: () => [], rows: () => []});

const semanticIconNames = new Set(Object.keys(getIconRegistry()));
const isIconName = (value: string) => semanticIconNames.has(value);

function renderCellContent(value: string, header: string) {
  if (header === 'Name' && isIconName(value)) {
    return h(HStack, {gap: 2, align: 'center', style: {minWidth: 0}}, () => [
      h(Icon, {icon: value as never, size: 'sm', color: 'secondary'}),
      h(Text, {type: 'code', maxLines: 1, style: {minWidth: 0}}, () => value),
    ]);
  }
  return h(Text, null, () => h(InlineMarkdown, {text: value}));
}

const data = () => props.rows.map((row, i) => {
  const obj: Record<string, unknown> = {_idx: i};
  props.headers.forEach((header, j) => {
    obj[header] = row[j] ?? '';
  });
  return obj;
});

const columns = props.headers.map(header => ({
  key: header,
  header,
  width: header === 'Name' ? pixel(220) : proportional(1),
  renderCell: (item: Record<string, unknown>) =>
    renderCellContent((item[header] as string) ?? '', header),
}));
</script>

<template>
  <Card class="docs-table-card">
    <Table
      :data="data()"
      :columns="columns"
      density="spacious"
      dividers="rows"
      :has-hover="true" />
  </Card>
</template>

<style scoped>
.docs-table-card {
  max-width: 100%;
}
</style>
