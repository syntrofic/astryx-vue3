<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Button, Card, HStack, Heading, Layout, LayoutContent, LayoutFooter, LayoutHeader, Text, VStack, useToast} from '@syntrofic/core';

export default defineComponent({
  name: "LayoutBasicCardLayout",
  setup() {
    const showToast = useToast();
    return () => (h(Card, { height: 300, width: "100%", style: { maxWidth: "400px" } }, { default: () => [h(Layout, null, {
                header: () => h(LayoutHeader, { hasDivider: true }, { default: () => [h(Heading, { level: 4 }, { default: () => ["Card Title"] })] }),
                content: () => h(LayoutContent, null, { default: () => [h(VStack, { gap: 3 }, { default: () => [
                                h(Text, { type: "body" }, { default: () => ["This is a basic card layout with a header, scrollable content area, and footer. The layout automatically handles padding and spacing between sections."] }),
                                h(Text, { type: "body" }, { default: () => ["When content exceeds the available height, the content area scrolls independently while the header and footer stay fixed in place."] }),
                                h(Text, { type: "body" }, { default: () => ["This pattern works well for modal dialogs, detail panels, and any card where the amount of content is unpredictable."] }),
                                h(Text, { type: "body" }, { default: () => ["The dividers between header, content, and footer provide clear visual boundaries between the fixed and scrollable regions."] })
                            ] })] }),
                footer: () => h(LayoutFooter, { hasDivider: true }, { default: () => [h(HStack, { gap: 2, hAlign: "end" }, { default: () => [
                                h(Button, { label: "Cancel", variant: "secondary", onClick: () => showToast({ body: 'Demo: your edits would be discarded here' }) }, { default: () => ["Cancel"] }),
                                h(Button, { label: "Save", variant: "primary", onClick: () => showToast({ body: 'Demo: your changes would be saved here' }) }, { default: () => ["Save"] })
                            ] })] })
            })] }));
  },
});
</script>
