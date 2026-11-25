<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Button, Card, Center, HStack, Heading, Layout, LayoutContent, LayoutFooter, LayoutHeader, LayoutPanel, useToast} from '@syntrofic/core';

export default defineComponent({
  name: "LayoutHeaderShowcase",
  setup() {
    const showToast = useToast();
    return () => (h(Center, { width: 400, maxWidth: "100%" }, { default: () => [h(Layout, { style: { width: '100%' }, height: "fill" }, {
                header: () => h(LayoutHeader, { hasDivider: true }, { default: () => [h(HStack, { gap: 2, vAlign: "center", hAlign: "between" }, { default: () => [
                                h(Heading, { level: 4 }, { default: () => ["Dashboard"] }),
                                h(HStack, { gap: 2 }, { default: () => [
                                        h(Button, { onClick: () => showToast({ body: 'Demo: an export would start here' }), label: "Export", variant: "secondary" }, { default: () => ["Export"] }),
                                        h(Button, { onClick: () => showToast({ body: 'Demo: a new item form would open here' }), label: "New Item", variant: "primary" }, { default: () => ["New Item"] })
                                    ] })
                            ] })] }),
                start: () => h(LayoutPanel, { hasDivider: true, width: 140 }, { default: () => [h(Card, { variant: "muted" })] }),
                content: () => h(LayoutContent, null, { default: () => [h(Card, { variant: "muted" })] }),
                footer: () => h(LayoutFooter, { hasDivider: true }, { default: () => [h(Card, { variant: "muted" })] })
            })] }));
  },
});
</script>
