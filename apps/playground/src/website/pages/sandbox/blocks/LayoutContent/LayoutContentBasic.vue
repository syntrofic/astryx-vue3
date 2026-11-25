<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Card, Center, Heading, Layout, LayoutContent, LayoutHeader, Text, VStack} from '@syntrofic/core';

export default defineComponent({
  name: "LayoutContentBasic",
  setup() {
    return () => (h(Center, { width: 400, maxWidth: "100%" }, { default: () => [h(Layout, { style: { width: '100%' }, height: "fill" }, {
                header: () => h(LayoutHeader, { hasDivider: true }, { default: () => [h(Card, { variant: "muted" })] }),
                content: () => h(LayoutContent, { role: "main" }, { default: () => [h(VStack, { gap: 3 }, { default: () => [
                                h(Heading, { level: 5 }, { default: () => ["Main Content"] }),
                                h(Text, { type: "body", color: "secondary" }, { default: () => ["LayoutContent fills the remaining space and scrolls when its content overflows, while the header stays fixed."] })
                            ] })] })
            })] }));
  },
});
</script>
