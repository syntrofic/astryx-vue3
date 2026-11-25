<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {CommandPalette, Text, createStaticSource} from '@syntrofic/core';

export default defineComponent({
  name: "CommandPaletteEmptyShowcase",
  setup() {
    const emptySource = createStaticSource([]);
    return () => (h(CommandPalette, {
        isOpen: true,
        isInline: true,
        onOpenChange: () => { },
        searchSource: emptySource,
        emptyBootstrapText: h(Text, { type: "supporting", color: "secondary" }, { default: () => ["No commands available yet"] })
    }));
  },
});
</script>
