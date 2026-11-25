<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Avatar, Badge, Icon, List, ListItem} from '@syntrofic/core';

export default defineComponent({
  name: "ListItemWithMedia",
  setup() {
    return () => (h(List, { header: "Team", hasDividers: true }, { default: () => [
            h(ListItem, {
                label: "Ada Lovelace",
                description: "Design systems engineer",
                startContent: h(Avatar, { name: "Ada Lovelace", size: "sm" }),
                endContent: h(Badge, { label: "Owner", variant: "purple" }),
                onClick: () => { }
            }),
            h(ListItem, {
                label: "Grace Hopper",
                description: "Platform infrastructure",
                startContent: h(Avatar, { name: "Grace Hopper", size: "sm" }),
                endContent: h(Badge, { label: "On call", variant: "blue" }),
                onClick: () => { }
            }),
            h(ListItem, {
                label: "Invite teammate",
                description: "Send an invitation to collaborate",
                startContent: h(Icon, { icon: "info", size: "sm", color: "secondary" }),
                onClick: () => { }
            })
        ] }));
  },
});
</script>
