<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {CommandPalette, createStaticSource} from '@syntrofic/core';

export default defineComponent({
  name: "CommandPaletteGroupShowcase",
  setup() {
    const source = createStaticSource([
        {
            id: 'index',
            label: 'index.tsx',
            auxiliaryData: { group: 'Recent Files' },
        },
        { id: 'app', label: 'App.tsx', auxiliaryData: { group: 'Recent Files' } },
        {
            id: 'settings',
            label: 'Open Settings',
            auxiliaryData: { group: 'Commands' },
        },
        {
            id: 'terminal',
            label: 'Toggle Terminal',
            auxiliaryData: { group: 'Commands' },
        },
        {
            id: 'theme',
            label: 'Color Theme',
            auxiliaryData: { group: 'Preferences' },
        },
        { id: 'font', label: 'Font Size', auxiliaryData: { group: 'Preferences' } },
    ]);
    return () => (h(CommandPalette, {
        isOpen: true,
        isInline: true,
        onOpenChange: () => { },
        searchSource: source
    }));
  },
});
</script>
