<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {CommandPalette, CommandPaletteInput, Kbd, createStaticSource} from '@syntrofic/core';

export default defineComponent({
  name: "CommandPaletteInputShowcase",
  setup() {
    const source = createStaticSource([
        { id: 'home', label: 'Home' },
        { id: 'settings', label: 'Settings' },
        { id: 'profile', label: 'Profile' },
        { id: 'help', label: 'Help' },
    ]);
    return () => (h(CommandPalette, {
        isOpen: true,
        isInline: true,
        onOpenChange: () => { },
        searchSource: source,
        input: h(CommandPaletteInput, { placeholder: "Search commands, files, or actions...", endContent: h(Kbd, { keys: "mod+k" }) })
    }));
  },
});
</script>
