<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {CommandPaletteGroup, CommandPaletteItem, CommandPaletteList, useToast} from '@syntrofic/core';

export default defineComponent({
  name: "CommandPaletteListShowcase",
  setup() {
    const showToast = useToast();
    return () => (h(CommandPaletteList, null, { default: () => [
            h(CommandPaletteGroup, { heading: "Navigation" }, { default: () => [
                    h(CommandPaletteItem, { value: "home", onSelect: () => showToast({ body: 'Demo: Home would open here' }) }, { default: () => ["Go Home"] }),
                    h(CommandPaletteItem, { value: "settings", onSelect: () => showToast({ body: 'Demo: settings would open here' }) }, { default: () => ["Open Settings"] }),
                    h(CommandPaletteItem, { value: "profile", onSelect: () => showToast({ body: 'Demo: your profile would open here' }) }, { default: () => ["View Profile"] })
                ] }),
            h(CommandPaletteGroup, { heading: "Actions" }, { default: () => [
                    h(CommandPaletteItem, { value: "new-file", onSelect: () => showToast({ body: 'Demo: a new file would be created here' }) }, { default: () => ["New File"] }),
                    h(CommandPaletteItem, { value: "search", isHighlighted: true, onSelect: () => showToast({ body: 'Demo: file search would open here' }) }, { default: () => ["Search Files"] }),
                    h(CommandPaletteItem, { value: "save", onSelect: () => showToast({ body: 'Demo: all files would be saved here' }) }, { default: () => ["Save All"] })
                ] })
        ] }));
  },
});
</script>
