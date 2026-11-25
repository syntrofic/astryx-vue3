<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Badge, Icon, List, ListItem} from '@syntrofic/core';

export default defineComponent({
  name: "ListItemShowcase",
  setup() {
    return () => (h(List, { header: "Settings", hasDividers: true }, { default: () => [
            h(ListItem, {
                label: "Notifications",
                description: "Push, email, and SMS alerts",
                startContent: h(Icon, { icon: "info" }),
                endContent: h(Badge, { label: "3 new", variant: "blue" }),
                onClick: () => { }
            }),
            h(ListItem, {
                label: "Privacy",
                description: "Manage data sharing preferences",
                startContent: h(Icon, { icon: "eyeSlash" }),
                onClick: () => { }
            }),
            h(ListItem, {
                label: "Appearance",
                description: "Theme, font size, and display",
                startContent: h(Icon, { icon: "wrench" }),
                onClick: () => { }
            }),
            h(ListItem, {
                label: "Billing",
                description: "Plans and payment methods",
                startContent: h(Icon, { icon: "copy" }),
                endContent: h(Badge, { label: "Pro", variant: "purple" }),
                onClick: () => { }
            })
        ] }));
  },
});
</script>
