<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {CommandPalette, createStaticSource} from '@syntrofic/core';

export default defineComponent({
  name: "CommandPaletteAutoGrouped",
  setup() {
    const source = (createStaticSource([
        { id: 'home', label: 'Home', auxiliaryData: { group: 'Navigation' } },
        {
            id: 'settings',
            label: 'Settings',
            auxiliaryData: { group: 'Navigation' },
        },
        { id: 'new-file', label: 'New File', auxiliaryData: { group: 'Actions' } },
        { id: 'save', label: 'Save', auxiliaryData: { group: 'Actions' } },
    ]));
    return () => (h(CommandPalette, {
        isOpen: true,
        isInline: true,
        onOpenChange: () => { },
        searchSource: source
    }));
  },
});
</script>
