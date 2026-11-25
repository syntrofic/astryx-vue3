<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Badge, HStack, Heading, Table, Text, VStack, proportional, useTableRowExpansion} from '@syntrofic/core';
import {pixel} from '@syntrofic/core/Table';

interface Order extends Record<string, unknown> {
    id: string;
    customer: string;
    status: string;
    total: string;
    items: {
        name: string;
        qty: number;
        price: string;
    }[];
}
const orders: Order[] = [
    {
        id: 'ord-1001',
        customer: 'Ada Lovelace',
        status: 'Shipped',
        total: '$248.00',
        items: [
            { name: 'Mechanical keyboard', qty: 1, price: '$180.00' },
            { name: 'Wrist rest', qty: 2, price: '$34.00' },
        ],
    },
    {
        id: 'ord-1002',
        customer: 'Alan Turing',
        status: 'Processing',
        total: '$52.00',
        items: [{ name: 'USB-C cable', qty: 4, price: '$13.00' }],
    },
    {
        id: 'ord-1003',
        customer: 'Grace Hopper',
        status: 'Delivered',
        total: '$1,200.00',
        items: [{ name: 'Standing desk', qty: 1, price: '$1,200.00' }],
    },
];
const columns = [
    { key: 'customer', header: 'Customer', width: proportional(2) },
    { key: 'status', header: 'Status', width: pixel(130) },
    { key: 'total', header: 'Total', width: pixel(110) },
];
export default defineComponent({
  name: "TableRowExpansionTable",
  setup() {
    const expandedKeys = ref(new Set(['ord-1001']));
    const expansion = useTableRowExpansion<Order>({
        get expandedKeys() { return expandedKeys.value; },
        onToggle(key) {
            const next = new Set(expandedKeys.value);
            if (next.has(key))
                next.delete(key);
            else
                next.add(key);
            expandedKeys.value = next;
        },
        getRowKey: item => item.id,
        // The detail panel renders arbitrary content below the row: here, the
        // order's line items. Any component composes here (charts, forms, tables).
        renderExpanded: item => (h(VStack, { gap: 2 }, { default: () => [
                h(Heading, { level: 4 }, { default: () => ["Line items"] }),
                item.items.map(line => (h(HStack, { key: line.name, gap: 3 }, { default: () => [
                        h(Badge, { label: `x${line.qty}`, variant: "info" }),
                        h(Text, { type: "body" }, { default: () => [line.name] }),
                        h(Text, { type: "body", color: "secondary" }, { default: () => [line.price] })
                    ] })))
            ] })),
    });
    return () => (h(Table, {
        data: orders,
        columns: columns,
        idKey: "id",
        hasHover: true,
        plugins: { expansion }
    }));
  },
});
</script>
