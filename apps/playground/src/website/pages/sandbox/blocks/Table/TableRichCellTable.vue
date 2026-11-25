<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Badge, Link, Table, proportional, type TableColumn} from '@syntrofic/core';
import {pixel} from '@syntrofic/core/Table';

interface User extends Record<string, unknown> {
    id: string;
    name: string;
    email: string;
    role: string;
    age: number;
}
const users: User[] = [
    {
        id: '1',
        name: 'Alice Johnson',
        email: 'alice@example.com',
        role: 'Engineer',
        age: 30,
    },
    {
        id: '2',
        name: 'Bob Smith',
        email: 'bob@example.com',
        role: 'Designer',
        age: 25,
    },
    {
        id: '3',
        name: 'Charlie Brown',
        email: 'charlie@example.com',
        role: 'PM',
        age: 35,
    },
    {
        id: '4',
        name: 'Diana Prince',
        email: 'diana@example.com',
        role: 'Engineer',
        age: 28,
    },
    {
        id: '5',
        name: 'Eve Davis',
        email: 'eve@example.com',
        role: 'Designer',
        age: 32,
    },
];
const roleVariant: Record<string, 'blue' | 'purple' | 'green'> = {
    Engineer: 'blue',
    Designer: 'purple',
    PM: 'green',
};
const columns: TableColumn<User>[] = [
    { key: 'name', header: 'Name' },
    {
        key: 'email',
        header: 'Email',
        width: proportional(2),
        renderCell: item => h(Link, { href: `mailto:${item.email}` }, { default: () => [item.email] }),
    },
    {
        key: 'role',
        header: 'Role',
        renderCell: item => (h(Badge, { label: item.role, variant: roleVariant[item.role] ?? 'blue' ?? 'neutral' })),
    },
    { key: 'age', header: 'Age', width: pixel(80) },
];
export default defineComponent({
  name: "TableRichCellTable",
  setup() {
    return () => h(Table, {
        data: users,
        columns: columns,
        idKey: "id",
        hasHover: true
    });
  },
});
</script>
