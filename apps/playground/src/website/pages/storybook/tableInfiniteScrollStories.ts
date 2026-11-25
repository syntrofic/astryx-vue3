// Copyright (c) Meta Platforms, Inc. and affiliates.
import {onBeforeUnmount, ref} from 'vue';
import {useTableInfiniteScroll} from '@syntrofic/core/Table';
import type {Fixture} from './storyCatalog';
import {story, table} from './tableSatelliteStoryHelpers';

const rows = Array.from({length: 20}, (_, index) => ({id: String(index), name: 'Product ' + (index + 1)}));
type Row = typeof rows[number];

const fixtures: readonly Fixture[] = [
  story('ManualAndAutomaticLoading', () => {
    const count = ref(4);
    const busy = ref(false);
    let pending: ReturnType<typeof setTimeout> | undefined;
    onBeforeUnmount(() => clearTimeout(pending));
    const loading = useTableInfiniteScroll<Row>({
      get hasMore() { return count.value < rows.length; },
      get isLoading() { return busy.value; },
      onLoadMore() {
        if (busy.value) return;
        busy.value = true;
        pending = setTimeout(() => { count.value += 4; busy.value = false; }, 400);
      },
    });
    return () => table(rows.slice(0, count.value), [{key: 'name', header: 'Product'}], {loading});
  }),
];

export default fixtures;
