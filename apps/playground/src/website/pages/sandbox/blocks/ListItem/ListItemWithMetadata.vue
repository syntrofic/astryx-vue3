<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Badge, Icon, List, ListItem, Text} from '@syntrofic/core';

export default defineComponent({
  name: "ListItemWithMetadata",
  setup() {
    return () => (h(List, { header: "Inbox", density: "compact", hasDividers: true }, { default: () => [
            h(ListItem, {
                label: "Launch checklist",
                description: "3 tasks still need an owner",
                startContent: h(Icon, { icon: "check", size: "sm", color: "success" }),
                endContent: h(Badge, { label: "3", variant: "blue" }),
                isSelected: true,
                onClick: () => { }
            }),
            h(ListItem, {
                label: "Security review",
                description: "Waiting on approval",
                startContent: h(Icon, { icon: "warning", size: "sm", color: "warning" }),
                endContent: h(Text, { color: "secondary" }, { default: () => ["Yesterday"] }),
                onClick: () => { }
            }),
            h(ListItem, {
                label: "Old incident report",
                description: "Archived and read-only",
                startContent: h(Icon, { icon: "copy", size: "sm", color: "secondary" }),
                endContent: h(Text, { color: "secondary" }, { default: () => ["Apr 12"] }),
                isDisabled: true
            })
        ] }));
  },
});
</script>
