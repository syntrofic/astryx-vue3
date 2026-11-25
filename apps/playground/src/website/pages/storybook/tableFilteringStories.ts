// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, h} from 'vue';
import {EmptyState} from '@syntrofic/core/EmptyState';
import {usePowerSearchConfig, type PowerSearchFilter} from '@syntrofic/core/PowerSearch';
import {toSearchFilters, useTableFiltering, useTableFilterState, type TableColumn, type TablePlugin} from '@syntrofic/core/Table';
import type {Fixture} from './storyCatalog';
import {frame, note, resize, select, sort, story, table} from './tableSatelliteStoryHelpers';

const employees = [
  {name: 'Alice', email: 'alice@example.com', role: 'Engineer', department: ['Platform'], level: 5},
  {name: 'Bob', email: 'bob@example.com', role: 'Designer', department: ['Product'], level: 4},
  {name: 'Charlie', email: 'charlie@example.com', role: 'Manager', department: ['Platform'], level: 6},
  {name: 'Diana', email: 'diana@example.com', role: 'Engineer', department: ['Infrastructure'], level: 5},
  {name: 'Eve', email: 'eve@example.com', role: 'Admin', department: ['Operations'], level: 3},
];
type Employee = typeof employees[number];
type Key = keyof Employee & string;

const enums = (labels: string[]) => labels.map(label => ({value: label, label}));
const fields = [
  {key: 'name', type: 'string', label: 'Name'},
  {key: 'email', type: 'string', label: 'Email'},
  {key: 'role', type: 'enum', label: 'Role', enumValues: enums(['Engineer', 'Designer', 'Manager', 'Admin'])},
  {key: 'department', type: 'enum_list', label: 'Department', enumValues: enums(['Platform', 'Product', 'Infrastructure', 'Operations'])},
  {key: 'level', type: 'number', label: 'Level'},
] as const;
const names: Key[] = ['name', 'role', 'level', 'department'];
const departmentFirst: Key[] = ['name', 'role', 'department', 'level'];

interface Example {
  prefix?: string;
  order?: Key[];
  filterKeys: readonly Key[];
  variant?: 'inline';
  sorting?: boolean;
  resize?: boolean;
  selection?: boolean;
  empty?: boolean;
}

function example(name: string, options: Example) {
  return story(name, () => {
    const search = usePowerSearchConfig(fields);
    const filters = useTableFilterState();
    const columns: TableColumn<Employee>[] = (options.order ?? names).map(key => ({
      key, header: fields.find(field => field.key === key)!.label,
      filter: options.filterKeys.includes(key) ? key : undefined,
      sortable: options.sorting === true && (key !== 'department' || options.selection === true),
    }));
    const filter = useTableFiltering<Employee>({
      get filters() { return filters.filters; },
      onFilterChange: filters.onFilterChange,
      get searchConfig() { return search.value.config; },
      variant: options.variant,
    });
    const filtered = computed(() => search.value.applyFilters(
      toSearchFilters(filters.filters, columns, search.value.config) as PowerSearchFilter[],
      employees,
    ));
    const sorting = options.sorting ? sort(() => filtered.value) : undefined;
    const data = computed(() => sorting?.state.sortedData ?? filtered.value);
    const selection = options.selection ? select(() => data.value, 'name') : undefined;
    const plugins: Record<string, TablePlugin<Employee>> = {filter};
    if (selection) plugins.selection = selection.plugin;
    if (sorting) plugins.sort = sorting.plugin;
    if (options.resize) plugins.resize = resize(columns).plugin;
    return () => frame([
      note(options.empty ? 'Try filtering to get zero results; empty state appears.'
        : (options.prefix ? options.prefix + ' ' : '') +
          (selection ? 'Selected: ' + selection.selected.value.size + ' | ' : '') +
          'Showing ' + data.value.length + '/' + employees.length + ' rows.'),
      table(data.value, columns, plugins, {
        idKey: 'name',
        emptyState: options.empty ? h(EmptyState, {
          title: 'No results', description: "Try adjusting your filters to find what you're looking for.", isCompact: true,
        }) : undefined,
      }),
    ], name === 'WithAllPlugins' ? 900 : 800);
  });
}

const inline = {variant: 'inline', filterKeys: ['name', 'role', 'level']} as const;
const fixtures: readonly Fixture[] = [
  example('TextFilter', {order: ['name', 'email', 'role', 'department'], filterKeys: ['name', 'email']}),
  example('SelectorFilter', {order: departmentFirst, filterKeys: ['role'], prefix: 'Enum → selector.'}),
  example('MultiSelectorFilter', {order: departmentFirst, filterKeys: ['department'], prefix: 'Enum list → multi-selector.'}),
  example('NumberFilter', {filterKeys: ['level'], prefix: 'Number field → numeric input.'}),
  example('InlineVariant', {...inline, prefix: 'Inline variant.'}),
  example('WithSelection', {order: departmentFirst, filterKeys: ['name', 'role', 'department'], selection: true, prefix: 'Filtering + Selection.'}),
  example('WithSorting', {filterKeys: ['name', 'role', 'level'], sorting: true, prefix: 'Filtering + Sorting.'}),
  example('WithResize', {...inline, resize: true, prefix: 'Inline filtering + Resize.'}),
  example('WithAllPlugins', {filterKeys: ['name', 'role', 'level'], sorting: true, selection: true, resize: true, prefix: 'All plugins.'}),
  example('InlineWithClear', {...inline, prefix: 'Inline variant with clear buttons. Type to filter, then click ✕ to clear.'}),
  example('EmptyState', {...inline, empty: true}),
];

export default fixtures;
