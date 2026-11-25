<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Table, VStack, useTableRowsVirtualization, type TableColumn} from '@syntrofic/core';

interface Product extends Record<string, unknown> {
    id: string;
    name: string;
}
const products: Product[] = Array.from({ length: 1000 }, (_, index) => ({
    id: `product-${index}`,
    name: `Product ${index + 1}`,
}));
const columns: TableColumn<Product>[] = [{ key: 'name', header: 'Product' }];
export default defineComponent({
  name: "RowsVirtualizationHookUsage",
  setup() {
    const virtualization = useTableRowsVirtualization({
        rowHeight: 56,
        initialViewportHeight: 320,
    });
    // Give the Table's parent a height, fixed or relative, or a flex child, so
    // windowing can bound the rows; with no height every row renders.
    // initialViewportHeight only sizes the first window.
    return () => (h(VStack, { height: 320 }, { default: () => [h(Table, {
                data: products,
                columns: columns,
                idKey: "id",
                virtualization: virtualization
            })] }));
  },
});
</script>
