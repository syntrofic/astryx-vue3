<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Card, Heading, Layout, LayoutContent, LayoutHeader, LayoutPanel, List, ListItem, Text, VStack} from '@syntrofic/core';

export default defineComponent({
  name: "LayoutDualPanelLayout",
  setup() {
    return () => (h(Card, { width: "100%", style: { maxWidth: "500px" } }, { default: () => [h(Layout, null, {
                header: () => h(LayoutHeader, { hasDivider: true }, { default: () => [h(Heading, { level: 4 }, { default: () => ["File Browser"] })] }),
                start: () => h(LayoutPanel, { width: 120, hasDivider: true }, { default: () => [h(VStack, { gap: 1 }, { default: () => [
                                h(Text, { type: "label", color: "secondary" }, { default: () => ["Folders"] }),
                                h(List, null, { default: () => [
                                        h(ListItem, { label: "Documents" }),
                                        h(ListItem, { label: "Projects", isSelected: true }),
                                        h(ListItem, { label: "Downloads" })
                                    ] })
                            ] })] }),
                content: () => h(LayoutContent, null, { default: () => [h(VStack, { gap: 2 }, { default: () => [
                                h(Text, { type: "label", color: "secondary" }, { default: () => ["Files"] }),
                                h(Card, { variant: "muted" }, { default: () => [h(Text, { type: "body" }, { default: () => ["Select a folder to view its contents"] })] })
                            ] })] }),
                end: () => h(LayoutPanel, { width: 120, hasDivider: true }, { default: () => [h(VStack, { gap: 2 }, { default: () => [
                                h(Text, { type: "label", color: "secondary" }, { default: () => ["Details"] }),
                                h(Text, { type: "body" }, { default: () => ["Select a file to view details"] })
                            ] })] })
            })] }));
  },
});
</script>
