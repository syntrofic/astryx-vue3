<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {List, ListItem} from '@syntrofic/core';

export default defineComponent({
  name: "ListItemBasicItem",
  setup() {
    return () => (h(List, { header: "Account settings", hasDividers: true }, { default: () => [
            h(ListItem, { label: "Profile", description: "Name, avatar, and bio" }),
            h(ListItem, { label: "Notifications", description: "Email and push alerts" }),
            h(ListItem, { label: "Security", description: "Password and two-factor auth" })
        ] }));
  },
});
</script>
