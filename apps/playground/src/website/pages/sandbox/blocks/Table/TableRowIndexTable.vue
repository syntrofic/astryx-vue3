<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Table, proportional, useTableRowIndex, type TableColumn} from '@syntrofic/core';
import {pixel} from '@syntrofic/core/Table';

interface Track extends Record<string, unknown> {
    id: string;
    title: string;
    artist: string;
    plays: number;
}
const tracks: Track[] = [
    { id: 't1', title: 'Nightfall', artist: 'Ava Chen', plays: 1820 },
    { id: 't2', title: 'Ember', artist: 'Liam Park', plays: 942 },
    { id: 't3', title: 'Tidal', artist: 'Zoe Vega', plays: 3310 },
    { id: 't4', title: 'Cinder', artist: 'Max Ross', plays: 604 },
    { id: 't5', title: 'Halcyon', artist: 'Mia Cole', plays: 2075 },
];
const columns: TableColumn<Track>[] = [
    { key: 'title', header: 'Title', width: proportional(2) },
    { key: 'artist', header: 'Artist', width: proportional(2) },
    { key: 'plays', header: 'Plays', width: pixel(90), align: 'end' },
];
export default defineComponent({
  name: "TableRowIndexTable",
  setup() {
    // Table gives each row its position, so numbering follows the rendered rows.
    const rowIndex = useTableRowIndex<Track>();
    return () => (h(Table, {
        data: tracks,
        columns: columns,
        idKey: "id",
        hasHover: true,
        plugins: { rowIndex }
    }));
  },
});
</script>
