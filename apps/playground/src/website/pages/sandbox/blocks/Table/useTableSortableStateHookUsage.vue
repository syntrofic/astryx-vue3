<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Table, Text, VStack, useTableSortable, useTableSortableState, type TableColumn} from '@syntrofic/core';

interface Order extends Record<string, unknown> {
    id: string;
    customer: string;
    total: number;
}
const orders: Order[] = [
    { id: '1042', customer: 'Chen', total: 85 },
    { id: '1043', customer: 'Ana', total: 120 },
    { id: '1044', customer: 'Ben', total: 40 },
    { id: '1045', customer: 'Ana', total: 35 },
    { id: '1046', customer: 'Chen', total: 15 },
    { id: '1047', customer: 'Ben', total: 210 },
    { id: '1048', customer: 'Ana', total: 60 },
];
const columns: TableColumn<Order>[] = [
    { key: 'id', header: 'Order' },
    { key: 'customer', header: 'Customer', sortable: true },
    { key: 'total', header: 'Total ($)', sortable: true, align: 'end' },
];
export default defineComponent({
  name: "useTableSortableStateHookUsage",
  setup() {
    const state = useTableSortableState<Order>({
        data: orders,
        isMultiSortEnabled: true,
    });
    const sortablePlugin = useTableSortable<Order>(state.sortConfig);
    return () => (h(VStack, { gap: 3 }, { default: () => [
            h(Text, { type: "supporting", color: "secondary" }, { default: () => [
                    "Sorted by:",
                    ' ',
                    state.sort.length === 0
                        ? 'none'
                        : state.sort
                            .map(({ sortKey, direction }) => `${sortKey} ${direction}`)
                            .join(', then ')
                ] }),
            h(Table, {
                data: state.sortedData,
                columns: columns,
                idKey: "id",
                plugins: { sortable: sortablePlugin }
            })
        ] }));
  },
});
</script>
