<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Badge, HStack, Text, VStack} from '@syntrofic/core';

export default defineComponent({
  name: "HStackShowcase",
  setup() {
    return () => (h(VStack, { gap: 6, width: "100%", style: { maxWidth: "400px" } }, { default: () => [
            h(VStack, { gap: 2 }, { default: () => [
                    h(Text, { type: "supporting", color: "secondary" }, { default: () => ["HAlign: start"] }),
                    h(HStack, { gap: 2 }, { default: () => [
                            h(Badge, { label: "React" }),
                            h(Badge, { label: "TypeScript" }),
                            h(Badge, { label: "Node.js" })
                        ] })
                ] }),
            h(VStack, { gap: 2 }, { default: () => [
                    h(Text, { type: "supporting", color: "secondary" }, { default: () => ["HAlign: center"] }),
                    h(HStack, { gap: 4, hAlign: "center" }, { default: () => [
                            h(Badge, { label: "Design" }),
                            h(Badge, { label: "Engineering" }),
                            h(Badge, { label: "Product" })
                        ] })
                ] }),
            h(VStack, { gap: 2 }, { default: () => [
                    h(Text, { type: "supporting", color: "secondary" }, { default: () => ["HAlign: between"] }),
                    h(HStack, { gap: 2, hAlign: "between" }, { default: () => [
                            h(Badge, { label: "Start" }),
                            h(Badge, { label: "Middle" }),
                            h(Badge, { label: "End" })
                        ] })
                ] })
        ] }));
  },
});
</script>
