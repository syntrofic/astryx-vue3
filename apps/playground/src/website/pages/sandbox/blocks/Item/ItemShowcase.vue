<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Avatar, Badge, Icon, Item, Stack, Text} from '@syntrofic/core';

import { UserIcon, FileIcon, NotificationIcon, } from './blockIcons';
export default defineComponent({
  name: "ItemShowcase",
  setup() {
    return () => (h(Stack, { gap: 0 }, { default: () => [
            h(Item, {
                startContent: h(Avatar, { name: "Alice Johnson", size: 40 }),
                label: "Alice Johnson",
                description: "Engineering Lead",
                endContent: h(Badge, { label: "Admin" }),
                onClick: () => { }
            }),
            h(Item, {
                startContent: h(Icon, { icon: NotificationIcon, size: "sm" }),
                label: "Build completed successfully",
                description: "Pipeline #4521 \u2014 all 42 tests passed",
                endContent: h(Text, { color: "secondary" }, { default: () => ["5h ago"] }),
                descriptionLines: 1,
                onClick: () => { }
            }),
            h(Item, {
                startContent: h(Icon, { icon: FileIcon, size: "sm" }),
                label: "design-spec.pdf",
                description: "Modified 2 hours ago",
                endContent: h(Text, { color: "secondary" }, { default: () => ["2.4 MB"] }),
                isSelected: true,
                onClick: () => { }
            }),
            h(Item, {
                startContent: h(Icon, { icon: UserIcon, size: "sm" }),
                label: "Compact menu item",
                density: "compact",
                onClick: () => { }
            })
        ] }));
  },
});
</script>
