<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {CommandPalette, CommandPaletteFooter, Text, createStaticSource} from '@syntrofic/core';

export default defineComponent({
  name: "CommandPaletteCustomFooter",
  setup() {
    const source = (createStaticSource([
        { id: 'home', label: 'Home' },
        { id: 'settings', label: 'Settings' },
    ]));
    return () => (h(CommandPalette, {
        isOpen: true,
        isInline: true,
        onOpenChange: () => { },
        searchSource: source,
        footer: h(CommandPaletteFooter, null, { default: () => [h(Text, { type: "supporting" }, { default: () => ["Pro tip: use \u2318K to open anywhere"] })] })
    }));
  },
});
</script>
