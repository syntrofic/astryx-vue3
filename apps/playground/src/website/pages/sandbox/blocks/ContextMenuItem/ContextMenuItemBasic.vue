<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, defineComponent, h} from 'vue';
import {ContextMenu, ContextMenuItem} from '@syntrofic/core';

export default defineComponent({
  name: "ContextMenuItemBasic",
  setup() {
    return () => (h(ContextMenu, { menuContent: h(Fragment, null, [
            h(ContextMenuItem, { label: "Edit", description: "Modify this item", onClick: () => { } }),
            h(ContextMenuItem, { label: "Duplicate", description: "Create a copy", onClick: () => { } }),
            h(ContextMenuItem, { label: "Delete", description: "This action cannot be undone", onClick: () => { } })
        ]) }, { default: () => [h("div", { style: {
                    padding: '48px',
                    borderWidth: '2px',
                    borderStyle: 'dashed',
                    borderColor: 'var(--color-border)',
                    borderRadius: '8px',
                    textAlign: 'center',
                    color: 'var(--color-text-secondary)',
                    userSelect: 'none',
                } }, ["Right-click this area"])] }));
  },
});
</script>
