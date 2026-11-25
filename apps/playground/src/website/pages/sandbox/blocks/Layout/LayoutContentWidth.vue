<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Button, HStack, Heading, Layout, LayoutContent, LayoutFooter, LayoutHeader, Text, VStack, useToast} from '@syntrofic/core';

export default defineComponent({
  name: "LayoutContentWidth",
  setup() {
    const showToast = useToast();
    return () => (h(Layout, { height: "fill", contentWidth: 360 }, {
        header: () => h(LayoutHeader, { hasDivider: true }, { default: () => [h(Heading, { level: 4 }, { default: () => ["Centered Form"] })] }),
        content: () => h(LayoutContent, null, { default: () => [h(VStack, { gap: 3 }, { default: () => [
                        h(Text, { type: "body" }, { default: () => ["The contentWidth prop constrains content to a maximum width and centers it within the layout. Dividers remain full-bleed while content stays narrow and readable."] }),
                        h(Text, { type: "body", color: "secondary" }, { default: () => ["Common widths: 640 for forms, 960 for content pages."] })
                    ] })] }),
        footer: () => h(LayoutFooter, { hasDivider: true }, { default: () => [h(HStack, { gap: 2, hAlign: "end" }, { default: () => [
                        h(Button, { label: "Cancel", variant: "secondary", onClick: () => showToast({ body: 'Demo: your edits would be discarded here' }) }, { default: () => ["Cancel"] }),
                        h(Button, { label: "Submit", variant: "primary", onClick: () => showToast({ body: 'Demo: the form would be sent here' }) }, { default: () => ["Submit"] })
                    ] })] })
    }));
  },
});
</script>
