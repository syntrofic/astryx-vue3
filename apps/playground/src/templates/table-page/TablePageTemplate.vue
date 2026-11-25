<script setup lang="ts">
/**
 * 官方模板：`table-page`（Searchable Table）
 * 来源：`@astryxdesign/cli@0.7.17` → `assets/templates/pages/table-page/page.tsx`（1010 行）
 *
 * Vue 差异（详见 docs/templates.md）：
 * - 排序：官方 `useTableSortableState` 返回快照式 getter，Vue 版改为「shallowRef
 *   排序状态 + computed 排序副本」，表头控件仍复用已移植的 `useTableSortable`。
 * - 数字格式改用 i18n Provider 的 locale（官方固定 en-US，注释里建议真实应用这样做）。
 */
import {computed, defineComponent, h, shallowRef, watch, type PropType} from 'vue';
import {Layout, LayoutContent} from '@syntrofic/core/Layout';
import {HStack, StackItem, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {Banner} from '@syntrofic/core/Banner';
import {Button} from '@syntrofic/core/Button';
import {Divider} from '@syntrofic/core/Divider';
import {EmptyState} from '@syntrofic/core/EmptyState';
import {useHoverCard} from '@syntrofic/core/HoverCard';
import {resolveAnchor} from '@syntrofic/core/Layer';
import {useToast} from '@syntrofic/core/Toast';
import {Icon} from '@syntrofic/core/Icon';
import {DownloadIcon, SearchIcon} from '../shared/templateIcons';
import {MetadataList, MetadataListItem} from '@syntrofic/core/MetadataList';
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@syntrofic/core/SegmentedControl';
import {createPowerSearchConfig} from '@syntrofic/core/PowerSearch';
import {TextInput} from '@syntrofic/core/TextInput';
import {
  Table,
  pixel,
  proportional,
  toSearchFilters,
  useTableFilterState,
  useTableFiltering,
  useTableSortable,
} from '@syntrofic/core/Table';
import type {
  TableColumn,
  TableSortComparator,
  TableSortState,
} from '@syntrofic/core/Table';
import {useLocale} from '@syntrofic/core/i18n';
import {
  BASIS_FILTERS,
  CATEGORY_LABEL,
  INVOICE_DETAILS,
  INVOICE_SUBTOTAL_CENTS,
  ROWS,
  TAX_RATE,
} from './invoiceData';
import type {BillingBasis, InvoiceRow} from './invoiceData';

const showToast = useToast();
const locale = useLocale();

const query = shallowRef('');
const basis = shallowRef<BillingBasis | 'all'>('all');

// ============= FORMATTING（i18n：随 Provider locale 变化） =============

const currency = computed(
  () =>
    new Intl.NumberFormat(locale.value, {style: 'currency', currency: 'USD'}),
);
const decimal = computed(() => new Intl.NumberFormat(locale.value));

function formatCents(cents: number): string {
  return currency.value.format(cents / 100);
}

// ============= ROW DETAIL =============

/** Right-aligned tabular figure. */
function figure(text: string, weight?: 'normal' | 'semibold') {
  return h(Text, {hasTabularNumbers: true, weight}, () => text);
}

const DescriptionCell = defineComponent({
  name: 'InvoiceDescriptionCell',
  props: {item: {type: Object as PropType<InvoiceRow>, required: true}},
  setup(props) {
    const anchor = shallowRef<HTMLElement | null>(null);
    const card = useHoverCard({
      label: () => `${props.item.description} details`,
      placement: 'below',
      alignment: 'start',
      focusTrigger: 'always',
    });

    watch(anchor, (element, _, onCleanup) => {
      const row = element?.closest('tr');
      if (!row) return;
      const oldTabIndex = row.getAttribute('tabindex');
      const oldDescription = row.getAttribute('aria-describedby');
      row.tabIndex = 0;
      row.setAttribute('aria-describedby', [oldDescription, card.id].filter(Boolean).join(' '));
      card.ref(row);
      onCleanup(() => {
        card.ref(null);
        if (oldTabIndex == null) row.removeAttribute('tabindex');
        else row.setAttribute('tabindex', oldTabIndex);
        if (oldDescription == null) row.removeAttribute('aria-describedby');
        else row.setAttribute('aria-describedby', oldDescription);
      });
    }, {flush: 'post'});

    return () => {
      const {item} = props;
      const share = (item.amountCents / INVOICE_SUBTOTAL_CENTS) * 100;
      const details = [
        ['Category', CATEGORY_LABEL[item.category]],
        ['Billing', item.basis === 'hourly' ? 'Hourly' : 'Fixed fee'],
        ['Calculation', `${decimal.value.format(item.quantity)} × ${formatCents(item.unitPriceCents)}`],
        ['Amount', formatCents(item.amountCents)],
        ['Share of invoice', `${share.toFixed(1)}%`],
      ];
      return [
        h(Text, {
          maxLines: 1,
          ref: node => { anchor.value = resolveAnchor(node); },
        }, () => item.description),
        card.renderHoverCard(() => h(VStack, {gap: 3, width: 280}, () => [
          h(Heading, {level: 3, accessibilityLevel: 2}, () => item.description),
          h(MetadataList, {label: {position: 'start'}}, () =>
            details.map(([label, value]) =>
              h(MetadataListItem, {label, key: label}, () => value),
            ),
          ),
          h(Button, {
            label: 'Dispute this line',
            variant: 'secondary',
            width: '100%',
            onClick: () => showToast({
              body: `Demo: a dispute for ${item.description} would open here`,
              uniqueID: `dispute-${item.id}`,
            }),
          }),
        ])),
      ];
    };
  },
});

// ============= COLUMNS =============

const columns: TableColumn<InvoiceRow>[] = [
  {
    key: 'description',
    header: 'Description',
    width: proportional(3),
    sortable: true,
    filter: 'description',
    renderCell: item => h(DescriptionCell, {item}),
  },
  {
    key: 'category',
    header: 'Category',
    width: pixel(160),
    sortable: true,
    filter: 'category',
    renderCell: item =>
      h(Text, {color: 'secondary', maxLines: 1}, () =>
        CATEGORY_LABEL[item.category],
      ),
  },
  {
    key: 'quantity',
    header: 'Qty',
    width: pixel(80),
    align: 'end',
    sortable: true,
    filter: 'quantity',
    renderCell: item => figure(decimal.value.format(item.quantity)),
  },
  {
    key: 'unitPrice',
    header: 'Rate',
    width: pixel(120),
    align: 'end',
    sortable: true,
    renderCell: item => figure(formatCents(item.unitPriceCents)),
  },
  {
    key: 'amount',
    header: 'Amount',
    width: pixel(132),
    align: 'end',
    sortable: true,
    renderCell: item => figure(formatCents(item.amountCents)),
  },
];

/**
 * Sort keys default to the column key. `unitPrice` and `amount` are display
 * names with no matching field, so every numeric column subtracts integers.
 */
const COMPARATORS: Partial<Record<string, TableSortComparator<InvoiceRow>>> = {
  description: (a, b) => a.description.localeCompare(b.description),
  category: (a, b) =>
    CATEGORY_LABEL[a.category].localeCompare(CATEGORY_LABEL[b.category]),
  quantity: (a, b) => a.quantity - b.quantity,
  unitPrice: (a, b) => a.unitPriceCents - b.unitPriceCents,
  amount: (a, b) => a.amountCents - b.amountCents,
};

/** 本模板的排序副本（官方 useTableSortableState 的本地等价实现）。 */
function applySort(
  rows: InvoiceRow[],
  state: TableSortState,
): InvoiceRow[] {
  if (state.length === 0) return rows;
  return [...rows].sort((a, b) => {
    for (const entry of state) {
      const comparator =
        COMPARATORS[entry.sortKey] ??
        ((x: InvoiceRow, y: InvoiceRow) =>
          String(x[entry.sortKey]).localeCompare(String(y[entry.sortKey])));
      const result = comparator(a, b);
      if (result !== 0) {
        return entry.direction === 'ascending' ? result : -result;
      }
    }
    return 0;
  });
}

const sortEntries = shallowRef<TableSortState>([]);
const sortPlugin = useTableSortable<InvoiceRow>({
  get sort() {
    return sortEntries.value;
  },
  onSortChange: next => {
    sortEntries.value = next as TableSortState;
  },
});

// ============= EDGE ALIGNMENT =============

const FLUSH_START = {paddingInlineStart: '0px'};
const FLUSH_END = {paddingInlineEnd: '0px'};

function edgeStyle(index: number, total: number) {
  if (index === 0) return FLUSH_START;
  if (index === total - 1) return FLUSH_END;
  return undefined;
}

/** 零化行首/行尾单元格的 padding（官方 useFlushEdges 插件）。 */
const flushPlugin = {
  transformHeaderCell: (props: any, _column: unknown, columnIndex: number, cols: unknown[]) => {
    const style = edgeStyle(columnIndex, cols.length);
    return style == null
      ? props
      : {
          ...props,
          htmlProps: {
            ...props.htmlProps,
            style: {...(props.htmlProps.style ?? {}), ...style},
          },
        };
  },
  transformBodyCell: (props: any, _column: unknown, _item: unknown, columnIndex: number, cols: unknown[]) => {
    const style = edgeStyle(columnIndex, cols.length);
    return style == null
      ? props
      : {
          ...props,
          htmlProps: {
            ...props.htmlProps,
            style: {...(props.htmlProps.style ?? {}), ...style},
          },
        };
  },
};

// ============= PAGE STATE =============

const {config: searchConfig, applyFilters} = createPowerSearchConfig([
  {key: 'description', type: 'string', label: 'Description'},
  {
    key: 'category',
    type: 'enum',
    label: 'Category',
    enumValues: Object.entries(CATEGORY_LABEL).map(([value, label]) => ({value, label})),
  },
  {key: 'quantity', type: 'number', label: 'Quantity'},
], 'Lines');
const columnFilterState = useTableFilterState();
const filterPlugin = useTableFiltering<InvoiceRow>({
  get filters() {
    return columnFilterState.filters;
  },
  searchConfig,
  onFilterChange: columnFilterState.onFilterChange,
  variant: 'popover',
});

const visible = computed(() => {
  const predicates = toSearchFilters(columnFilterState.filters, columns, searchConfig);
  const matches = applyFilters(predicates, ROWS);
  const rows = basis.value === 'all' ? matches : matches.filter(item => item.basis === basis.value);
  const term = query.value.trim().toLowerCase();
  return term === ''
    ? rows
    : rows.filter(item => item.description.toLowerCase().includes(term));
});

const sortedData = computed(() => applySort(visible.value, sortEntries.value));

const subtotalCents = computed(() =>
  visible.value.reduce((sum, item) => sum + item.amountCents, 0),
);
const taxCents = computed(() => Math.round(subtotalCents.value * TAX_RATE));
const totalCents = computed(() => subtotalCents.value + taxCents.value);

const activeFilterCount = computed(
  () =>
    (query.value.trim() === '' ? 0 : 1) +
    (basis.value === 'all' ? 0 : 1) +
    Object.keys(columnFilterState.filters).length,
);

const clearEverything = () => {
  query.value = '';
  basis.value = 'all';
  columnFilterState.clearAll();
};

const setBasis = (value: string) => {
  basis.value = value as BillingBasis | 'all';
};

const AMOUNT_COLUMN_WIDTH = 132;
</script>

<template>
  <Layout height="fill" :content-width="960">
    <template #content>
      <!-- `padding={0}` is load-bearing: LayoutContent publishes its padding as
           --container-padding-inline-*, and Table reads those to bleed past it. -->
      <LayoutContent role="main" :padding="0">
        <VStack :padding="4" :gap="8">
          <!-- Masthead（随内容滚动，不进 LayoutHeader 槽） -->
          <VStack :gap="6" :padding-block-end="4">
            <HStack :gap="3" vAlign="center" wrap="wrap">
              <StackItem size="fill">
                <Heading :level="1">Invoice INV-2043</Heading>
              </StackItem>
              <Button
                label="Download PDF"
                variant="secondary"
                @click="
                  showToast({
                    body: 'Demo: the invoice PDF would download here',
                    uniqueID: 'download-pdf',
                  })
                ">
                <template #icon>
                  <Icon :icon="DownloadIcon" size="sm" />
                </template>
              </Button>
            </HStack>
            <MetadataList
              columns="multi"
              orientation="vertical"
              :label="{position: 'top'}">
              <MetadataListItem
                v-for="detail in INVOICE_DETAILS"
                :key="detail.label"
                :label="detail.label">
                {{ detail.value }}
              </MetadataListItem>
            </MetadataList>
          </VStack>

          <!-- Scope first, then search: the segments narrow what the box searches over. -->
          <HStack :gap="3" vAlign="center" h-align="between" wrap="wrap">
            <HStack :gap="3" vAlign="center" wrap="wrap">
              <SegmentedControl
                label="Filter by billing basis"
                :value="basis"
                @update:value="setBasis">
                <SegmentedControlItem
                  v-for="filter in BASIS_FILTERS"
                  :key="filter.value"
                  :value="filter.value"
                  :label="filter.label" />
              </SegmentedControl>
            </HStack>
            <VStack :width="300">
              <!-- TextInput 的 startIcon 在 Vue 版支持 #start-icon 插槽；
                   传字符串哨兵让 hasStartIcon 成立（startIcon 本体不渲染）。 -->
              <TextInput
                v-model:value="query"
                label="Search line items"
                is-label-hidden
                placeholder="Search…"
                start-icon="slot">
                <template #start-icon>
                  <Icon :icon="SearchIcon" size="sm" />
                </template>
              </TextInput>
            </VStack>
          </HStack>

          <VStack :gap="6">
            <EmptyState
              v-if="visible.length === 0"
              title="No matching line items"
              description="No line on this invoice matches the current filters.">
              <template #actions>
                <Button
                  label="Clear filters"
                  variant="secondary"
                  @click="clearEverything" />
              </template>
            </EmptyState>

            <VStack v-else :gap="4">
              <Table
                :data="sortedData"
                :columns="columns"
                id-key="id"
                density="balanced"
                dividers="none"
                has-hover
                text-overflow="truncate"
                :plugins="{sort: sortPlugin, filter: filterPlugin, flush: flushPlugin}" />

              <VStack :gap="3">
                <Divider />
                <HStack :gap="6" h-align="end" vAlign="center">
                  <Text>Subtotal</Text>
                  <VStack :width="AMOUNT_COLUMN_WIDTH">
                    <Text
                      justify="end"
                      display="block"
                      :has-tabular-numbers="true">
                      {{ formatCents(subtotalCents) }}
                    </Text>
                  </VStack>
                </HStack>
                <HStack :gap="6" h-align="end" vAlign="center">
                  <Text color="secondary">Tax (8.75%)</Text>
                  <VStack :width="AMOUNT_COLUMN_WIDTH">
                    <Text
                      justify="end"
                      display="block"
                      :has-tabular-numbers="true">
                      {{ formatCents(taxCents) }}
                    </Text>
                  </VStack>
                </HStack>
                <Divider />
                <HStack :gap="6" h-align="end" vAlign="center">
                  <Text weight="semibold">Total due</Text>
                  <VStack :width="AMOUNT_COLUMN_WIDTH">
                    <Text
                      justify="end"
                      display="block"
                      weight="semibold"
                      :has-tabular-numbers="true">
                      {{ formatCents(totalCents) }}
                    </Text>
                  </VStack>
                </HStack>
                <Divider />
              </VStack>
            </VStack>

            <!-- Mounted on a filter change rather than at first paint, so the
                 warning role actually announces. -->
            <Banner
              v-if="visible.length > 0 && activeFilterCount > 0"
              status="warning"
              title="Filtered view — these totals are partial"
              :description="`Showing ${visible.length} of ${ROWS.length} lines. The subtotal, tax, and total due above cover only the lines currently visible.`">
              <template #end-content>
                <Button
                  label="Clear all filters"
                  variant="secondary"
                  @click="clearEverything" />
              </template>
            </Banner>
          </VStack>
        </VStack>
      </LayoutContent>
    </template>
  </Layout>
</template>
