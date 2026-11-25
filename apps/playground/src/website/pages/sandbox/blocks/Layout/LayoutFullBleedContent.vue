<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Button, Card, HStack, Heading, Layout, LayoutContent, LayoutFooter, LayoutHeader, Section, Text, useToast} from '@syntrofic/core';

export default defineComponent({
  name: "LayoutFullBleedContent",
  setup() {
    const showToast = useToast();
    return () => (h(Card, { width: "100%", style: { maxWidth: "400px" } }, { default: () => [h(Layout, null, {
                header: () => h(LayoutHeader, { hasDivider: true }, { default: () => [h(Heading, { level: 4 }, { default: () => ["Full Bleed Example"] })] }),
                content: () => h(LayoutContent, { padding: 0 }, { default: () => [h(Section, { variant: "muted" }, { default: () => [h(Text, { type: "body" }, { default: () => ["Section automatically escapes the parent container padding to fill edge-to-edge. Useful for wash backgrounds, tables, or images that need to span the full width."] })] })] }),
                footer: () => h(LayoutFooter, { hasDivider: true }, { default: () => [h(HStack, { gap: 2, hAlign: "end" }, { default: () => [h(Button, { label: "Close", variant: "secondary", onClick: () => showToast({ body: 'Demo: this view would close here' }) }, { default: () => ["Close"] })] })] })
            })] }));
  },
});
</script>
