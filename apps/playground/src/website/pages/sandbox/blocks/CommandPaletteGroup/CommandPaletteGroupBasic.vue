<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {CommandPaletteGroup, CommandPaletteItem, CommandPaletteList, useToast} from '@syntrofic/core';

export default defineComponent({
  name: "CommandPaletteGroupBasic",
  setup() {
    const showToast = useToast();
    return () => (h(CommandPaletteList, null, { default: () => [
            h(CommandPaletteGroup, { heading: "Navigation" }, { default: () => [
                    h(CommandPaletteItem, { value: "home", onSelect: () => showToast({ body: 'Demo: Home would open here' }) }, { default: () => ["Go to Home"] }),
                    h(CommandPaletteItem, { value: "dashboard", onSelect: () => showToast({ body: 'Demo: the dashboard would open here' }) }, { default: () => ["Go to Dashboard"] })
                ] }),
            h(CommandPaletteGroup, { heading: "Actions" }, { default: () => [
                    h(CommandPaletteItem, { value: "new-file", onSelect: () => showToast({ body: 'Demo: a new file would be created here' }) }, { default: () => ["New File"] }),
                    h(CommandPaletteItem, { value: "save-all", onSelect: () => showToast({ body: 'Demo: all files would be saved here' }) }, { default: () => ["Save All"] })
                ] })
        ] }));
  },
});
</script>
