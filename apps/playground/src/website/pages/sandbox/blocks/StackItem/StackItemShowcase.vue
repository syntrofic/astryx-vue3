<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Card, HStack, StackItem, Text} from '@syntrofic/core';

export default defineComponent({
  name: "StackItemShowcase",
  setup() {
    return () => (h(HStack, {
        gap: 3,
        vAlign: "center",
        width: "100%",
        style: { maxWidth: "500px" }
    }, { default: () => [
            h(StackItem, { size: "static" }, { default: () => [h(Card, { padding: 3 }, { default: () => [h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Static Width"] })] })] }),
            h(StackItem, { size: "fill" }, { default: () => [h(Card, { padding: 3 }, { default: () => [h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Fills remaining space"] })] })] }),
            h(StackItem, { size: "static" }, { default: () => [h(Card, { padding: 3 }, { default: () => [h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Static Width"] })] })] })
        ] }));
  },
});
</script>
