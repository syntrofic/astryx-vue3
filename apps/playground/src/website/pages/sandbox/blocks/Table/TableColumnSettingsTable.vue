<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {MultiSelector, Table, Text, Toolbar, VStack, proportional, useTableColumnSettings, useTableColumnSettingsState, type ColumnSettingsOption, type TableColumn} from '@syntrofic/core';

interface User extends Record<string, unknown> {
    id: string;
    name: string;
    email: string;
    role: string;
    department: string;
    status: string;
}
const users: User[] = [
    {
        id: '1',
        name: 'Alice Johnson',
        email: 'alice@example.com',
        role: 'Engineer',
        department: 'Platform',
        status: 'Active',
    },
    {
        id: '2',
        name: 'Bob Smith',
        email: 'bob@example.com',
        role: 'Designer',
        department: 'Product',
        status: 'Active',
    },
    {
        id: '3',
        name: 'Charlie Brown',
        email: 'charlie@example.com',
        role: 'Manager',
        department: 'Platform',
        status: 'Away',
    },
    {
        id: '4',
        name: 'Diana Prince',
        email: 'diana@example.com',
        role: 'Engineer',
        department: 'Infra',
        status: 'Active',
    },
    {
        id: '5',
        name: 'Eve Davis',
        email: 'eve@example.com',
        role: 'Admin',
        department: 'Operations',
        status: 'Inactive',
    },
];
const allColumns: TableColumn<User>[] = [
    { key: 'name', header: 'Name', width: proportional(1) },
    { key: 'email', header: 'Email', width: proportional(2) },
    { key: 'role', header: 'Role', width: proportional(1) },
    { key: 'department', header: 'Department', width: proportional(1) },
    { key: 'status', header: 'Status', width: proportional(1) },
];
const columnOptions: ColumnSettingsOption[] = [
    { key: 'name' as const, label: 'Name', isAlwaysVisible: true },
    { key: 'email' as const, label: 'Email' },
    { key: 'role' as const, label: 'Role' },
    { key: 'department' as const, label: 'Department' },
    { key: 'status' as const, label: 'Status' },
];
const allKeys: string[] = ['name', 'email', 'role', 'department', 'status'];
export default defineComponent({
  name: "TableColumnSettingsTable",
  setup() {
    const activeKeys = ref<readonly string[]>(allKeys);
    const state = useTableColumnSettingsState({
        columns: columnOptions,
        get activeColumnKeys() { return activeKeys.value; },
        onChangeActiveColumnKeys: keys => { activeKeys.value = keys; },
    });
    const plugin = useTableColumnSettings<User>(state.columnSettingsConfig);
    const selectorOptions = columnOptions.map(c => ({
        value: c.key,
        label: c.label,
        disabled: c.isAlwaysVisible === true,
    }));
    return () => (h(VStack, { gap: 3, width: "100%" }, { default: () => [
            h(Toolbar, { label: "Table actions", startContent: h(Text, { type: "label" }, { default: () => ["Team"] }), endContent: h(MultiSelector, {
                    label: "Columns",
                    isLabelHidden: true,
                    options: selectorOptions,
                    value: [...state.activeColumnKeys],
                    onChange: state.setActiveColumnKeys,
                }) }),
            h(Table, {
                data: users,
                columns: allColumns,
                idKey: "id",
                hasHover: true,
                plugins: { columnSettings: plugin }
            })
        ] }));
  },
});
</script>
