<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Button, Card, HStack, Heading, Layout, LayoutContent, LayoutFooter, LayoutHeader, LayoutPanel, List, ListItem, Text, VStack, useToast} from '@syntrofic/core';

export default defineComponent({
  name: "LayoutSidebarLayout",
  setup() {
    const showToast = useToast();
    return () => (h(Card, { width: "100%", style: { maxWidth: "500px" } }, { default: () => [h(Layout, null, {
                header: () => h(LayoutHeader, { hasDivider: true }, { default: () => [h(Heading, { level: 4 }, { default: () => ["Settings"] })] }),
                start: () => h(LayoutPanel, { hasDivider: true, role: "navigation", width: 150 }, { default: () => [h(List, null, { default: () => [
                                h(ListItem, { label: "General", isSelected: true }),
                                h(ListItem, { label: "Account" }),
                                h(ListItem, { label: "Privacy" }),
                                h(ListItem, { label: "Notifications" }),
                                h(ListItem, { label: "Security" })
                            ] })] }),
                content: () => h(LayoutContent, null, { default: () => [h(VStack, { gap: 3 }, { default: () => [
                                h(Heading, { level: 5 }, { default: () => ["General Settings"] }),
                                h(Text, { type: "body" }, { default: () => ["Configure your general preferences here. The sidebar navigation allows you to switch between different settings sections."] })
                            ] })] }),
                footer: () => h(LayoutFooter, { hasDivider: true }, { default: () => [h(HStack, { gap: 2, hAlign: "end" }, { default: () => [
                                h(Button, { label: "Reset", variant: "secondary", onClick: () => showToast({ body: 'Demo: the settings would reset here' }) }, { default: () => ["Reset"] }),
                                h(Button, { label: "Save Changes", variant: "primary", onClick: () => showToast({ body: 'Demo: your changes would be saved here' }) }, { default: () => ["Save Changes"] })
                            ] })] })
            })] }));
  },
});
</script>
