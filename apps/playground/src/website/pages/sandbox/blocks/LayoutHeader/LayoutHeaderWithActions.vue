<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Button, Card, Center, HStack, Heading, Layout, LayoutContent, LayoutHeader, useToast} from '@syntrofic/core';

export default defineComponent({
  name: "LayoutHeaderWithActions",
  setup() {
    const showToast = useToast();
    return () => (h(Center, { width: 400, maxWidth: "100%" }, { default: () => [h(Layout, { style: { width: '100%' }, height: "fill" }, {
                header: () => h(LayoutHeader, { hasDivider: true }, { default: () => [h(HStack, { gap: 2, vAlign: "center", hAlign: "between" }, { default: () => [
                                h(Heading, { level: 4 }, { default: () => ["Dashboard"] }),
                                h(Button, { onClick: () => showToast({ body: 'Demo: a new item form would open here' }), label: "New Item", variant: "primary" }, { default: () => ["New Item"] })
                            ] })] }),
                content: () => h(LayoutContent, null, { default: () => [h(Card, { variant: "muted" })] })
            })] }));
  },
});
</script>
