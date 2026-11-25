<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Card, Heading, Layout, LayoutContent, Text, VStack} from '@syntrofic/core';

export default defineComponent({
  name: "LayoutContentOnlyLayout",
  setup() {
    return () => (h(Card, { width: "100%", style: { maxWidth: "400px" } }, { default: () => [h(Layout, null, { content: () => h(LayoutContent, null, { default: () => [h(VStack, { gap: 3 }, { default: () => [
                                h(Heading, { level: 4 }, { default: () => ["Simple Content"] }),
                                h(Text, { type: "body" }, { default: () => ["A layout can have just content without header or footer. This is useful for simple cards or content blocks that don't need structured sections."] })
                            ] })] }) })] }));
  },
});
</script>
