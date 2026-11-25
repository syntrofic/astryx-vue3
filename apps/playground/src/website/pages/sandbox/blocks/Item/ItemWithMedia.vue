<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Avatar, Badge, Icon, Item, Stack, Text} from '@syntrofic/core';

export default defineComponent({
  name: "ItemWithMedia",
  setup() {
    return () => (h(Stack, { gap: 0 }, { default: () => [
            h(Item, {
                startContent: h(Avatar, { name: "Ada Lovelace", size: "sm" }),
                label: "Ada Lovelace",
                description: "Design systems engineer",
                endContent: h(Badge, { label: "Owner", variant: "purple" }),
                onClick: () => { }
            }),
            h(Item, {
                startContent: h(Avatar, { name: "Grace Hopper", size: "sm" }),
                label: "Grace Hopper",
                description: "Compiler platform",
                endContent: h(Text, { color: "secondary" }, { default: () => ["Online"] }),
                onClick: () => { }
            }),
            h(Item, {
                startContent: h(Icon, { icon: "info", size: "sm", color: "secondary" }),
                label: "Review handoff notes",
                description: "Updated guidance is ready for the team",
                endContent: h(Badge, { label: "New", variant: "blue" }),
                onClick: () => { }
            })
        ] }));
  },
});
</script>
