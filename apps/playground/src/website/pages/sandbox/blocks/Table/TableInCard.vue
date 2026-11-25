<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Card, Heading, Table, VStack, proportional, type TableColumn} from '@syntrofic/core';

interface User extends Record<string, unknown> {
    id: string;
    name: string;
    role: string;
    email: string;
}
const users: User[] = [
    {
        id: '1',
        name: 'Alice Johnson',
        role: 'Engineer',
        email: 'alice@example.com',
    },
    { id: '2', name: 'Bob Smith', role: 'Designer', email: 'bob@example.com' },
    { id: '3', name: 'Charlie Brown', role: 'PM', email: 'charlie@example.com' },
    { id: '4', name: 'Diana Prince', role: 'Engineer', email: 'diana@example.com' },
];
const columns: TableColumn<User>[] = [
    { key: 'name', header: 'Name', width: proportional(1) },
    { key: 'role', header: 'Role', width: proportional(1) },
    { key: 'email', header: 'Email', width: proportional(2) },
];
export default defineComponent({
  name: "TableInCard",
  setup() {
    return () => (h(Card, { width: 520, maxWidth: "100%" }, { default: () => [
            h(VStack, { paddingBlockEnd: 3 }, { default: () => [h(Heading, { level: 3 }, { default: () => ["Team Members"] })] }),
            h(Table, {
                data: users,
                columns: columns,
                idKey: "id",
                hasHover: true
            })
        ] }));
  },
});
</script>
