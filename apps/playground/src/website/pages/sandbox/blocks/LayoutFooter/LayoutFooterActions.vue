<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Button, Card, Center, HStack, Layout, LayoutContent, LayoutFooter, useToast} from '@syntrofic/core';

export default defineComponent({
  name: "LayoutFooterActions",
  setup() {
    const showToast = useToast();
    return () => (h(Center, { width: 400, maxWidth: "100%" }, { default: () => [h(Layout, { style: { width: '100%' }, height: "fill" }, {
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
