<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Badge, Button, HStack, Heading, Layout, LayoutContent, LayoutFooter, LayoutHeader, LayoutPanel, List, ListItem, Section, Text, VStack, useToast} from '@syntrofic/core';

export default defineComponent({
  name: "LayoutShowcase",
  setup() {
    const showToast = useToast();
    return () => (h(Section, { padding: 4 }, { default: () => [h(Layout, { height: "fill" }, {
                header: () => h(LayoutHeader, { hasDivider: true }, { default: () => [h(HStack, { gap: 2, vAlign: "center" }, { default: () => [
                                h(Heading, { level: 4 }, { default: () => ["Projects"] }),
                                h(Badge, { variant: "info", label: "3 active" })
                            ] })] }),
                start: () => h(LayoutPanel, { hasDivider: true, width: 140 }, { default: () => [h(List, null, { default: () => [
                                h(ListItem, { label: "Dashboard", isSelected: true }),
                                h(ListItem, { label: "Analytics" }),
                                h(ListItem, { label: "Settings" })
                            ] })] }),
                content: () => h(LayoutContent, null, { default: () => [h(VStack, { gap: 2 }, { default: () => [
                                h(Heading, { level: 5 }, { default: () => ["Welcome back"] }),
                                h(Text, { type: "body", color: "secondary" }, { default: () => ["You have 3 active projects and 2 pending reviews."] })
                            ] })] }),
                footer: () => h(LayoutFooter, { hasDivider: true }, { default: () => [h(HStack, { gap: 2, hAlign: "end" }, { default: () => [h(Button, { label: "New Project", variant: "primary", onClick: () => showToast({ body: 'Demo: a new project would be created here' }) }, { default: () => ["New Project"] })] })] })
            })] }));
  },
});
</script>
