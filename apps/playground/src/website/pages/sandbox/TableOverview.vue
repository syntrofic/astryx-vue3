<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed, h, ref} from 'vue';
import {Avatar} from '@syntrofic/core/Avatar';
import {Badge, type BadgeVariant} from '@syntrofic/core/Badge';
import {Card} from '@syntrofic/core/Card';
import {Collapsible} from '@syntrofic/core/Collapsible';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {StatusDot} from '@syntrofic/core/StatusDot';
import {pixel, proportional, Table, useTableSelection, type TableColumn} from '@syntrofic/core/Table';
import {Heading, Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import {acceptedAndReady, needsCodeReview, waitingForAWhile, type ReviewRow} from './reviewRows';

const statuses: Record<ReviewRow['status'], BadgeVariant> = {
  'Needs review': 'info', 'Waiting on author': 'warning', 'Changes planned': 'warning', Accepted: 'success',
};
const columns: TableColumn<ReviewRow>[] = [
  {key: 'author', header: 'Author', width: proportional(4), renderCell: row =>
    h(HStack, {gap: 3, vAlign: 'center'}, () => [
      h(Avatar, {src: row.authorAvatar, name: row.authorName, size: 'md'}),
      h(VStack, {gap: 1, class: 'review-table__title'}, () => [
        h(Text, {type: 'label', weight: 'semibold', maxLines: 1}, () => row.title),
        h(Text, {type: 'supporting', color: 'secondary', maxLines: 1}, () =>
          `${row.prId} · ${row.lines} lines ${row.reviewTime}`),
      ]),
    ]),
  },
  {key: 'reviewers', header: 'Reviewers', width: pixel(120), renderCell: row =>
    h('div', {class: 'review-table__avatars'}, row.reviewerAvatars.map((src, index) =>
      h(Avatar, {key: src, src, name: `Reviewer ${index + 1}`, size: 'sm',
        style: {marginInlineStart: index > 0 ? '-8px' : '0', zIndex: row.reviewerAvatars.length - index}}))),
  },
  {key: 'testing', header: 'Testing', width: pixel(110), renderCell: row => {
    const label = row.testStatus === 'passed' ? 'Passed' : 'Failed';
    return h(HStack, {gap: 2, vAlign: 'center'}, () => [
      h(StatusDot, {variant: row.testStatus === 'passed' ? 'success' : 'error', label}),
      h(Text, {type: 'supporting'}, () => label),
    ]);
  }},
  {key: 'created', header: 'Created', width: pixel(130), renderCell: row =>
    h(Text, {type: 'supporting', color: 'secondary'}, () => row.created)},
  {key: 'status', header: 'Status', width: pixel(160), renderCell: row =>
    h(Badge, {variant: statuses[row.status], label: row.status})},
];
const stats = [
  ['🔥 Review streak', '4 days'], ['Reviews today', 6], ['Diff reviews', 28],
  ['Post-land reviews', 3], ['Mobile reviews', 2],
] as const;
const search = ref('');
const selected = ref(new Set<string>());
const rows = [
  {label: 'Waiting for a while', data: waitingForAWhile},
  {label: 'Needs code review', data: needsCodeReview},
  {label: 'Accepted and ready to land', data: acceptedAndReady},
];
const groups = rows.map(group => {
  const filtered = computed(() => {
    const query = search.value.trim().toLowerCase();
    return group.data.filter(row => [row.title, row.authorName, row.prId].some(value => value.toLowerCase().includes(query)));
  });
  const selection = useTableSelection<ReviewRow>({
    getIsItemSelected: item => selected.value.has(item.id),
    onSelectItem: ({item, isSelected}) => {
      const next = new Set(selected.value);
      if (isSelected) next.add(item.id); else next.delete(item.id);
      selected.value = next;
    },
    onSelectAll: ({isAllSelected}) => {
      const next = new Set(selected.value);
      for (const row of filtered.value) {
        if (isAllSelected) next.add(row.id); else next.delete(row.id);
      }
      selected.value = next;
    },
    getIsAllSelected: () => filtered.value.length > 0 && filtered.value.every(row => selected.value.has(row.id)),
    getIsIndeterminate: () => filtered.value.some(row => selected.value.has(row.id)) &&
      filtered.value.some(row => !selected.value.has(row.id)),
    getRowLabel: item => item.title,
  });
  return {label: group.label, filtered, plugins: {selection}};
});
</script>

<template>
  <VStack :gap="6" max-width="1100px" width="100%" class="review-table">
    <VStack :gap="2">
      <Heading :level="1">Table Overview</Heading>
      <Text color="secondary">A code review dashboard demonstrating Table with selection, badges, avatars, and collapsible sections.</Text>
    </VStack>
    <TextInput v-model:value="search" label="Search" is-label-hidden placeholder="Search…" />
    <HStack :gap="2" wrap="wrap">
      <Card v-for="[label, value] in stats" :key="label" :padding="3" class="review-table__stat">
        <VStack :gap="0.5">
          <Text type="supporting" color="secondary">{{ label }}</Text>
          <Text type="large" weight="bold">{{ value }}</Text>
        </VStack>
      </Card>
    </HStack>
    <VStack :gap="4">
      <template v-for="group in groups" :key="group.label">
        <Collapsible v-if="group.filtered.value.length" :trigger="`${group.label} (${group.filtered.value.length})`">
          <Table :data="group.filtered.value" :columns="columns" id-key="id" density="balanced"
            dividers="rows" has-hover :plugins="group.plugins" />
        </Collapsible>
      </template>
    </VStack>
  </VStack>
</template>

<style scoped>
.review-table :deep(.review-table__title) { min-inline-size: 0; }
.review-table :deep(.review-table__avatars) { display: flex; align-items: center; }
.review-table__stat { min-inline-size: 120px; }
</style>
