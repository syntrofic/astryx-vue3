<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Badge, HStack, Text, VStack} from '@syntrofic/core';

export default defineComponent({
  name: "VStackShowcase",
  setup() {
    return () => (h(HStack, { gap: 10, hAlign: "center" }, { default: () => [
            h(VStack, { gap: 2 }, { default: () => [
                    h(Text, { type: "supporting", color: "secondary" }, { default: () => ["gap=2"] }),
                    h(VStack, { gap: 2 }, { default: () => [
                            h(Badge, { label: "Step 1" }),
                            h(Badge, { label: "Step 2" }),
                            h(Badge, { label: "Step 3" })
                        ] })
                ] }),
            h(VStack, { gap: 2 }, { default: () => [
                    h(Text, { type: "supporting", color: "secondary" }, { default: () => ["gap=4"] }),
                    h(VStack, { gap: 4 }, { default: () => [
                            h(Badge, { label: "Step 1" }),
                            h(Badge, { label: "Step 2" }),
                            h(Badge, { label: "Step 3" })
                        ] })
                ] }),
            h(VStack, { gap: 2 }, { default: () => [
                    h(Text, { type: "supporting", color: "secondary" }, { default: () => ["gap=6"] }),
                    h(VStack, { gap: 6 }, { default: () => [
                            h(Badge, { label: "Step 1" }),
                            h(Badge, { label: "Step 2" }),
                            h(Badge, { label: "Step 3" })
                        ] })
                ] })
        ] }));
  },
});
</script>
