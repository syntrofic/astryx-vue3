<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {CommandPaletteItem, CommandPaletteList} from '@syntrofic/core';

export default defineComponent({
  name: "CommandPaletteItemBasic",
  setup() {
    return () => (h(CommandPaletteList, null, { default: () => [
            h(CommandPaletteItem, { value: "new-file", onSelect: () => { } }, { default: () => ["New File"] }),
            h(CommandPaletteItem, { value: "open-recent", isHighlighted: true, onSelect: () => { } }, { default: () => ["Open Recent"] }),
            h(CommandPaletteItem, { value: "save-all", onSelect: () => { } }, { default: () => ["Save All"] }),
            h(CommandPaletteItem, { value: "publish", isDisabled: true }, { default: () => ["Publish (disabled)"] })
        ] }));
  },
});
</script>
