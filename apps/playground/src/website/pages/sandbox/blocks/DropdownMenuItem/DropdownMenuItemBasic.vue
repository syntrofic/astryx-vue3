<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {DropdownMenu, DropdownMenuItem} from '@syntrofic/core';

export default defineComponent({
  name: "DropdownMenuItemBasic",
  setup() {
    return () => (h(DropdownMenu, { button: { label: 'Actions' } }, { default: () => [
            h(DropdownMenuItem, { label: "Edit", description: "Modify this item", onClick: () => { } }),
            h(DropdownMenuItem, { label: "Duplicate", description: "Create a copy", onClick: () => { } }),
            h(DropdownMenuItem, { label: "Delete", description: "This action cannot be undone", onClick: () => { } })
        ] }));
  },
});
</script>
