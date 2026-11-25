<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {computed, defineComponent, h} from 'vue';
import {Table, proportional, toSearchFilters, usePowerSearchConfig, useTableFilterState, useTableFiltering, type TableColumn} from '@syntrofic/core';

interface Employee extends Record<string, unknown> {
    id: string;
    name: string;
    email: string;
    role: string;
    department: string;
}
const employees: Employee[] = [
    {
        id: '1',
        name: 'Alice Johnson',
        email: 'alice@example.com',
        role: 'Engineer',
        department: 'Platform',
    },
    {
        id: '2',
        name: 'Bob Smith',
        email: 'bob@example.com',
        role: 'Designer',
        department: 'Product',
    },
    {
        id: '3',
        name: 'Charlie Brown',
        email: 'charlie@example.com',
        role: 'Manager',
        department: 'Platform',
    },
    {
        id: '4',
        name: 'Diana Prince',
        email: 'diana@example.com',
        role: 'Engineer',
        department: 'Infra',
    },
    {
        id: '5',
        name: 'Eve Davis',
        email: 'eve@example.com',
        role: 'Admin',
        department: 'Operations',
    },
];
const fieldDefs = [
    { key: 'name', type: 'string', label: 'Name' },
    { key: 'email', type: 'string', label: 'Email' },
    {
        key: 'role',
        type: 'enum',
        label: 'Role',
        enumValues: [
            { value: 'Engineer', label: 'Engineer' },
            { value: 'Designer', label: 'Designer' },
            { value: 'Manager', label: 'Manager' },
            { value: 'Admin', label: 'Admin' },
        ],
    },
] as const;
const columns: TableColumn<Employee>[] = [
    { key: 'name', header: 'Name', width: proportional(1), filter: 'name' },
    { key: 'email', header: 'Email', width: proportional(2), filter: 'email' },
    { key: 'role', header: 'Role', width: proportional(1), filter: 'role' },
    { key: 'department', header: 'Department', width: proportional(1) },
];
export default defineComponent({
  name: "TableInlineFilterTable",
  setup() {
    const search = usePowerSearchConfig(fieldDefs);
    const state = useTableFilterState();
    const filterPlugin = useTableFiltering<Employee>({
        get filters() { return state.filters; },
        onFilterChange: state.onFilterChange,
        get searchConfig() { return search.value.config; },
        variant: 'inline',
    });
    const data = computed(() => search.value.applyFilters(toSearchFilters(state.filters, columns, search.value.config), employees));
    return () => (h(Table, {
        data: data.value,
        columns: columns,
        idKey: "id",
        plugins: { filter: filterPlugin }
    }));
  },
});
</script>
