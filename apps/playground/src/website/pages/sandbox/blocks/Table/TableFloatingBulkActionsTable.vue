<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Button, ScrollableArea, Table, TableSelectionToolbar, proportional, useTableSelection, useTableSelectionState, type TableColumn} from '@syntrofic/core';

interface User extends Record<string, unknown> {
    id: string;
    name: string;
    email: string;
    role: string;
}
const baseUsers: Array<Pick<User, 'name' | 'email' | 'role'>> = [
    { name: 'Alice', email: 'alice@example.com', role: 'Engineer' },
    { name: 'Bob', email: 'bob@example.com', role: 'Designer' },
    { name: 'Charlie', email: 'charlie@example.com', role: 'Manager' },
    { name: 'Diana', email: 'diana@example.com', role: 'Engineer' },
    { name: 'Eve', email: 'eve@example.com', role: 'Admin' },
];
const users: User[] = Array.from({ length: 40 }, (_, index) => {
    const user = baseUsers[index % baseUsers.length]!;
    return { ...user, id: String(index + 1), name: `${user.name} ${index + 1}` };
});
const columns: TableColumn<User>[] = [
    { key: 'name', header: 'Name', width: proportional(1) },
    { key: 'email', header: 'Email', width: proportional(1) },
    { key: 'role', header: 'Role', width: proportional(1) },
];
const styles = {
    page: {
        maxBlockSize: "640px",
        isolation: 'isolate',
        scrollbarGutter: 'stable',
    },
    metrics: {
        display: 'grid',
        gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
        gap: "var(--spacing-3)",
        marginBlockEnd: "var(--spacing-6)",
    },
    metricCard: {
        padding: "var(--spacing-4)",
        borderRadius: "var(--radius-container)",
        backgroundColor: "var(--color-background-muted)",
    },
    metricLabel: {
        display: 'block',
        color: "var(--color-text-secondary)",
    },
    metricValue: {
        display: 'block',
        marginBlockStart: "var(--spacing-1)",
        color: "var(--color-text-primary)",
    },
    tableRegion: {
        '--table-bulk-actions-space': `calc(var(--size-element-sm) + var(--spacing-2) + var(--spacing-2) + var(--spacing-4))`,
        position: 'relative',
        paddingBlockStart: 'var(--table-bulk-actions-space)',
    },
    toolbar: {
        position: 'sticky',
        insetBlockStart: `calc(var(--table-bulk-actions-space) + var(--spacing-4))`,
        transform: 'translateY(calc(0px - var(--table-bulk-actions-space)))',
        marginBlockEnd: `calc(var(--spacing-4) - var(--table-bulk-actions-space))`,
        zIndex: 1,
        borderRadius: "var(--radius-element)",
        boxShadow: "var(--shadow-med)",
    },
} as const;
export default defineComponent({
  name: "TableFloatingBulkActionsTable",
  setup() {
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
    return () => (h(ScrollableArea, {
        axis: "block",
        label: "Bulk actions example",
        overscroll: "contain",
        style: styles.page
    }, { default: () => [
            h("div", { style: styles.metrics }, [[
                    ['Active users', '12,840'],
                    ['Selection rate', '18.4%'],
                    ['Pending reviews', '247'],
                ].map(([label, value]) => (h("div", { key: label, style: styles.metricCard }, [
                    h("span", { style: styles.metricLabel }, [label]),
                    h("strong", { style: styles.metricValue }, [value])
                ])))]),
            h("div", { style: styles.tableRegion }, [
                h(TableSelectionToolbar, { selection: selectionState, style: styles.toolbar, startContent: h(Button, { label: "Approve", variant: "ghost", onClick: () => { } }) }),
                h(Table, {
                    data: users,
                    columns: columns,
                    idKey: "id",
                    plugins: { selection: selectionPlugin }
                })
            ])
        ] }));
  },
});
</script>
