<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Card, Center, Heading, Layout, LayoutContent, LayoutFooter, LayoutHeader, LayoutPanel, Text, VStack} from '@syntrofic/core';

export default defineComponent({
  name: "LayoutContentShowcase",
  setup() {
    return () => (h(Center, { width: 500, maxWidth: "100%" }, { default: () => [h(Layout, { style: { width: '100%' }, height: "fill" }, {
                header: () => h(LayoutHeader, { hasDivider: true }, { default: () => [h(Card, { variant: "muted" })] }),
                start: () => h(LayoutPanel, { hasDivider: true, width: 140 }, { default: () => [h(Card, { variant: "muted" })] }),
                content: () => h(LayoutContent, { role: "main" }, { default: () => [h(VStack, { gap: 3 }, { default: () => [
                                h(Heading, { level: 5 }, { default: () => ["Main Content Area"] }),
                                h(Text, { type: "body", color: "secondary" }, { default: () => ["LayoutContent provides automatic padding and scroll containment. It fills the remaining space between the header and footer."] }),
                                h(Text, { type: "body", color: "secondary" }, { default: () => ["Content that overflows will scroll within this area while the header and footer remain fixed."] })
                            ] })] }),
                footer: () => h(LayoutFooter, { hasDivider: true }, { default: () => [h(Card, { variant: "muted" })] })
            })] }));
  },
});
</script>
