<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Table, proportional, useTableColumnResize} from '@syntrofic/core';
import {pixel} from '@syntrofic/core/Table';

interface User extends Record<string, unknown> {
    id: string;
    name: string;
    email: string;
    role: string;
}
const users: User[] = [
    {
        id: '1',
        name: 'Alice Johnson',
        email: 'alice@example.com',
        role: 'Engineer',
    },
    { id: '2', name: 'Bob Smith', email: 'bob@example.com', role: 'Designer' },
    { id: '3', name: 'Charlie Brown', email: 'charlie@example.com', role: 'PM' },
    { id: '4', name: 'Diana Prince', email: 'diana@example.com', role: 'Engineer' },
    { id: '5', name: 'Eve Davis', email: 'eve@example.com', role: 'Analyst' },
];
const columns = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email', width: proportional(2) },
    { key: 'role', header: 'Role', width: pixel(120) },
];
export default defineComponent({
  name: "TableResizableTable",
  setup() {
    const columnWidths = ref<Record<string, number>>({});
    const resizePlugin = useTableColumnResize({
        get columnWidths() { return columnWidths.value; },
        columns,
        onColumnResizeEnd: updates => {
            columnWidths.value = { ...columnWidths.value, ...updates };
        },
    });
    return () => (h(Table, {
        data: users,
        columns: columns,
        idKey: "id",
        hasHover: true,
        plugins: { columnResize: resizePlugin }
    }));
  },
});
</script>
