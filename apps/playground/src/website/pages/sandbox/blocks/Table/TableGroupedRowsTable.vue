<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Table, proportional, useTableGroupedRows, type TableColumn} from '@syntrofic/core';
import {pixel} from '@syntrofic/core/Table';

interface Person extends Record<string, unknown> {
    id: string;
    name: string;
    team: string;
    role: string;
}
const people: Person[] = [
    { id: '1', name: 'Ava Chen', team: 'Design Systems', role: 'Staff Eng' },
    { id: '2', name: 'Liam Park', team: 'Design Systems', role: 'Engineer' },
    { id: '3', name: 'Zoe Vega', team: 'Design Systems', role: 'Manager' },
    { id: '4', name: 'Max Ross', team: 'Infra', role: 'Senior Eng' },
    { id: '5', name: 'Mia Cole', team: 'Infra', role: 'Engineer' },
    { id: '6', name: 'Leo Nash', team: 'Growth', role: 'PM' },
];
const columns: TableColumn<Person>[] = [
    { key: 'name', header: 'Name', width: proportional(2) },
    { key: 'role', header: 'Role', width: pixel(140) },
];
export default defineComponent({
  name: "TableGroupedRowsTable",
  setup() {
    const collapsedGroups = ref(new Set<string>());
    function onToggleGroup(key: string) {
        const next = new Set(collapsedGroups.value);
        if (next.has(key))
            next.delete(key);
        else
            next.add(key);
        collapsedGroups.value = next;
    }
    const grouped = useTableGroupedRows<Person>({
        data: people,
        groupBy: p => p.team,
        get collapsedGroups() { return collapsedGroups.value; },
        onToggleGroup,
        getRowKey: p => p.id,
    });
    return () => (h(Table, {
        data: grouped.data,
        columns: columns,
        idKey: grouped.idKey,
        hasHover: true,
        plugins: { grouped: grouped.plugin }
    }));
  },
});
</script>
