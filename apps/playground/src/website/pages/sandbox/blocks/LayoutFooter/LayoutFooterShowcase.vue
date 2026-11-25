<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Button, Card, Center, HStack, Layout, LayoutContent, LayoutFooter, LayoutHeader, LayoutPanel, useToast} from '@syntrofic/core';

export default defineComponent({
  name: "LayoutFooterShowcase",
  setup() {
    const showToast = useToast();
    return () => (h(Center, { width: 400, maxWidth: "100%" }, { default: () => [h(Layout, { style: { width: '100%' }, height: "fill" }, {
                header: () => h(LayoutHeader, { hasDivider: true }, { default: () => [h(Card, { variant: "muted" })] }),
                start: () => h(LayoutPanel, { hasDivider: true, width: 140 }, { default: () => [h(Card, { variant: "muted" })] }),
                content: () => h(LayoutContent, null, { default: () => [h(Card, { variant: "muted" })] }),
                footer: () => h(LayoutFooter, { hasDivider: true }, { default: () => [h(HStack, { gap: 2, hAlign: "end" }, { default: () => [
                                h(Button, { onClick: () => showToast({
                                        body: 'Demo: your changes would be discarded here',
                                    }), label: "Cancel", variant: "secondary" }, { default: () => ["Cancel"] }),
                                h(Button, { onClick: () => showToast({ body: 'Demo: your changes would be saved here' }), label: "Save", variant: "primary" }, { default: () => ["Save"] })
                            ] })] })
            })] }));
  },
});
</script>
