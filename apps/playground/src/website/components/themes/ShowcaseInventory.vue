<script setup lang="ts">
import {computed, h, ref, watch} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Banner} from '@syntrofic/core/Banner';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {CheckboxInput} from '@syntrofic/core/CheckboxInput';
import {Divider} from '@syntrofic/core/Divider';
import {Icon} from '@syntrofic/core/Icon';
import {Item} from '@syntrofic/core/Item';
import {Link} from '@syntrofic/core/Link';
import {MoreMenu} from '@syntrofic/core/MoreMenu';
import {ScrollableArea} from '@syntrofic/core/ScrollableArea';
import {Selector} from '@syntrofic/core/Selector';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Table, pixel, proportional, type TableColumn} from '@syntrofic/core/Table';
import {Heading, Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import {useToast} from '@syntrofic/core/Toast';
import {VisuallyHidden} from '@syntrofic/core/VisuallyHidden';
import {ACTIVITY, LOW_STOCK_THRESHOLD, type InventoryRow} from './showcaseData';
import {shellIcon} from '../../../templates/shared/shellIcons';

const props = defineProps<{images: Record<string, string>; inventory: InventoryRow[]}>();
const query = ref('');
const category = ref<string | null>(null);
const location = ref<string | null>(null);
const tag = ref<string | null>(null);
const selectedIds = ref(new Set(props.inventory.filter(row => row.selected).map(row => row.id)));
watch(() => props.inventory, rows => { selectedIds.value = new Set(rows.filter(row => row.selected).map(row => row.id)); });
const toast = useToast();
function demo(body: string, id: string) { toast({body: `Demo: ${body}`, uniqueID: id}); }
const categories = computed(() => [...new Set(props.inventory.flatMap(row => row.category ? [row.category] : []))]);
const locations = computed(() => [...new Set(props.inventory.map(row => row.location))]);
const tagOptions = computed(() => [...new Set(props.inventory.flatMap(row => row.tags.map(entry => entry.label)))]);
const lowStockCount = computed(() => props.inventory.filter(row => row.available < LOW_STOCK_THRESHOLD).length);
const rows = computed(() => props.inventory.filter(row =>
  (!query.value || `${row.name} ${row.meta}`.toLowerCase().includes(query.value.toLowerCase())) &&
  (!category.value || row.category === category.value) &&
  (!location.value || row.location === location.value) &&
  (!tag.value || row.tags.some(entry => entry.label === tag.value)),
));
function selectRow(id: string, selected: boolean) {
  const next = new Set(selectedIds.value);
  if (selected) next.add(id); else next.delete(id);
  selectedIds.value = next;
}
function itemCell(row: InventoryRow) {
  const src = row.imageKey ? props.images[row.imageKey] : undefined;
  return h('div', {class: 'inventory-item'}, [
    h('span', {class: 'inventory-item__thumb'}, src
      ? [h('img', {src, alt: ''})]
      : [h('span', {class: 'inventory-item__fallback'}, row.thumbnailFallback)]),
    h('span', {class: 'inventory-item__copy'}, [
      h('span', {class: 'inventory-item__name'}, row.name),
      h('span', {class: 'inventory-item__meta'}, row.meta),
    ]),
  ]);
}
const columns = computed<TableColumn<InventoryRow>[]>(() => [
  {key: 'select', header: h(VisuallyHidden, () => 'Select'), width: pixel(64), renderCell: row => h(CheckboxInput, {
    label: `Select ${row.name}`, isLabelHidden: true, value: selectedIds.value.has(row.id),
    'onUpdate:value': value => selectRow(row.id, value === true),
  })},
  {key: 'item', header: 'Item', width: proportional(3, {minWidth: 160}), renderCell: itemCell},
  {key: 'available', header: 'Available', width: pixel(100), renderCell: row => h(Text, {type: 'body'}, () => row.available)},
  {key: 'location', header: 'Location', width: pixel(100), renderCell: row => h(Text, {type: 'body'}, () => row.location)},
  {key: 'tags', header: 'Tags', width: proportional(2, {minWidth: 80}), align: 'end', renderCell: row => h('div', {class: 'inventory-tags'},
    row.tags.map(entry => h(Badge, {label: entry.label, variant: entry.variant})))},
  {key: 'actions', header: h(VisuallyHidden, () => 'Actions'), width: pixel(64), align: 'end', renderCell: row => h(MoreMenu, {
    label: 'Row actions', size: 'sm', items: [
      {label: 'Edit', onClick: () => demo('edit would happen here', 'row-edit')},
      {label: 'Duplicate', onClick: () => demo('duplicate would happen here', 'row-duplicate')},
      {label: 'Move to…', onClick: () => demo('moving the item would happen here', 'row-move-to')},
      {type: 'divider'},
      {label: 'Delete', onClick: () => demo('the item would be deleted here', 'row-delete')},
    ],
  })},
]);
function amount(value: number) { return `${value < 0 ? '−' : '+'}$${Math.abs(value).toLocaleString()}`; }
</script>

<template>
  <div class="showcase-inventory">
    <Card :padding="0" class="showcase-inventory__table-card">
      <VStack :gap="0">
        <HStack h-align="between" vAlign="center" class="showcase-inventory__heading">
          <Heading :level="2">Inventory</Heading>
          <Button label="Add item" variant="primary" size="sm" @click="demo('a new item form would open here', 'add-item')">
            <template #icon><Icon :icon="shellIcon('AddIcon')" size="sm" /></template>
          </Button>
        </HStack>
        <Divider variant="subtle" />
        <ScrollableArea label="Inventory filters" axis="inline" class="showcase-inventory__filters">
          <HStack :gap="3" vAlign="center" h-align="between">
            <HStack :gap="2" vAlign="center" wrap="wrap">
              <TextInput v-model:value="query" label="Search inventory" is-label-hidden placeholder="Type and hit enter…" start-icon="search" :width="240" />
              <Selector v-model:value="category" label="Categories" is-label-hidden placeholder="Categories" size="sm" has-clear :options="categories" :is-disabled="categories.length === 0" />
              <Selector v-model:value="location" label="Locations" is-label-hidden placeholder="Locations" size="sm" has-clear :options="locations" />
              <Selector v-model:value="tag" label="Tags" is-label-hidden placeholder="Tags" size="sm" has-clear :options="tagOptions" />
            </HStack>
            <HStack :gap="1" vAlign="center">
              <Button label="List view" tooltip="List view" variant="ghost" size="sm" is-icon-only @click="demo('the list view would show here', 'list-view')">
                <template #icon><Icon icon="menu" size="sm" /></template>
              </Button>
              <Button label="Grid view" tooltip="Grid view" variant="ghost" size="sm" is-icon-only @click="demo('the grid view would show here', 'grid-view')">
                <template #icon><Icon icon="viewColumns" size="sm" /></template>
              </Button>
            </HStack>
          </HStack>
        </ScrollableArea>
        <VStack v-if="lowStockCount > 0" class="showcase-inventory__banner"><Banner status="warning" :title="`${lowStockCount} items are running low`" /></VStack>
        <VStack class="showcase-inventory__table">
          <Table :data="rows" :columns="columns" id-key="id" density="spacious" dividers="rows" has-hover />
        </VStack>
      </VStack>
    </Card>

    <Card height="100%" :padding="5" class="showcase-inventory__activity">
      <VStack :gap="4" height="100%">
        <Heading :level="2">Revenue</Heading>
        <div class="showcase-inventory__metrics">
          <VStack :gap="0"><Text type="large" weight="bold" has-tabular-numbers>18K</Text><Text type="supporting" color="secondary">Monthly revenue</Text></VStack>
          <VStack :gap="0"><Text type="large" weight="bold" has-tabular-numbers>+12%</Text><Text type="supporting" color="secondary">Order growth</Text></VStack>
        </div>
        <Divider variant="subtle" />
        <HStack h-align="between" vAlign="center"><Heading :level="3">Activity</Heading><Link href="#" @click.prevent>See all</Link></HStack>
        <VStack :gap="1" class="showcase-inventory__activity-list">
          <Item v-for="entry in ACTIVITY" :key="entry.id" :label="entry.label" :description="entry.detail" href="#" @click.prevent>
            <template #start-content>
              <span class="showcase-inventory__activity-icon"><Icon :icon="entry.kind === 'refund' ? shellIcon('CreditCardIcon') : shellIcon('ShoppingBagIcon')" size="sm" color="secondary" /></span>
            </template>
            <template #end-content><Text type="body" weight="bold" :color="entry.amount < 0 ? 'secondary' : 'primary'">{{ amount(entry.amount) }}</Text></template>
          </Item>
        </VStack>
      </VStack>
    </Card>
  </div>
</template>

<style>
.showcase-inventory { display: grid; grid-template-columns: minmax(0, 1fr) 280px; gap: 0; align-items: start; }
.showcase-inventory__table-card { min-width: 0; }
.showcase-inventory__heading { padding: var(--spacing-6); }
.showcase-inventory__filters { padding: var(--spacing-4) var(--spacing-6); }
.showcase-inventory__banner { padding: 0 var(--spacing-6) var(--spacing-4); }
.showcase-inventory__table { padding: 0 var(--spacing-6) var(--spacing-2); overflow-x: auto; }
.showcase-inventory__activity { margin-inline-start: var(--spacing-4); }
.showcase-inventory__metrics { display: grid; grid-template-columns: repeat(2, minmax(80px, 1fr)); gap: var(--spacing-3); }
.showcase-inventory__activity-icon { display: flex; align-items: center; justify-content: center; width: 32px; height: 32px; }
.inventory-item { display: flex; flex-wrap: wrap; align-items: center; gap: var(--spacing-3); min-width: 0; }
.inventory-item__thumb { flex: none; width: 40px; height: 40px; overflow: hidden; border-radius: var(--radius-inner); background: var(--color-background-muted); display: flex; align-items: center; justify-content: center; }
.inventory-item__thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
.inventory-item__fallback { font-size: var(--text-supporting-size); font-weight: 700; color: var(--color-text-secondary); }
.inventory-item__copy { min-width: 0; display: flex; flex-direction: column; flex: 1 1 98px; }
.inventory-item__name { font-size: var(--text-body-size); line-height: var(--text-body-leading); font-weight: 700; }
.inventory-item__meta { font-size: var(--text-supporting-size); line-height: var(--text-supporting-leading); color: var(--color-text-secondary); }
.inventory-tags { display: flex; flex-wrap: wrap; gap: var(--spacing-1); justify-content: flex-end; }
@media (max-width: 950px) {
  .showcase-inventory { grid-template-columns: minmax(0, 1fr); gap: var(--spacing-4); }
  .showcase-inventory__activity { margin-inline-start: 0; }
  .showcase-inventory__metrics { grid-template-columns: minmax(0, 1fr); }
}
</style>
