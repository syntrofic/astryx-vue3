<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Table, TableCell, Text, type TableColumn, type TablePlugin} from '@syntrofic/core';

interface Order extends Record<string, unknown> {
    id: string;
    customer: string;
    status: 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled';
    total: number;
    cancelledOn?: string;
}

const orders: Order[] = [
    {id: '1042', customer: 'Ana Costa', status: 'Shipped', total: 120},
    {
        id: '1043',
        customer: 'Bruno Silva',
        status: 'Cancelled',
        total: 64.5,
        cancelledOn: '12 March',
    },
    {id: '1044', customer: 'Chen Wei', status: 'Processing', total: 310.25},
    {id: '1045', customer: 'Dana Levi', status: 'Delivered', total: 42},
    {id: '1046', customer: 'Emeka Obi', status: 'Shipped', total: 89.99},
];

const price = new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
});

const columns: TableColumn<Order>[] = [
    {key: 'id', header: 'Order', renderCell: order => `#${order.id}`},
    {key: 'customer', header: 'Customer'},
    {key: 'status', header: 'Status'},
    {
        key: 'total',
        header: 'Total',
        align: 'end',
        renderCell: order => price.format(order.total),
    },
];

/**
 * Renders a cancelled order as one full-width row. The row transform replaces
 * the row's cells before they mount, so the column renderers do not run for
 * that row. Every other row passes through unchanged. `columnCount` is the
 * number of columns the table renders: count the columns other plugins add,
 * such as a selection or row index column.
 */
function cancelledOrderRows(columnCount: number): TablePlugin<Order> {
    return {
        rowModel: 'flat',
        transformBodyRow: (props, order) => {
            if (order.status !== 'Cancelled') {
                return props;
            }
            return {
                ...props,
                children: h(TableCell, {colSpan: columnCount}, {
                    default: () => h(Text, {type: 'supporting', color: 'secondary'}, {
                        default: () => `Order #${order.id} was cancelled on ${order.cancelledOn}. Refund sent to ${order.customer}.`,
                    }),
                }),
            };
        },
    };
}

export default defineComponent({
  name: "TableCustomRowTable",
  setup() {
    const plugin = cancelledOrderRows(columns.length);
    return () => h(Table, {
        data: orders,
        columns,
        idKey: "id",
        plugins: {cancelledOrderRows: plugin},
    });
  },
});
</script>
