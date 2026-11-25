<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, defineComponent, h} from 'vue';
import {CommandPalette, Kbd, Text, createStaticSource, type SearchableItem} from '@syntrofic/core';

type RichCommand = SearchableItem<{
    group?: string;
    shortcut?: string;
}>;
const commands: RichCommand[] = [
    {
        id: 'settings',
        label: 'Open Settings',
        auxiliaryData: { group: 'Navigation', shortcut: 'mod+,' },
    },
    {
        id: 'profile',
        label: 'View Profile',
        auxiliaryData: { group: 'Navigation' },
    },
    {
        id: 'new-file',
        label: 'Create New File',
        auxiliaryData: { group: 'Actions', shortcut: 'mod+n' },
    },
    {
        id: 'search',
        label: 'Search Files',
        auxiliaryData: { group: 'Actions', shortcut: 'mod+p' },
    },
];
export default defineComponent({
  name: "CommandPaletteRichItems",
  setup() {
    const source = (createStaticSource(commands));
    return () => (h(CommandPalette, {
        isOpen: true,
        isInline: true,
        onOpenChange: () => { },
        searchSource: source,
        renderItem: (item: SearchableItem) => {
            const {shortcut} = (item as RichCommand).auxiliaryData ?? {};
            return h(Fragment, null, [
            h(Text, { type: "body", style: { flex: 1 } }, { default: () => [item.label] }),
            shortcut && h(Kbd, { keys: shortcut })
            ]);
        }
    }));
  },
});
</script>
