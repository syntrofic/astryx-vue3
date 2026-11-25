// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed, h, ref, shallowRef, type ComputedRef} from 'vue';
import {
  paginateData, useTableColumnResize, useTableGroupedRows, useTablePagination,
  useTableRowExpansion, useTableRowIndex, useTableRowStatus, useTableSelection,
  useTableSelectionState, useTableSortable, useTableSortableState, useTableStickyColumns,
  type TablePlugin, type TableSortState,
} from '@syntrofic/core/Table';
import {Text} from '@syntrofic/core/Text';
import type {LabRow} from './tableLabData';

export const pluginRegistry = [
  {id: 'selection', label: 'Selection', description: 'Row checkboxes + select-all'},
  {id: 'sortable', label: 'Sortable', description: 'Click headers to sort'},
  {id: 'pagination', label: 'Pagination', description: 'Paginate rows (page size 25)'},
  {id: 'columnResize', label: 'Column Resize', description: 'Drag column edges to resize'},
  {id: 'stickyColumns', label: 'Sticky Columns', description: 'Pin Name (start) + Joined (end)'},
  {id: 'rowExpansion', label: 'Row Expansion', description: 'Expand a detail panel below a row'},
  {id: 'groupedRows', label: 'Grouped Rows', description: 'Collapsible sections grouped by team'},
  {id: 'rowIndex', label: 'Row Index', description: 'Prepend a monospaced row-number column'},
  {id: 'rowStatus', label: 'Row Status', description: 'Status dot / icon (by member status)'},
] as const;

export type PluginId = typeof pluginRegistry[number]['id'];
export type EnabledPlugins = Record<PluginId, boolean>;
const rowKey = (row: LabRow) => row.id;
const isMember = (row: LabRow) => row.id.startsWith('row-');
const PAGE_SIZE = 25;

function toggleKey(keys: Set<string>, next: string): void {
  if (keys.has(next)) keys.delete(next);
  else keys.add(next);
}

export function useLabPlugins(enabled: EnabledPlugins, base: ComputedRef<LabRow[]>) {
  const selected = shallowRef<ReadonlySet<string>>(new Set());
  const selectionState = useTableSelectionState<LabRow>({
    get data() { return base.value; },
    idKey: 'id',
    get selectedKeys() { return selected.value; },
    setSelectedKeys: value => { selected.value = typeof value === 'function' ? value(selected.value) : value; },
    getIsItemSelectable: isMember,
  });
  const selection = useTableSelection(selectionState.selectionConfig);
  const sort = ref<TableSortState>([]);
  const sortableState = useTableSortableState({
    get data() { return base.value; },
    get sort() { return sort.value; },
    onSortChange: value => { sort.value = value; },
  });
  const sortable = useTableSortable<LabRow>({
    get sort() { return sortableState.sort; },
    onSortChange: value => { sort.value = value; },
  });
  const sorted = computed(() => enabled.sortable ? sortableState.sortedData : base.value);
  const page = ref(1);
  const pageCount = computed(() => Math.max(1, Math.ceil(sorted.value.length / PAGE_SIZE)));
  const activePage = computed(() => Math.min(page.value, pageCount.value));
  const pagination = useTablePagination<LabRow>({
    get page() { return activePage.value; },
    get totalItems() { return sorted.value.length; },
    onPageChange: value => { page.value = value; },
    pageSize: PAGE_SIZE,
  });
  const visible = computed(() => enabled.pagination ? paginateData(sorted.value, activePage.value, PAGE_SIZE) : sorted.value);
  const columnResize = useTableColumnResize<LabRow>({});
  const sticky = useTableStickyColumns<LabRow>({startKeys: ['name'], endKeys: ['joined']});
  const expanded = ref(new Set<string>());
  const expansion = useTableRowExpansion<LabRow>({
    get expandedKeys() { return expanded.value; },
    onToggle: key => toggleKey(expanded.value, key),
    getRowKey: rowKey,
    getIsItemExpandable: isMember,
    renderExpanded: row => h(Text, {type: 'body', color: 'secondary'}, {default: () => `Details for ${row.name}`}),
  });
  const collapsed = ref(new Set<string>());
  const grouped = useTableGroupedRows<LabRow>({
    get data() { return visible.value; },
    groupBy: row => row.team,
    get collapsedGroups() { return collapsed.value; },
    onToggleGroup: key => toggleKey(collapsed.value, key),
    getRowKey: rowKey,
  });
  const index = computed(() => useTableRowIndex<LabRow>({data: visible.value, getRowKey: rowKey}));
  const rowStatus = useTableRowStatus<LabRow>({getStatus: row => {
    if (row.status === 'Active') return {color: 'success', icon: 'success', label: 'Active'};
    if (row.status === 'Away') return {color: 'warning', icon: 'warning', label: 'Away'};
    return null;
  }});

  const data = computed(() => enabled.groupedRows ? grouped.data : visible.value);
  const idKey = computed(() => enabled.groupedRows ? grouped.idKey : 'id');
  const plugins = computed<Record<string, TablePlugin<LabRow>>>(() => {
    const result: Record<string, TablePlugin<LabRow>> = {};
    if (enabled.groupedRows) result.grouped = grouped.plugin;
    if (enabled.rowIndex) result.rowIndex = index.value;
    if (enabled.rowStatus) result.rowStatus = rowStatus;
    if (enabled.sortable) result.sort = sortable;
    if (enabled.selection) result.selection = selection;
    if (enabled.rowExpansion) result.expansion = expansion;
    if (enabled.stickyColumns) result.sticky = sticky;
    if (enabled.columnResize) result.resize = columnResize;
    if (enabled.pagination) result.pagination = pagination;
    return result;
  });
  const summary = computed(() => {
    const labels: string[] = [];
    const currentSort = sort.value[0];
    if (enabled.selection) labels.push(`${selectionState.selectionState.selectedCount} selected`);
    if (enabled.sortable && currentSort) labels.push(`sorted by ${currentSort.sortKey} ${currentSort.direction === 'ascending' ? '↑' : '↓'}`);
    if (enabled.pagination) labels.push(`page ${activePage.value}/${pageCount.value}`);
    if (enabled.rowExpansion) labels.push(`${expanded.value.size} expanded`);
    if (enabled.groupedRows) labels.push(`${collapsed.value.size} groups collapsed`);
    return labels;
  });
  return {data, idKey, plugins, summary};
}
