<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, defineComponent, h, ref} from 'vue';
import {Button, Table, TableSelectionToolbar, proportional, useTableSelection, useTableSelectionState, useToast, type TableColumn} from '@syntrofic/core';

interface User extends Record<string, unknown> {
    id: string;
    name: string;
    email: string;
    role: string;
}
const users: User[] = [
    { id: '1', name: 'Alice', email: 'alice@example.com', role: 'Engineer' },
    { id: '2', name: 'Bob', email: 'bob@example.com', role: 'Designer' },
    { id: '3', name: 'Charlie', email: 'charlie@example.com', role: 'Manager' },
    { id: '4', name: 'Diana', email: 'diana@example.com', role: 'Engineer' },
    { id: '5', name: 'Eve', email: 'eve@example.com', role: 'Admin' },
];
const columns: TableColumn<User>[] = [
    { key: 'name', header: 'Name', width: proportional(1) },
    { key: 'email', header: 'Email', width: proportional(2) },
    { key: 'role', header: 'Role', width: proportional(1) },
];
export default defineComponent({
  name: "TableBulkActionsTable",
  setup() {
    const showToast = useToast();
    const selectedKeys = ref<ReadonlySet<string>>(new Set());
    const { selectionConfig, selectionState } = useTableSelectionState<User>({
        data: users,
        idKey: 'id',
        get selectedKeys() { return selectedKeys.value; },
        setSelectedKeys(next) {
            selectedKeys.value = typeof next === 'function' ? next(selectedKeys.value) : next;
        },
    });
    const selectionPlugin = useTableSelection<User>(selectionConfig);
    return () => (h("div", null, [
        h(TableSelectionToolbar, { selection: selectionState, startContent: [
                h(Button, { label: "Export", variant: "ghost", onClick: () => showToast({
                        body: 'Demo: the selected rows would be exported here',
                    }) }),
                h(Button, { label: "Delete", variant: "ghost", onClick: selectionState.clearSelection })
            ] }),
        h(Table, {
            data: users,
            columns: columns,
            idKey: "id",
            plugins: { selection: selectionPlugin }
        })
    ]));
  },
});
</script>
