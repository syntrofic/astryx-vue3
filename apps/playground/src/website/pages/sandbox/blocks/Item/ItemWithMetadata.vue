<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Badge, Icon, Item, Stack, Text} from '@syntrofic/core';

export default defineComponent({
  name: "ItemWithMetadata",
  setup() {
    return () => (h(Stack, { gap: 0 }, { default: () => [
            h(Item, {
                startContent: h(Icon, { icon: "check", size: "sm", color: "success" }),
                label: "Build passed",
                description: "Production deploy completed",
                endContent: h(Text, { color: "secondary" }, { default: () => ["2m ago"] })
            }),
            h(Item, {
                startContent: h(Icon, { icon: "warning", size: "sm", color: "warning" }),
                label: "High memory usage",
                description: "Worker pool is above the warning threshold",
                endContent: h(Badge, { label: "Warning", variant: "warning" }),
                isHighlighted: true
            }),
            h(Item, {
                startContent: h(Icon, { icon: "error", size: "sm", color: "error" }),
                label: "Sync failed",
                description: "Retry after checking service credentials",
                endContent: h(Badge, { label: "Action", variant: "error" }),
                isSelected: true
            })
        ] }));
  },
});
</script>
