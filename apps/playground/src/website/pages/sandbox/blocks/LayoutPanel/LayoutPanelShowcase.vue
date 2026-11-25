<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Card, Center, Layout, LayoutContent, LayoutFooter, LayoutHeader, LayoutPanel, List, ListItem} from '@syntrofic/core';

export default defineComponent({
  name: "LayoutPanelShowcase",
  setup() {
    return () => (h(Center, { width: 400, maxWidth: "100%" }, { default: () => [h(Layout, { style: { width: '100%' }, height: "fill" }, {
                header: () => h(LayoutHeader, { hasDivider: true }, { default: () => [h(Card, { variant: "muted" })] }),
                start: () => h(LayoutPanel, { hasDivider: true, width: 140, role: "navigation" }, { default: () => [h(List, null, { default: () => [
                                h(ListItem, { label: "Overview", isSelected: true }),
                                h(ListItem, { label: "Analytics" }),
                                h(ListItem, { label: "Reports" }),
                                h(ListItem, { label: "Settings" })
                            ] })] }),
                content: () => h(LayoutContent, null, { default: () => [h(Card, { variant: "muted" })] }),
                footer: () => h(LayoutFooter, { hasDivider: true }, { default: () => [h(Card, { variant: "muted" })] })
            })] }));
  },
});
</script>
