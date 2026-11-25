<script setup lang="ts">
import {computed, h, reactive, ref} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Banner} from '@syntrofic/core/Banner';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {CheckboxInput} from '@syntrofic/core/CheckboxInput';
import {Divider} from '@syntrofic/core/Divider';
import {List, ListItem} from '@syntrofic/core/List';
import {MoreMenu} from '@syntrofic/core/MoreMenu';
import {Selector} from '@syntrofic/core/Selector';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Table, pixel, proportional, type TableColumn} from '@syntrofic/core/Table';
import {Heading, Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import {useToast} from '@syntrofic/core/Toast';
import {ACTIVITY, DEFAULT_INVENTORY, LOW_STOCK_THRESHOLD, type InventoryRow} from './data';

const search = ref('');
const category = ref<string | null>(null);
const location = ref<string | null>(null);
const tag = ref<string | null>(null);
const toast = useToast();
const selection = reactive(new Set(DEFAULT_INVENTORY.filter(row => row.selected).map(row => row.id)));
const categories = [...new Set(DEFAULT_INVENTORY.flatMap(row => row.category ? [row.category] : []))];
const locations = [...new Set(DEFAULT_INVENTORY.map(row => row.location))];
const tags = [...new Set(DEFAULT_INVENTORY.flatMap(row => row.tags.map(entry => entry.label)))];
const lowStock = DEFAULT_INVENTORY.filter(row => row.available < LOW_STOCK_THRESHOLD).length;
const filtered = computed(() => DEFAULT_INVENTORY.filter(row =>
  `${row.name} ${row.meta}`.toLowerCase().includes(search.value.trim().toLowerCase()) &&
  (!category.value || row.category === category.value) &&
  (!location.value || row.location === location.value) &&
  (!tag.value || row.tags.some(entry => entry.label === tag.value)),
));
function demo(body: string, id: string) {
  toast({body: `Demo: ${body}`, uniqueID: id});
}
const columns: TableColumn<InventoryRow>[] = [
  {key: 'select', header: 'Select', width: pixel(64), renderCell: row => h(CheckboxInput, {
    label: `Select ${row.name}`, isLabelHidden: true, value: selection.has(row.id),
    'onUpdate:value': (value: boolean | 'indeterminate') => { if (value === true) selection.add(row.id); else selection.delete(row.id); },
  })},
  {key: 'name', header: 'Item', width: proportional(3, {minWidth: 160}), renderCell: row => h(VStack, {gap: 0}, () => [
    h(Text, {type: 'label', weight: 'semibold'}, () => row.name),
    h(Text, {type: 'supporting', color: 'secondary'}, () => row.meta),
  ])},
  {key: 'available', header: 'Available', width: pixel(100)},
  {key: 'location', header: 'Location', width: pixel(100)},
  {key: 'tags', header: 'Tags', width: proportional(2, {minWidth: 80}), renderCell: row => h(HStack, {gap: 1}, () =>
    row.tags.map(entry => h(Badge, {label: entry.label, variant: entry.variant})))},
  {key: 'actions', header: 'Actions', width: pixel(64), renderCell: row => h(MoreMenu, {
    label: `Actions for ${row.name}`,
    items: ['Edit', 'Duplicate', 'Archive'].map(action => ({
      label: action,
      onClick: () => demo(`${action} would open for ${row.name} here`, `${action}-${row.id}`),
    })),
  })},
];
</script>

<template>
  <div class="showcase-inventory">
    <Card :padding="5">
      <VStack :gap="4">
        <HStack :gap="2" v-align="center" h-align="between">
          <Heading :level="2">Inventory</Heading>
          <Button label="Add item" size="sm" variant="primary" @click="demo('a new item form would open here', 'add-item')" />
        </HStack>
        <Divider variant="subtle" />
        <HStack :gap="2" v-align="center" wrap="wrap">
          <TextInput v-model:value="search" label="Search inventory" is-label-hidden placeholder="Type and hit enter…" start-icon="search" />
          <Selector v-model:value="category" has-clear label="Categories" is-label-hidden placeholder="Categories" :options="categories" />
          <Selector v-model:value="location" has-clear label="Location" is-label-hidden placeholder="Location" :options="locations" />
          <Selector v-model:value="tag" has-clear label="Tags" is-label-hidden placeholder="Tags" :options="tags" />
          <Button label="List view" size="sm" variant="ghost" @click="demo('the list view would show here', 'list-view')" />
          <Button label="Grid view" size="sm" variant="ghost" @click="demo('the grid view would show here', 'grid-view')" />
        </HStack>
        <Banner v-if="lowStock > 0" status="warning" :title="`${lowStock} items are running low`" />
        <Table :data="filtered" :columns="columns" id-key="id" density="spacious" dividers="rows" has-hover />
        <Text v-if="!filtered.length" type="supporting" color="secondary">No matching items.</Text>
      </VStack>
    </Card>

    <Card :padding="5">
      <VStack :gap="4">
        <Heading :level="2">Revenue</Heading>
        <HStack :gap="4" wrap="wrap">
          <VStack :gap="0"><Text type="large" weight="bold">18K</Text><Text type="supporting" color="secondary">Monthly revenue</Text></VStack>
          <VStack :gap="0"><Text type="large" weight="bold">+12%</Text><Text type="supporting" color="secondary">Order growth</Text></VStack>
        </HStack>
        <Divider variant="subtle" />
        <HStack :gap="2" h-align="between" v-align="center">
          <Heading :level="3">Activity</Heading>
          <Button label="See all" size="sm" variant="ghost" @click="demo('order activity would open here', 'activity')" />
        </HStack>
        <List :has-dividers="false">
          <ListItem v-for="entry in ACTIVITY" :key="entry.id" :label="entry.label" :description="entry.detail">
            <template #end><Text type="body" weight="bold">{{ entry.amount < 0 ? '−' : '+' }}${{ Math.abs(entry.amount) }}</Text></template>
          </ListItem>
        </List>
      </VStack>
    </Card>
  </div>
</template>

<style scoped>
.showcase-inventory {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(250px, 280px);
  gap: var(--spacing-4);
}
@media (max-width: 950px) { .showcase-inventory { grid-template-columns: minmax(0, 1fr); } }
</style>
