<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, defineComponent, h, type CSSProperties} from 'vue';
import {CommandPalette, Kbd, Text, createStaticSource, type SearchableItem} from '@syntrofic/core';

const itemLabel: CSSProperties = {
    flexGrow: 1,
};
type CommandItem = SearchableItem<{
    shortcut?: string;
}>;
const commands: CommandItem[] = [
    { id: 'save', label: 'Save File', auxiliaryData: { shortcut: 'mod+s' } },
    {
        id: 'find',
        label: 'Find in Files',
        auxiliaryData: { shortcut: 'mod+shift+f' },
    },
    {
        id: 'palette',
        label: 'Command Palette',
        auxiliaryData: { shortcut: 'mod+shift+p' },
    },
    {
        id: 'terminal',
        label: 'Toggle Terminal',
        auxiliaryData: { shortcut: 'ctrl+`' },
    },
    { id: 'sidebar', label: 'Toggle Sidebar', auxiliaryData: { shortcut: 'mod+b' } },
];
export default defineComponent({
  name: "CommandPaletteItemShowcase",
  setup() {
    const source = createStaticSource(commands);
    return () => (h(CommandPalette, {
        isOpen: true,
        isInline: true,
        onOpenChange: () => { },
        searchSource: source,
        renderItem: (item: CommandItem) => (h(Fragment, null, [
            h(Text, { type: "body", style: itemLabel }, { default: () => [item.label] }),
            item.auxiliaryData?.shortcut && (h(Kbd, { keys: item.auxiliaryData.shortcut }))
        ]))
    }));
  },
});
</script>
