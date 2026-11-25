<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {CommandPalette, CommandPaletteFooter, Text, createStaticSource} from '@syntrofic/core';

export default defineComponent({
  name: "CommandPaletteFooterShowcase",
  setup() {
    const source = createStaticSource([
        { id: 'new-file', label: 'New File' },
        { id: 'open-recent', label: 'Open Recent' },
        { id: 'save-all', label: 'Save All' },
    ]);
    return () => (h(CommandPalette, {
        isOpen: true,
        isInline: true,
        onOpenChange: () => { },
        searchSource: source,
        footer: h(CommandPaletteFooter, null, { default: () => [h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Tip: Press \u2318K anywhere to open the command palette"] })] })
    }));
  },
});
</script>
