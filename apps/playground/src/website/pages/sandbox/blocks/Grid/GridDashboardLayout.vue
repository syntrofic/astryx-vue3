<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Card, Grid, GridSpan, Text} from '@syntrofic/core';

const metrics = [
    { label: 'Revenue', value: '$48,290' },
    { label: 'Active Users', value: '12,841' },
    { label: 'Conversion', value: '3.2%' },
    { label: 'Avg Response', value: '245ms' },
];
export default defineComponent({
  name: "GridDashboardLayout",
  setup() {
    return () => (h(Grid, {
        columns: 4,
        gap: 4,
        width: "100%",
        style: { maxWidth: "500px" }
    }, { default: () => [
            h(GridSpan, { columns: 2, rows: 2 }, { default: () => [h(Card, null, { default: () => [
                            h(Text, { type: "label", display: "block" }, { default: () => ["Weekly Traffic"] }),
                            h(Text, { type: "supporting", display: "block" }, { default: () => ["Page views and unique visitors over the last 7 days"] })
                        ] })] }),
            metrics.map(m => (h(Card, { key: m.label }, { default: () => [
                    h(Text, { type: "supporting", display: "block" }, { default: () => [m.label] }),
                    h(Text, { type: "label", display: "block" }, { default: () => [m.value] })
                ] }))),
            h(GridSpan, { columns: "full" }, { default: () => [h(Card, null, { default: () => [
                            h(Text, { type: "label", display: "block" }, { default: () => ["Recent Activity"] }),
                            h(Text, { type: "supporting", display: "block" }, { default: () => ["Latest events across all projects"] })
                        ] })] })
        ] }));
  },
});
</script>
