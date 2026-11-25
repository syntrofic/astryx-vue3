<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {CommandPalette, createStaticSource} from '@syntrofic/core';

// Remove isInline for production — command palettes should be modal.
export default defineComponent({
  name: "CommandPaletteShowcase",
  setup() {
    const source = (createStaticSource([
        { id: 'home', label: 'Home' },
        { id: 'settings', label: 'Settings' },
        { id: 'profile', label: 'Profile' },
        { id: 'dashboard', label: 'Dashboard' },
        { id: 'help', label: 'Help' },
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
