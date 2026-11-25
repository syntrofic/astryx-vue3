<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Card, Center, Layout, LayoutContent, LayoutPanel, List, ListItem} from '@syntrofic/core';

export default defineComponent({
  name: "LayoutPanelNavigation",
  setup() {
    return () => (h(Center, { width: 400, maxWidth: "100%" }, { default: () => [h(Layout, { style: { width: '100%' }, height: "fill" }, {
                start: () => h(LayoutPanel, { hasDivider: true, width: 140, role: "navigation" }, { default: () => [h(List, null, { default: () => [
                                h(ListItem, { label: "Overview", isSelected: true }),
                                h(ListItem, { label: "Analytics" }),
                                h(ListItem, { label: "Settings" })
                            ] })] }),
                content: () => h(LayoutContent, null, { default: () => [h(Card, { variant: "muted" })] })
            })] }));
  },
});
</script>
