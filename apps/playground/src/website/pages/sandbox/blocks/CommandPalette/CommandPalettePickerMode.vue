<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, defineComponent, h, ref} from 'vue';
import {CommandPalette, Icon, Text, createStaticSource, type SearchableItem} from '@syntrofic/core';

export default defineComponent({
  name: "CommandPalettePickerMode",
  setup() {
    const theme = ref('light');
    const setTheme = (value: typeof theme.value) => { theme.value = value; };
    const source = (createStaticSource([
        { id: 'light', label: 'Light' },
        { id: 'dark', label: 'Dark' },
        { id: 'system', label: 'System' },
    ]));
    return () => (h(CommandPalette, {
        isOpen: true,
        isInline: true,
        onOpenChange: () => { },
        searchSource: source,
        value: theme.value,
        onValueChange: setTheme,
        renderItem: (item: SearchableItem, isSelected: boolean) => (h(Fragment, null, [
            h(Text, { type: "body", style: { flex: 1 } }, { default: () => [item.label] }),
            isSelected && h(Icon, { icon: "check", size: "sm" })
        ]))
    }));
  },
});
</script>
