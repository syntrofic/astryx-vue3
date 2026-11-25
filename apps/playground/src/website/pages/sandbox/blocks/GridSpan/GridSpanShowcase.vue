<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Card, Grid, GridSpan, Text} from '@syntrofic/core';

export default defineComponent({
  name: "GridSpanShowcase",
  setup() {
    return () => (h(Grid, {
        columns: 4,
        gap: 3,
        width: 400,
        maxWidth: "100%"
    }, { default: () => [
            h(GridSpan, { columns: 3 }, { default: () => [h(Card, { height: 80 }, { default: () => [h(Text, { type: "body", color: "secondary" }, { default: () => ["Spans 3 columns"] })] })] }),
            h(Card, { height: 80 }, { default: () => [h(Text, { type: "body", color: "secondary" }, { default: () => ["1 col"] })] }),
            h(GridSpan, { rows: 2 }, { default: () => [h(Card, null, { default: () => [h(Text, { type: "body", color: "secondary" }, { default: () => ["1 col"] })] })] }),
            h(GridSpan, { columns: 3 }, { default: () => [h(Card, { height: 80 }, { default: () => [h(Text, { type: "body", color: "secondary" }, { default: () => ["Full-width row"] })] })] }),
            h(Card, { height: 80 }, { default: () => [h(Text, { type: "body", color: "secondary" }, { default: () => ["1 col"] })] }),
            h(GridSpan, { columns: 2 }, { default: () => [h(Card, { height: 80 }, { default: () => [h(Text, { type: "body", color: "secondary" }, { default: () => ["Spans 2 columns"] })] })] })
        ] }));
  },
});
</script>
