<script setup lang="ts">
import {computed, h, ref, shallowRef, watch, type Component} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Collapsible} from '@syntrofic/core/Collapsible';
import {Icon} from '@syntrofic/core/Icon';
import {Layout, LayoutContent, LayoutHeader} from '@syntrofic/core/Layout';
import {resolveAnchor} from '@syntrofic/core/Layer';
import {ProgressBar} from '@syntrofic/core/ProgressBar';
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core/SegmentedControl';
import {HStack, StackItem, VStack} from '@syntrofic/core/Stack';
import {
  Table, pixel, proportional, useTableRowExpansion, useTableSortable,
  useTableSortableState, type TableColumn, type TablePlugin,
} from '@syntrofic/core/Table';
import {Heading, Text} from '@syntrofic/core/Text';
import {settingsIcons} from '../shared/settingsIcons';
import AccountHistory from './AccountHistory.vue';
import {
  BANK_ACCOUNTS, CREDIT_CARDS, INVESTMENTS, PROCESSORS, RANGE_IDS,
  changePercentOf, money, percentFormat, sum, type AccountRecord, type RangeId,
} from './accountData';

const range = ref<RangeId>('YTD');
const openGroups = shallowRef(new Set(['bank', 'cards', 'processors', 'investments']));
const expanded = shallowRef(new Set<string>());
const content = shallowRef<HTMLElement | null>(null);
const width = ref(0);
const compact = computed(() => width.value > 0 && width.value < 720);

function setContent(value: unknown): void { content.value = resolveAnchor(value); }
watch(content, (element, _previous, onCleanup) => {
  if (!element) return;
  const measure = () => { width.value = element.getBoundingClientRect().width; };
  measure();
  if (typeof ResizeObserver === 'undefined') return;
  const observer = new ResizeObserver(measure);
  observer.observe(element);
  onCleanup(() => observer.disconnect());
}, {flush: 'post'});

function setRange(value: string): void { range.value = value as RangeId; }
function toggleGroup(id: string, open: boolean): void {
  const next = new Set(openGroups.value);
  if (open) next.add(id);
  else next.delete(id);
  openGroups.value = next;
}
function toggleRow(id: string): void {
  const next = new Set(expanded.value);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  expanded.value = next;
}

function figure(value: string) {
  return h(Text, {hasTabularNumbers: true}, () => value);
}
function change(item: AccountRecord, liability: boolean) {
  const delta = changePercentOf(item.id, range.value);
  const improves = liability ? delta <= 0 : delta >= 0;
  return h(Text, {hasTabularNumbers: true, xstyle: {
    color: improves ? 'var(--color-text-green)' : 'var(--color-text-red)',
  }}, () => `${delta > 0 ? '+' : ''}${percentFormat.format(delta)}%`);
}

interface AccountValue<T> {
  key: string;
  label: string;
  amount: (row: T) => number;
}

function group<T extends AccountRecord>(options: {
  id: string;
  label: string;
  icon: Component | undefined;
  rows: T[];
  name: string;
  displayName: (row: T) => string;
  description: (row: T) => string;
  leadingValue: AccountValue<T>;
  qualifier?: TableColumn<T>;
  qualifierSort?: (a: T, b: T) => number;
  secondary?: AccountValue<T>;
  summary?: string;
  liability?: boolean;
}) {
  const {id, label, icon, rows, leadingValue, qualifier, liability = false, secondary} = options;
  const hover = ref<number | null>(null);
  watch(range, () => { hover.value = null; });
  const name: TableColumn<T> = {
    key: 'name', header: options.name, width: proportional(2), sortable: true,
    renderCell: item => h(VStack, {gap: 0}, () => [
      h(Text, {}, () => options.displayName(item)),
      h(Text, {type: 'supporting'}, () => options.description(item)),
    ]),
  };
  const valueColumn = ({key, label: header, amount}: AccountValue<T>): TableColumn<T> => ({
    key, header, width: pixel(150), align: 'end', sortable: true,
    renderCell: item => compact.value
      ? h(HStack, {gap: 2, hAlign: 'end', vAlign: 'center'}, () => [
          h(AccountHistory, {id: item.id, range: range.value, day: null, compact: true, liability}),
          h(VStack, {gap: 0}, () => [figure(money(amount(item))), change(item, liability)]),
        ])
      : figure(money(amount(item))),
  });
  const fullColumns = [
    name, ...(qualifier ? [qualifier] : []), valueColumn(leadingValue),
    ...(secondary ? [valueColumn(secondary)] : []),
    {key: 'change', header: 'Change', width: pixel(110), align: 'end', sortable: true,
      renderCell: (item: T) => change(item, liability)} satisfies TableColumn<T>,
  ];
  const compactColumns = [name, valueColumn(leadingValue)];
  const sortable = useTableSortableState<T>({
    get data() { return rows; },
    comparators: {
      name: (a, b) => options.displayName(a).localeCompare(options.displayName(b)),
      [leadingValue.key]: (a, b) => leadingValue.amount(a) - leadingValue.amount(b),
      ...(secondary ? {[secondary.key]: (a: T, b: T) => secondary.amount(a) - secondary.amount(b)} : {}),
      ...(qualifier && options.qualifierSort ? {[qualifier.key]: options.qualifierSort} : {}),
      change: (a, b) => changePercentOf(a.id, range.value) - changePercentOf(b.id, range.value),
    },
  });
  const expansion = useTableRowExpansion<T>({
    get expandedKeys() { return expanded.value; },
    onToggle: toggleRow,
    getRowKey: item => item.id,
    renderExpanded: item => h(AccountHistory, {
      id: item.id, range: range.value, liability, day: hover.value,
      onDayChange: (day: number | null) => { hover.value = day; },
    }),
  });
  const plugins = computed(() => ({sort: useTableSortable<T>(sortable.sortConfig), expansion}) as unknown as Record<string, TablePlugin>);
  const columns = computed(() => (compact.value ? compactColumns : fullColumns) as unknown as TableColumn[]);
  return {
    id, label, icon, count: rows.length, summary: options.summary ?? leadingValue.label,
    total: sum(rows, leadingValue.amount),
    columns, plugins, data: computed(() => sortable.sortedData as AccountRecord[]),
  };
}

const groups = [
  group({
    id: 'bank', label: 'Bank accounts', icon: settingsIcons.WorkIcon, rows: BANK_ACCOUNTS,
    name: 'Account', displayName: row => row.name, description: row => `${row.institution} · ${row.mask}`,
    leadingValue: {key: 'available', label: 'Available', amount: row => row.availableCents},
    qualifier: {key: 'kind', header: 'Type', width: pixel(150), sortable: true, renderCell: row => h(Text, {}, () => row.kind)},
    qualifierSort: (a, b) => a.kind.localeCompare(b.kind),
  }),
  group({
    id: 'cards', label: 'Credit cards', icon: settingsIcons.CreditCardIcon, rows: CREDIT_CARDS,
    name: 'Card', displayName: row => row.name, description: row => `${row.issuer} · ${row.mask}`,
    leadingValue: {key: 'balance', label: 'Balance', amount: row => row.balanceCents},
    secondary: {key: 'limit', label: 'Limit', amount: row => row.limitCents},
    summary: 'Outstanding', liability: true,
    qualifier: {key: 'utilization', header: 'Utilization', width: pixel(150), sortable: true, renderCell(row) {
      const value = Math.round(row.balanceCents / row.limitCents * 100);
      return h(HStack, {gap: 2, vAlign: 'center'}, () => [
        h(StackItem, {size: 'fill'}, () => h(ProgressBar, {value, label: 'Utilization', variant: 'neutral'})),
        figure(`${value}%`),
      ]);
    }},
    qualifierSort: (a, b) => a.balanceCents / a.limitCents - b.balanceCents / b.limitCents,
  }),
  group({
    id: 'processors', label: 'Payment processors', icon: settingsIcons.IntegrationIcon, rows: PROCESSORS,
    name: 'Processor', displayName: row => row.name, description: row => row.merchantId,
    leadingValue: {key: 'pendingPayout', label: 'Pending payout', amount: row => row.pendingPayoutCents},
    secondary: {key: 'feesMtd', label: 'Fees (MTD)', amount: row => row.feesMtdCents},
  }),
  group({
    id: 'investments', label: 'Investment accounts', icon: settingsIcons.SignalIcon, rows: INVESTMENTS,
    name: 'Account', displayName: row => row.name, description: row => row.custodian,
    leadingValue: {key: 'marketValue', label: 'Market value', amount: row => row.marketValueCents},
    secondary: {key: 'costBasis', label: 'Cost basis', amount: row => row.costBasisCents},
  }),
];
const allIds = [...BANK_ACCOUNTS, ...CREDIT_CARDS, ...PROCESSORS, ...INVESTMENTS].map(row => row.id);
const net = groups.reduce((total, group) => total + (group.id === 'cards' ? -group.total : group.total), 0);
const allOpen = computed(() => openGroups.value.size === groups.length && expanded.value.size === allIds.length);
function toggleEverything(): void {
  const open = !allOpen.value;
  openGroups.value = new Set(open ? groups.map(group => group.id) : []);
  expanded.value = new Set(open ? allIds : []);
}
</script>

<template>
  <Layout height="auto" :content-width="1200" class="accounts">
    <template #header>
      <LayoutHeader :padding="4">
        <HStack :gap="3" v-align="center" wrap="wrap">
          <StackItem size="fill">
            <VStack :gap="0.5">
              <Heading :level="1">Connected accounts</Heading>
              <Text type="supporting">Net position {{ money(net) }} across {{ allIds.length }} accounts</Text>
            </VStack>
          </StackItem>
          <Button :label="allOpen ? 'Collapse all' : 'Expand all'" variant="ghost" @click="toggleEverything" />
          <SegmentedControl :value="range" :on-change="setRange" label="Time range">
            <SegmentedControlItem v-for="id in RANGE_IDS" :key="id" :value="id" :label="id" />
          </SegmentedControl>
        </HStack>
      </LayoutHeader>
    </template>
    <template #content>
      <LayoutContent role="main" :padding="4">
        <VStack :ref="setContent" :gap="4">
          <Card v-for="category in groups" :key="category.id" :padding="2">
            <Collapsible :is-open="openGroups.has(category.id)" @open-change="toggleGroup(category.id, $event)">
              <template #trigger>
                <HStack :gap="2" v-align="center" h-align="between" :padding-block="2" :padding-inline="2">
                  <HStack :gap="2" v-align="center">
                    <span class="accounts__tile"><Icon v-if="category.icon" :icon="category.icon" size="sm" /></span>
                    <Text weight="semibold">{{ category.label }}</Text>
                    <Badge variant="neutral" :label="String(category.count)" />
                  </HStack>
                  <HStack :gap="2" v-align="center">
                    <Text color="secondary">{{ category.summary }}</Text>
                    <Text weight="semibold" has-tabular-numbers>{{ money(category.total) }}</Text>
                  </HStack>
                </HStack>
              </template>
              <VStack :padding-block-start="3">
                <Table :data="category.data.value" :columns="category.columns.value" id-key="id"
                  density="compact" dividers="rows" :plugins="category.plugins.value" />
              </VStack>
            </Collapsible>
          </Card>
        </VStack>
      </LayoutContent>
    </template>
  </Layout>
</template>

<style scoped>
.accounts { background: var(--color-background-body); }
.accounts__tile {
  width: 24px; height: 24px; display: inline-grid; place-items: center;
  flex-shrink: 0; border-radius: var(--radius-inner); background: var(--color-background-muted);
}
</style>
