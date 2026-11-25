<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Table, useTableInfiniteScroll} from '@syntrofic/core';

const products = Array.from({ length: 20 }, (_, index) => ({
    id: `product-${index}`,
    name: `Product ${index + 1}`,
}));
const columns = [{ key: 'name', header: 'Product' }];
export default defineComponent({
  name: "InfiniteScrollHookUsage",
  setup() {
    const data = ref(products.slice(0, 4));
    const isLoading = ref(false);
    const loading = useTableInfiniteScroll({
        get hasMore() { return data.value.length < products.length; },
        get isLoading() { return isLoading.value; },
        onLoadMore: async () => {
            isLoading.value = true;
            try {
                const nextBatch = await Promise.resolve(products.slice(data.value.length, data.value.length + 4));
                data.value = [...data.value, ...nextBatch];
            }
            finally {
                isLoading.value = false;
            }
        },
    });
    return () => h(Table, {
        data: data.value,
        columns: columns,
        idKey: "id",
        plugins: { loading }
    });
  },
});
</script>
