<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {List, ListItem} from '@syntrofic/core';

export default defineComponent({
  name: "ListBasicList",
  setup() {
    return () => (h(List, null, { default: () => [
            h(ListItem, { label: "Notifications", description: "Manage your alerts" }),
            h(ListItem, { label: "Privacy", description: "Control your data" }),
            h(ListItem, { label: "Security", description: "Password and 2FA" })
        ] }));
  },
});
</script>
