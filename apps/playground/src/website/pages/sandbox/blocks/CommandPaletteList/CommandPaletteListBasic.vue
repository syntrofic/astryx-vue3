<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {CommandPaletteItem, CommandPaletteList, useToast} from '@syntrofic/core';

export default defineComponent({
  name: "CommandPaletteListBasic",
  setup() {
    const showToast = useToast();
    return () => (h(CommandPaletteList, null, { default: () => [
            h(CommandPaletteItem, { value: "home", onSelect: () => showToast({ body: 'Demo: Home would open here' }) }, { default: () => ["Go Home"] }),
            h(CommandPaletteItem, { value: "settings", isHighlighted: true, onSelect: () => showToast({ body: 'Demo: settings would open here' }) }, { default: () => ["Open Settings"] }),
            h(CommandPaletteItem, { value: "profile", isSelected: true, onSelect: () => showToast({ body: 'Demo: your profile would open here' }) }, { default: () => ["View Profile"] }),
            h(CommandPaletteItem, { value: "help", isDisabled: true, onSelect: () => { } }, { default: () => ["Help (unavailable)"] })
        ] }));
  },
});
</script>
