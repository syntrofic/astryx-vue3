<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Card, Grid} from '@syntrofic/core';

export default defineComponent({
  name: "GridShowcase",
  setup() {
    return () => (h(Grid, {
        columns: 3,
        gap: 2,
        width: 400,
        maxWidth: "100%"
    }, { default: () => [Array.from({ length: 12 }, (_, i) => (h(Card, { key: i }, { default: () => [
                    "Item ",
                    i + 1
                ] })))] }));
  },
});
</script>
