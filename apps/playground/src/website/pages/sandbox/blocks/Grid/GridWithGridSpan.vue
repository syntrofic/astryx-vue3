<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Card, Grid, GridSpan, Text, VStack} from '@syntrofic/core';

export default defineComponent({
  name: "GridWithGridSpan",
  setup() {
    return () => (h(Grid, {
        columns: 3,
        gap: 4,
        width: "100%",
        style: { maxWidth: "500px" }
    }, { default: () => [
            h(GridSpan, { rows: 2 }, { default: () => [h(Card, { variant: "cyan" }, { default: () => [h(VStack, { gap: 1 }, { default: () => [
                                    h(Text, { type: "label", display: "block" }, { default: () => ["Featured Release"] }),
                                    h(Text, { type: "supporting", display: "block" }, { default: () => ["Astryx 4.0 is now available with new layout primitives, refreshed tokens, and improved theming support across the system."] })
                                ] })] })] }),
            h(Card, null, { default: () => [
                    h(Text, { type: "label", display: "block" }, { default: () => ["Components"] }),
                    h(Text, { type: "supporting", display: "block" }, { default: () => ["54 available"] })
                ] }),
            h(Card, null, { default: () => [
                    h(Text, { type: "label", display: "block" }, { default: () => ["Templates"] }),
                    h(Text, { type: "supporting", display: "block" }, { default: () => ["28 available"] })
                ] }),
            h(Card, null, { default: () => [
                    h(Text, { type: "label", display: "block" }, { default: () => ["Tokens"] }),
                    h(Text, { type: "supporting", display: "block" }, { default: () => ["120 defined"] })
                ] }),
            h(Card, null, { default: () => [
                    h(Text, { type: "label", display: "block" }, { default: () => ["Themes"] }),
                    h(Text, { type: "supporting", display: "block" }, { default: () => ["6 published"] })
                ] }),
            h(Card, null, { default: () => [
                    h(Text, { type: "label", display: "block" }, { default: () => ["Icons"] }),
                    h(Text, { type: "supporting", display: "block" }, { default: () => ["312 available"] })
                ] }),
            h(Card, null, { default: () => [
                    h(Text, { type: "label", display: "block" }, { default: () => ["Patterns"] }),
                    h(Text, { type: "supporting", display: "block" }, { default: () => ["18 documented"] })
                ] }),
            h(Card, null, { default: () => [
                    h(Text, { type: "label", display: "block" }, { default: () => ["Contributors"] }),
                    h(Text, { type: "supporting", display: "block" }, { default: () => ["42 active"] })
                ] }),
            h(GridSpan, { columns: "full" }, { default: () => [h(Card, { variant: "cyan" }, { default: () => [h(VStack, { gap: 1 }, { default: () => [
                                    h(Text, { type: "label", display: "block" }, { default: () => ["Community Showcase"] }),
                                    h(Text, { type: "supporting", display: "block" }, { default: () => ["See how teams are building with Astryx across the organization"] })
                                ] })] })] })
        ] }));
  },
});
</script>
